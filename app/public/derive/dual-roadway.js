// A roadway surface that holds two one-way carriageways of a dual road (OSM draws them as two one-way ways, the map as one
// surface): the lanes of each carriageway sit around its own axis and what lies between them is the central reserve, with the
// crash barrier on a fast road (Bratislava, Panónska cesta: six lanes of 4 m side by side came out with no median).
// Decided 2. 12. 2026 (Fable's check). ?off=dualroad: all the lanes side by side as before.

const DUAL_LANE = 3.5; // the lane of a dual carriageway (m): the normal of a main road, narrower than the cap
const DUAL_GAP = 1.0; // the narrowest central reserve drawn (m)

// { right, mid, left }: the parts of the roadway [s, e] (right: the shoulder at low t, left: at high t), or null where the
// roadway is not two one-way carriageways of opposite directions with room for a reserve between them. shoulderMin: the
// narrowest shoulder drawn; a strip under it is taken by the lanes.
// A crash barrier only on a fast road (Bára 2. 12. 2026: not every reserve has one; in towns it is mostly a kerbed island or
// green): a motorway or a trunk road, or a speed limit of FAST_KMH and more. ?off=dualbarrier: on every reserve, as on 2. 12.
const FAST_KMH = 70;
const fastRoad = (tags = {}) => /^(motorway|trunk)(_link)?$/.test(tags.highway || "") || parseInt(tags.maxspeed, 10) >= FAST_KMH;
export function dualCarriageways({ s, e, axes, dirAt, cap, shoulderMin, tags = {}, allBarriers = false }) {
  const ways = [...new Map((axes || []).map((a) => [a.id, a])).values()].sort((a, b) => a.t - b.t);
  if (ways.length !== 2 || !ways.every((a) => a.oneway) || dirAt(ways[0].t) === dirAt(ways[1].t)) return null;
  const lw = Math.min(cap, DUAL_LANE);
  const [lo, hi] = ways;
  const widthLo = lo.lanes * lw, widthHi = hi.lanes * lw;
  const loS = Math.max(s, lo.t - widthLo / 2), hiE = Math.min(e, hi.t + widthHi / 2);
  const loE = loS + widthLo, hiS = hiE - widthHi;
  if (hiS - loE < DUAL_GAP) return null;
  const shoulderLo = loS - s >= shoulderMin, shoulderHi = e - hiE >= shoulderMin;
  const laneRun = (a, b, n) => Array.from({ length: n }, (_, k) => ({ type: "lane", s: a + (k * (b - a)) / n, e: a + ((k + 1) * (b - a)) / n, dir: dirAt(a + ((k + 0.5) * (b - a)) / n) }));
  return {
    right: shoulderLo ? [{ type: "shoulder", s, e: loS, source: "estimate" }] : [],
    left: shoulderHi ? [{ type: "shoulder", s: hiE, e, source: "estimate" }] : [],
    mid: [...laneRun(shoulderLo ? loS : s, loE, lo.lanes), { type: "median", s: loE, e: hiS, source: "estimate", ...(allBarriers || fastRoad(tags) ? { items: [{ kind: "crash_barrier", f: 0.5, estimated: true }] } : {}) }, ...laneRun(hiS, shoulderHi ? hiE : e, hi.lanes)],
  };
}
