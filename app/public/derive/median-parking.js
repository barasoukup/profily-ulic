// Cars parked along the median or the tram's bed where OSM tags them on that side of a one-way carriageway (Avenue de Jette in
// Brussels, 26. 12. 2026). The kerbs of a median get no estimated parking (profile-roadway.js roadwayKerbs), and the tag was
// lost with the estimate.
import { P as ORTHO_P } from "../ortho/settings.js";
import { crossings } from "./crossings.js";
import { round } from "./geometry.js";
import { sideTags } from "./lanes.js";
import { isOnewayTags, isStreet } from "./tags.js";

const LANE_KEEPS = 2.75, REST_MIN = 0.3; // m: the lane beside the cars, the narrowest piece of the median kept as one
const HOSTS = new Set(["median", "green", "paved_area", "sidewalk"]);
const DRIVEN = new Set(["lane", "shoulder", "bus", "bus_bike"]);
const BEYOND = new Set([...DRIVEN, "tramway", "tram_lane", "tram_mixed"]); // what makes the strip a median: rails or a roadway past it

/**
 * Lays the tagged cars into the estimated strip beside the carriageway, the rest of their width from the lane.
 * ?off=medianpark: no cars there.
 * @param {object[]} segments the parts, left to right (changed in place)
 * @param {object} cut { osm, frame, dir, extent, way } of the cut
 */
export function medianParking(segments, { osm, frame, dir, extent, way }) {
  if (ORTHO_P.off?.has("medianpark")) return;
  const normal = [-dir[1], dir[0]], half = Math.max(Math.abs(extent[0]), Math.abs(extent[1])) + 1;
  for (const c of crossings(osm, frame, [0, 0], normal, half, way)) {
    const { tags } = c.way;
    if (!isStreet(c.way) || !isOnewayTags(tags)) continue;
    const along = c.d[0] * dir[0] + c.d[1] * dir[1] >= 0; // the way drawn up the cut: its left is the profile's left
    for (const step of [-1, 1]) { // -1: the profile's left
      const st = sideTags(tags, (step < 0) === along ? "left" : "right");
      if (st.parking || st.kerbPos) layCars(segments, extent[1] - c.t, step, st);
    }
  }
}

function layCars(segments, x, step, st) {
  let from = 0, i = segments.findIndex((s) => (from += s.width) > x);
  if (!DRIVEN.has(segments[i]?.type)) return;
  while (DRIVEN.has(segments[i + step]?.type)) i += step;
  const lane = segments[i], host = segments[i + step];
  if (!HOSTS.has(host?.type) || host.source !== "estimate" || !BEYOND.has(segments[i + 2 * step]?.type)) return;
  const fromHost = Math.min(host.width, st.parkingWidth), fromLane = round(st.parkingWidth - fromHost);
  if (fromLane > 0 && lane.width - fromLane < LANE_KEEPS) return;
  lane.width = round(lane.width - fromLane);
  const rest = round(host.width - fromHost), whole = rest < REST_MIN;
  const cars = { type: "parking", width: round(st.parkingWidth + (whole ? rest : 0)), orient: st.parkingOrient || "parallel", source: "osm", ...(st.kerbPos && { position: st.kerbPos }) };
  if (whole) { segments[i + step] = cars; return; }
  host.width = rest;
  segments.splice(step < 0 ? i : i + 1, 0, cars);
}
