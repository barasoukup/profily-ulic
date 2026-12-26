// The lane at a kerb that came out too narrow for a lane, where OSM counts the lanes of the roadway.
import { LANE_MIN } from "./lines.js";
import { P } from "./settings.js";

const KERB_LANE = 1.7; // m: a strip at the kerb narrower than this is no lane the kerb cut short
const ALIKE = 0.4; // m: strips at both kerbs this alike say the lines found lie elsewhere than the lanes' edges

/**
 * The lines left one lane fewer than OSM counts and at a kerb a "shoulder" almost a lane wide: that is the missing lane, its
 * outer part beyond a kerb read half a metre too near (the street database's recorded cuts, 26. 12. 2026: 99 of 772 roadways
 * whose lanes OSM counts lost just one, the strip mostly 1.9–2.5 m; Fiskebækvej in Værløse, 2.2 | 3.6 | 4.1 | 2.8 for four).
 * On the orthophoto it is a narrow turning lane with its arrows
 * (6 of 6 looked at), so it keeps its width, LANE_MIN at least (the wider lanes give the rest). Of strips at both kerbs the
 * wider is the lane (Humlebakken in Aalborg: the other a cycle lane); two alike: the rules' lanes stay.
 * A strip with a cycleway of OSM in it is the cycleway's (Schönhauser Allee in Berlin). ?off=kerblane: as before.
 * @param {{ seg: object }[]} parts the rules' parts of the roadway, @param {object[]} segs the measured ones (changed in place),
 *   both from the low kerb up
 * @param {{ s: number, e: number }} c the carriageway
 * @param {{ t: number, lanes?: number, bike?: boolean }[]} axes derive/crossings.js countedAxes
 * @returns {boolean} whether the rules' lanes stay
 */
export function lostKerbLane(parts, segs, c, axes) {
  if (P.off?.has("kerblane")) return false;
  const inside = axes.filter((a) => a.t > c.s && a.t < c.e), own = inside.filter((a) => !a.bike), ruled = parts.filter((p) => p.seg.type === "lane").map((p) => p.seg);
  const lanes = segs.filter((x) => x.type === "lane");
  if (!own.length || own.some((a) => !a.lanes) || !lanes.length || lanes.length !== ruled.length - 1) return false;
  const strip = (x) => (x.type === "shoulder" && !x.hatched ? x.width : 0), low = strip(segs[0]), high = strip(segs.at(-1));
  const wide = Math.max(low, high), room = lanes.reduce((sum, x) => sum + x.width, wide);
  if (wide < KERB_LANE || room < ruled.length * LANE_MIN) return false;
  if (inside.some((a) => a.bike && (low > high ? a.t < c.s + low : a.t > c.e - high))) return false;
  if (wide - Math.min(low, high) < ALIKE) return true;
  const kerb = low > high ? segs[0] : segs.at(-1);
  const spare = lanes.map((x) => Math.max(0, x.width - LANE_MIN)), all = spare.reduce((a, b) => a + b, 0);
  const take = Math.min(all, Math.max(0, LANE_MIN - wide));
  lanes.forEach((x, i) => { if (all) x.width = +(x.width - (take * spare[i]) / all).toFixed(2); });
  const { source } = kerb;
  kerb.width = +(room - lanes.reduce((sum, x) => sum + x.width, 0)).toFixed(2);
  // Each lane is again the rules' one in its place: its direction, its turn arrows.
  segs.filter((x) => x === kerb || x.type === "lane").forEach((x, i) => { const { width } = x; Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, ruled[i], { type: "lane", width, source }); });
  return false;
}
