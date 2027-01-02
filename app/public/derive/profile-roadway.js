// Phase 6a of deriveProfile: the parts of one roadway run. The OSM axes in it give the lanes' directions and tags, the
// neighbours its kerbs (parking, sidewalks, built-up area), and splitRoadway makes the lanes.
import { isBuilding } from "../types.js";
import { country } from "../city.js";
import { P as ORTHO_P } from "../ortho-osm.js";
import { CAR_ROADS, MINOR, carsBanned, classGroup, drivingDot, isOnewayTags, levelTag, osmGroup, serviceLanes, transitAllowed, transitOnly } from "./tags.js";
import { OD_SECTION } from "./crossings.js";
import { MEDIAN } from "./classify.js";
import { OSM_PARKING, isTskParking } from "./polygons.js";
import { orientFromDepth } from "./parking.js";
import { parkingRows } from "./parking-rows.js";
import { inside } from "./geometry.js";
import { TUNED_BUILDING } from "./buildings.js";
import { missedBetween, missedBikes } from "./bike-room.js";
import { sideTags, splitRoadway } from "./lanes.js";
import { withoutRailLanes } from "./rail-lanes.js";
import { sharedBySign } from "./walkways.js";

const SECTION_NEAR = 12; // the line of a TSK street section within this of the roadway's middle is its section (m)
const KERB_PARK_TOL = 1; // a register's parking point: slack across the kerb (m)
// …and along the street: a gap of a driveway or a gate between two stretches is no kerb without parking (Paris, Rue
// Jacob: the cut 4 m past the end of a delivery bay).
const KERB_PARK_ALONG = 5;
// Outside the built-up area a kerb without a sidewalk gets no estimate (Bára): no building of OSM or of the
// city's surfaces within BUILT_ALONG along the street and BUILT_OUT out from the kerb on that side. A sidewalk
// is a footway surface beyond the kerb, past a green strip up to WALK_GREEN, or OSM's sidewalk tags or a
// footway along the street within WALK_OSM of the kerb.
const BUILT_ALONG = 40, BUILT_OUT = 40, WALK_GREEN = 10, WALK_OSM = 12;
// Lanes under trolley wires, and a street open to public transport but closed to other motor traffic.
const WIRED = new Set(["lane", "sharrow_lane", "bus", "bus_bike"]);

// The street section of TSK whose line runs along the street nearest to the point at offset t (within
// SECTION_NEAR): its class, or null.
function streetClassAt(ctx, ls, t) {
const { at, dir } = ctx;
  const [px, py] = at(t);
  let best = null;
  for (const l of ls) {
    if (l.code !== OD_SECTION || !l.pts) continue;
    for (let i = 0; i < l.pts.length - 1; i++) {
      const [ax, ay] = l.pts[i], [bx, by] = l.pts[i + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (len < 0.5 || Math.abs((dx * dir[0] + dy * dir[1]) / len) < 0.8) continue;
      const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (len * len)));
      const d = Math.hypot(px - ax - u * dx, py - ay - u * dy);
      if (d < SECTION_NEAR && (!best || d < best.d)) best = { d, cls: l.cls };
    }
  }
  return best?.cls || null;
}

// A sidewalk beyond the kerb of roadway r on side sd (L: larger t): a footway or cycle path surface, past a
// green strip; or the street's OSM sidewalk tags on that side (st.osmSide) or a footway along the street.
function walkBeyond(ctx, r, sd, after, before, st, tags) {
const { cross, dir } = ctx;
  const step = sd === "L" ? after : before;
  let x = step(r), green = 0;
  while (x && ((x.code >= 400 && x.code < 500) || x.e - x.s < 0.5) && green + x.e - x.s <= WALK_GREEN) { green += x.e - x.s; x = step(x); }
  if (x && (x.code === 702 || x.code === 703)) return true;
  const t = tags || {}, osmSide = st?.osmSide;
  if (["both", "yes", "separate", osmSide].includes(t.sidewalk) || ["yes", "separate"].includes(t[`sidewalk:${osmSide}`]) || ["yes", "separate"].includes(t["sidewalk:both"])) return true;
  const kerb = sd === "L" ? r.e : r.s, k = sd === "L" ? 1 : -1;
  return cross.some((c) => {
    const h = c.way.tags?.highway, d = (c.t - kerb) * k;
    return d > -0.5 && d <= WALK_OSM && Math.abs(c.d[0] * dir[0] + c.d[1] * dir[1]) >= 0.8 &&
      (c.way.tags.footway === "sidewalk" || ["footway", "path", "cycleway", "pedestrian"].includes(h));
  });
}

