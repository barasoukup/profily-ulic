
import { P } from "./settings.js";

export const median = (a) => { const b = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
// ---------- what OSM says along the cut ----------
const underground = (tags) => Number(tags.layer) < 0 || Number(tags.level) < 0 || tags.location === "underground" || tags.tunnel === "yes";
// Where a ring or a line (in the cut's [t, u]) crosses the line u = u0, within |t| ≤ half.
export function crossT(pts, half, u0 = 0) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [t1, u1] = pts[i], [t2, u2] = pts[i + 1];
    if ((u1 > u0) === (u2 > u0) || u1 === u2) continue;
    const t = t1 + ((u0 - u1) / (u2 - u1)) * (t2 - t1);
    if (Math.abs(t) <= half) out.push({ t, d: [t2 - t1, u2 - u1] });
  }
  return out;
}
// The buildings are read on lines u = 0, ±1 and ±2 m: OSM's outlines are simpler than the map's, a row of houses
// may have a gap of a metre exactly at the cut.
export const BUILDING_U = [0, -1, 1, -2, 2];
// m: the lines off the cut a house of the gap is looked for on; the gap at most GAP_MAX wide (a passage, a narrow lane), or
// GAP_ROAD wide where a way of OSM runs through it (a side street; Bára 4. 12. 2026: a wider gap may be just a wider lane);
// a garden between villas has none (Salzburg, St. Pölten, Luzern). The facades within GAP_ALIGN of one line.
const GAP_U = Array.from({ length: 18 }, (_, i) => i + 3), GAP_MAX = 8, GAP_ROAD = 20, GAP_ALIGN = 4, GAP_CORNER = 5;
// A way through the gap: any highway but a driveway (it leads into gardens between villas too).
const GAP_WAY = (t) => !!t.highway && t.service !== "driveway" && !underground(t);
// Green areas of OSM (tools/build_osm_tiles.mjs keeps them near the roads, cut by tiles): lawns, parks, gardens, woods.
// Water, allotments and cemeteries (kept alike): where a profile ends, as MTVU's water (501) and gardens (300).
export const WATER = (t) => t.natural === "water" || t.water !== undefined || ["reservoir", "basin", "allotments", "cemetery"].includes(t.landuse) || t.waterway === "riverbank";
export const GREEN = (t) => ["grass", "meadow", "village_green", "flowerbed", "forest", "orchard", "recreation_ground"].includes(t.landuse) || ["park", "garden"].includes(t.leisure) || ["grass", "grassland", "scrub", "wood", "heath"].includes(t.natural);
// Land whose edge ends the space of a street (Bára 1. 1. 2027: "až k poli nebo k lesu", "možná jsou ještě další povrchy, které jasně
// značí konec uličního prostoru"): a lawn goes up to it (derive/lawn-edge.js, polys-path.js). What the profile ends with there, or
// null. Only land OSM draws by its real edge: a residential or an industrial zone is drawn roughly, often down the middle of a street.
// tools/build_osm_tiles.mjs (EDGE_LAND) keeps the same kinds.
const EDGE_GREEN = new Set(["forest", "farmland", "vineyard", "orchard", "plant_nursery", "greenhouse_horticulture"]), EDGE_OPEN = new Set(["railway", "quarry"]);
export const edgeLand = (t = {}) => (WATER(t) ? (["allotments", "cemetery"].includes(t.landuse) ? "garden" : "water")
  : EDGE_GREEN.has(t.landuse) || ["wood", "scrub", "heath", "wetland"].includes(t.natural) || t.leisure === "golf_course" ? "green"
    : EDGE_OPEN.has(t.landuse) || ["pitch", "playground"].includes(t.leisure) || ["beach", "sand", "bare_rock"].includes(t.natural) ? "open" : null);
// A walking area OSM maps as a polygon (Bára 2. 12. 2026, Wellington: Oriental Parade, Arthur Street): a pedestrian area
// (highway=pedestrian), a footway mapped as an area, an area:highway of footway or pedestrian, a paved square. Not a crossing
// or a traffic island (they lie in the roadway), not a path across grass or sand, not under the ground.
const UNPAVED_SURFACE = new Set(["grass", "dirt", "ground", "earth", "mud", "sand", "unpaved", "gravel", "fine_gravel", "pebblestone", "compacted", "woodchips"]);
export const WALK_AREA = (t) => (["pedestrian", "footway"].includes(t.highway) || ["footway", "pedestrian"].includes(t["area:highway"]) || t.place === "square")
  && !["crossing", "traffic_island"].includes(t.footway) && !UNPAVED_SURFACE.has(t.surface) && !underground(t) && t.indoor === undefined && !(t.highway === "footway" && t.footway === "access_aisle");
