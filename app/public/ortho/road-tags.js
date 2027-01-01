import { levelOf, sameLevel } from "./osm-along.js";
import { P } from "./settings.js";

// ---------- the carriageway OSM implies ----------
export const num = (v) => { const x = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(x) ? x : null; };
export const ONEWAY = (t) => t.oneway === "yes" || t.oneway === "1" || t.oneway === "-1" || t.junction === "roundabout" || t.highway === "motorway";
// Lane width by the road's class (the app's 3 m, wider on main roads, narrower in residential streets).
const LANE_W = { busway: 3.25, motorway: 3.5, trunk: 3.5, primary: 3.25, secondary: 3.25, tertiary: 3.0 };
export const laneWidth = (hw) => LANE_W[String(hw).replace("_link", "")] ?? 2.75;
// Parking at one side of the way (left / right of its drawing direction), the street-parking schemes old and new:
// its kind and how much of the carriageway it takes (m).
// Only parking on the carriageway counts (lane, street_side, half of half_on_kerb); no_parking, no_stopping, yes and
// the like take nothing. The old scheme: parking:lane:<side>=parallel|diagonal|perpendicular|marked with the place in
// parking:lane:<side>:<orientation>=on_street|half_on_kerb|on_kerb|lay_by.
const OLD_ORIENT = ["parallel", "diagonal", "perpendicular", "marked", "inline"];
function parkingSide(t, side) {
  const v = t[`parking:${side}`] ?? t["parking:both"], orient = t[`parking:${side}:orientation`] ?? t["parking:both:orientation"];
  const old = t[`parking:lane:${side}`] ?? t["parking:lane:both"];
  let kind = v ?? null, or = orient ?? "parallel";
  if (!kind && old) {
    if (OLD_ORIENT.includes(old)) {
      or = old === "marked" || old === "inline" ? "parallel" : old;
      const at = t[`parking:lane:${side}:${old}`] ?? t[`parking:lane:both:${old}`];
      kind = at === "on_kerb" ? "on_kerb" : at === "half_on_kerb" ? "half_on_kerb" : at === "lay_by" || at === "street_side" ? "street_side" : "lane";
    } else kind = old;
  }
  if (!["lane", "street_side", "half_on_kerb"].includes(kind)) return { kind, w: 0 };
  const full = or === "perpendicular" ? 5 : or === "diagonal" ? 4.5 : 2.0;
  return { kind, w: kind === "half_on_kerb" ? full / 2 : full, or };
}
// The orientation of the parking OSM has on the carriageway at a side of the way ("left", "right"): "parallel",
// "diagonal", "perpendicular", or null (none tagged, or on the kerb).
export function parkingOrient(t, side) {
  const p = parkingSide(t || {}, side);
  return p.w && p.kind !== "half_on_kerb" && ["parallel", "diagonal", "perpendicular"].includes(p.or) ? p.or : null;
}
// What the tags put on the carriageway besides the driving lanes (m): parking in the lane, at the carriageway or just "yes"
// (parking:<side>=yes is cars at the kerb, a parking lane on the photo), and cycle lanes (cycleway=lane; a shared bus lane
// adds none). The roadway between estimated kerbs should hold the lanes and these (kerbs.js fitLanes, ?off=lanesfit).
export function tagged(t) {
  let w = 0;
  for (const side of ["left", "right"]) {
    const p = parkingSide(t, side);
    const full = p.or === "perpendicular" ? 5 : p.or === "diagonal" ? 4.5 : 2;
    w += p.w || (p.kind === "yes" ? full : 0);
    w += (t[`cycleway:${side}`] ?? t["cycleway:both"] ?? t.cycleway) === "lane" ? 1.5 : 0;
  }
  return w;
}
const cyclewaySide = (t, side) => { const v = t[`cycleway:${side}`] ?? t["cycleway:both"] ?? t.cycleway; return v === "lane" || v === "share_busway" ? 1.5 : 0; };
// own: osmAlong's own. Returns { w, reach: { A, B } (from the axis), lanes, parking, sidewalk, sidewalkW, from }; side A
// of the cut is t < axis, the way's left is side B when it runs with u.
export function osmRoad(own) {
  const t = own.tags, ow = ONEWAY(t), hw = t.highway;
  const lanes = num(t.lanes) ?? (hw === "living_street" || hw === "pedestrian" || hw === "service" ? 1 : ow ? 1 : 2);
  const leftIs = own.along > 0 ? "B" : "A", rightIs = leftIs === "A" ? "B" : "A";
  const pl = parkingSide(t, "left"), pr = parkingSide(t, "right");
  const parking = { [leftIs]: pl.w, [rightIs]: pr.w }, parkKind = { [leftIs]: pl.kind, [rightIs]: pr.kind };
  const cyc = cyclewaySide(t, "left") + cyclewaySide(t, "right");
  const width = num(t.width);
  // A width tag between one lane and 40 m is the carriageway's width (it is meant so; sometimes it is the street's).
  const w = width && width >= 2.5 && width <= 40 ? width : Math.max(lanes, 1) * laneWidth(hw) + parking.A + parking.B + cyc;
  const sw = (side) => t[`sidewalk:${side}`] ?? t["sidewalk:both"] ?? (t.sidewalk === "both" || t.sidewalk === side ? "yes" : t.sidewalk === "no" || t.sidewalk === "none" ? "no" : t.sidewalk === "separate" ? "separate" : t.sidewalk === "left" || t.sidewalk === "right" ? "no" : null);
  const swW = (side) => num(t[`sidewalk:${side}:width`] ?? t["sidewalk:both:width"] ?? t["sidewalk:width"]);
  return { w, reach: { A: w / 2, B: w / 2 }, lanes, oneway: ow, parking, parkKind, sidewalk: { [leftIs]: sw("left"), [rightIs]: sw("right") }, sidewalkW: { [leftIs]: swW("left"), [rightIs]: swW("right") }, from: width ? "width" : num(t.lanes) ? "lanes" : "výchozí" };
}
// Tram tracks in the street: where OSM tracks cross the cut within the expected carriageway, it reaches at least
// 1.7 m past the outer track's axis (half a tram and a little).
export function withRails(road, o) {
  const axis = o.own.t, far = Math.max(road.reach.A, road.reach.B), rails = o.ways.filter((w) => w.tags.railway === "tram" && sameLevel(w, o) && Math.abs(w.t - axis) < far + 3.5);
  // A two-way street with its tracks in the roadway (embedded_rails) but not mapped apart: two tracks 3 m apart about
  // the axis, so the roadway reaches at least 1.5 + 1.7 m each way (Josefstädter Straße in 2019 read 4.7 m on the photo
  // and drew trams of 2.0 and 2.7 m).
  if (!rails.length && o.own.tags.embedded_rails === "tram" && !ONEWAY(o.own.tags)) {
    const reach = { A: Math.max(road.reach.A, 3.2), B: Math.max(road.reach.B, 3.2) };
    return { ...road, reach, w: reach.A + reach.B, rails: 2, embeddedOnly: true };
  }
  if (!rails.length || (o.own.tags.embedded_rails === undefined && !rails.some((w) => Math.abs(w.t - axis) < far))) return road;
  const reach = { ...road.reach };
  for (const w of rails) { const side = w.t < axis ? "A" : "B"; reach[side] = Math.max(reach[side], Math.abs(w.t - axis) + 1.7); }
  return { ...road, reach, w: reach.A + reach.B, rails: rails.length };
}
// Where a kerb may lie on each side: up to the facade, 0.75 m short of a separately mapped sidewalk (its line is the
// sidewalk's middle), short of a walking area OSM maps beside the street (its edge; not one under the axis or within
// WALK_AREA_MIN of it: the street's own roadway mapped inside a plaza), halfway to a partner carriageway (ways of the
// street's own level only); at most 25 m. ?off=osmpedarea: no walking areas.
// A road of another level beside the street, seen on the image as well (Nelson Street in Auckland: the street on a ramp, layer=1,
// a residential carriageway on the ground 13 m off; the model's roadway of 22 m held both and got a lane too many; the street
// database 25. 12. 2026): the kerb lies halfway to it, but never within the street's own lanes (a road under a wide viaduct).
// ?off=levelroads: only the roads of the street's level bound it.
const besideOnImage = (w, o) => !P.off?.has("levelroads") && STREET.test(w.tags.highway || "") && !["service", "pedestrian"].includes(w.tags.highway) && !(w.tags.tunnel && w.tags.tunnel !== "no") && !w.tags.covered
  && levelOf(w.tags) >= 0 && Math.abs(w.d[1]) / Math.hypot(...w.d) > ALONG_COS && Math.abs(w.t - o.own.t) > 4;