// Built-up area at a kerb (offset kerb, k = 1 outwards to larger t): the profile ends at a building there,
// or a building of OSM or of the surfaces has a corner within BUILT_ALONG along the street and BUILT_OUT out.
  function builtUp(ctx, kerb, k, edge) {
const { osm, frame, polys, at, dir, normal } = ctx;
  if (edge === "building") return true;
  ctx.buildingRings ??= [
    ...(osm.elements || []).filter((el) => el.type === "area" && TUNED_BUILDING(el.tags)).map((el) => el.geometry.map((g) => frame.toXY(g.lon, g.lat))),
    ...polys.filter((p) => isBuilding(p.code)).flatMap((p) => p.rings || []),
  ];
  const [cx, cy] = at(kerb);
  const uv = ([x, y]) => [(x - cx) * dir[0] + (y - cy) * dir[1], ((x - cx) * normal[0] + (y - cy) * normal[1]) * k];
  // An outline edge reaching into the box [−BUILT_ALONG, BUILT_ALONG] × [0, BUILT_OUT] (clipped, Liang–Barsky).
  const hits = ([u0, v0], [u1, v1]) => {
    let a = 0, b = 1;
    for (const [p, q] of [[u0 - u1, u0 + BUILT_ALONG], [u1 - u0, BUILT_ALONG - u0], [v0 - v1, v0], [v1 - v0, BUILT_OUT - v0]]) {
      if (Math.abs(p) < 1e-12) { if (q < 0) return false; continue; }
      const r = q / p;
      if (p < 0) a = Math.max(a, r); else b = Math.min(b, r);
      if (a > b) return false;
    }
    return true;
  };
  return ctx.buildingRings.some((ring) => ring.some((p, i) => i > 0 && hits(uv(ring[i - 1]), uv(p))));
}

// A roadway surface crossed only by a service road (Wellington: Kumutoto Lane and a car park by Courtenay Place, Christchurch;
// user test 2. 12. 2026): the road is not as wide as the surface (a whole car park came out as 24 m of "access road"). The road
// keeps its plausible width around its axis (ACCESS_CAP; a parking aisle ACCESS_AISLE), the rest on either side is what the
// ground is: stalls in a car park (the road is a parking aisle, or an OSM parking area holds the roadway's middle), else a
// paved area; under ACCESS_REST it stays the road's. ?off=accessroad: the whole surface an access road as before.
const ACCESS_CAP = 5.5, ACCESS_AISLE = 6, ACCESS_REST = 1.5, ACCESS_WIDE = 4; // ACCESS_WIDE: a plain road is capped only on a surface this much wider than its cap (a lane between old houses can be 9 m wall to wall: Ayia Napa, Valletta)
function accessParts(ctx, r, minor) {
  const mid = (r.s + r.e) / 2;
  const axis = minor.reduce((a, c) => (Math.abs(c.t - mid) < Math.abs(a.t - mid) ? c : a));
  const aisle = minor.some((c) => c.way.tags.service === "parking_aisle");
  const cap = aisle ? ACCESS_AISLE : ACCESS_CAP;
  if (r.e - r.s <= cap + (aisle ? ACCESS_REST : ACCESS_WIDE)) return [{ type: "access_road", s: r.s, e: r.e, source: "dtm" }];
  const [px, py] = ctx.at(mid);
  const carPark = aisle || (ctx.osm.elements || []).some((el) => el.type === "area" && el.tags?.amenity === "parking" && !/^(multi-storey|underground)$/.test(el.tags.parking || "") &&
    inside([el.geometry.map((g) => ctx.frame.toXY(g.lon, g.lat))], px, py));
  if (carPark && !ORTHO_P.off?.has("parkrows")) {
    const aisles = aisle ? minor.filter((c) => c.way.tags.service === "parking_aisle" && c.t > r.s && c.t < r.e).map((c) => c.t) : [axis.t];
    return parkingRows(r, aisles.length ? aisles : [axis.t], { accessRest: ACCESS_REST, roadWidth: cap });
  }
  const lo = Math.max(r.s, Math.min(axis.t - cap / 2, r.e - cap)), hi = lo + cap;
  const s = lo - r.s < ACCESS_REST ? r.s : lo, e = r.e - hi < ACCESS_REST ? r.e : hi;
  const rest = (a, b) => (b - a < ACCESS_REST ? [] : [carPark ? { type: "parking", s: a, e: b, orient: orientFromDepth(b - a), source: "osm" } : { type: "paved_area", s: a, e: b, source: "dtm" }]);
  return [...rest(r.s, s), { type: "access_road", s, e, source: "dtm" }, ...rest(e, r.e)];
}

