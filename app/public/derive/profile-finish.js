// Phases 7 to 10 of deriveProfile: the street furniture (trees, platforms, items), the houses at the ends, the surface
// marks of the parts (permeable, apron, estimate, passport) and the result.
import { PERMEABLE_TYPES } from "../types.js";
import { P as ORTHO_P } from "../ortho-osm.js";
import { attachItems, insertPlatforms, insertTrees, itemPositions, platformPositions, treePositions } from "./items.js";
import { inside } from "./geometry.js";
import { carveKerbParking, markIslands, mergeParking, perpDepth } from "./parking.js";
import { buildingAt, buildingNear, centreKm, gableToStreet } from "./buildings.js";
import { aisleOrient, toSegment } from "./output.js";
import { mergeSlivers } from "./slivers.js";

const WALK_FRONT = 6; // m: a wider paving before a house is a yard read as a sidewalk
const ARCADE_COVER = new Set(["arcade", "colonnade", "building_arcade"]);
const PAVERS = new Set(["grass_paver"]); // OSM surfaces of permeable paving
// OSM surfaces of no paving (Bára: unpaved cycle paths and footways soak the rain in too).
const UNPAVED = new Set(["unpaved", "compacted", "fine_gravel", "gravel", "pebblestone", "ground", "dirt", "earth", "mud", "sand", "woodchips", "grass"]);
const LOOSE_SURFACE = { sand: "sand", woodchips: "bark" }; // of them those with a ground of their own
const APRON = 1; // a paved strip narrower than this at a building's wall is its apron, not a sidewalk (m)
const PLOT_GARDEN = 3; // a private plot at least this wide between the street and a house is its front garden, a narrower one paving (m)
const PLOT_HOUSE = 150; // m²: the largest footprint of a family or a row house
const APRON_BEYOND = new Set(["green", "front_garden", "tree_row"]);

// Phase 7: the parts with cars on the kerb, islands, platforms, trees and the items attached; sets ctx.withItems and ctx.kerbNotes.
export function addFurniture(ctx) {
  const { segs, kerbReqs, lawAt, osm, frame, center, normal, half, axisT, way, lines, reachItems } = ctx;
  // Roadway outer edges are measured; only the internal split comes from OSM.
  const kerbNotes = [];
  const withKerb = carveKerbParking(markIslands(segs, lawAt, ctx.tramTs), kerbReqs, kerbNotes);
  const withPlatforms = insertPlatforms(withKerb, platformPositions(osm, frame, center, normal, half), axisT);
  const parkedTrees = [];
  // In a pedestrian zone the estimate's unknown is the zone's walking surface (pedestrianZone below makes it a
  // sidewalk): its trees stand there too, so it takes them as a sidewalk would.
  const zoneWalk = way.tags?.highway === "pedestrian" && !ORTHO_P.off?.has("pedzone");
  const withTrees = insertTrees(withPlatforms, treePositions(osm, frame, center, normal, half, lines, reachItems), parkedTrees, zoneWalk);
  const withItems = attachItems(perpDepth(mergeParking(withTrees)), [...itemPositions(osm, frame, center, normal, half, lines, reachItems), ...parkedTrees]);
  Object.assign(ctx, { withItems, kerbNotes });
}

