// Lanes of a roadway that OSM draws as one-way ways side by side in one direction: a street and its slip road before they part
// (nábřeží Kapitána Jaroše in Prague, a lane each; Bára 31. 12. 2026).
import { P as ORTHO_P } from "../ortho/settings.js";

const LANE = 3.5; // m: a lane beside the hatching (dual-roadway.js DUAL_LANE)
const LANE_LEAST = 2.5, BIKE = 1.5, HATCH_LEAST = 1; // m

// The one-way ways of the roadway going in dir, by t; null unless every way of the roadway is one-way with its lanes counted.
function waysOf(axes, dir) {
  const ways = [...new Map((axes || []).map((a) => [a.id, a])).values()];
  if (!ways.length || !ways.every((a) => a.oneway && a.counted)) return null;
  return ways.filter((a) => (a.along ? "forward" : "backward") === dir).sort((a, b) => a.t - b.t);
}

// The cycle lane between two ways side by side: on the side of either that faces the other.
function bikeBetween(low, high, sideTags) {
  const a = sideTags(low.tags, low.geomAlong ? "left" : "right"), b = sideTags(high.tags, high.geomAlong ? "right" : "left");
  return a.bike ? { type: a.bike, of: "low" } : b.bike ? { type: b.bike, of: "high" } : null;
}

const row = (like, from, to, n) => Array.from({ length: n }, (_, k) => ({ ...like, s: from + (k * (to - from)) / n, e: from + ((k + 1) * (to - from)) / n }));

/**
 * The lanes of each direction (side by side, no track between) laid again by the ways: beside tracks no more lanes than the ways
 * count (?off=wayslanes: by width alone), and between two ways the cycle lane one of them has towards the other, what is over
 * hatched beside the lane of the cycle lane's own way (?off=slipbike: the cycle lane goes).
 * @param {object[]} mid the parts between the kerb strips
 * @param {object[]} axes the roadway's ways (profile-roadway.js roadwayAxes)
 * @param {boolean} rails tracks in the roadway
 * @param {(tags: object, side: string) => {bike: string|null}} sideTags lanes.js sideTags (given, not imported: no circle)
 */
export function layByWays(mid, axes, rails, sideTags) {
  let out = [...mid].sort((a, b) => a.s - b.s);
  for (const dir of ["forward", "backward"]) {
    const cars = out.filter((x) => x.type === "lane" && x.dir === dir), ways = waysOf(axes, dir);
    if (!cars.length || !ways?.length || cars.some((x, i) => i && x.s - cars[i - 1].e > 0.1)) continue;
    const s = cars[0].s, e = cars.at(-1).e, n = ways.reduce((k, a) => k + a.lanes, 0), at = out.indexOf(cars[0]);
    const put = (parts) => out.splice(at, cars.length, ...parts);
    const bike = ways.length === 2 && !ORTHO_P.off?.has("slipbike") ? bikeBetween(...ways, sideTags) : null;
    const w = Math.min(LANE, (e - s - BIKE) / n);
    if (bike && w >= LANE_LEAST) {
      const [low, high] = ways, over = e - s - BIKE - n * w, hatch = over >= HATCH_LEAST ? over : 0, lane = hatch ? w : (e - s - BIKE) / n;
      const a = s + low.lanes * lane, b = e - high.lanes * lane, c = bike.of === "low" ? a + hatch : a;
      const strip = { type: bike.type, s: c, e: c + BIKE, dir, source: "osm" };
      const rest = hatch ? [{ type: "shoulder", s: bike.of === "low" ? a : c + BIKE, e: bike.of === "low" ? c : b, source: "estimate" }] : [];
      put([...row(cars[0], s, a, low.lanes), ...(bike.of === "low" ? [...rest, strip] : [strip, ...rest]), ...row(cars[0], b, e, high.lanes)]);
    } else if (rails && cars.length > n && !ORTHO_P.off?.has("wayslanes")) put(row(cars[0], s, e, n));
  }
  return out;
}