// The axis of a roadway that has none in it: the one-way carriageway's that OSM draws up to AXIS_BESIDE off it, in no other roadway
// (William Street in Melbourne: the axis lies half a metre off in the median, the lane took the direction of the other carriageway).
// ?off=axisbeside: the cut's way.
const AXIS_BESIDE = 1.5; // m
export function axisBeside({ cross, runs, way }, r, road) {
  if (ORTHO_P.off?.has("axisbeside")) return [];
  const gap = (c) => Math.max(r.s - c.t, c.t - r.e), inRoad = (t) => runs.some((x) => (x.code === 700 || x.code === 701) && t > x.s && t < x.e);
  const near = cross.filter((c) => road(c) && isOnewayTags(c.way.tags) && gap(c) <= AXIS_BESIDE && !inRoad(c.t)).sort((a, b) => gap(a) - gap(b));
  return near.slice(0, 1);
}

// Of two roads over each other (a viaduct along the street, Footscray Road in Melbourne: the motorway's three lanes were added to the
// street's three; the street database 25. 12. 2026) only the one of the cut's level is an axis of its roadway: another level's axis
// within that road's own lanes lies over or under it (a slip road on a bridge beside the D1 in Bratislava lies farther). ?off=viaduct: both.
function overEachOther(here, way) {
  if (ORTHO_P.off?.has("viaduct")) return here;
  const level = levelTag(way.tags), half = (c) => ((parseInt(c.way.tags.lanes, 10) || 1) * 3) / 2, own = here.filter((c) => levelTag(c.way.tags) === level);
  return here.filter((c) => levelTag(c.way.tags) === level || !own.some((x) => Math.abs(x.t - c.t) < half(x)));
}

// The roadway's whole surface, past the profile's reach too.
const wholeRun = (runs, r) => runs.find((x) => x.code === r.code && x.s <= r.s + 0.01 && x.e >= r.e - 0.01) || r;

// A service road for public transport alone, on a roadway of its own beside the street (the buses' loop by Roztylská in Prague,
// access=private, psv=yes; the street database, 31. 12. 2026): its lanes and direction are its own, not the street's.
// ?off=busroad: the street's.
function busRoad({ cross, runs }, r) {
  if (ORTHO_P.off?.has("busroad")) return [];
  const whole = wholeRun(runs, r);
  return cross.filter((c) => c.t > whole.s && c.t < whole.e && c.way.tags?.highway === "service" && transitOnly(c.way.tags)).slice(0, 1);
}

// The direction of a roadway without an axis of its own: the cut's way, as OSM draws it (Lidická in Brno runs against the cut).
// A one-way way too, unless a road the other way crosses the cut: the roadway may then be that one's (Schottenring in Vienna),
// null: along the cut. ?off=axisdir: always along the cut, ?off=onewaydir: a one-way way tells nothing.
function drawnDir({ cross, way, axisT }, road) {
  if (ORTHO_P.off?.has("axisdir")) return null;
  const own = cross.filter((c) => c.way.id === way.id).sort((a, b) => Math.abs(a.t - axisT) - Math.abs(b.t - axisT))[0];
  if (!own || !isOnewayTags(way.tags || {})) return own?.d;
  return ORTHO_P.off?.has("onewaydir") || cross.some((c) => c !== own && road(c) && (!isOnewayTags(c.way.tags) || drivingDot(c, own) < 0)) ? null : own.d;
}

// A surface the map calls roadway with no road of OSM in it is no street with lanes where the street's own roadway, apart from it,
// holds all its lanes (Těžební in Brno: a garage yard 11 m off took the street's three lanes, all one way; the street database
// 2. 1. 2027). Else it may be the other half of a street OSM draws as one line (an island, a median between). ?off=yardlanes: lanes.
function yardBeside({ cross, runs, way, axisT }, r, road) {
  if (ORTHO_P.off?.has("yardlanes") || !cross.some((c) => c.way.id === way.id)) return false;
  const own = runs.find((x) => (x.code === 700 || x.code === 701) && axisT > x.s && axisT < x.e);
  // A road the profile's end cuts through, its axis past the end (Plzeňská in Prague), is a road.
  const whole = wholeRun(runs, r);
  if (cross.some((c) => road(c) && c.t > whole.s - AXIS_BESIDE && c.t < whole.e + AXIS_BESIDE)) return false;
  const lanes = parseInt(way.tags?.lanes, 10) || (isOnewayTags(way.tags || {}) ? 1 : 2);
  return !!own && (own.s >= r.e || own.e <= r.s) && (own.e - own.s) / lanes >= YARD_LANE;
}
const YARD_LANE = 2.75; // m a lane in the street's own roadway

// The road of OSM a part of the roadway is of (segment.wayId): the crossing nearest to the part's middle.
const nearestWay = (crossed, x) => crossed.reduce((a, b) => (Math.abs(b.t - (x.s + x.e) / 2) < Math.abs(a.t - (x.s + x.e) / 2) ? b : a)).way.id;

