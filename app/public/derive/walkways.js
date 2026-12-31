// Sidewalks and cycle tracks: use of a walking surface, a cycle track, the direction of cycling.
import { country } from "../city.js";
import { P as ORTHO_P } from "../ortho/settings.js";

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
// A run wider than this with a segregated path in it and no width told is more than the path (the estimate's sidewalk out
// to the end of the cut: Havířov, tř. Osvobození, 7 + 7 m; report of the street database 8. 12. 2026): its cycle half gets
// the width of a cycle track (TP 179: 2 m one way, 2.5 m both ways), the sidewalk the rest. ?off=segwide: halves.
const SEG_WIDE = 6;

// A whole paved area of a map (a promenade, the edge of a park) with one path of OSM through it is not a path that wide (Via Dezza
// in Milan 15.5 m; the street database 22. 12. 2026): the path has OSM's width, else `usual`, about its
// line, the rest is the walking area. Only a surface over `from` m. ?off=widepath: the whole area.
const WIDE_PATH = { cycle_track: { from: 6 }, shared_path: { from: 8, usual: 4 } }; // m
const REST_LEAST = 1; // m: a narrower rest stays with the path
function widePath(part, c, usual = WIDE_PATH[part.type].usual, from = WIDE_PATH[part.type].from) {
  const told = parseFloat(String(c?.way.tags.width ?? "").replace(",", ".")), w = told > 0 ? told : usual, all = part.e - part.s;
  if (!c || ORTHO_P.off?.has("widepath") || all <= from || w + REST_LEAST > all) return null;
  let s = Math.max(part.s, Math.min(c.t - w / 2, part.e - w)), e = s + w;
  if (s - part.s < REST_LEAST) { s = part.s; e = s + w; }
  if (part.e - e < REST_LEAST) { e = part.e; s = Math.max(part.s, e - w); }
  const rest = (a, b) => (b - a < 0.01 ? [] : [{ type: "sidewalk", s: a, e: b, source: part.source }]);
  return { s, e, before: rest(part.s, s), after: rest(e, part.e) };
}
// Of several ways of OSM in one wide surface the path for cyclists, when the first is a sidewalk they may not use (Hamer Street in
// Auckland: the sidewalk and a shared path 4 m apart in 10.9 m of the estimate's sidewalk; the street database 25. 12. 2026): widePath
// gives it its width, the rest stays a sidewalk. ?off=pathinwalk: the first way decides for all of it.
function pathBeside(r, paths) {
  if (ORTHO_P.off?.has("pathinwalk") || paths.length < 2 || r.e - r.s <= WIDE_PATH.shared_path.from || BIKE_OK.has(paths[0].way.tags.bicycle) || paths[0].way.tags.highway === "cycleway") return null;
  return paths.find(({ way: { tags: t } }) => t.segregated !== "yes" && t.bicycle === "designated" && (t.highway !== "cycleway" || t.foot === "designated" || t.segregated === "no"));
}
// OSM's line of a way for cyclists alone a little beside the surface it belongs to, when no path of OSM lies in that surface
// (Havlíčkovo nábřeží in Ostrava: 0.75 m off the red track; the street database 31. 12. 2026).
const TRACK_OFF = 1; // m
const trackNear = (r, cross) => ORTHO_P.off?.has("biketrack") ? undefined
  : cross.find((x) => x.way.tags?.highway === "cycleway" && x.way.tags.foot === "no" && x.t > r.s - TRACK_OFF && x.t < r.e + TRACK_OFF);
