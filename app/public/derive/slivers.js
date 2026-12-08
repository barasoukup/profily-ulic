// Strips between the roadway and the building that the estimate leaves under what can be drawn or walked (Auckland, Karangahape
// Road, user test 2. 12. 2026: a sidewalk of 0.65 m and a tree row of 0.55 m between a cycle track and the lane): such a strip
// joins the neighbour that makes sense. ?off=slivers: left as they are.

import { P as ORTHO_P } from "../ortho/settings.js";

const SLIVER = 0.7; // under this a strip is no sidewalk or tree row (m)
const SMALL = new Set(["sidewalk", "tree_row", "green", "paved_area", "unknown"]);
const WALKABLE = new Set(["sidewalk", "paved_area"]);
const GREENERY = new Set(["green", "tree_row", "unknown"]);
const BIKE_WAY = new Set(["cycle_track", "sidewalk_bikes", "shared_path"]);
// What the estimate or the tags made (a measured part and the user's own are not taken for a sliver).
const OWN = new Set([undefined, "osm", "estimate", "orthophoto"]);

const width = (x) => x.e - x.s;

// The parts from the right end to the left (s, e), the slivers joined (the list itself changes): the narrowest first, into a neighbour of the same
// kind, else a walking neighbour (a green strip may join a green one too; the wider), else a cycle track; the roadway and the ends of the profile stay.
export function mergeSlivers(parts) {
  const out = parts, stuck = new Set(); // in place: the caller reverses the same list (ctx.withItems) as it did before
  for (;;) {
    const i = out.map((_, k) => k).filter((k) => k > 0 && k < out.length - 1 && !stuck.has(out[k]) && SMALL.has(out[k].type) && OWN.has(out[k].source) && !out[k].items?.length && width(out[k]) < SLIVER - 1e-9)
      .sort((a, b) => width(out[a]) - width(out[b]))[0];
    if (i === undefined) return out;
    const x = out[i], near = [out[i - 1], out[i + 1]].filter((n) => n.source !== "user");
    const into = near.find((n) => n.type === x.type) || near.filter((n) => WALKABLE.has(n.type) || (GREENERY.has(x.type) && GREENERY.has(n.type))).sort((a, b) => width(b) - width(a))[0] || near.find((n) => BIKE_WAY.has(n.type));
    if (!into) { stuck.add(x); continue; }
    // (An item stands at a fraction of its part: the part grows, the fraction follows.)
    const s = Math.min(into.s, x.s), e = Math.max(into.e, x.e);
    if (into.items) into.items = into.items.map((it) => ({ ...it, f: (into.s + it.f * width(into) - s) / (e - s) }));
    into.s = s; into.e = e;
    out.splice(i, 1);
  }
}

// What is left of a roadway beside rails, a track or a reserve is no lane of cars (report of the street database 8. 12.
// 2026: lanes of 0.35–1.45 m in Brno, Prague, Berlin and Plzeň). On the finished parts: where its direction has no other
// lane, the rails beside it are driven along with it (tram_mixed); else from SHOULDER_FROM it is a shoulder, and a
// narrower one joins a neighbour. ?off=narrowlane: left as they are.
const NARROW_LANE = 1.5, SHOULDER_FROM = 1;
const CARS = new Set(["lane", "sharrow_lane", "bus", "bus_bike"]);
const RAILS = new Set(["tramway", "tram_lane", "tram_mixed"]);
const JOINS = [(n) => RAILS.has(n.type), (n) => CARS.has(n.type) || n.type === "shoulder", (n) => ["median", "green", "paved_area"].includes(n.type), () => true];
const cm = (v) => Math.round(v * 100) / 100;
export function narrowLanes(segments) {
  if (ORTHO_P.off?.has("narrowlane")) return 0;
  let n = 0;
  for (;;) {
    const i = segments.findIndex((s) => CARS.has(s.type) && s.source !== "user" && s.width < NARROW_LANE - 0.005);
    if (i < 0 || segments.length < 2) return n;
    const x = segments[i], near = [segments[i - 1], segments[i + 1]].filter(Boolean);
    const only = x.dir && !segments.some((s) => s !== x && (CARS.has(s.type) || s.type === "tram_mixed") && s.width >= NARROW_LANE && s.dir === x.dir);
    const rails = only && near.find((s) => RAILS.has(s.type) && (!s.dir || s.dir === x.dir));
    n++;
    if (!rails && x.width >= SHOULDER_FROM) {
      segments[i] = { type: "shoulder", width: x.width, source: x.source };
      continue;
    }
    const into = rails || JOINS.map((f) => near.find(f)).find(Boolean);
    if (rails) into.type = "tram_mixed";
    into.width = cm(into.width + x.width);
    segments.splice(i, 1);
  }
}