// A service road OSM gives two lanes or more (Fajtlova in Prague: lanes=3 on 11 m of asphalt came out as 5.5 m of access road; the
// street database, 2. 1. 2027), on a surface those lanes fill: a street with its lanes. Narrower or wider per lane (a yard, a car
// park), and the ways of a car park and to a house, stay access roads. ?off=servicelanes: an access road.
const SERVICE_LANE = [2.75, 5]; // m a lane
function laneService(minor, r) {
  const per = (c) => (r.e - r.s) / parseInt(c.way.tags.lanes, 10);
  return minor.filter((c) => serviceLanes(c.way.tags) && per(c) >= SERVICE_LANE[0] && per(c) <= SERVICE_LANE[1]).slice(0, 1);
}

// The roadway's OSM axes and the tram axes in it. Returns null (after adding an access way or a cycle track as the
// part) for a surface that is no street with lanes.
function roadwayAxes(ctx, r) {
  const { cross, tramTs, way, axisT, dir, kept } = ctx;
  const inRun = (t) => t > r.s && t < r.e;
  // (A cycle track a planimetric map's roadway had cut out at its side, towns/planimetrics.js osmTracks: an axis under it
  // is this roadway's.)
  const carvedBy = kept.filter((k) => k.carved && (Math.abs(k.e - r.s) < 0.15 || Math.abs(k.s - r.e) < 0.15));
  const onRoad = (t) => inRun(t) || carvedBy.some((k) => t > k.s && t < k.e);
  // OSM road axes in this carriageway: each lane takes the direction of the nearest one.
  const road = (c) => c.way.tags?.highway && !MINOR.has(c.way.tags.highway);
  let here = overEachOther(cross.filter((c) => onRoad(c.t) && road(c)), way);
  // A roadway surface crossed only by a track, service road or footway is an access way,
  // not a street with lanes (e.g. a sidewalk that cars may occasionally use).
  const minor = cross.filter((c) => inRun(c.t) && MINOR.has(c.way.tags?.highway));
  if (!here.length) here = laneService(minor, r);
  // …unless trams or buses use it (a pedestrian zone with public transport keeps its roadway).
  const inside = tramTs.filter(inRun);
  inside.measured = tramTs.measured;
  // A roadway in a pedestrian zone (highway=pedestrian) stays a roadway too (Bára: a pedestrian-zone
  // carriageway is not a sidewalk), as one lane both ways unless lanes are tagged.
  const transit = inside.length > 0 || minor.some((c) => c.way.tags.highway === "pedestrian" ||
    ["yes", "designated"].includes(c.way.tags.bus) || ["yes", "designated"].includes(c.way.tags.psv));
  // (The street's own: its axis crosses it, or, by default (ORTHO_P.axisroad; ?axisroad=0 turns it off), the axis fix above moved the axis
  // onto it: Lippard Avenue in San Francisco, the axis in the parking lane the curb carved, the rest a footway's. Off:
  // 1 of 290 cuts of five cities changes, too few to measure; evaluation/usa/sf/fixes/REPORT.md.)
  const ownRoad = cross.some((c) => c.way.id === way.id && inRun(c.t)) || (!!ORTHO_P.axisroad && inRun(axisT));
  if (!here.length && minor.length && !transit && !(ownRoad && !MINOR.has(way.tags.highway))) {
    const foot = minor.some((c) => ["footway", "pedestrian", "path", "steps"].includes(c.way.tags.highway));
    // A cycle way (OSM highway=cycleway, or a path for bicycles) over the surface is a cycle track: a map that
    // draws it as a roadway (Bratislava's town map, Dunajská; Bára 16. 11. 2026) does not make it an access road.
    const bike = minor.some((c) => c.way.tags.highway === "cycleway" || (c.way.tags.highway === "path" && c.way.tags.bicycle === "designated"));
    if (bike || foot || ORTHO_P.off?.has("accessroad")) ctx.segs.push({ type: bike ? (sharedBySign(minor) ? "shared_path" : "cycle_track") : foot ? "sidewalk" : "access_road", s: r.s, e: r.e, source: "dtm" });
    else ctx.segs.push(...accessParts(ctx, r, minor).map((x) => (x.type === "access_road" ? { ...x, wayId: nearestWay(minor, x) } : x)));
    return null;
  }
  if (!here.length) here = axisBeside(ctx, r, road);
  if (!here.length && !ownRoad && !inside.length) here = busRoad(ctx, r);
  if (!here.length && !ownRoad && !inside.length && !transit && yardBeside(ctx, r, road)) {
    ctx.segs.push({ type: "paved_area", s: r.s, e: r.e, source: "dtm" });
    return null;
  }
  const own = here.find((c) => c.way.id === way.id) || here[0];
  const tags = own?.way.tags || (transit ? (minor.find((c) => c.way.tags.highway === "pedestrian") || minor[0])?.way.tags : null) || way.tags || {};
  const drawn = here.length ? null : drawnDir(ctx, road);
  const axes = (here.length ? here : [{ t: axisT, way, d: drawn || dir }]).map((c) => {
    const t2 = c.way.tags || {};
    const oneway = isOnewayTags(t2) || t2.junction === "roundabout";
    const along = (c.d[0] * dir[0] + c.d[1] * dir[1] >= 0) !== (t2.oneway === "-1");
    // A pedestrian or residential zone has no lanes marked: its roadway is one lane (Bára; třída Míru in
    // Pardubice), whatever OSM counts (lanes=2 there counts the buses' contraflow).
    const zone = t2.highway === "pedestrian" || t2.highway === "living_street";
    const lanes = zone ? 1 : parseInt(t2.lanes, 10) || (oneway ? 1 : 2);
    const geomAlong = c.d[0] * dir[0] + c.d[1] * dir[1] >= 0;
    // counted: OSM counts the lanes of this way (else lanes is today's default, splitRoadway may count them by width).
    const counted = zone || !!(parseInt(t2.lanes, 10) || t2["lanes:forward"] || t2["lanes:backward"]);
    return { t: c.t, oneway, along, geomAlong, lanes, counted, id: c.way.id, tags: t2 };
  });
  const dirAt = (m) => {
    const a = axes.reduce((b, x) => (Math.abs(x.t - m) < Math.abs(b.t - m) ? x : b));
    if (a.oneway) return a.along ? "forward" : "backward";
    // Two-way: traffic keeps right, so the half left of the axis runs against the cut's street (keeping left,
    // countries/<ISO>.js leftHand: the other half; a one-way axis keeps the direction of its geometry).
    return (m > a.t) !== !!country.leftHand ? "backward" : "forward";
  };
  const lanesTotal = [...new Map(axes.map((a) => [a.id, a.lanes])).values()].reduce((x, y) => x + y, 0);
  const ownAxis = own ? axes.find((a) => a.id === own.way.id) : null;
  const half = here.length ? null : halfBesideTrams(ctx, r, way, dirAt);
  if (!half) return { here, inside, tags, axes, dirAt, lanesTotal, ownAxis };
  if (!ORTHO_P.off?.has("raillanes")) axes[0].tags = withoutRailLanes(axes[0].tags);
  const halfTags = axes[0].tags;
  const n = parseInt(halfTags[`lanes:${(half === "forward") === axes[0].along ? "forward" : "backward"}`], 10) || Math.max(1, Math.floor(axes[0].lanes / 2));
  axes[0].lanes = n;
  return { here, inside, tags: halfTags, axes, dirAt, lanesTotal: n, ownAxis, half };
}

