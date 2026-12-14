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
// A paved strip narrower than this between the edge and the house's face stays the street's: a forecourt or the paving at a
// facade on the house's parcel, not a garden (the orthophoto judge, 14. 12. 2026: Dutch strips of 0.9–2.25 m at facades cut
// off as gardens, 11 of 14 worse; Nice, Rue Parmentier: cars park on it). Vilová's front yard of about 4 m is still cut.
const FRONT_PAVED = 3; // m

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
  const other = (t) => {
    const p = at(t);
    return p && !isStreet(p) && (isGarden(p) || !isGreen(runAt(t)?.code)) ? p : null;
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
  // ?off=parcelstrip: as before.
  if (!off("parcelstrip") && step * (to - t) < FRONT_PAVED && isBuilding(runAt(to + step * 0.5)?.code)
    && runs.every((r) => (step > 0 ? r.e <= t || r.s >= to : r.s >= t || r.e <= to) || !isGreen(r.code))) return null;
  if (runs.some((r) => isWater(r.code) && (step > 0 ? r.s < t + WATER_NEAR && r.e > t : r.e > t - WATER_NEAR && r.s < t))) return null;
  return { t, edge: isGarden(beyond) ? "garden" : isGreen(next) ? "green" : "open" };
}
