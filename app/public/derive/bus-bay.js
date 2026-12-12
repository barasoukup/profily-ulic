// A bus bay (a stop's lay-by) at a kerb of the roadway (a user's report of 6. 12. 2026, Hodžova in Trenčín: two lanes of 3 m and
// a bay of 2.7 m came out as two lanes of 4.1 m). OSM tags it on the street, bus_bay=both|left|right (the sides of the way's
// direction). The bay is drawn as a bus lane at the kerb: a shoulder the rules left there, else what the kerbside lane has
// over LANE_KEEP, then what the lanes beside it have over it (not lanes measured on the orthophoto: their lines stay), up to
// BAY_WANT; under BAY_MIN there is no room for a bay (the kerbs were estimated without it) and nothing changes.
// The bay read on the orthophoto is in ortho/lanes.js (splitBusBays). ?off=busbay: neither.
import { P as ORTHO_P } from "../ortho/settings.js";

export const BAY_MIN = 1.5, BAY_MAX = 3.6;
const BAY_WANT = 2.5, LANE_KEEP = 3.0;
const ROADWAY = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed", "tram_lane", "access_road", "parking", "shoulder", "cycle_lane", "advisory_cycle_lane"]);
const round = (x) => Math.round(x * 100) / 100;

// The profile's sides (L: the first parts, R: the last) OSM tags a bay on. along: the profile looks along the way's geometry
// (the way's left is the profile's left).
export function baySides(tags = {}, along = true) {
  const v = tags.bus_bay, left = v === "both" || v === "left", right = v === "both" || v === "right";
  return along ? { L: left, R: right } : { L: right, R: left };
}

// segments: the profile's parts in screen order, changed in place. Returns the number of bays made.
export function busBaysByTag(segments, tags = {}, along = true) {
  if (ORTHO_P.off?.has("busbay")) return 0;
  const sides = baySides(tags, along);
  let n = 0;
  // The right side first, so the left side's indices stay as found.
  for (const [side, step] of [["R", 1], ["L", -1]]) {
    if (!sides[side]) continue;
    const edge = step > 0 ? segments.findLastIndex((s) => ROADWAY.has(s.type)) : segments.findIndex((s) => ROADWAY.has(s.type));
    const outer = segments[edge];
    if (!outer) continue;
    if (outer.type === "shoulder" && outer.source !== "orthophoto" && outer.width >= BAY_MIN && outer.width <= BAY_MAX) {
      const lane = segments[edge - step];
      Object.assign(outer, { type: "bus", bay: true, source: "osm", ...(lane?.dir && { dir: lane.dir }) });
      n++; continue;
    }
    if (outer.type !== "lane") continue;
    // What the kerbside lane gives, then the lanes beside it.
    const give = [[outer, Math.max(0, outer.width - LANE_KEEP)]];
    for (let q = edge - step; segments[q]?.type === "lane" && segments[q].source !== "orthophoto"; q -= step) give.push([segments[q], Math.max(0, segments[q].width - LANE_KEEP)]);
    let bay = 0;
    const taken = [];
    for (const [seg, room] of give) {
      const want = BAY_WANT - bay;
      if (want <= 0) break;
      const t = round(Math.min(room, want));
      if (t > 0) { taken.push([seg, t]); bay = round(bay + t); }
    }
    if (bay < BAY_MIN) continue;
    for (const [seg, t] of taken) seg.width = round(seg.width - t);
    segments.splice(step > 0 ? edge + 1 : edge, 0, { type: "bus", bay: true, width: bay, source: "osm", ...(outer.dir && { dir: outer.dir }) });
    n++;
  }
  return n;
}

// The bus stops of OSM by the cut (points highway=bus_stop within reach m along the street): where each lies across the cut
// (t of the profile's runs) and how far along the street (d), for the bay read on the orthophoto. A stop beyond STOP_NEAR is
// a far one: its bay or stop lane may reach the cut (Bubenečská in Prague: a stop lane with its zigzag over 50 m, the stop's
// point 16 m from the cut; the street database, 12. 12. 2026), taken only where the orthophoto agrees (ortho/lanes.js
// splitBusBays). ?off=stopfar: only the near ones.
export const STOP_NEAR = 15;
const STOP_FAR = 50;
export function busStopsAcross(osm, frame, dir, reach = ORTHO_P.off?.has("stopfar") ? STOP_NEAR : STOP_FAR) {
  const out = [];
  for (const el of osm?.elements || []) {
    if (el.type !== "node" || el.tags?.highway !== "bus_stop") continue;
    const [x, y] = frame.toXY(el.geometry[0].lon, el.geometry[0].lat);
    const d = Math.abs(x * dir[0] + y * dir[1]);
    if (d <= reach) out.push({ t: -x * dir[1] + y * dir[0], d });
  }
  return out;
}