// A two-way street mapped as one way down a tram bed, a roadway on each side of it (Ostrava, 28. října west of 1. máje):
// each roadway is one direction's, with that direction's lanes and the tags of its outer side only. Returns the
// roadway's direction, else null. ?off=tramhalves: each takes all the street's lanes and both sides' tags, as before.
const BED_AXIS = 5; // a track this near the street's axis (m)
function halfBesideTrams(ctx, r, way, dirAt) {
  const { tramTs, axisT, runs } = ctx, t = way.tags || {};
  if (ORTHO_P.off?.has("tramhalves") || isOnewayTags(t) || !CAR_ROADS.has(t.highway) || (axisT > r.s && axisT < r.e)) return null;
  const above = r.s >= axisT, other = runs.some((x) => (x.code === 700 || x.code === 701) && (above ? x.e <= axisT : x.s >= axisT));
  return other && tramTs.some((x) => Math.abs(x - axisT) < BED_AXIS) ? dirAt((r.s + r.e) / 2) : null;
}

// The side tags of the two kerbs (L: larger t) and the parking bays the neighbours stand for.
function roadwaySides(ctx, r, rw) {
  const { kept, kerbParking, center, dir, normal } = ctx;
  const { axes, tags } = rw;
  const parked = [];
  // A parking bay already measured (MTVU 704) or mapped (OSM area) next to the roadway
  // stands for the street-side parking in the tags.
  const isBay = (x) => x?.code === OSM_PARKING || isTskParking(x?.code) || x?.code === 704;
  if (isBay(kept[kept.indexOf(r) + 1])) parked.push("L");
  if (isBay(kept[kept.indexOf(r) - 1])) parked.push("R");
  // Each curb takes its side tags from the OSM axis nearest to it: on a dual carriageway
  // mapped as two one-way ways, both carriageways' right sides are the outer curbs.
  const edgeTags = (side) => {
    const at = side === "L" ? r.e : r.s;
    const a = axes.reduce((b, x) => (Math.abs(x.t - at) < Math.abs(b.t - at) ? x : b));
    const own = sideTags(a.tags || tags, (side === "L") === a.geomAlong ? "left" : "right");
    // A slip road that says nothing of cycling, joining a two-way street: the kerb keeps the street's cycle lane (Hlinky in
    // Brno, the ramp's axis lay nearest to the kerb; the street database 31. 12. 2026). ?off=bikeramp: the ramp decides.
    const st = rw.ownAxis;
    if (own.bike || !st || st.oneway || st.id === a.id || !/_link$/.test(a.tags?.highway) || Object.keys(a.tags).some((k) => k.startsWith("cycleway")) || ORTHO_P.off?.has("bikeramp")) return own;
    const street = sideTags(st.tags, (side === "L") === st.geomAlong ? "left" : "right");
    return street.bike ? { ...own, bike: street.bike, contra: street.contra, osmSide: street.osmSide, bikeColor: street.bikeColor, separation: street.separation } : own;
  };
  const sideTagsLR = { L: edgeTags("L"), R: edgeTags("R") };
  // The kerb of a half roadway at the tram bed has none of the street's side tags.
  const bed = rw.half && (r.s >= ctx.axisT ? "R" : "L");
  if (bed) sideTagsLR[bed] = { ...sideTagsLR[bed], bike: null, track: false, sharrow: false, bus: false, shareBus: false, parking: false, parkingNo: true, kerbPos: null, kerbDepth: 0 };
  // A cycle track a map measured right beside the kerb (Paris's Plan de voirie, 703) is the cycle way OSM tags on that
  // side (cycleway:<side>=lane on the road for a track beside it): no cycle lane in the roadway as well (the hostile
  // review of France: Rue de Cléry had a cycle lane 1.5 m and the map's track 1.35 m side by side). ?off=kolodvakrat.
  const besideTrack = (x) => x?.code === 703 && !ORTHO_P.off?.has("bikedouble");
  for (const [side, x] of [["L", kept[kept.indexOf(r) + 1]], ["R", kept[kept.indexOf(r) - 1]]]) {
    if (besideTrack(x) && sideTagsLR[side].bike === "cycle_lane") sideTagsLR[side] = { ...sideTagsLR[side], bike: null };
  }
  // A city's register of parking stretches (Paris, towns/france.js: points in the middle of the strip with its length,
  // depth and arrangement) decides each kerb: a stretch reaching the cut whose point lies at this kerb, inside the
  // roadway up to its depth (± KERB_PARK_TOL), is parking there; a kerb with none has no parking (the register
  // covers the whole city). Only a stretch of this street where the register names one (its nomvoie in OSM's name),
  // except on a square: the register names its sides by the streets (Place des Alpes: Bd Vincent Auriol).
  if (kerbParking) {
    const plain = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
    const name = /^(PLACE|SQUARE|CARREFOUR|ROND POINT|PARVIS|ESPLANADE) /.test(plain(tags.name)) ? "" : plain(tags.name);
    for (const [side, kerb, k] of [["L", r.e, -1], ["R", r.s, 1]]) {
      const hit = kerbParking.find((p) => {
        const a = (p.xy[0] - center[0]) * dir[0] + (p.xy[1] - center[1]) * dir[1], t = (p.xy[0] - center[0]) * normal[0] + (p.xy[1] - center[1]) * normal[1];
        const into = (t - kerb) * k;
        return Math.abs(a) <= p.len / 2 + KERB_PARK_ALONG && into >= -KERB_PARK_TOL && into <= p.w + KERB_PARK_TOL && (!p.street || !name || name.includes(plain(p.street)));
      });
      // A register that does not cover every kerb (kerbRegisterOpen, Melbourne): OSM's own parking stays (Chetwynd Street), outside the
      // part it covers whole (full: the centre) the law's estimate too (Boundary Road, Story Street), and OSM's ban holds (Grattan Street).
      if (country.kerbRegisterOpen && (hit ? sideTagsLR[side].banned : sideTagsLR[side].parking || !kerbParking.some((p) => p.full))) continue;
      sideTagsLR[side] = hit ? { ...sideTagsLR[side], parking: true, surveyed: true, parkingNo: false, parkingWidth: hit.w, parkingOrient: hit.orient, kerbPos: null, kerbDepth: 0 }
        : { ...sideTagsLR[side], parking: false, parkingNo: true, kerbPos: null, kerbDepth: 0 };
    }
  }
  return { parked, edgeTags, sideTagsLR, bed };
}