const WALK_AREA_MIN = 2; // m from the axis: a narrower stretch is no room for a carriageway, so the area overlaps it
export function limits(o, axis, { noAreas = false } = {}) {
  const lim = { A: axis - 25, B: axis + 25 }, ownHalf = osmRoad({ ...o.own, along: 1 }).w / 2;
  const near = (side, t, back = 0) => { if (side === "A" && t < axis && t + back > lim.A) lim.A = t + back; if (side === "B" && t > axis && t - back < lim.B) lim.B = t - back; };
  for (const side of ["A", "B"]) if (o.facade[side] !== null) near(side, o.facade[side]);
  if (!P.off?.has("osmpedarea") && !noAreas) for (const w of o.walks || []) {
    if (w.s <= axis && axis <= w.e) continue;
    if (w.e < axis && axis - w.e >= WALK_AREA_MIN) near("A", w.e);
    if (w.s > axis && w.s - axis >= WALK_AREA_MIN) near("B", w.s);
  }
  for (const w of o.ways) {
    if (!sameLevel(w, o)) { if (besideOnImage(w, o)) near(w.t < axis ? "A" : "B", w.t < axis ? Math.min((w.t + axis) / 2, axis - ownHalf) : Math.max((w.t + axis) / 2, axis + ownHalf)); continue; }
    const hw = w.tags.highway, side = w.t < axis ? "A" : "B";
    if (hw === "footway" && w.tags.footway === "sidewalk") near(side, w.t, 0.75);
    if ((w.id === o.pairId || ["motorway", "trunk", "primary", "secondary", "tertiary"].includes(String(hw).replace("_link", "")) && w.tags.oneway === "yes") && Math.abs(w.t - axis) > 4) near(side, (w.t + axis) / 2);
    // Tracks between the street's two carriageways mapped as roads too (a tram bed: Radlinského): the kerb stays 1.7 m
    // off the nearer rail (only these: with all of Prague's tracks the regression lost a point).
    if (o.pairT !== undefined && w.tags.railway === "tram" && w.tags.highway && (w.t - axis) * (o.pairT - axis) > 0 && Math.abs(w.t - axis) < Math.abs(o.pairT - axis)) near(side, w.t, 1.7);
  }
  return lim;
}
// Two carriageways of different names that are one road: the same number (ref) and class (Avenue Franklin Roosevelt and
// Chaussée de La Hulpe in Brussels, both R22: on a municipal border each half has its own name; the street database 25. 12.
// 2026). Only for two that run along each other, opposite ways, and are no ring round a square (Boulevard du
// Midi and Boulevard Poincaré in Brussels, R20). ?off=refpair: only the same name.
export const sameRoad = (a, b) => !P.off?.has("refpair") && !!a.tags.ref && a.tags.ref === b.tags.ref && a.tags.highway === b.tags.highway
  && ![a, b].some((w) => ["circular", "roundabout"].includes(w.tags.junction));
