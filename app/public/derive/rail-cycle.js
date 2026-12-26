// A cycle lane OSM (or the city) tags beside tram tracks, where the strip between the rails and the kerb holds no lane of
// cars beside it (Brno, Údolní, 26. 12. 2026: 2.3 m between the rails and the parked cars): the cars drive along the rails.
import { P as ORTHO_P } from "../ortho/settings.js";
import { round } from "./geometry.js";
import { bikeWidth, sideTags } from "./lanes.js";
import { isOnewayTags } from "./tags.js";

const FULL_LANE = 3; // m: from a standard lane up the strip stays the cars' own
const BIKES = new Set(["cycle_lane", "advisory_cycle_lane", "cycle_track"]);
const RAILS = new Set(["tramway", "tram_mixed"]);

/**
 * On the finished parts (left to right): the strip becomes the tagged cycle lane, what is over its width joins the rails and
 * those are shared with cars. A strip the data measured or the user drew stays, a one-way street too. ?off=railbike: not.
 * @returns {number} how many sides changed
 */
export function cycleBesideRails(segments, tags = {}, along = true) {
  if (ORTHO_P.off?.has("railbike") || isOnewayTags(tags)) return 0;
  let n = 0;
  for (const step of [1, -1]) {
    const st = sideTags(tags, (step === 1) === !!along ? "left" : "right");
    const rail = step === 1 ? segments.findIndex((s) => RAILS.has(s.type)) : segments.findLastIndex((s) => RAILS.has(s.type));
    if (rail < 0) return n;
    const i = rail - step, strip = segments[i], rails = segments[rail];
    if (!st.bike || !strip || strip.type !== "lane" || strip.source === "user" || strip.width >= FULL_LANE) continue;
    if (rails.dir && strip.dir && rails.dir !== strip.dir) continue;
    const outer = segments.slice(...(step === 1 ? [0, i] : [i + 1]));
    // Another lane or a cycle way outside the strip: the side has its cycle lane or its cars elsewhere.
    if (outer.some((s) => BIKES.has(s.type) || s.type === "lane" || s.type === "bus")) continue;
    const beside = segments[i - step];
    const want = bikeWidth(st.bike, beside?.type === "parking" ? beside.orient || "parallel" : null);
    if (strip.width < bikeWidth(st.bike, null)) continue;
    const width = Math.min(want, strip.width);
    rails.width = round(rails.width + strip.width - width);
    rails.type = "tram_mixed";
    segments[i] = { type: st.bike, width: round(width), source: "osm", ...(strip.dir && { dir: strip.dir }) };
    n++;
  }
  return n;
}