// tu: (lon, lat) → [t across the cut, u along it]; wayId: the clicked street. Returns the clicked way's crossing
// { t, along (+1 when it runs with u), tags }, the other ways crossing the cut, the buildings' stretches on the lines
// u, the nearest facade on each side of the axis (A: t below it, B: above; null where none within 40 m) and the
// buildings' outlines (in [t, u]), the walking areas' stretches (walks).
export function osmAlong(elements, tu, wayId, half = 45) {
  const toTU = (g) => g.map((p) => tu(p.lon, p.lat));
  const buildings = [], ways = [], outlines = [], greens = [], bounds = [], walkAreas = [], houseRings = [], gapWays = [];
  let own = null;
  for (const el of elements || []) {
    const tags = el.tags || {};
    if (!el.geometry) continue;
    if (el.type === "area" && !tags.building && el.geometry.length > 2 && edgeLand(tags)) bounds.push(el);
    if (el.type === "area" && !tags.building && (GREEN(tags) || WATER(tags))) { greens.push(el); continue; }
    if (el.type === "area" && !tags.building && WALK_AREA(tags)) { walkAreas.push(el); continue; }
    if (el.type === "area" && tags.building && tags.building !== "no" && tags.building !== "roof" && !underground(tags)) {
      const rings = [toTU(el.geometry), ...(el.holes || []).map(toTU)];
      let hit = false;
      for (const u of BUILDING_U) {
        // All the crossings, however far: a big block (a hotel 60 m deep, Drevená in Bratislava) has its far side
        // out of the window, and an odd count of crossings would lose the house.
        const xs = rings.flatMap((r) => crossT([...r, r[0]], Infinity, u).map((x) => x.t)).sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) { buildings.push({ s: xs[i], e: xs[i + 1], u, from: el.from || "OSM" }); hit = true; }
      }
      if (hit) outlines.push({ rings, el });
      houseRings.push(rings);
      continue;
    }
    if (el.type !== "way") continue;
    if (el.id !== wayId && GAP_WAY(tags)) gapWays.push(toTU(el.geometry));
    for (const x of crossT(toTU(el.geometry), half)) {
      const w = { t: x.t, along: Math.sign(x.d[1]) || 1, d: x.d, tags, id: el.id };
      if (el.id === wayId) { if (!own || Math.abs(w.t) < Math.abs(own.t)) own = w; } else ways.push(w);
    }
  }
  // The cut at the very end of the way (or at its turn) crosses no piece of it: half a metre aside (Žirmūnai in Vilnius). ?off=endcut: no street then.
  if (!own && !P.off?.has("endcut")) {
    const el = (elements || []).find((x) => x.type === "way" && x.id === wayId && x.geometry);
    const x = el && [0.5, -0.5].flatMap((u) => crossT(toTU(el.geometry), half, u)).sort((a, b) => Math.abs(a.t) - Math.abs(b.t))[0];
    if (x) own = { t: x.t, along: Math.sign(x.d[1]) || 1, d: x.d, tags: el.tags || {}, id: wayId };
  }
  // The cut through a gap between two houses (a passage, a side street; Bára 4. 12. 2026, Zvolen, Jozefa Kozáčeka: "to B dát
  // v úrovni uliční fronty těch okolních domů", the side ended at the sidewalk's middle): the nearest facade on each side of
  // the gap (lines GAP_U off the cut, a corner may be cut off), the two within GAP_ALIGN of each other: the side ends on the
  // nearer one. ?off=gapfacade: the end of a side without a house as before (the last thing OSM maps there).
  const gapFacade = (side, sg) => {
    const nearest = (us) => {
      const xs = us.flatMap((u) => houseRings.flatMap((rings) => rings.flatMap((r) => crossT([...r, r[0]], Infinity, u).map((x) => ({ t: x.t, u })))))
        .filter((x) => sg * (x.t - own.t) > 0 && Math.abs(x.t - own.t) < 40);
      return xs.length ? xs.reduce((a, b) => (Math.abs(b.t - own.t) < Math.abs(a.t - own.t) ? b : a)) : null;
    };
    // The gap's width: the first line with a house on each side of the cut.
    const first = (us) => us.find((u) => nearest([u]));
    const a = first(GAP_U.map((u) => -u)), b = first(GAP_U);
    if (a === undefined || b === undefined) return;
    const width = b - a;
    // The facade of each house: the nearest on its first lines (GAP_CORNER m deep: a corner may be cut off).
    const lo = nearest(GAP_U.filter((u) => u <= -a + GAP_CORNER).map((u) => -u)), hi = nearest(GAP_U.filter((u) => u <= b + GAP_CORNER));
    if (Math.abs(lo.t - hi.t) > GAP_ALIGN) return;
    // A way crossing the line of the facades within the gap (t and u swapped: crossT reads crossings of a line u = const).
    const road = () => gapWays.some((w) => crossT(w.map(([t, u]) => [u, t]), Infinity, end.t).some((x) => x.t > a && x.t < b));
    const end = Math.abs(lo.t - own.t) < Math.abs(hi.t - own.t) ? lo : hi;
    if (width > GAP_ROAD || (width > GAP_MAX && !road())) return;
    facade[side] = end.t; facadeU[side] = end.u; facadeFrom[side] = "OSM";
  };
  // facadeFrom: the source of the house each facade belongs to (an element's own "from", RÚIAN or GRPK; else OSM).
  // roofWalk: a side's stretch of sidewalk under the house's outline, from the outline's edge to the facade (walkUnderRoof).
  const facade = {}, facadeU = {}, facadeFrom = {}, roofWalk = {};
  if (own) for (const [side, sg] of [["A", -1], ["B", 1]]) {
    facade[side] = null;
    for (const u of BUILDING_U) {
      const hits = buildings.filter((b) => b.u === u && (sg < 0 ? b.e < own.t : b.s > own.t) && Math.abs((sg < 0 ? b.e : b.s) - own.t) < 40);
      if (hits.length) {
        const best = hits.reduce((a, b) => (Math.abs((sg < 0 ? b.e : b.s) - own.t) < Math.abs((sg < 0 ? a.e : a.s) - own.t) ? b : a));
        facade[side] = sg < 0 ? best.e : best.s; facadeU[side] = u; facadeFrom[side] = best.from;
        const under = P.off?.has("roofwalk") ? null : walkUnderRoof(ways, own, best, facade[side], sg);
        if (under !== null) { roofWalk[side] = [facade[side], under]; facade[side] = under; }
        break;
      }
    }
  }
  if (own && !P.off?.has("gapfacade")) for (const [side, sg] of [["A", -1], ["B", 1]]) if (facade[side] === null) gapFacade(side, sg);
  // The walking areas at the clicked street's level, as their stretches across the cut (on the line u = 0, all the
  // crossings: a plaza reaches far beyond the window) with the area's tags: [{ s, e, tags }].
  const walks = [];
  for (const el of walkAreas) {
    if (levelOf(el.tags) !== levelOf(own?.tags || {})) continue;
    const rings = [toTU(el.geometry), ...(el.holes || []).map(toTU)];
    const xs = rings.flatMap((r) => crossT([...r, r[0]], Infinity).map((x) => x.t)).sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) walks.push({ s: xs[i], e: xs[i + 1], tags: el.tags });
  }
  return { own, buildings, ways, facade, facadeU, facadeFrom, roofWalk, outlines, greens, bounds, walks };
}
// A sidewalk OSM maps as its own way under the outline of the first house (Adelaide Road in Wellington, the user test of
// 2. 12. 2026: a sidewalk of 0.35 m where the street has 3 m): the outline is the roof's with a verandah over the
// sidewalk (LINZ's building outlines; shops' canopies elsewhere), the wall stands behind the sidewalk. The way's line
// ROOF_MIN to ROOF_MAX m inside the outline (nearer: the way or the outline drawn roughly; deeper: a passage into the
// house), at the street's level, no tagged arcade or passage (the house stands over those, derive/profile-finish.js):
// the facade is half a sidewalk beyond the way's line, never past the house. ?off=roofwalk: the outline's edge.
const ROOF_MIN = 1, ROOF_MAX = 5, WALK_HALF = 1.25;
const ROOFED = (t) => t.highway === "footway" && t.footway === "sidewalk" && !underground(t) && t.indoor === undefined && !(t.tunnel && t.tunnel !== "no") && !["arcade", "colonnade", "building_arcade"].includes(t.covered);
function walkUnderRoof(ways, own, house, facade, sg) {
  const level = levelOf(own.tags);
  const inside = ways.filter((w) => ROOFED(w.tags) && levelOf(w.tags) === level && sg * (w.t - facade) >= ROOF_MIN && sg * (w.t - facade) <= ROOF_MAX && w.t > house.s && w.t < house.e);
  if (!inside.length) return null;
  const far = inside.reduce((a, b) => (sg * (b.t - a.t) > 0 ? b : a)).t + sg * WALK_HALF;
  return sg < 0 ? Math.max(far, house.s) : Math.min(far, house.e);
}
// The level of a way: its layer, or −1 in a tunnel and 1 on a bridge without one. Ways of another level than the
// clicked street (a road in a tunnel under it, tracks on a bridge over it) do not limit or widen it.
export const levelOf = (t) => Number(t.layer) || (t.tunnel && t.tunnel !== "no" ? -1 : t.bridge && t.bridge !== "no" ? 1 : 0);
export const onBridge = (t) => !!t?.bridge && t.bridge !== "no" && levelOf(t) > 0;
export const sameLevel = (w, o) => levelOf(w.tags) === levelOf(o.own.tags);
