// Driving lanes are squeezed last (user test of 2. 12. 2026, Christchurch: Victoria Street had a lane of 2.17 m beside a
// cycle lane of 2.33 m, Riccarton Road a cycle lane of 0.93 m beside a lane of 4.70 m, Colombo Street lanes of 2.2 m between
// estimated sidewalks of 7.55 and 5.8 m). splitRoadway lays the tagged parts so that every lane keeps MIN_LANE; the orthophoto's
// lines (ortho/lanes.js redraw) and the estimated kerbs then move boundaries without looking at that. Three small passes on the
// finished parts, each behind a switch of its own (flags.js): what the data tagged above its basic width gives way first
// (lanelast, deleted 2. 12. 2026: on the photos it widened no lane, only moved 0.3 m to the sidewalks), a cycle lane under its width takes from a lane that is wider than a lane needs (cyclebase), and an estimated
// kerb gives way where the tagged parts do not fit the roadway and the sidewalk beside it is wide (kerbout).
import { offOf } from "../flags.js";
import { round } from "./geometry.js";
import { KRAJNICE_MIN, MIN_LANE, bikeWidth } from "./lanes.js";

const off = offOf("PROFILY_OPTS");
const LANES = new Set(["lane", "sharrow_lane"]);
const BIKE = new Set(["cycle_lane", "advisory_cycle_lane"]);
const ROAD = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "cycle_lane", "advisory_cycle_lane", "parking", "shoulder"]);
// What the app drew from tags and estimates (a measured part, a user's own part is left alone).
const OWN_SOURCE = new Set([undefined, "osm", "estimate", "orthophoto"]);
const COMFORT_LANE = 3; // a lane wider than this has width to give a cycle lane (the standard lane, CLAUDE.md)
const SIDEWALK_KEEP = 3; // an estimated sidewalk keeps at least this when its kerb moves out (m)

// The parts of the road level that sit together around index i: [from, to] inclusive.
function roadRun(segments, i) {
  let a = i, b = i;
  while (a > 0 && ROAD.has(segments[a - 1].type)) a--;
  while (b < segments.length - 1 && ROAD.has(segments[b + 1].type)) b++;
  return [a, b];
}

// A cycle lane's basic width: 1.5 m, beside parallel parking 1.75 m (bikeWidth).
function bikeBase(segments, i) {
  const next = [segments[i - 1], segments[i + 1]].find((x) => x?.type === "parking");
  return bikeWidth(segments[i].type, next ? next.orient || "parallel" : null);
}

/**
 * A tagged cycle lane under its basic width (the orthophoto's line moved its edge in) takes what it lacks from the lane beside
 * it (a shoulder first, else a lane as far as that lane stays wider than a standard lane, 3 m); ?off=cyclebase: not.
 * @returns {number} how many cycle lanes got wider
 */
export function restoreCycleLanes(segments) {
  if (off("cyclebase")) return 0;
  let n = 0;
  for (let i = 0; i < segments.length; i++) {
    const bike = segments[i];
    if (!BIKE.has(bike.type) || bike.source !== "osm") continue;
    const base = bikeBase(segments, i);
    if (bike.width >= base - 0.05) continue;
    // A shoulder beside it first (Riccarton Road: 0.93 m of cycle lane beside a shoulder of 2.47 m the lines left): it gives what
    // the cycle lane lacks, all of it when less than a shoulder's narrowest would stay.
    const sk = [i - 1, i + 1].find((k) => segments[k]?.type === "shoulder" && OWN_SOURCE.has(segments[k].source));
    if (sk !== undefined) {
      const sh = segments[sk], need = base - bike.width;
      const give = sh.width - need < KRAJNICE_MIN ? sh.width : need;
      bike.width = round(bike.width + give);
      sh.width = round(sh.width - give);
      if (sh.width < 0.01) segments.splice(sk, 1);
      n++;
      continue;
    }
    for (const k of [i - 1, i + 1]) {
      const lane = segments[k];
      if (!lane || lane.type !== "lane" || !OWN_SOURCE.has(lane.source) || lane.width - COMFORT_LANE < 0.05) continue;
      const give = Math.min(base - bike.width, lane.width - COMFORT_LANE);
      lane.width = round(lane.width - give);
      bike.width = round(bike.width + give);
      n++;
      break;
    }
  }
  return n;
}

/**
 * Estimated kerbs: where lanes the data tagged are still under MIN_LANE and an estimated sidewalk beside the roadway is wider
 * than 3 m, the kerb moves out (the sidewalk gives, the lanes take) until they fit; ?off=kerbout: not.
 * @param {object[]} segments
 * @param {boolean} estimated the roadway's kerbs were estimated (orthophoto and OSM), not measured
 * @returns {number} how many lanes got wider
 */
export function moveKerbsOut(segments, estimated) {
  if (off("kerbout") || !estimated) return 0;
  let n = 0;
  for (let i = 0; i < segments.length; i++) {
    if (!ROAD.has(segments[i].type)) continue;
    const [a, b] = roadRun(segments, i);
    i = b;
    const lanes = segments.slice(a, b + 1).filter((x) => LANES.has(x.type) && x.source === "osm" && x.width < MIN_LANE - 1e-6);
    const walks = [segments[a - 1], segments[b + 1]].filter((x) => x?.type === "sidewalk" && x.source === "estimate" && x.width > SIDEWALK_KEEP + 1e-6);
    const spare = walks.reduce((s, w) => s + w.width - SIDEWALK_KEEP, 0);
    if (!lanes.length || !spare) continue;
    const total = Math.min(spare, lanes.reduce((s, l) => s + MIN_LANE - l.width, 0));
    let need = total;
    for (const w of walks) w.width = round(w.width - total * ((w.width - SIDEWALK_KEEP) / spare));
    for (const l of lanes) {
      const give = Math.min(need, MIN_LANE - l.width);
      l.width = round(l.width + give);
      need -= give;
      n++;
    }
  }
  return n;
}
