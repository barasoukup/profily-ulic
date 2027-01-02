// The estimate from OSM alone, where the technical map has no surface, and the cut's own crossing.
import { DEFAULT_WIDTH } from "../types.js";
import { country } from "../city.js";
import { crossings } from "./crossings.js";
import { bikeKind } from "./advisory.js";
import { round, inside } from "./geometry.js";
import { carsBanned, isOnewayTags, transitAllowed } from "./tags.js";
import { PATH_WAYS, pathWidth, taggedPathWidth } from "../ortho-osm.js";
import { offOf } from "../flags.js";

const off = offOf("PROFILY_OPTS");

// The OSM ways crossing the cut, with their place from the profile's end A (extent: deriveProfile's [right, left]).
export function crossFromA(osm, frame, dir, extent, way = null) {
  const normal = [-dir[1], dir[0]], half = Math.max(Math.abs(extent[0]), Math.abs(extent[1])) + 1;
  return crossings(osm, frame, [0, 0], normal, half, way).map((c) => ({ at: extent[1] - c.t, tags: c.way.tags || {} }));
}

// Fallback outside MTVU coverage: a typical profile from OSM tags.
// A path, footway, cycle way or flight of steps (a cut that caught one, not a street): one part of its kind and width
// (OSM width, else a typical one), not a road of two lanes (1000 Slovak cuts: 238 such paths drawn as 2 × 3 m lanes).
function estimatePath(tags) {
  // A cycle way with walkers on it unsegregated, or a footway or path for bicycles, is shared; a cycle way alone a cycle
  // track; anything else a sidewalk-like walk.
  const shared = tags.highway === "cycleway" ? ["designated", "yes"].includes(tags.foot) && tags.segregated !== "yes" : tags.bicycle === "designated";
  const type = shared ? "shared_path" : tags.highway === "cycleway" ? "cycle_track" : "sidewalk";
  return { segments: [{ type, width: round(pathWidth(tags)), source: taggedPathWidth(tags) ? "osm" : "estimate" }], edges: { left: "open", right: "open" }, runs: [], axisT: 0, estimate: true, path: true };
}

// The parts beside the roadway on one side of a way by its tags (OSM's side: the left or right of the way's direction),
// from the roadway out: a cycle lane in the roadway, parking at the kerb, then behind the kerb a cycle track and the
// sidewalk. A part mapped as its own way (=separate) is there too: the cut catches no such way when nothing else bounds it.
const SIDES = { left: ["left", "both"], right: ["right", "both"] };
const sideTag = (tags, key, side) => {
  for (const s of SIDES[side]) if (tags[`${key}:${s}`] != null) return tags[`${key}:${s}`];
  const v = tags[key];
  return v === "both" || v === side ? "yes" : v === "left" || v === "right" ? "no" : v;
};
const PARKED = new Set(["lane", "street_side", "half_on_kerb", "on_kerb", "parallel", "diagonal", "perpendicular", "marked", "yes"]);
function sideParts(tags, side) {
  const out = [];
  const cycle = sideTag(tags, "cycleway", side);
  const bike = bikeKind(cycle, tags[`cycleway:${side}:lane`] ?? tags["cycleway:both:lane"] ?? tags["cycleway:lane"]);
  if (bike) out.push({ type: bike, width: DEFAULT_WIDTH[bike], source: "estimate" });
  const parking = sideTag(tags, "parking", side) ?? tags[`parking:lane:${side}`] ?? tags["parking:lane:both"];
  if (PARKED.has(parking)) {
    const across = ["diagonal", "perpendicular"].includes(tags[`parking:${side}:orientation`] ?? tags["parking:both:orientation"] ?? parking);
    out.push({ type: "parking", width: across ? 4.5 : DEFAULT_WIDTH.parking, source: "estimate" });
  }
  if (["track", "separate", "opposite_track"].includes(cycle)) out.push({ type: "cycle_track", width: 2, source: "estimate" });
  const walk = sideTag(tags, "sidewalk", side);
  if (walk && !["no", "none"].includes(walk)) out.push({ type: "sidewalk", width: DEFAULT_WIDTH.sidewalk, source: "estimate" });
  return out;
}