const driving = (w) => w.along * (w.tags.oneway === "-1" ? -1 : 1);
export const otherHalf = (own, w) => sameRoad(own, w) && driving(w) !== driving(own) && Math.abs(w.d[1]) / Math.hypot(...w.d) > ALONG_COS;
export const ALONG_COS = 0.94; // some 20° off the cut's street at most
// The other carriageway of a street of two one-way ones (Suché mýto in Bratislava; Bára 16. 11. 2026): the nearest
// one-way street way of the same level and name (unnamed: of the same class), 4 to 35 m from the clicked one. Its
// kerbs are read as the clicked one's; the strip between them is a median.
export function partnerOf(o) {
  const own = o.own, tg = own.tags;
  if (!ONEWAY(tg)) return null;
  const same = (w) => (tg.name ? w.tags.name === tg.name : String(w.tags.highway).replace("_link", "") === String(tg.highway).replace("_link", ""));
  const beside = o.ways.filter((w) => STREET.test(w.tags.highway || "") && !w.tags.railway && ONEWAY(w.tags) && sameLevel(w, o) && Math.abs(w.t - own.t) > 4 && Math.abs(w.t - own.t) < 35);
  const named = beside.filter(same), c = named.length ? named : beside.filter((w) => otherHalf(own, w));
  // Of the same class first (Bára 18. 11. 2026, Košická in Bratislava: the one-lane residential side road 8.5 m off
  // was taken for the other carriageway of the primary 9.9 m off, which then was left out).
  const cls = (w) => String(w.tags.highway).replace("_link", "");
  // Of two about as far the one that drives the other way (Sølvgade in Copenhagen: a branch of the same direction 6.78 m off, the
  // other half 6.79 m; the street database 25. 12. 2026). ?off=furtherroads: the nearest.
  const against = (w) => (!P.off?.has("furtherroads") && driving(w) !== driving(own) ? 3 : 0); // m
  const rank = (w) => (cls(w) === cls(own) ? 0 : 1000) + Math.abs(w.t - own.t) - against(w);
  return c.length ? c.reduce((a, b) => (rank(b) < rank(a) ? b : a)) : null;
}
export const STREET = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|pedestrian|road)(_link)?$/;
// The ways that are no road: a cut of one is the path with its surroundings (polys-path.js), its width (m) OSM's or its kind's.
export const PATH_WAYS = new Set(["footway", "path", "cycleway", "steps", "bridleway", "corridor"]);
const PATH_WIDTH = { footway: 2, path: 1.5, cycleway: 2.5, steps: 2, bridleway: 2, corridor: 2 };
export const taggedPathWidth = (t) => { const w = num(t.width); return w > 0.5 && w < 12 ? w : null; };
export const pathWidth = (t) => taggedPathWidth(t) ?? PATH_WIDTH[t.highway] ?? 2;
// A path for walkers and cyclists in one (C 9): a footway or path with bicycle=designated and not segregated=yes (the
// segregated one stays a cycle track as before: its two halves are not measured), a cycle way with foot=designated and not
// segregated, or segregated=no. One part along the street, not a cycle track
// (Brandenburger Straße in Leipzig: a path=sidewalk with oneway:bicycle=yes drew two cycle tracks).
export const OSM_SHARED = (t) => (["path", "footway"].includes(t.highway) ? t.bicycle === "designated" && t.segregated !== "yes"
  : t.highway === "cycleway" && (t.segregated === "no" || (t.foot === "designated" && t.segregated !== "yes")));
export const OSM_SIDEWALK = (t) => t.highway === "footway" && t.footway === "sidewalk";
export const OSM_CYCLEWAY = (t) => (t.highway === "cycleway" || (["path", "footway"].includes(t.highway) && t.bicycle === "designated"));
