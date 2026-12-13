// The end of a street at the edge of its parcel (Bára 13. 12. 2026, Vilová in Prague: the technical map draws the
// paving in front of a villa, behind its hedge, as "zpevněné plochy kolem zástavby" up to the house, and the profile took
// the front yard in; a user cut it back to the sidewalk). The cadastre tells which land is the street's where no fence
// is mapped: Vilová's parcel (943, ostatní komunikace) ends at the sidewalk, the front yard is a parcel of its own
// (1106/2, jiná plocha, the stem of the house's 1106/1). Beyond the street's own surfaces the cut ends where it leaves the
// street's parcels for another one. The source of the parcels is the state's (countries/<ISO>.js streetParcels).
// ?off=parcelend: as before.
import { bboxOf, inside } from "./geometry.js";

// RÚIAN's uses (způsob využití) of the street's land: dálnice, silnice, ostatní komunikace, ostatní dopravní plocha, zeleň.
const STREET_USES = new Set([15, 16, 17, 18, 19]);
// Kinds (druh pozemku) and uses beyond the street drawn as a garden: zahrada, zastavěná plocha a nádvoří, společný dvůr;
// the rest by what the map has there (green, else open land): "jiná plocha" is a front yard in Vilová but a housing
// estate's car park in Karlovy Vary (Konečná, the measurement of 13. 12. 2026).
const GARDEN_KINDS = new Set([5, 13]), GARDEN_USES = new Set([12]);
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
// The street's own surfaces from the roadway out (roadways, sidewalks, cycle tracks, parking, a verge): the profile keeps
// them whole, even where a sidewalk lies on a house's parcel.
const STREET_CODES = new Set([700, 701, 702, 703, 704, 705, 401, 9704, 9705, 9706, 9707, 9708]);

/**
 * RÚIAN's parcels (an ArcGIS JSON response, rings in lon/lat) in the cut's frame: whether each is the street's land and
 * how the land beyond the street is drawn.
 * @param {object} json
 * @param {{ toXY: function }} frame
 * @returns {Array<{ rings: number[][][], bbox: number[], street: boolean, garden: boolean }>}
 */
export function streetParcels(json, frame) {
  return (json?.features || []).filter((f) => f.geometry?.rings?.length).map((f) => {
    const kind = Number(f.attributes?.druhpozemkukod), use = Number(f.attributes?.zpusobyvyuzitipozemku);
    const rings = f.geometry.rings.map((r) => r.map(([lon, lat]) => frame.toXY(lon, lat)));
    return { rings, bbox: bboxOf(rings.flat()), street: STREET_USES.has(use), garden: GARDEN_KINDS.has(kind) || GARDEN_USES.has(use) };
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
  // The street's own surfaces next to the roadway stay whole.
  let keep = from;
  for (let r = runAt(from + step * 0.05); r && STREET_CODES.has(r.code); r = runAt(keep + step * 0.05)) keep = step > 0 ? r.e : r.s;
  // Land of another parcel; none where the cadastre has no parcel (a gap is no evidence).
  const other = (t) => {
    const p = parcelAt(parcels, center[0] + normal[0] * t, center[1] + normal[1] * t);
    return p && !p.street ? p : null;
  };
  let start = null, beyond = null;
  for (let t = from; step * (to - t) > 0; t += step * STEP) {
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
  return { t, edge: beyond.garden ? "garden" : isGreen(next) ? "green" : "open" };
}