// The facade on each side from the street's axis (m), the first OSM building along the cut within its reach, or null
// (Bára 4. 12. 2026: "i z OSM by řez měl sahat podobně daleko jako bez něj"). The cut's normal points to end A (left).
const STEP = 0.25;
function facades(ctx) {
  const { osm, frame, center, normal, half, axisT = 0 } = ctx || {};
  if (!osm?.elements || !frame || !center || !normal || !half) return { left: null, right: null };
  const houses = osm.elements.filter((el) => el.type === "area" && el.tags?.building && el.tags.building !== "roof" && el.geometry?.length > 2)
    .map((el) => el.geometry.map((g) => frame.toXY(g.lon, g.lat)));
  const hit = (sign) => {
    for (let d = STEP; axisT + sign * d <= half && axisT + sign * d >= -half; d += STEP) {
      const t = axisT + sign * d, x = center[0] + normal[0] * t, y = center[1] + normal[1] * t;
      if (houses.some((ring) => inside([ring], x, y))) return d;
    }
    return null;
  };
  return { left: hit(1), right: hit(-1) };
}
// The gap between the street's parts and the facade of a side: a sidewalk where the side has none, the rest a paved
// area; the end then the house.
function toFacade(parts, gap) {
  if (!(gap > 0.5)) return parts;
  const out = [...parts];
  let rest = gap;
  if (!out.some((p) => p.type === "sidewalk")) {
    const w = Math.min(DEFAULT_WIDTH.sidewalk, rest);
    out.push({ type: "sidewalk", width: round(w), source: "estimate" });
    rest -= w;
  }
  if (rest > 0.5) out.push({ type: "paved_area", width: round(rest), source: "estimate" });
  else if (rest > 0) out[out.length - 1] = { ...out[out.length - 1], width: round(out[out.length - 1].width + rest) };
  return out;
}

// Whether OSM draws the way against the direction of the cut, at its crossing nearest to the street's axis.
function runsAgainst(way, { cross = [], dir, axisT = 0 } = {}) {
  const own = cross.filter((c) => c.way.id === way.id).sort((a, b) => Math.abs(a.t - axisT) - Math.abs(b.t - axisT))[0];
  return !!own && own.d[0] * dir[0] + own.d[1] * dir[1] < 0;
}

export function estimateFromOsm(way, ctx = null) {
  const tags = way.tags || {};
  if (PATH_WAYS.has(tags.highway)) return estimatePath(tags);
  const oneway = isOnewayTags(tags);
  // OSM may draw the way against the cut: its left is then the profile's right and its lanes run the other way (Rantzausgade in
  // Copenhagen; the street database, 1. 1. 2027). ?off=estimatedir: the way's own left, right and direction.
  const against = !off("estimatedir") && runsAgainst(way, ctx || {}), back = oneway && !off("estimatedir") && tags.oneway === "-1";
  const lanes = tags.highway === "pedestrian" || tags.highway === "living_street" ? 1 : parseInt(tags.lanes, 10) || (oneway ? 1 : 2);
  const type = !carsBanned(tags) || off("buswaybus") ? "lane" : transitAllowed(tags) ? "bus" : "lane", noCar = type === "lane" && carsBanned(tags) && !off("buswaybus");
  const total = parseFloat(tags.width) || null;
  const lw = total ? total / lanes : type === "bus" ? DEFAULT_WIDTH.bus : DEFAULT_WIDTH.lane;
  let roadway = [];
  for (let i = 0; i < lanes; i++) {
    roadway.push({ type, ...(way.id && { wayId: way.id }), ...(noCar && { noCar }), width: round(lw), source: total ? "osm" : "estimate", dir: oneway ? (back ? "backward" : "forward") : (i >= lanes / 2) !== !!country.leftHand ? "forward" : "backward" });
  }
  if (against) roadway = roadway.reverse().map((p) => ({ ...p, dir: p.dir === "forward" ? "backward" : "forward" }));
  // ?off=osmsides: the sidewalk of `sidewalk=*` on both sides only, as before.
  if (off("osmsides")) {
    const sw = tags.sidewalk && tags.sidewalk !== "no" && tags.sidewalk !== "none";
    const walk = sw ? [{ type: "sidewalk", width: DEFAULT_WIDTH.sidewalk, source: "estimate" }] : [];
    return { segments: [...walk, ...roadway, ...walk], edges: { left: "open", right: "open" }, runs: [], axisT: 0, estimate: true };
  }
  // Each side by its own tags (Bára 4. 12. 2026, Praterstraße by the Tegetthoff column: sidewalk:right=separate,
  // parking:right=lane and cycleway:right=separate drawn as two lanes alone), from the kerb out on the right, mirrored on
  // the left (A, the way's left side).
  let right = sideParts(tags, against ? "left" : "right"), left = sideParts(tags, against ? "right" : "left");
  // As far as the houses (OSM buildings along the cut), where there are any within its reach.
  const f = facades(ctx), half = roadway.reduce((a, p) => a + p.width, 0) / 2, sum = (ps) => ps.reduce((a, p) => a + p.width, 0);
  const edges = { left: "open", right: "open" };
  if (f.left != null) { left = toFacade(left, f.left - half - sum(left)); edges.left = "building"; }
  if (f.right != null) { right = toFacade(right, f.right - half - sum(right)); edges.right = "building"; }
  const segs = [...[...left].reverse(), ...roadway, ...right];
  // estimate: no surface to derive from (app.js then tries the orthophoto and OSM, ortho-osm.js).
  return { segments: segs, edges, runs: [], axisT: 0, estimate: true };
}
