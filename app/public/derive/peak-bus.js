// A kerb lane that is the buses' only at some hours (Bára 15. 12. 2026, a visitor's report on 16th Street NW in Washington:
// lanes:psv:backward:conditional=1 @ (Mo-Fr 07:00-09:30), cars parked there the rest of the day): the parking strip at that
// direction's kerb is marked so (peakBus: the hours as OSM writes them), drawn "Parking, bus lane at peak". In every state,
// from OSM's tags alone. ?off=peakbus: not marked.
import { P as ORTHO_P } from "../ortho-osm.js";
import { PEAK_HOURS as HOURS } from "../types.js";

const ROAD = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "shoulder", "cycle_lane", "advisory_cycle_lane", "parking", "tram_lane"]);
const LANES = new Set(["lane", "sharrow_lane"]);

// The hours of a conditional bus lane in one direction ("forward", "backward"), or null.
export function peakHours(tags = {}, dir) {
  for (const k of [`lanes:psv:${dir}:conditional`, `lanes:bus:${dir}:conditional`]) {
    const m = /^\s*[1-9]\d*\s*@\s*\(?([^)]+)\)?\s*$/.exec(tags[k] || "");
    // Only hours a saved profile keeps (validate.js): the label must not vanish after a link or a file is opened.
    if (m && HOURS.test(m[1].trim())) return m[1].trim();
  }
  return null;
}

/**
 * Marks the parking strip at the kerb of each direction with a conditional bus lane.
 * @param {Array<object>} segs the profile's parts, from the left facade to the right one
 * @param {object} tags the street's OSM tags
 * @returns {number} the strips marked
 */
export function markPeakBus(segs, tags) {
  if (ORTHO_P.off?.has("peakbus")) return 0;
  let n = 0;
  for (const dir of ["forward", "backward"]) {
    const hours = peakHours(tags, dir);
    if (!hours) continue;
    const at = segs.map((s, i) => (LANES.has(s.type) && s.dir === dir ? i : -1)).filter((i) => i >= 0);
    if (!at.length) continue;
    // The direction's lanes lie on one side of the roadway: its kerb is beyond the one farther from the other direction.
    const other = segs.findIndex((s) => LANES.has(s.type) && s.dir && s.dir !== dir);
    const step = other < 0 ? null : other < at[0] ? 1 : -1;
    // The parking strip at a kerb beyond the direction's lanes. A one-way street has a kerb each side: the bus lane is at
    // one, which OSM does not say, so it is marked only where one of them has parking.
    const kerbs = (step ? [step] : [-1, 1]).map((st) => {
      for (let i = st > 0 ? at.at(-1) + 1 : at[0] - 1; i >= 0 && i < segs.length && ROAD.has(segs[i].type); i += st) {
        if (segs[i].type === "bus" || segs[i].type === "bus_bike") return -1; // a bus lane drawn already
        if (segs[i].type === "parking") return i;
      }
      return -1;
    }).filter((i) => i >= 0);
    if (kerbs.length === 1) { segs[kerbs[0]].peakBus = hours; n++; }
  }
  return n;
}
