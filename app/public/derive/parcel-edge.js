// The end of a street at the edge of its parcel (Bára 13. 12. 2026, Vilová in Prague: the technical map draws the
// paving in front of a villa, behind its hedge, as "zpevněné plochy kolem zástavby" up to the house, and the profile took
// the front yard in; a user cut it back to the sidewalk). The cadastre tells which land is the street's where no fence
// is mapped: Vilová's parcel (943, ostatní komunikace) ends at the sidewalk, the front yard is a parcel of its own
// (1106/2, jiná plocha, the stem of the house's 1106/1). Beyond the street's own surfaces the cut ends where it leaves the
// street's parcels for another one. The source of the parcels is the state's (countries/<ISO>.js streetParcels), each
// parcel marked as the street's land or not, and as a garden's or a house's plot. A cadastre without uses (Slovakia)
// marks none: there a parcel is the street's where the street's own surfaces lie on it (Bára 13. 12. 2026: a sidewalk
// has a parcel of its own as often as not; the roadway's parcel alone cut the sidewalks off).
// ?off=parcelend: as before.
import { bboxOf, inside } from "./geometry.js";
import { isBuilding } from "../types.js";
import { offOf } from "../flags.js";

const off = offOf("PROFILY_OPTS");

// A stream or a pond along the street stays in the profile (the measurement of 13. 12. 2026: Prague's brooks beside the
// street have parcels of their own, V Šáreckém údolí behind a wall): water within WATER_NEAR beyond the edge ends nothing.
const WATER_NEAR = 3; // m
const isWater = (code) => code >= 500 && code < 600;
const isGreen = (code) => code === 100 || code === 200 || (code >= 300 && code < 500);
// Parcel lines and the technical map's areas disagree by a few decimetres: a parcel edge this close to the end of a
// run of the map is that run's end, so the profile does not end in a sliver.
const SNAP = 1; // m
// Less land of another parcel than this inside the cut is a misfit of the two maps, not a yard.
const OTHER_MIN = 1.5; // m
const STEP = 0.25; // m
// The street's own surfaces from the roadway out (roadways, sidewalks, cycle tracks, parking): the profile keeps them
// whole, even where a sidewalk lies on a house's parcel. Not green: a front garden is drawn as green by the estimate and
// by maps without gardens (Hamburg, Klein Flottbeker Weg: 9.4 m of lawn before the villas); a verge on the street's
// parcel stays anyway.
const STREET_CODES = new Set([700, 701, 702, 703, 704, 705, 9704, 9705, 9706, 9707, 9708]);
// A parcel without a use is the street's with this much of the street's own surfaces on it across the cut, or with them
// on most of it: the edge of a sidewalk a few decimetres over a yard's parcel is the two maps' misfit.
const SURFACE_MIN = 1; // m
const VERGE = 4; // m
// A house's plot: this much of a building on the parcel across the cut.
const HOUSE_MIN = 2; // m

/**
 * Parcels with their rings in lon/lat (features of { attributes: { street, garden }, geometry: { rings } }; street null where
 * the cadastre does not say) in the cut's frame.
 * @param {{ features: Array<object> }} json
 * @param {{ toXY: function }} frame
 * @returns {Array<{ rings: number[][][], bbox: number[], street: boolean|null, garden: boolean }>}
 */
export function streetParcels(json, frame) {
  return (json?.features || []).filter((f) => f.geometry?.rings?.length).map((f) => {
    const rings = f.geometry.rings.map((r) => r.map(([lon, lat]) => frame.toXY(lon, lat)));
    return { rings, bbox: bboxOf(rings.flat()), street: f.attributes?.street ?? null, garden: !!f.attributes?.garden };
  });
}

const parcelAt = (parcels, x, y) => parcels.find((p) => x >= p.bbox[0] && x <= p.bbox[2] && y >= p.bbox[1] && y <= p.bbox[3] && inside(p.rings, x, y));

// A parcel this long along the street at most is a plot (a front garden), a longer one a verge's land.
const PLOT_ALONG = 40; // m
function alongOf(p, center, along) {
  let lo = Infinity, hi = -Infinity;
  for (const [x, y] of p.rings[0]) { const u = (x - center[0]) * along[0] + (y - center[1]) * along[1]; if (u < lo) lo = u; if (u > hi) hi = u; }
  return hi - lo;
}