// The outer kerbs (where cars may park), the kerbs without a sidewalk in the open land and whether the street is
// divided; adds the requests for cars on the sidewalk to ctx.kerbReqs.
function roadwayKerbs(ctx, r, rw) {
  const { kept, runs, edges, inMedian, kerbReqs } = ctx;
  const { tags, parked, sideTagsLR } = rw;
  // The neighbours of the roadway, past the profile end too when the end is a real one (a building), not
  // one cut by the reach.
  const ri = kept.indexOf(r);
  const after = (x) => runs.find((y) => y.s >= x.e - 0.01 && y !== x);
  const before = (x) => [...runs].reverse().find((y) => y.e <= x.s + 0.01 && y !== x);
  const next = kept[ri + 1] || (edges.left === "open" ? null : after(r));
  const prev = kept[ri - 1] || (edges.right === "open" ? null : before(r));
  // Outer curbs, where the estimate of parked cars may go: not at a median, a tram bed or another roadway
  // (a sidewalk there or not, Bára).
  // A green strip up to 15 m with a roadway behind it is a median too (Ostrava č. 78).
  const road = (x) => x && (x.code === 700 || x.code === 701);
  const inner = (x, y) => x && (x.code === MEDIAN || x.code === 705 || road(x) || inMedian(x) || (x.code >= 400 && x.code < 500 && x.e - x.s <= 15 && road(y)));
  const kerbOpen = [["L", !inner(next, kept[ri + 2])], ["R", !inner(prev, kept[ri - 2])]].filter(([, ok]) => ok).map(([sd]) => sd);
  // Cars on the sidewalk at an outer kerb: carved out of it after the split; where a bay is measured or mapped
  // there (parked), the bay keeps its width and only takes the position from OSM.
  for (const [side, st, at] of [["L", sideTagsLR.L, r.e], ["R", sideTagsLR.R, r.s]]) {
    if (st.kerbPos && kerbOpen.includes(side)) kerbReqs.push({ side, at, w: st.kerbDepth, orient: st.parkingOrient, pos: st.kerbPos, bay: parked.includes(side) });
  }
  // Kerbs without a sidewalk outside the built-up area (Bára): no parking is estimated there.
  const kerbBare = kerbOpen.filter((sd) => !walkBeyond(ctx, r, sd, after, before, rw.edgeTags(sd), tags) && !builtUp(ctx, sd === "L" ? r.e : r.s, sd === "L" ? 1 : -1, edges[sd === "L" ? "left" : "right"]));
  // Half of a divided road: across a median or a green strip (up to 15 m) lies another roadway.
  const k = kept.indexOf(r), isRoad = (x) => x && (x.code === 701 || x.code === 700);
  const sep = (a, b) => isRoad(b) && a && (a.code === MEDIAN || inMedian(a) || (a.code >= 400 && a.code < 500 && a.e - a.s <= 15));
  const divided = sep(kept[k - 1], kept[k - 2]) || sep(kept[k + 1], kept[k + 2]);
  return { kerbOpen, kerbBare, divided };
}