// Phase 8: the house at each end of the profile (height, floors, look) in ctx.edges.
export function describeEdges(ctx) {
  const { kept, edges, osm, frame, at, normal, way, cross, tramTs } = ctx;
  // Points 4 m inside the buildings at both ends, for their height and number of floors.
  const probe = { left: at(kept.at(-1).e + 4), right: at(kept[0].s - 4) };
  for (const side of ["left", "right"]) {
    if (edges[side] !== "building") continue;
    // No OSM building at the end (a facade from a wall, a fence, a gap): the house is like the one next to it (buildings.js
    // buildingNear), else nothing is known of it, unless a register tells (cut-core.js houseFacts): a small family house
    // (draw/buildings/style.js). ?off=unknownhouse: as before (the look's default, a tenement).
    const own = buildingAt(osm, frame, probe[side]);
    const near = own || ORTHO_P.off?.has("unknownhouse") ? null : buildingNear(osm, frame, probe[side]);
    const b = own || near;
    const point = frame.toLonLat(...probe[side]);
    edges[`${side}Info`] = { levels: b?.levels, height: b?.height, point, km: +centreKm(point).toFixed(1), block: b?.block, tint: side === "left" ? 0 : 3 };
    if (b?.roof) Object.assign(edges[`${side}Info`], { cornice: b.cornice, roof: b.roof });
    if (near) edges[`${side}Info`].neighbour = 1;
    else if (!b) edges[`${side}Info`].unknown = 1;
    if (b?.type && b.type !== "yes") edges[`${side}Info`].type = b.type;
    if (b?.roofShape) edges[`${side}Info`].roofShape = b.roofShape;
    if (b?.start) edges[`${side}Info`].start = b.start;
    // The footprint (m²): a small house alone is a family house when nothing else is known (house-looks.js smallHouse).
    if (b?.footprint) edges[`${side}Info`].footprint = Math.round(b.footprint);
    if (b?.panel) edges[`${side}Info`].panel = 1;
    if (b?.own) edges[`${side}Info`].own = b.own;
    if (b?.around) edges[`${side}Info`].around = b.around;
    // The walls' material (OSM building:material): a wooden house in Estonia and the north, Malta's limestone
    // (house-looks.js); no Czech look reads it.
    if (b?.material) edges[`${side}Info`].material = b.material;
    if (gableToStreet(b?.axis, normal)) edges[`${side}Info`].across = 1;
    // The house stands at the sidewalk (no front yard), on a main street or one with tracks (house-looks.js, North America: no
    // porch there, a joined row a shopping street's).
    const endRun = side === "left" ? kept.at(-1) : kept[0];
    if ((endRun.code === 702 || endRun.code === 703) && endRun.e - endRun.s <= WALK_FRONT) edges[`${side}Info`].atWalk = 1;
    if (/^(primary|secondary)$/.test(way.tags?.highway || "") || tramTs.length) edges[`${side}Info`].main = 1;
    // An arcade under the house (Bára 16. 11. 2026: only where the data say so): an OSM way tagged covered=arcade,
    // colonnade or building_arcade crossing the cut by the facade (5 m in front of it to 8 m behind).
    const edgeT = side === "left" ? kept.at(-1).e : kept[0].s, out = side === "left" ? 1 : -1;
    if (cross.some((c) => ARCADE_COVER.has(c.way.tags?.covered) && (c.t - edgeT) * out > -5 && (c.t - edgeT) * out < 8)) edges[`${side}Info`].arcade = 1;
  }
}