export function sidewalkUse(r, cross, way, axisT, dir) {
  const plain = [{ type: "sidewalk", s: r.s, e: r.e, source: "dtm" }];
  const paths = cross.filter((x) => x.t > r.s && x.t < r.e && ["footway", "path", "cycleway", "pedestrian"].includes(x.way.tags?.highway));
  const c = pathBeside(r, paths) || paths[0] || trackNear(r, cross);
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
  // A way for cyclists alone (foot=no) is a cycle track, whatever the map of surfaces calls it (Havlíčkovo nábřeží). ?off=biketrack.
  if (c && t.highway === "cycleway" && t.foot === "no" && !ORTHO_P.off?.has("biketrack")) {
    const at = { ...c, t: Math.min(Math.max(c.t, r.s + 0.01), r.e - 0.01) }, usual = bikeDir(t, c.d, dir) ? 2 : 2.5;
    const own = widePath({ type: "cycle_track", s: r.s, e: r.e, source: "dtm" }, at, usual, usual + REST_LEAST);
    return own ? [...own.before, ...cycleTrack({ ...r, s: own.s, e: own.e }, [at], dir), ...own.after] : cycleTrack(r, [at], dir);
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
    const usual = c && bikeDir(t, c.d, dir) ? 2 : 2.5;
    const half = total > SEG_WIDE && !ORTHO_P.off?.has("segwide") ? usual : total / 2;
    const bikeW = told !== null && told >= SEG_MIN && total - told >= SEG_MIN ? told : half;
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
  const whole = { type: shared ? "shared_path" : "sidewalk_bikes", s: r.s, e: r.e, ...(bd && { dir: bd }), source: "dtm" };
  const wide = shared && widePath(whole, c);
  return wide ? [...wide.before, { ...whole, s: wide.s, e: wide.e }, ...wide.after] : [whole];
}

// A cycle track (MTVU 703) takes its direction from the OSM cycleway running in it: one-way
// tracks ride with their way, two-way tracks split into two halves (keep right). One surface with several one-way
// cycleways in it going different ways (Paris, rue de Rivoli: 10.45 m of the Plan de voirie, a way each direction;
// Bára 30. 11. 2026) is a track per way, the borders halfway between them.
// One way of OSM for cyclists there, signed as shared with the walkers.
export const sharedBySign = (ways) => {
  const bikes = ways.filter(({ way: { tags: t } }) => t.highway === "cycleway" || t.bicycle === "designated"), t = bikes[0]?.way.tags;
  return !ORTHO_P.off?.has("tracksign") && bikes.length === 1 && t.foot === "designated" && t.segregated === "no";
};
const walkersOnly = (r, cross) => {
  const ways = cross.filter((x) => x.t > r.s && x.t < r.e && ["footway", "path", "cycleway"].includes(x.way.tags?.highway));
  return ways.length === 1 && ways[0].way.tags.highway === "footway" && ways[0].way.tags.foot === "designated" && !ways[0].way.tags.bicycle;
};
export function cycleTrack(r, cross, dir) {
  const ways = cross.filter((x) => x.t > r.s && x.t < r.e &&
    (x.way.tags?.highway === "cycleway" || x.way.tags?.bicycle === "designated")).sort((a, b) => a.t - b.t);
  const c = ways[0];
  // A surface the map calls a cycle track, OSM by its sign a path shared with the walkers (Šafaříkovy sady in Plzeň) or for the
  // walkers alone (K Hrnčířům in Prague; the street database, 31. 12. 2026). ?off=tracksign: the map's.
  if (sharedBySign(ways) || (!ORTHO_P.off?.has("tracksign") && !c && walkersOnly(r, cross))) return sidewalkUse(r, cross, {}, 0, dir);
  if (!c) return [{ type: "cycle_track", s: r.s, e: r.e, source: "dtm" }];
  const dirs = ways.map((x) => bikeDir(x.way.tags, x.d, dir));
  if (ways.length > 1 && dirs.every(Boolean) && new Set(dirs).size > 1) {
    const borders = [r.s, ...ways.slice(1).map((x, i) => (ways[i].t + x.t) / 2), r.e];
    return ways.map((x, i) => ({ type: "cycle_track", s: borders[i], e: borders[i + 1], dir: dirs[i], source: "dtm" }));
  }
  const t = c.way.tags;
  const bd = bikeDir(t, c.d, dir);
  const wide = ways.length === 1 && widePath({ type: "cycle_track", s: r.s, e: r.e, source: "dtm" }, c, bd ? 2 : 2.5);
  if (wide) return [...wide.before, ...cycleTrack({ ...r, s: wide.s, e: wide.e }, cross, dir), ...wide.after];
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