// The lanes of the roadway: adds the roadway's own tags to ctx.roads and the lanes to ctx.segs.
function roadwayLanes(ctx, r, rw) {
  const { lines, noParkGuess, osmParkGive, lanesImage, inZps, roads, segs, hatchAt } = ctx;
  const { here, inside, tags, axes, dirAt, lanesTotal, ownAxis, parked, sideTagsLR, kerbOpen, kerbBare, divided } = rw;
  // Trolley wires over the street (OSM trolley_wire, or over one direction only: trolley_wire:forward /
  // :backward, Plzeň): its bus lanes carry trolleybuses (Jihlava, Brno).
  const trolley = [tags, ...axes.map((a) => a.tags)].some((t) => ["", ":forward", ":backward"].some((k) => t?.[`trolley_wire${k}`] === "yes"));
  // The class of the street by TSK (Prague): on collector and main roads (MK I, II, roads of the state) cars
  // do not park at the kerb, whatever OSM calls them, so no parking is estimated there. Elsewhere OSM decides
  // (A/B: an MK III that OSM calls tertiary had no parked cars in 5 of 6 cuts, evaluation/archive/praha-opendata).
  const cls = streetClassAt(ctx, lines, (r.s + r.e) / 2);
  const guessPark = noParkGuess || (cls && (cls.road || cls.motorway || cls.mk === 1 || cls.mk === 2)) ? false : undefined;
  // A state without street classes of its own here (Austria): the OSM highway gives the group (countries/AT.js).
  const roadClass = classGroup(cls) ?? (country.roadClassFromOsm ? osmGroup(tags.highway) : null);
  // fwd: the roadway's traffic runs along the cut's direction (undefined: not known); signs.js, a one-way roadway of a divided street.
  roads.push({ s: r.s, e: r.e, tags, fwd: ownAxis ? ownAxis.along !== (tags.oneway === "-1") : undefined });
  const noCars = carsBanned(tags) || (tags.highway === "service" && transitOnly(tags)), toBus = noCars && transitAllowed(tags);
  // A roadway with a road for cars and a busway in it (Van Ness Avenue: the general lanes' trunk and the centre-running
  // "Van Ness Bus Rapid Transit" between the same kerbs, Bára 1. 12. 2026): the lanes on the busway's side are the buses',
  // as many as the cars' ways leave (at least one, at most the busway's count), not all of them as the roadway's first
  // way says. ?off=buswaystreet: that way decides.
  const banned = mixedBanned(axes);
  const bannedOf = (x, lanes) => {
    if (!banned) return noCars && (toBus ? { type: "bus" } : { noCar: true });
    const k = banned.fromEnd ? lanes.length - 1 - lanes.indexOf(x) : lanes.indexOf(x);
    return k < banned.n(lanes.length) && (banned.bus ? { type: "bus" } : { noCar: true });
  };
  // A lane over the town's bus lane (classify.js busSpans: Paris's Couloir bus) is the buses' (2: buses and bikes).
  const busOf = (x) => x.type === "lane" && r.busSpans?.find((b) => (x.s + x.e) / 2 > b.s && (x.s + x.e) / 2 < b.e)?.bus;
  const ownBus = (x) => ({ 1: { type: "bus" }, 2: { type: "bus_bike" } })[busOf(x)];
  const parts = splitRoadway(r, { guessPark, osmParkGive, hatchAt, lanesImage, tags, trams: inside, dirAt, lanesTotal, along: (ownAxis || axes[0]).along !== (tags.oneway === "-1"), single: new Set(axes.map((a) => a.id)).size === 1, parked, sides: sideTagsLR, kerbOpen, kerbBare, inZps, axesOneway: axes.every((a) => a.oneway), axes, axisInside: here.length > 0, divided, roadClass, bed: rw.bed });
  // A surface with no way of its own (a lone track) only borrows the street's tags: nothing is missing there.
  if (here.length || rw.half) (ctx.bikeMissed ||= []).push(...missedBikes(sideTagsLR, parts), ...missedBetween(axes, r, sideTagsLR, parts, sideTags));
  const lanes = parts.filter((x) => x.type === "lane").sort((x, y) => x.s - y.s);
  // wayId: only a road whose axis lies in this roadway, else whose it is is not known.
  segs.push(...parts.map((x) => ({ ...x, wayId: here.length ? nearestWay(here, x) : undefined, ...(x.type === "lane" && bannedOf(x, lanes)), ...ownBus(x) })).map((x) => ({ ...x, mtvu: r.code,
    // Bus lanes carry trolleybuses; so does the lane of a zone closed to cars but open to public transport
    // (třída Míru in Pardubice: motor_vehicle=delivery, psv=yes).
    trolley: trolley && (x.type === "bus" || x.type === "bus_bike" || (toBus && !banned) || (x.type === "lane" && transitOnly(tags))),
    // The wires hang over the lanes (drawn in the profile).
    wires: trolley && WIRED.has(x.type), roadClass })));
}