// The stretches of a part by the loose ground (types.js LOOSE) the surface map gives them (kind null: none), those under LOOSE_MIN
// joined to a neighbour; of a green area only sand the orthophoto shows bare (ortho/estimate-info.js sandByImage).
// ?off=looseground: as before (paving, green).
const LOOSE_MIN = 1, LOOSE_STEP = 0.1; // m
function looseRuns(x, at, polys) {
  const n = Math.max(3, Math.round((x.e - x.s) / LOOSE_STEP)), runs = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = at(x.s + ((i + 0.5) / n) * (x.e - x.s)), p = polys.find((q) => !q.osmBuilding && inside(q.rings, px, py));
    const kind = (p?.code === 401 && !p.bare) || (x.type === "green" && p?.loose !== "sand") ? null : p?.loose || null;
    const e = x.s + ((i + 1) / n) * (x.e - x.s), last = runs.at(-1);
    if (last?.kind === kind) last.e = e; else runs.push({ kind, s: last?.e ?? x.s, e });
  }
  runs.at(-1).e = x.e;
  const width = (r) => r.e - r.s;
  while (runs.length > 1) {
    const i = runs.reduce((a, r, k) => (width(r) < width(runs[a]) - 1e-6 ? k : a), 0), near = [runs[i - 1], runs[i + 1]].filter(Boolean);
    if (width(runs[i]) >= LOOSE_MIN - 1e-6) break;
    const into = near.sort((a, b) => width(b) - width(a))[0];
    into.s = Math.min(into.s, runs[i].s); into.e = Math.max(into.e, runs[i].e);
    runs.splice(i, 1);
    for (let k = runs.length - 1; k > 0; k--) if (runs[k].kind === runs[k - 1].kind) { runs[k - 1].e = runs[k].e; runs.splice(k, 1); }
  }
  return runs;
}
// The loose grounds of the map on the parts (in place). A sidewalk, a paved area or greenery only partly of one is divided
// (Hamburg: slabs, then a wide strip of fine gravel with the trees and bikes, then slabs; a Dutch playground between hedges); the
// loose strip of such a sidewalk is an area beside it. Another part (parking, a cycle track) takes the ground of its most.
const DIVIDED = new Set(["sidewalk", "paved_area", "green"]);
function markLoose(parts, at, polys) {
  if (ORTHO_P.off?.has("looseground") || !polys.some((p) => p.loose)) return;
  for (let k = parts.length - 1; k >= 0; k--) {
    const x = parts[k];
    if (!PERMEABLE_TYPES.includes(x.type) && x.type !== "green") continue;
    const runs = looseRuns(x, at, polys);
    if (!runs.some((r) => r.kind)) continue;
    if (!DIVIDED.has(x.type)) {
      const of = (kind) => runs.reduce((a, r) => a + (r.kind === kind ? r.e - r.s : 0), 0);
      const most = runs.map((r) => r.kind).find((kind) => kind && of(kind) > (x.e - x.s) / 2);
      if (most) x.permeable = most;
      continue;
    }
    const paved = x.type === "paved_area" || x.type === "green" || runs.length > 1;
    parts.splice(k, 1, ...runs.map((r, i) => {
      const y = { ...x, s: r.s, e: r.e };
      if (r.kind) Object.assign(y, { permeable: r.kind, ...(paved && { type: "paved_area" }) });
      // (An item stands at a fraction of its part.)
      if (x.items) y.items = x.items.map((it) => ({ ...it, t: x.s + it.f * (x.e - x.s) })).filter(({ t }) => (i === 0 || t >= r.s) && (i === runs.length - 1 || t < r.e))
        .map(({ t, ...it }) => ({ ...it, f: (t - r.s) / (r.e - r.s) }));
      return y;
    }));
  }
}