// A family or a row house: OSM buildings touching each other make one house (Slovak blocks of flats are mapped an
// entrance a building, 250 m² each), at most SMALL_HOUSE m² of them together, none of them flats or over SMALL_LEVELS
// floors (a row of terraced houses stays under it, a block of flats does not).
const SMALL_HOUSE = 1200; // m²
const SMALL_LEVELS = 3;
const HOUSE_NEAR = 3; // m from the parcel
const TOUCH = 0.5; // m
const NO_HOUSE = new Set(["roof", "no", "ruins", "collapsed", "proposed", "construction", "carport", "canopy", "garage", "garages", "shed"]);
const FLATS = new Set(["apartments", "dormitory", "hotel", "commercial", "office", "retail", "industrial", "school", "hospital", "public"]);
const areaOf = (r) => Math.abs(r.reduce((a, q, i) => { const o = r[i ? i - 1 : r.length - 1]; return a + (o[0] * q[1] - q[0] * o[1]); }, 0)) / 2;
function smallHouses(ctx) {
  if (!ctx.osm?.elements || !ctx.frame) return [];
  if (ctx.smallHouses) return ctx.smallHouses;
  const bs = [];
  for (const el of ctx.osm.elements) {
    if (el.type !== "area" || !el.tags?.building || NO_HOUSE.has(el.tags.building) || el.tags["building:part"] || !el.geometry?.length) continue;
    const ring = el.geometry.map((g) => ctx.frame.toXY(g.lon, g.lat)), a = areaOf(ring);
    if (a < 20) continue;
    const flats = FLATS.has(el.tags.building) || parseInt(el.tags["building:levels"], 10) > SMALL_LEVELS;
    bs.push({ ring, bbox: bboxOf(ring), a, flats, g: bs.length });
  }
  // Groups of touching buildings (union-find).
  const root = (i) => (bs[i].g === i ? i : (bs[i].g = root(bs[i].g)));
  const near = (p, q) => p.bbox[0] <= q.bbox[2] + TOUCH && q.bbox[0] <= p.bbox[2] + TOUCH && p.bbox[1] <= q.bbox[3] + TOUCH && q.bbox[1] <= p.bbox[3] + TOUCH
    && p.ring.some((v) => q.ring.some((b, k) => k && segDist(v, q.ring[k - 1], b) <= TOUCH));
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (root(i) !== root(j) && near(bs[i], bs[j])) bs[root(j)].g = root(i);
  const size = new Map(), flats = new Set();
  for (let i = 0; i < bs.length; i++) { const r = root(i); size.set(r, (size.get(r) || 0) + bs[i].a); if (bs[i].flats) flats.add(r); }
  return (ctx.smallHouses = bs.filter((b, i) => size.get(root(i)) <= SMALL_HOUSE && !flats.has(root(i))));
}
const segDist = ([px, py], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - u * dx, py - ay - u * dy); };
function byParcel(h, p) {
  const [x0, y0, x1, y1] = p.bbox;
  if (h.bbox[2] < x0 - HOUSE_NEAR || h.bbox[0] > x1 + HOUSE_NEAR || h.bbox[3] < y0 - HOUSE_NEAR || h.bbox[1] > y1 + HOUSE_NEAR) return false;
  const r = p.rings[0], near = (vs, ring) => vs.some((q) => ring.some((b, i) => i && segDist(q, ring[i - 1], b) <= HOUSE_NEAR));
  return h.ring.some((q) => inside(p.rings, q[0], q[1])) || near(h.ring, r) || near(r, h.ring);
}

// The roadway with no parcel under it: at least ROAD_GAP of it across the cut, nine tenths of it off every parcel.
const ROAD_GAP = 3; // m
const isRoadway = (code) => code === 700 || code === 701;
function roadwayUnparcelled(runs, at) {
  let n = 0, free = 0;
  for (const r of runs) {
    if (!isRoadway(r.code)) continue;
    for (let t = r.s + STEP / 2; t < r.e; t += STEP) { n++; if (!at(t)) free++; }
  }
  return n * STEP >= ROAD_GAP && free >= 0.9 * n;
}

/**
 * Where the profile ends at the edge of the street's parcels on one side, or null where it goes on.
 * @param {object} ctx the cut (center, normal, runs, parcels)
 * @param {{ from: number, to: number, step: number }} side from the outer edge of the roadway to the edge of the
 *   profile (the building's face less its margin), step +1 to the left, -1 to the right
 * @returns {{ t: number, edge: string }|null}
 */