// The axes of a roadway with both a way for cars and one closed to them: which end of the roadway (larger t) the closed
// ways keep to, whether buses use them, and how many of n lanes are theirs. null for a roadway of one kind.
function mixedBanned(axes) {
  if (ORTHO_P.off?.has("buswaystreet")) return null;
  const closed = axes.filter((a) => carsBanned(a.tags)), open = axes.filter((a) => !carsBanned(a.tags));
  if (!closed.length || !open.length) return null;
  const mean = (xs) => xs.reduce((s, a) => s + a.t, 0) / xs.length;
  const count = (xs) => [...new Map(xs.map((a) => [a.id, a.lanes])).values()].reduce((x, y) => x + y, 0);
  const own = count(closed), cars = count(open);
  return { fromEnd: mean(closed) > mean(open), bus: closed.every((a) => transitAllowed(a.tags)), n: (len) => Math.max(1, Math.min(own, len - cars)) };
}

// One roadway run (MTVU 700, 701) as parts.
export function roadwayParts(ctx, r) {
  const rw = roadwayAxes(ctx, r);
  if (!rw) return;
  Object.assign(rw, roadwaySides(ctx, r, rw));
  Object.assign(rw, roadwayKerbs(ctx, r, rw));
  roadwayLanes(ctx, r, rw);
}
