// Sidewalks and cycle tracks: use of a walking surface, a cycle track, the direction of cycling.
import { country } from "../city.js";
import { offOf } from "../flags.js";

const off = offOf("PROFILY_OPTS");

const BIKE_OK = new Set(["yes", "permissive", "designated"]);

// The direction cyclists ride a path one way only: oneway:bicycle, else oneway (-1 against the way); null for both ways.
// d: the way's direction at the cut, dir: the profile's (as cycleTrack).
function bikeDir(t, d, dir) {
  const o = t["oneway:bicycle"] ?? t.oneway;
  if (!["yes", "1", "true", "-1"].includes(o)) return null;
  const along = d[0] * dir[0] + d[1] * dir[1] >= 0;
  return along !== (o === "-1") ? "forward" : "backward";
}

// What cyclists may do on a sidewalk (MTVU 702), from the OSM way running along it:
// segregated=yes → foot and cycle path side by side (C10: sidewalk + cycle track, split in half),
// bicycle=designated → shared foot and cycle path (C9), bicycle=yes → sidewalk open to cyclists.
// Without a way of its own, the street's sidewalk:<side>:bicycle tag tells.
const SEG_MIN = 0.9; // m: the narrowest half of a segregated path told by its width tags
export function sidewalkUse(r, cross, way, axisT, dir) {
  const plain = [{ type: "sidewalk", s: r.s, e: r.e, source: "dtm" }];
  const c = cross.find((x) => x.t > r.s && x.t < r.e && ["footway", "path", "cycleway", "pedestrian"].includes(x.way.tags?.highway));
  let t = c?.way.tags;
  if (!t) {
    const own = cross.find((x) => x.way.id === way.id);
    if (!own) return plain;
    const along = own.d[0] * dir[0] + own.d[1] * dir[1] >= 0;
    const osmSide = ((r.s + r.e) / 2 > axisT) === along ? "left" : "right";
    const b = way.tags?.[`sidewalk:${osmSide}:bicycle`] ?? way.tags?.["sidewalk:both:bicycle"] ?? way.tags?.["sidewalk:bicycle"];
    if (!BIKE_OK.has(b)) return plain;
    t = { highway: "footway", bicycle: b };
  }
  const bikes = t.highway === "cycleway" ? "designated" : t.bicycle;
  if (!BIKE_OK.has(bikes)) return plain;
  if (t.segregated === "yes" && r.e - r.s >= 2.5) {
    // The two halves, unless OSM gives the width of one of them (cycleway:width, footway:width; a combined path's own
    // width is the sum, not told apart): the cycle track as wide as it says, the sidewalk the rest, each at least
    // SEG_MIN.
    const total = r.e - r.s, num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return n > 0 && n < 10 ? n : null; };
    const cw = num(t["cycleway:width"]), fw = num(t["footway:width"]);
    const told = cw !== null ? cw : fw !== null ? total - fw : null;
    const bikeW = told !== null && told >= SEG_MIN && total - told >= SEG_MIN ? told : total / 2;
    // The cycle half lies on the roadway side (the side nearer the street axis).
    const bikeLow = Math.abs(r.s - axisT) < Math.abs(r.e - axisT);
    const m = bikeLow ? r.s + bikeW : r.e - bikeW;
    const halves = [{ type: "cycle_track", source: "osm" }, { type: "sidewalk", source: "osm" }];
    if (!bikeLow) halves.reverse();
    return [{ ...halves[0], s: r.s, e: m }, { ...halves[1], s: m, e: r.e }];
  }
  // segregated=no is used only on paths shared by both, even when foot is not tagged designated.
  const shared = bikes === "designated" && (t.highway !== "cycleway" || t.foot === "designated" || t.segregated === "no");
  // Cyclists one way only (oneway:bicycle, else oneway): the part has that direction (the walkers keep both).
  const bd = shared && c ? bikeDir(t, c.d, dir) : null;
  const part = { type: shared ? "shared_path" : "sidewalk_bikes", ...(bd && { dir: bd }), source: "dtm" };
  // A paved surface much wider than the path OSM maps across it (a promenade, a pedestrian area beside a shared path:
  // Oriental Parade in Wellington, 10.5 m of "shared-use path" where 6 m are the path; Fable 2. 12. 2026): the path its own
  // width (OSM width, else 2.5 m two-way, 2 m one-way) about its line, the rest of the surface a sidewalk. Only a path way
  // of its own (c), not the street's sidewalk:*:bicycle tag; a shared path only (a sidewalk cyclists may use is the sidewalk).
  // ?off=pathwidth: the whole surface.
  const pw = c && shared && !off("pathwidth") ? num(t.width) ?? (bd ? 2 : 2.5) : null;
  if (pw !== null && r.e - r.s > pw + 2 * PATH_REST) {
    let a = Math.max(r.s, c.t - pw / 2), b = Math.min(r.e, c.t + pw / 2);
    if (b - a < pw) { if (a === r.s) b = Math.min(r.e, a + pw); else a = Math.max(r.s, b - pw); }
    if (a - r.s < PATH_REST) a = r.s;
    if (r.e - b < PATH_REST) b = r.e;
    return [...(a > r.s ? [{ type: "sidewalk", s: r.s, e: a, source: "dtm" }] : []), { ...part, s: a, e: b }, ...(b < r.e ? [{ type: "sidewalk", s: b, e: r.e, source: "dtm" }] : [])];
  }
  return [{ ...part, s: r.s, e: r.e }];
}
const PATH_REST = 1.5; // m: a strip of the surface beside the path narrower than this stays the path's
const num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return n > 0 && n < 15 ? n : null; };

// A cycle track (MTVU 703) takes its direction from the OSM cycleway running in it: one-way
// tracks ride with their way, two-way tracks split into two halves (keep right). One surface with several one-way
// cycleways in it going different ways (Paris, rue de Rivoli: 10.45 m of the Plan de voirie, a way each direction;
// Bára 30. 11. 2026) is a track per way, the borders halfway between them.
export function cycleTrack(r, cross, dir) {
  const ways = cross.filter((x) => x.t > r.s && x.t < r.e &&
    (x.way.tags?.highway === "cycleway" || x.way.tags?.bicycle === "designated")).sort((a, b) => a.t - b.t);
  const c = ways[0];
  if (!c) return [{ type: "cycle_track", s: r.s, e: r.e, source: "dtm" }];
  const dirs = ways.map((x) => bikeDir(x.way.tags, x.d, dir));
  if (ways.length > 1 && dirs.every(Boolean) && new Set(dirs).size > 1) {
    const borders = [r.s, ...ways.slice(1).map((x, i) => (ways[i].t + x.t) / 2), r.e];
    return ways.map((x, i) => ({ type: "cycle_track", s: borders[i], e: borders[i + 1], dir: dirs[i], source: "dtm" }));
  }
  const t = c.way.tags;
  const bd = bikeDir(t, c.d, dir);
  if (bd) {
    return [{ type: "cycle_track", s: r.s, e: r.e, dir: bd, source: "dtm" }];
  }
  // TP 179 kap. 4.9: a two-way cycle path is at least 2.5 m wide (one-way min. 2.0 m).
  if (r.e - r.s < 2.5) return [{ type: "cycle_track", s: r.s, e: r.e, source: "dtm" }];
  const m = (r.s + r.e) / 2;
  return [
    { type: "cycle_track", s: r.s, e: m, dir: country.leftHand ? "backward" : "forward", source: "dtm" },
    { type: "cycle_track", s: m, e: r.e, dir: country.leftHand ? "forward" : "backward", source: "dtm" },
  ];
}