// Phase 9: marks the parts: permeable paving, an apron instead of a sidewalk, an estimate where the map is open, a passport.
export function markSurfaces(ctx) {
  const { withItems, edges, osm, frame, cross, at, runs, polys } = ctx;
  // Permeable paving from OSM (Bára 12. 11. 2026, rainwater 5.1.2): grass pavers (surface=grass_paver) of an area the
  // part's middle lies on (parking: about 300 in Czechia), or of a way crossing the part (service roads, footways,
  // paths: about 900). The only rainwater object the data show along streets.
  // Unpaved surfaces of the same (fine gravel, compacted earth…) are "unpaved".
  const named = !ORTHO_P.off?.has("looseground");
  const kindOf = (t) => (PAVERS.has(t?.surface) ? true : (named && LOOSE_SURFACE[t?.surface]) || (UNPAVED.has(t?.surface) ? "unpaved" : null));
  const surfAreas = (osm.elements || []).filter((el) => el.type === "area" && kindOf(el.tags) && el.geometry)
    .map((el) => ({ kind: kindOf(el.tags), rings: [el.geometry, ...(el.holes || [])].map((r) => r.map((g) => frame.toXY(g.lon, g.lat))) }));
  const surfWays = cross.filter((c) => kindOf(c.way.tags)).map((c) => ({ kind: kindOf(c.way.tags), t: c.t }));
  for (const x of withItems) {
    if (!PERMEABLE_TYPES.includes(x.type)) continue;
    const [px, py] = at((x.s + x.e) / 2);
    const hit = surfWays.find((w) => w.t > x.s && w.t < x.e) || surfAreas.find((a) => inside(a.rings, px, py));
    if (hit) x.permeable = hit.kind;
  }
  markLoose(withItems, at, polys);
  // A strip of paving under APRON along a building's wall (an apron, "okapový chodník") with green past it is no
  // sidewalk but a paved area (the rest of a sidewalk beside cars parked on it stays one): it is not walked along (Bára, Vysoké Mýto, Komenského: 0.70 m was warned as a
  // sidewalk below the minimum). withItems runs from the right end (edges.right) to the left one.
  for (const [k, side, step] of [[0, "right", 1], [withItems.length - 1, "left", -1]]) {
    const x = withItems[k], beyond = withItems[k + step];
    if (edges[side] === "building" && x?.type === "sidewalk" && x.e - x.s < APRON && APRON_BEYOND.has(beyond?.type)) x.type = "paved_area";
  }
  // The map's private plot of a house (a Dutch erf) at the end of the profile: a wide one is a small house's front garden, a narrow
  // one the paved strip at the facade, one at a block of flats the estate's green or paving (visitors' corrections of 15. 12. 2026, Vermeerstraat; ending the street at every erf was
  // measured worse, docs/decisions.md nlerf). ?off=plotgarden: paving.
  if (!ORTHO_P.off?.has("plotgarden")) for (const [x, side] of [[withItems[0], "right"], [withItems.at(-1), "left"]]) {
    if (edges[side] !== "building" || x?.type !== "paved_area" || x.e - x.s < PLOT_GARDEN || !(edges[`${side}Info`]?.footprint <= PLOT_HOUSE)) continue;
    const [px, py] = at((x.s + x.e) / 2);
    if (polys.some((p) => p.plot && inside(p.rings, px, py))) x.type = "front_garden";
  }
  // A part lying mostly on an area the technical map leaves open (completed along OSM), or on parking
  // stalls of a paid zone (Plzeň), is an estimate.
  const guessed = runs.filter((r) => r.guess);
  if (guessed.length) {
    for (const x of withItems) {
      const over = guessed.reduce((a, r) => a + Math.max(0, Math.min(r.e, x.e) - Math.max(r.s, x.s)), 0);
      if ((x.source === "dtm" || x.source === "parking_data") && over > (x.e - x.s) / 2) x.source = "estimate";
    }
  }
  // A part measured on a town's passport says so (Bára 16. 11. 2026), not "from the technical map".
  const passports = polys.filter((p) => p.passport);
  if (passports.length) for (const x of withItems) {
    if (x.source !== "dtm") continue;
    const [px, py] = at((x.s + x.e) / 2);
    if (passports.some((p) => inside(p.rings, px, py))) x.source = "passport";
  }
}

// Phase 10: the profile as the callers get it (segments in screen order).
export function profileOf(ctx) {
  const { withItems, edges, runs, axisT, roads, kept, forks, kerbNotes } = ctx;
  return {
    segments: aisleOrient((ORTHO_P.off?.has("slivers") ? withItems : mergeSlivers(withItems)).reverse().map(toSegment)),
    edges: { ...edges },
    runs,
    axisT,
    roads,
    extent: [kept[0].s, kept.at(-1).e], // offsets of the right and left profile ends along the cut
    // A roadway this wide along the cut usually means the cut crosses a junction.
    junction: forks || kept.some((r) => (r.code === 701 || r.code === 700) && r.e - r.s > 25),
    ...(kerbNotes.length ? { notice: kerbNotes.join(" ") } : {}),
    ...(ctx.bikeMissed?.length ? { bikeMissed: ctx.bikeMissed } : {}), // cycle lanes OSM has that found no room (bike-room.js)
  };
}
