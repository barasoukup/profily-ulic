// Parking by the vote of the cuts along the street's section (Bára 15. 12. 2026: the typical cut's cuts decide the
// estimated parking at the cut, the profile changed once they are in). Only a guess changes: parking of the rules or of
// the orthophoto's model, or none at a kerb where most cuts along have it. Parking a map or a city's data give at the
// cut stays, even alone on its side of the street (Bubenečská: the one bay on the east side); where any cut of the
// section has such parking, the data tell the street and nothing is voted. Pure.
import { ROADWAY } from "./part-types.js";

const GUESSED = new Set(["estimate", "orthophoto"]);
// Parking of a map or a city's data: it tells the street, not the vote (OSM's tags tell their way only: a vote).
const DATA = new Set(["dtm", "passport", "parking_data", "data"]);
const VOTERS_MIN = 3; // cuts along that vote at least
const SHARE = 1 / 2; // more than this share of them for a change
const LANE_LEFT = 2.75; // a lane keeps this beside new parking (m; ai-kerbs.js PARK.laneLeft)
const LANE_CAP = 4; // a lane is at most this wide; beyond it a shoulder (m; CLAUDE.md)
const SHOULDER_MIN = 1; // a shoulder is drawn from this width (m)
const PARK_MIN = 2, PARK_MAX = 2.5; // parallel parking added (m)
const MOTOR = new Set(["lane", "sharrow_lane", "bus", "bus_bike"]);

// The parking at a side of a cut ("left": the start of its parts, A): its part, or null; side parts from the kerb in.
function atSide(segs, side) {
  const order = side === "left" ? segs : [...segs].reverse();
  for (const s of order) {
    if (s.type === "parking") return s;
    if (MOTOR.has(s.type) || TRAMS.has(s.type)) return null;
  }
  return null;
}
const TRAMS = new Set(["tram_mixed", "tram_lane", "tramway"]);
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };
const r2 = (x) => Math.round(x * 100) / 100;

/**
 * What the cuts along say of the parking at each side of the cut.
 * @param {{segments: object[], bearing: number}[]} cuts the point's cut first, then the cuts along that vote (kept by
 *   typicalCut, near the point: typical-core.js PARK_NEAR).
 * @returns {{left?: {add?: number, drop?: true, n: number, of: number}, right?: object}} per side: parking to add (its
 *   width) or to drop, with n of the cuts along for it; empty where nothing changes.
 */
export function parkingVote(cuts) {
  const [here, ...along] = cuts;
  if (!here?.segments?.length || along.length < VOTERS_MIN) return {};
  // Parking of a map or of data anywhere in the section: the data tell, not the vote.
  if (cuts.some((c) => c.segments.some((s) => s.type === "parking" && DATA.has(s.source)))) return {};
  const out = {};
  for (const side of ["left", "right"]) {
    const mine = atSide(here.segments, side);
    if (mine && !GUESSED.has(mine.source)) continue;
    // A cut along turned the other way (its bearing more than 90° off) has its sides swapped.
    const theirs = along.map((c) => {
      const turned = Math.abs((((c.bearing - here.bearing) % 360) + 540) % 360 - 180) > 90;
      return atSide(c.segments, turned ? (side === "left" ? "right" : "left") : side);
    });
    const yes = theirs.filter(Boolean);
    if (!mine && yes.length > SHARE * along.length) out[side] = { add: Math.min(PARK_MAX, Math.max(PARK_MIN, median(yes.map((s) => +s.width)))), n: yes.length, of: along.length };
    if (mine && along.length - yes.length > SHARE * along.length) out[side] = { drop: true, n: along.length - yes.length, of: along.length };
  }
  return out;
}

/**
 * The parts with the vote's parking: added at the kerb from a shoulder there and the lane beside (which keeps LANE_LEFT),
 * dropped into the lane beside (up to LANE_CAP, the rest a shoulder). Unchanged where the roadway has no room.
 * @param {object[]} segs
 * @param {ReturnType<typeof parkingVote>} vote
 * @returns {{segments: object[], changed: string[]}} changed: the sides changed.
 */
export function withParkingVote(segs, vote) {
  let out = segs.map((s) => ({ ...s }));
  const changed = [];
  for (const side of ["left", "right"]) {
    const v = vote[side];
    if (!v) continue;
    const order = side === "left" ? out : [...out].reverse();
    const kerb = order.findIndex((s) => ROADWAY.has(s.type));
    if (kerb < 0) continue;
    if (v.add) {
      const shoulder = order[kerb].type === "shoulder" ? order[kerb] : null;
      // The lanes of the roadway at that kerb (up to a part that is no roadway), each giving what it has beyond LANE_LEFT.
      const road = [];
      for (const s of order.slice(shoulder ? kerb + 1 : kerb)) { if (!ROADWAY.has(s.type) || s.type === "parking") break; road.push(s); }
      const lanes = road.filter((s) => MOTOR.has(s.type));
      if (!MOTOR.has(road[0]?.type)) continue; // a cycle lane or a track at the kerb: not under parked cars
      const spare = lanes.reduce((a, s) => a + Math.max(0, +s.width - LANE_LEFT), 0);
      const room = (shoulder ? +shoulder.width : 0) + spare;
      if (room < PARK_MIN) continue;
      const w = r2(Math.min(v.add, room));
      let need = w;
      if (shoulder) { const take = Math.min(need, +shoulder.width); shoulder.width = r2(+shoulder.width - take); need = r2(need - take); }
      // The rest from the lanes, each by its share of the spare.
      if (need > 0) for (const s of lanes) s.width = r2(+s.width - (need * Math.max(0, +s.width - LANE_LEFT)) / spare);
      const park = { type: "parking", width: w, orient: "parallel", source: "estimate", vote: `${v.n}/${v.of}` };
      // At the kerb: before what is left of the shoulder, else before the lane.
      const next = order.filter((s) => !(s === shoulder && s.width < 0.05));
      next.splice(next.findIndex((s) => ROADWAY.has(s.type)), 0, park);
      out = side === "left" ? next : next.reverse();
      changed.push(side);
    } else if (v.drop) {
      const i = order.findIndex((s) => s.type === "parking");
      const lane = order.slice(i + 1).find((s) => MOTOR.has(s.type));
      if (i < 0 || !lane) continue;
      const w = +order[i].width, to = Math.min(w, Math.max(0, LANE_CAP - +lane.width)), rest = r2(w - to);
      lane.width = r2(+lane.width + to + (rest < SHOULDER_MIN ? rest : 0));
      const next = [...order];
      if (rest >= SHOULDER_MIN) next[i] = { type: "shoulder", width: rest, source: "estimate" };
      else next.splice(i, 1);
      out = side === "left" ? next : next.reverse();
      changed.push(side);
    }
  }
  return { segments: out, changed };
}