export function parcelEnd(ctx, { from, to, step }) {
  const { center, normal, runs, parcels } = ctx;
  if (!parcels?.length || step * (to - from) <= 0) return null;
  const runAt = (t) => runs.find((r) => r.s <= t && r.e >= t);
  // The street's own surfaces stay whole, and so does what lies between them and the roadway (a row of trees or a verge
  // before the sidewalk, on a parcel of its own: Košice, Jelšová and Bardejovská, the measurement of 13. 12. 2026).
  let keep = from;
  // A verge at the roadway's edge is the street's too, wherever its parcel (Košice, Jelšová: a row of trees by the lane).
  const verge = runAt(from + step * 0.05);
  if (verge && isGreen(verge.code) && verge.e - verge.s <= VERGE) keep = step > 0 ? verge.e : verge.s;
  for (const r of runs) {
    if (!STREET_CODES.has(r.code)) continue;
    const far = step > 0 ? r.e : r.s;
    if (step * (far - keep) > 0 && step * (to - (step > 0 ? r.s : r.e)) > 0) keep = step > 0 ? Math.min(far, to) : Math.max(far, to);
  }
  // Without uses, the street's parcels are those under its own surfaces.
  const at = (t) => parcelAt(parcels, center[0] + normal[0] * t, center[1] + normal[1] * t);
  const surface = new Map();
  if (parcels.some((p) => p.street === null) && runs.length) {
    for (let t = Math.min(...runs.map((r) => r.s)); t <= Math.max(...runs.map((r) => r.e)); t += STEP) {
      const p = at(t);
      if (p?.street !== null || !p) continue;
      const n = surface.get(p) || [0, 0, 0];
      n[0] += STEP;
      if (STREET_CODES.has(runAt(t)?.code)) n[1] += STEP;
      if (isBuilding(runAt(t)?.code)) n[2] += STEP;
      surface.set(p, n);
    }
  }
  const isStreet = (p) => p.street ?? ((n) => !!n && (n[1] >= SURFACE_MIN || n[1] > n[0] / 2))(surface.get(p));
  // Without uses, a parcel with a house on it across the cut is the house's plot, a garden (?off=parcelhouse: not).
  const isGarden = (p) => p.garden || (p.street === null && !off("parcelhouse") && (surface.get(p)?.[2] || 0) >= HOUSE_MIN);
  // Land of another parcel; none where the cadastre has no parcel (a gap is no evidence).
  // Green on it ends the street only where the parcel is a garden or a house's plot: a lawn or a row of trees beyond
  // the sidewalk on the town's or the railway's land is the street's verge (the measurement of 13. 12. 2026: Prague,
  // Podbabská by the railway; Bratislava, Ondreja Štefanka, a lawn parked on; Košice, Jelšová).
  // Where the cadastre leaves the public domain out, the roadway lies on no parcel (France's domaine public non cadastré,
  // Spain's Catastro, New York's tax lots): a parcel beyond the street's own surfaces is then someone's land, and green on
  // it a front garden, not a verge (Bára 15. 12. 2026, Montreuil, Avenue de la République: 6 m of the houses' gardens
  // drawn as the street's green). Read on the cut itself, in every state; ?off=parcelgreen: as before.
  const privateGreen = !off("parcelgreen") && roadwayUnparcelled(runs, at);
  // A plot, not a verge: green on another parcel that is short along the street is a piece of a house's land (a front
  // garden between its neighbours' plots); the town's or the railway's verge runs along the street for far longer
  // (Bára 15. 12. 2026: in every state, with a cadastre's uses or without; ?off=parcelplot: as before).
  // And a house's: a small house (a family or a row house) on the parcel or by it. Green between a block of flats and the
  // street is the estate's (the measurement of 15. 12. 2026: Jahodová, Užhorodská, Moyzesova), a strip by the railway
  // has no house (Podbabská).
  const along = [normal[1], -normal[0]];
  const houses = smallHouses(ctx);
  const plot = (p) => !off("parcelplot") && alongOf(p, center, along) <= PLOT_ALONG && houses.some((h) => byParcel(h, p));
  const other = (t) => {
    const p = at(t);
    return p && !isStreet(p) && (isGarden(p) || privateGreen || plot(p) || !isGreen(runAt(t)?.code)) ? p : null;
  };
  let start = null, beyond = null;
  for (let t = keep; step * (to - t) > 0; t += step * STEP) {
    const p = other(t);
    if (!p) { start = null; continue; }
    if (start === null) { start = t; beyond = p; }
    if (Math.abs(t - start) + STEP >= OTHER_MIN) break;
  }
  if (start === null || step * (to - start) < OTHER_MIN) return null;
  // The parcel's edge on the nearest end of a run of the map within SNAP.
  const ends = runs.flatMap((r) => [r.s, r.e]).filter((v) => Math.abs(v - start) <= SNAP);
  let t = ends.length ? ends.reduce((a, b) => (Math.abs(b - start) < Math.abs(a - start) ? b : a)) : start;
  if (step * (keep - t) > 0) t = keep;
  if (step * (to - t) < OTHER_MIN) return null;
  const next = runAt(t + step * 0.05)?.code;
  if (runs.some((r) => isWater(r.code) && (step > 0 ? r.s < t + WATER_NEAR && r.e > t : r.e > t - WATER_NEAR && r.s < t))) return null;
  return { t, edge: isGarden(beyond) || ((privateGreen || plot(beyond)) && isGreen(next)) ? "garden" : isGreen(next) ? "green" : "open" };
}
