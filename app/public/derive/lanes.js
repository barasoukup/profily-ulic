// Lanes of a roadway: the tags of a kerb side, the split into lanes with directions, parking and the law, the lane tags.
import { advisoryPair, advisoryShare, bikeKind } from "./advisory.js";
import { bikeRoom } from "./bike-room.js";
import { country } from "../city.js";
import { P as ORTHO_P } from "../ortho-osm.js";
import { flagsOf, offOf } from "../flags.js";
import { centreLine } from "../lanes-ortho.js";
import { ORIENT } from "./parking.js";
import { cycleOwnDir, drivingLeft, isOnewayTags } from "./tags.js";
import { CAR_MIN, RAIL_HALF, TRAM_HALF, TRAM_LANE_HALF, lanesByDirection, trackPair, tramLanes } from "./tram.js";
import { TRAM_KINDS } from "./part-types.js";
import { dualCarriageways } from "./dual-roadway.js";
import { layByWays } from "./slip-lane.js";

const KERB_POSITIONS = new Set(["on_kerb", "half_on_kerb"]);

const tag = (tags, ...keys) => keys.map((k) => tags[k]).find((v) => v !== undefined);

const COLOURS = { red: "#c0503f", green: "#5f9e4a", blue: "#3f6fb0" };

export function sideTags(tags, side) {
  // New scheme: parking:<side>=lane|street_side|yes + parking:<side>:orientation; old: parking:lane:<side>=parallel…
  const parking = tag(tags, `parking:${side}`, "parking:both", `parking:lane:${side}`, "parking:lane:both");
  const orientation = tag(tags, `parking:${side}:orientation`, "parking:both:orientation") || parking;
  // Cars up on the sidewalk: parking:<side>=on_kerb|half_on_kerb (new scheme), or the old
  // parking:lane:<side>=parallel|diagonal|perpendicular with parking:lane:<side>:<orientation>=on_kerb|half_on_kerb.
  const oldPos = ORIENT[parking] ? tag(tags, `parking:lane:${side}:${parking}`, `parking:lane:both:${parking}`) : undefined;
  const kerbPos = KERB_POSITIONS.has(parking) ? parking : KERB_POSITIONS.has(oldPos) ? oldPos : null;
  const depth = orientation === "perpendicular" ? 5 : orientation === "diagonal" ? 4.5 : 2;
  // On a one-way street the side-less tags (cycleway=*, busway=*) describe its right side.
  const generic = !(isOnewayTags(tags) && side === drivingLeft(tags));
  // …except opposite_* values, which describe the contraflow on its left.
  const opposite = String(tags.cycleway || "").startsWith("opposite");
  // A side-less lane or track of a one-way street with the left side's own contraflow is on both sides (Bremerholm).
  const twin = !generic && tags[`cycleway:${side}:oneway`] === "-1" && ["lane", "track"].includes(tags.cycleway) && !ORTHO_P.off?.has("contradir");
  // cycleway=lane beside cycleway:both=no contradict each other: the lane somebody mapped wins over the "none" (Vrbenského in
  // Prague, on the orthophoto and in the note of OSM since 2020; the street database 31. 12. 2026). ?off=bikeno: "none" wins.
  const denied = tags.cycleway === "lane" && tags["cycleway:both"] === "no" && !ORTHO_P.off?.has("bikeno");
  const cycle = tag(tags, `cycleway:${side}`, ...(denied ? [] : ["cycleway:both"])) ??
    (generic || twin ? (opposite ? undefined : tags.cycleway) : opposite ? tags.cycleway : undefined);
  return {
    twin,
    parking: !kerbPos && ["lane", "street_side", "yes", "parallel", "diagonal", "perpendicular"].includes(parking),
    // Tagged as no parking here, or mapped as separate areas (which then would have crossed the cut); cars on
    // the sidewalk are no parking in the roadway either (no estimate there).
    parkingNo: !!kerbPos || ["no", "none", "separate"].includes(parking),
    banned: ["no", "none"].includes(parking) && !!tag(tags, `parking:${side}:restriction`, "parking:both:restriction"),
    // parking=street_side: a bay beside the carriageway, behind its kerb (baysBeside).
    bay: parking === "street_side",
    parkingWidth: depth,
    parkingOrient: ORIENT[orientation],
    // Cars parked up on the sidewalk: fully (on_kerb, the whole car on the sidewalk) or across the kerb
    // (half_on_kerb, half the car on the sidewalk, half in the roadway). kerbDepth: the car's depth.
    kerbPos,
    kerbDepth: kerbPos ? depth : 0,
    bike: bikeKind(cycle, tag(tags, `cycleway:${side}:lane`, "cycleway:both:lane", ...(generic ? ["cycleway:lane"] : []))),
    // A cycle track along the road, mapped on the road itself (cycleway:<side>=track; Denmark's usual way: the review of
    // 24. 11. 2026, 24 % of Copenhagen's streets), with its width where OSM has one (trackAlongRoad).
    track: cycle === "track" || cycle === "opposite_track",
    trackWidth: parseFloat(String(tag(tags, `cycleway:${side}:width`, "cycleway:both:width", ...(generic ? ["cycleway:width"] : [])) || "").replace(",", ".")) || null,
    trackOneway: tag(tags, `cycleway:${side}:oneway`, "cycleway:both:oneway", ...(generic ? ["cycleway:oneway"] : [])),
    sharrow: cycle === "shared_lane",
    // Cyclists allowed in the bus lane along this curb (vyhrazený pruh BUS + cyklisté).
    shareBus: cycle === "share_busway" || cycle === "opposite_share_busway",
    // Contraflow cycling: explicit opposite_* values, cycleway:<side>:oneway=-1, or the left side of a
    // one-way street open to cyclists both ways (oneway:bicycle=no), where the contraflow is marked.
    contra: ["opposite_lane", "opposite", "opposite_track"].includes(cycle) || tags[`cycleway:${side}:oneway`] === "-1"
      || (side === drivingLeft(tags) && isOnewayTags(tags) && tags["oneway:bicycle"] === "no" && !!cycle && cycle !== "no"),
    osmSide: side,
    bikeColor: COLOURS[tag(tags, `cycleway:${side}:surface:colour`, "cycleway:both:surface:colour", "cycleway:surface:colour")],
    // What divides the cycle lane from the traffic: cycleway:<side>:separation (or its traffic-side key :left on the
    // right side, :right on the left one; :both, or the side-less key where the side-less cycleway counts).
    separation: separatorItem(tag(tags, `cycleway:${side}:separation`, `cycleway:${side}:separation:${side === "right" ? "left" : "right"}`,
      "cycleway:both:separation", ...(generic ? ["cycleway:separation"] : []))),
    // Bus lane along this curb: busway:<side>=lane (old scheme: busway=lane for both sides).
    bus: ["lane", "opposite_lane"].includes(generic ? tag(tags, `busway:${side}`, "busway:both", "busway") : tag(tags, `busway:${side}`, "busway:both")),
  };
}

// The item of an OSM separation value (cycleway:*:separation, Bára 7. 12. 2026), or null: a flexible post (flex_post, the
// most mapped), a "zebra" hump (bump, armadillo) with or without a post, a low separation kerb, a planter, a vertical
// panel, a bollard, a concrete or steel barrier. Lines, a buffer, parking (parking_lane) and "no" draw nothing.
const SEPARATORS = [
  [/jersey|concrete/, { kind: "crash_barrier", concrete: true }], [/guard_rail/, { kind: "crash_barrier" }],
  [/planter/, { kind: "lane_divider", style: "planter" }], [/vertical_panel/, { kind: "lane_divider", style: "panel" }],
  [/(bump|armadillo).*flex_post|flex_post.*(bump|armadillo)/, { kind: "lane_divider", style: "bump_post" }],
  [/kerb|curb|kurb/, { kind: "lane_divider", style: "kerb" }], [/bump|armadillo/, { kind: "lane_divider", style: "bump" }],
  [/flex_post/, { kind: "lane_divider" }], [/bollard/, { kind: "bollard" }],
];
export function separatorItem(value) {
  const v = String(value || "").toLowerCase();
  return (v && SEPARATORS.find(([re]) => re.test(v))?.[1]) || null;
}

// The separator stands at the cycle lane's edge towards the traffic (the right side's lane lies at the low s).
function addSeparator(x, item, side) {
  if (item && !ORTHO_P.off?.has("separation")) (x.items ||= []).push({ ...item, f: side === "R" ? 0.9 : 0.1, along: 0, osm: true });
}

const BIKE_WIDTH = { cycle_lane: 1.5, advisory_cycle_lane: 1.5 }; // basic widths (Bára: the protective lane too 1.5 m)
// A bike lane next to parking includes the door-opening clearance (TP 179 tab. 2, IPR Manuál
// C.2): 1.75 m beside parallel parking, 2.0 m beside perpendicular or angled parking.
export const bikeWidth = (type, parkOrient) =>
  !parkOrient ? BIKE_WIDTH[type] : parkOrient === "parallel" ? 1.75 : 2;

export const MIN_LANE = 2.5; // narrowest driving lane kept when curb strips are carved out (m)
const OSM_LANE_GIVE = 0.3; // what each lane of an estimated roadway may give up for parking tagged in OSM (m)
// Widest driving lane before the rest becomes a shoulder / hatched area (m). ČSN 73 6110 lanes
// are 3.0–3.5 m, but Prague streets commonly have 4 m lanes (Bára: an 8 m street is two 4 m lanes,
// no shoulder); motorways and expressways 3.75 m with a hard shoulder.
export const LANE_CAP = {
  motorway: 3.75, trunk: 3.75, motorway_link: 3.75, trunk_link: 3.75,
  // Local streets: a wider lane is normal (cars pass the parked ones), no shoulder there.
  residential: 4.5, unclassified: 4.5, service: 4.5,
};
export const LANE_CAP_DEFAULT = 4;
// The cap by the class of the street (Prague: TSK's class, classGroup), before OSM's highway: on motorways and
// MK I (the main network: rapid and the main collector roads) 3.75 m, as on OSM's motorways and trunks (ČSN 73
// 6110 group A: 3.50 m lanes). A/B on the orthophoto (evaluation/archive/rules-2026-11): their marked lanes are about
// 3.5 m; a cap of 4 m for MK II and 4.5 m for MK IV did not help, so there OSM decides.
const LANE_CAP_CLASS = { motorway: 3.75, local1: 3.75 };
export const KRAJNICE_MIN = 1; // narrowest shoulder / hatched strip drawn (m)
// A roadway of two or more lanes with room to spare (a shoulder drawn beside them at the usual cap already): its lanes are
// LANE_ROOMY wide, the rest goes to the shoulder. The lines of the orthophoto on 39 such roadways of streets: lanes of 3.75 m in
// the middle (half of them 3.33-4.11), not 4-4.5 (Bára 17. 12. 2026; a visitor, Marszałkowska in Warsaw). ?off=roomylane: not.
const LANE_ROOMY = 3.75;
const roomyCap = (each, n, cap) => (n >= 2 && (each - cap) * n >= KRAJNICE_MIN && !off("roomylane") ? Math.min(cap, LANE_ROOMY) : cap);
// A living street whose OSM width is well under its roadway (Carrer del Consell de Cent in Barcelona: width=5 between
// kerbs 10.8 m apart; Bára 4. 12. 2026): the zone's lane as wide as OSM says, the rest paved at both sides, in the same
// zone (no sidewalk: there is no kerb; one surface from facade to facade stays the surface map's, zones.js). ?off=livingwidth
function livingWidth(tags, s, e, rightEdge, leftEdge) {
  if (tags.highway !== "living_street" || off("livingwidth")) return [s, e];
  const w = parseFloat(String(tags.width || "").replace(",", ".")), half = (e - s - w) / 2;
  if (!(w >= 2.5 && 2 * half >= KRAJNICE_MIN)) return [s, e];
  rightEdge.push({ type: "paved_area", s, e: s + half, source: "estimate" });
  leftEdge.unshift({ type: "paved_area", s: e - half, e, source: "estimate" });
  return [s + half, e - half];
}
// A main road whose lanes OSM does not count (no lanes, lanes:forward or lanes:backward): as many lanes as the width left for
// driving holds at about LANE_BY_WIDTH each, rounded (two-way: an even number), at least the default 1 / 2, instead of one
// or two lanes stretched to the cap with the rest a shoulder (New York's avenues: 1st Avenue 3 lanes + 2 shoulders of
// 2 m). Fitted on the OSM ways that count their lanes (1245 roadways of the replay samples, the count hidden): main
// roads 35 → 71 % right (CZ 30 → 70, Europe 39 → 70, North America 33 → 72 %), 3.7–3.9 m alike; local streets keep the
// default (86 % right, by width 75 %: a wide single lane between parked cars is usual there). Blind A/B on the orthophoto
// (27 changed cuts, 2 Sonnet judges): 11 : 8 cuts (verdicts 25 : 17), not clear, so off by default: ?lanesbywidth=1
// (Bára 1. 12. 2026; docs/profile-derivation.md, point 5).
const LANE_BY_WIDTH = 4; // (Bára 1. 12. 2026: 4 m over 3.75: as exact on the hidden-lanes test, fewer lanes too many)
const flag = flagsOf("PROFILY_OPTS"), off = offOf("PROFILY_OPTS");
const COUNT_BY_WIDTH = new Set(["motorway", "trunk", "primary", "secondary", "tertiary", "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link"]);
// The count itself: never fewer than the default, never lanes under MIN_LANE (a narrow two-way roadway stays one lane, as before).
function countByWidth(width, oneway) {
  const base = oneway ? 1 : 2;
  const n = oneway ? Math.round(width / LANE_BY_WIDTH) : 2 * Math.round(width / (2 * LANE_BY_WIDTH));
  return Math.max(1, Math.min(Math.max(base, n), Math.floor(width / MIN_LANE + 1e-9)));
}
// Is it a road whose lane count the width may give (the roadway's classes), and has OSM no lane count on it (cut-core.js hatchOnMap:
// the hatch model runs there also under a surface map, which holds no hatching; ?lanesbywidth=test the other way round: the lanes OSM counts are the truth).
export const hatchMatters = (tags, counted) => COUNT_BY_WIDTH.has(tags?.highway) && (counted === undefined || !!(tags.lanes || tags["lanes:forward"] || tags["lanes:backward"]) === counted);
// A roundabout's lanes are no count of its width; the hatching the hatch model sees (?aihatch=1) is no lane (hatchAt(s, e): metres).
const isRoundabout = (tags) => tags.junction === "roundabout" || tags.junction === "circular";
function lanesByWidth(width, oneway, ctx, [s, e], parkRoom = 0) {
  const on = flag("lanesbywidth");
  const hatch = ctx.hatchAt ? ctx.hatchAt(s, e) : null;
  // ?lanesbywidth=test: the measurement of evaluation/lane-hatch (the lanes OSM counts are the truth, the variants go to the probe).
  if (on === "test" && globalThis.__lanesProbe && ctx.single && ctx.axes?.length && COUNT_BY_WIDTH.has(ctx.tags.highway) && !ctx.trams?.length) {
    globalThis.__lanesProbe({ s, e, width, oneway, truth: ctx.axes.every((a) => a.counted) ? ctx.lanesTotal : null, hatch, roundabout: isRoundabout(ctx.tags), highway: ctx.tags.highway,
      plain: countByWidth(width, oneway), cut: countByWidth(width - (hatch >= KRAJNICE_MIN ? hatch : 0), oneway) });
  }
  if (off("lanesbywidth") || !ctx.single || !ctx.axes?.length || ctx.axes.some((a) => a.counted) || !COUNT_BY_WIDTH.has(ctx.tags.highway) || isRoundabout(ctx.tags)) return null;
  return countByWidth(width - (hatch >= KRAJNICE_MIN ? hatch : 0) - parkRoom, oneway);
}
// The room unmarked parking may take before a tertiary road's lanes are counted by its width (Bára 2. 12. 2026, Fable's user
// testing: Nezvalova in Hradec Králové, Picton Street in Auckland, Dalton Street in Napier got 3–4 lanes where 2 lanes and
// parked cars are): GUESS_PARK_W at each outer kerb the law's estimate would also try (open, with a sidewalk, no parking
// tagged there or no, no cycle lane where the state keeps cars from it, outside a paid zone). The lanes are counted on the
// rest; the room stays in the roadway (a shoulder, or the parking the model sees there). The cost: Slančíkovej in Nitra (sample
// cut 98), a tertiary road of 14 m with 4 lanes on ZBGIS's orthophoto, gets 2 lanes and shoulders again; by its width it is not
// told from Nezvalova (13.4 m, 2 lanes), and the kerb model takes its moving cars for parked ones. ?off=lanesparkfirst: the whole width.
const PARK_FIRST = new Set(["tertiary", "tertiary_link"]);
function parkRoomOf(ctx, sideL, sideR, leftEdge, rightEdge) {
  if (off("lanesparkfirst") || ctx.inZps || !PARK_FIRST.has(ctx.tags.highway)) return 0;
  let room = 0;
  for (const [side, st, strips] of [["L", sideL, leftEdge], ["R", sideR, rightEdge]]) {
    if (!(ctx.kerbOpen ?? ["L", "R"]).includes(side) || ctx.kerbBare?.includes(side) || ctx.parked?.includes(side) || st.parkingNo || st.parking) continue;
    if (strips.some((x) => x.type === "parking" || (!country.parkByCycleLane && (x.type === "cycle_lane" || x.type === "advisory_cycle_lane")))) continue;
    room += GUESS_PARK_W;
  }
  return room;
}
const BUS_FROM_SHOULDER = 2.75; // a shoulder taken for a bus lane OSM tags at that kerb (m)
// Streets where cars commonly park at the curb even where neither TSK nor OSM says so.
// Not on main streets (secondary, tertiary and up): there the curb is mostly kept free (Bára).
// Not in a residential zone (living_street, Bára): § 39 of act 361/2000 Sb. allows parking there only in marked
// places, so only parking from OSM or the city's data is drawn.
const PARK_GUESS = new Set(["residential", "unclassified"]);
const GUESS_PARK_W = 2; // estimated parallel parking strip (m)
// The classes of a state's own practice (countries/<ISO>.js parkGuessRoads; the USA: kerbside parking on avenues too, Bára
// 1. 12. 2026). ?off=usparkroads: the shared classes.
const parkGuessRoads = () => (country.parkGuessRoads && !ORTHO_P.off?.has("usparkroads") ? country.parkGuessRoads : PARK_GUESS);

// § 25 of act 361/2000 Sb. (silniční provoz): a parked car leaves a lane at least LAW_LANE wide free for each
// direction (odst. 3) and keeps LAW_RAIL from the nearest tram rail (odst. 2, from 5 to 19 h).
const LAW_RAIL = 3.5;
// The free lane by the law of the state (countries/<ISO>.js freeLane): Czechia and Slovakia 3 m per direction, Austria
// about 2.6 m (StVO § 24).
const lawLane = () => country.freeLane;
// The width the law leaves beside parked cars: the free lane per direction, or the state's own rule
// (countries/<ISO>.js lawNeed; Germany: 3.05 m to pass, the lanes kept at MIN_LANE each).
export const lawNeedFor = (oneway, lanesTotal) => (country.lawNeed ? country.lawNeed(oneway, lanesTotal, MIN_LANE) : lawLane() * Math.max(oneway ? 1 : 2, lanesTotal));

// A slight turn is drawn as the turn itself (Bára: "slight_right" with the arrow to the right).
const SLIGHT = { slight_right: "right", slight_left: "left" };
const turnList = (v) => (v ? v.split("|").map((x) => [...new Set((x || "none").split(";").map((y) => SLIGHT[y] || y))].join(";")) : null);

// Split one roadway run [s,e] into parking, bike and driving/tram lanes using OSM tags.
// ctx.dirAt(t): driving direction ("forward"/"backward" relative to the cut's street) at offset t,
// from the nearest OSM road axis, so both carriageways of a dual carriageway are right.
// ctx.along: the run's own OSM way points the same way as the cut's street (its left = our left).
// ctx.parked: sides ("L"/"R") already having a parking bay next to this run.
// The tracks lie between the two one-way carriageways of a dual road (OSM axes on both sides of them, neither with
// rails in it): { R, L } lanes of the carriageway below and above them, else null (splitRoadway).
function dualBed(axes, trams) {
  if (!axes?.length || axes.some((a) => a.tags?.embedded_rails)) return null;
  const lo = Math.min(...trams), hi = Math.max(...trams), byId = (xs) => [...new Map(xs.map((a) => [a.id, a])).values()];
  const below = byId(axes.filter((a) => a.t < lo)), above = byId(axes.filter((a) => a.t > hi));
  if (!below.length || !above.length || ![...below, ...above].every((a) => a.oneway)) return null;
  return { R: below.reduce((n, a) => n + a.lanes, 0), L: above.reduce((n, a) => n + a.lanes, 0) };
}

// Two one-way carriageways drawn as one surface: the lanes round their axes, the central reserve and the barrier between
// (dual-roadway.js). True where it laid them out. ?off=dualroad: not.
function layDualRoad(ctx, { s, e, tags, dirAt }, { rightEdge, leftEdge, mid }) {
  if (off("dualroad")) return false;
  const cap = LANE_CAP_CLASS[ctx.roadClass] ?? LANE_CAP[tags.highway] ?? LANE_CAP_DEFAULT;
  const dual = dualCarriageways({ s, e, axes: ctx.axes, dirAt, cap, shoulderMin: KRAJNICE_MIN, tags, allBarriers: !!ORTHO_P.off?.has("dualbarrier") });
  if (!dual) return false;
  rightEdge.push(...dual.right); leftEdge.unshift(...dual.left); mid.push(...dual.mid);
  if (!off("busaxes")) busOfAxes(mid, ctx.axes);
  return true;
}

// The width of the parking OSM puts in the roadway: a protective lane's pair leaves room for it.
const parkedByOsm = (sideL, sideR, parked) => [["L", sideL], ["R", sideR]].reduce((n, [side, st]) => n + (st.parking && !parked.includes(side) ? st.parkingWidth : 0), 0);
// The width of a side's cycle lane, beside the parking there (tagged or measured).
const bikeAt = (st, side, parked) => bikeWidth(st.bike, st.parking || parked.includes(side) ? st.parkingOrient || "parallel" : null);
// The tagged cycle lanes where they do not fit at their usual width (bike-room.js), the room of the tagged parking left alone.
const tightBikes = (sideL, sideR, parked, left, lanes, clear) => bikeRoom([["L", sideL], ["R", sideR]].filter(([, st]) => st.bike).map(([side, st]) => ({ side, w: bikeAt(st, side, parked) })),
  left - parkedByOsm(sideL, sideR, parked), lanes, clear);
// How many of OSM's lanes give way to a stall with `left` metres over: a stall of a register standing at the cut
// (profile-roadway.js kerbParking) is there, whatever OSM counts (La Trobe Street in Melbourne: lanes=2 counts the lane with the rails,
// beside them are the stalls and one lane). ?off=baylanes: none. The cycle lane beside them is tried again then (Bourke Street; ?off=baybike: not).
function lanesForStall(st, left, lanes, clear) {
  const w = st.parkingWidth;
  if (!st.surveyed || off("baylanes") || left >= w - 1e-9 || clear < w - 0.1) return 0;
  const n = Math.ceil((w - left) / MIN_LANE - 1e-9);
  return n < lanes ? n : 0;
}
// A bay beside the carriageway (parking=street_side) is no part of a roadway measured kerb to kerb (Úvoz in Brno, the street database
// 1. 1. 2027: a bus lane of 2.8 m, 4 m on the photo). But some maps' roadway takes the bay in (Berlin, Hamburg, Aachen, Amsterdam: four of
// seven streets on the photo), so the width tells: the bay is left out where a main road's lanes would be under BAY_LANE beside it and
// are no wider than LANE_CAP_DEFAULT without it. A local street's lanes are narrower anyway: nothing is known there. ?off=baybeside: never.
const BAY_LANE = 3, MAIN_ROAD = /^(trunk|primary|secondary|tertiary)(_link)?$/;
function baysBeside(sideL, sideR, run, ctx) {
  const bays = [["L", sideL], ["R", sideR]].filter(([side, st]) => st.bay && st.parking && !st.surveyed && !ctx.parked.includes(side)).map(([, st]) => st);
  if (!bays.length || run.guess || off("baybeside") || !MAIN_ROAD.test(ctx.tags.highway)) return [sideL, sideR];
  const out = (st) => (bays.includes(st) ? { ...st, parking: false, parkingNo: true } : st), L = out(sideL), R = out(sideR);
  const free = run.e - run.s - parkedByOsm(L, R, ctx.parked) - (L.bike ? bikeAt(L, "L", ctx.parked) : 0) - (R.bike ? bikeAt(R, "R", ctx.parked) : 0);
  const taken = bays.reduce((n, st) => n + st.parkingWidth, 0), lanes = Math.max(1, ctx.lanesTotal);
  return (free - taken) / lanes < BAY_LANE && free / lanes <= LANE_CAP_DEFAULT ? [L, R] : [sideL, sideR];
}
export function splitRoadway(run, ctx) {
  const { tags, trams, dirAt, along, single, parked, sides } = ctx;
  let s = run.s, e = run.e;
  const width = e - s;
  // OSM left/right follow the way; L/R here follow the cut's street (L = larger t).
  const [sideL, sideR] = baysBeside(sides?.L ?? sideTags(tags, along ? "left" : "right"), sides?.R ?? sideTags(tags, along ? "right" : "left"), run, ctx);
  // With tracks in the roadway a strip at the curb must also stay clear of the tram's swept space
  // (axis ± TRAM_HALF): parking or a bike lane tagged in OSM where the track runs close to the
  // curb is not there (e.g. Seifertova), the tram shares the lane with the cars up to the curb.
  const clear = trams.length
    ? { R: Math.min(...trams) - TRAM_HALF - s, L: e - Math.max(...trams) - TRAM_HALF }
    : { R: Infinity, L: Infinity };
  const edge = [];
  // Cars across the kerb (half_on_kerb, Bára 10. 11. 2026): the roadway half of the car at the curb, the other
  // half is taken from the sidewalk later (carveKerbParking). The data say the cars stand there, so they come
  // first, while one lane of MIN_LANE stays; the lanes then share what is left, as many as fit.
  let room = width - MIN_LANE;
  for (const [side, st] of [["R", sideR], ["L", sideL]]) {
    if (st.kerbPos !== "half_on_kerb" || parked.includes(side) || !(ctx.kerbOpen ?? ["L", "R"]).includes(side)) continue;
    const w = st.kerbDepth / 2;
    if (room < w - 1e-6 || clear[side] < w - 0.1) continue;
    edge.push({ side, type: "parking", w, orient: st.parkingOrient, source: "osm", position: "half_on_kerb" });
    room -= w; clear[side] -= w;
  }
  const inner = width - edge.reduce((a, x) => a + x.w, 0), pair = trams.length || (ctx.lanesImage && centreLine(ctx.lanesImage, run.s, run.e)?.found) ? null : advisoryPair([sideL, sideR], inner - parkedByOsm(sideL, sideR, parked), isOnewayTags(tags) || tags.junction === "roundabout", MIN_LANE, inner, !(tags.lanes || tags["lanes:forward"] || tags["lanes:backward"])); // a centre line seen on the photo: two lanes
  // A roadway too narrow for the tagged (or default) lanes holds as many as fit, at least one.
  let lanesTotal = pair ? 1 : Math.max(1, Math.min(ctx.lanesTotal, Math.floor(inner / MIN_LANE + 1e-9)));
  // Curb strips are added while the driving lanes keep at least MIN_LANE each.
  let left = inner - lanesTotal * MIN_LANE;
  const fits = (side, w) => left >= w - 1e-9 && clear[side] >= w - 0.1;
  const take = (side, w) => { left -= w; clear[side] -= w; };
  const shared = pair ? null : advisoryShare([sideL, sideR], left - parkedByOsm(sideL, sideR, parked), isOnewayTags(tags) || tags.junction === "roundabout", [bikeAt(sideL, "L", parked), bikeAt(sideR, "R", parked)]);
  let tight = pair || shared ? null : tightBikes(sideL, sideR, parked, left, lanesTotal, clear);
  const layBikes = () => [["L", sideL], ["R", sideR]].filter(([side, x]) => x.bike && !edge.some((y) => y.side === side && y.type === x.bike)).forEach(([side, st]) => {
    const own = tight?.find((x) => x.side === side), w = pair ?? shared ?? own?.w ?? bikeAt(st, side, parked); if (tight ? own : fits(side, w)) { edge.push({ side, type: st.bike, w }); take(side, w); } });
  layBikes(); tight = null;
  // Parking the data put there (OSM) stays when a little room is missing in an estimated roadway (the universal
  // judging, 17. 11. 2026: an estimated roadway of 4.4 m dropped the tagged parallel parking of Großer Brockhaus for
  // 0.1 m): the stall keeps its width and the lanes give up to OSM_LANE_GIVE each (the review of the port: a narrowed
  // stall was red in Návrh at once). A measured roadway (MTVU, a technical map, a town's surface map) gives as much
  // too, unless ?off=mapfill (ctx.osmParkGive, app.js mapFill; Bára 24. 11. 2026, Apollonkatu in Helsinki: YLRE's roadway
  // of 6.9 m dropped the tagged parallel parking for 0.1 m, the cars stand there; Czechia too, evaluation/archive/mapfill-cz).
  for (const [side, st] of [["L", sideL], ["R", sideR]]) {
    if (!st.parking || parked.includes(side)) continue;
    const w = st.parkingWidth, spare = lanesForStall(st, left, lanesTotal, clear[side]); lanesTotal -= spare; left += spare * MIN_LANE;
    if (fits(side, w) || ((run.guess || ctx.osmParkGive) && left + OSM_LANE_GIVE * lanesTotal >= w - 1e-6 && clear[side] >= w - 0.1)) {
      edge.push({ side, type: "parking", w, orient: st.parkingOrient });
      take(side, w); if (spare && !off("baybike")) layBikes();
    }
  }
  // Cars parked at the curb, though no data says so: a parallel strip as an estimate where the law allows it
  // (Bára): § 25(3) of act 361/2000 Sb. leaves a lane of at least LAW_LANE free for each direction, so a two-way
  // street takes it from 8 m of roadway on one side and from 10 m on both, a one-way street from 5 m and 7 m.
  // The lanes beside it keep LAW_LANE too (as many as OSM counts). Next to tracks the car keeps LAW_RAIL from the
  // nearest rail (§ 25(2), from 5 to 19 h). A sidewalk at the curb does not decide; only an outer curb counts
  // (not one at a median, a tram bed or another roadway, ctx.kerbOpen).
  // Only outside the paid parking zones (Bára): inside them TSK has surveyed every stall.
  if (!pair && !ctx.inZps && (ctx.guessPark ?? parkGuessRoads().has(tags.highway))) {
    const oneway = isOnewayTags(tags) || tags.junction === "roundabout";
    const need = lawNeedFor(oneway, lanesTotal);
    // A state whose law keeps cars off some roadways altogether (countries/<ISO>.js parkOnRoadway; Slovenia: none on a
    // two-way street without a centre line, none on a one-way carriageway of two lanes).
    let lawful = country.parkOnRoadway ? country.parkOnRoadway(tags, oneway, lanesTotal) : true;
    // The centre line, read on the orthophoto, in the place of OSM's count of lanes (countries/<ISO>.js centreLine; Bára
    // 27. 11. 2026; no photo, a tram in the roadway: not known, the rule above stands). centre.required: a
    // two-way roadway has no parking without one (Slovenia, ZPrCP čl. 65/4/12); centre.solid: where the line is solid
    // the free width is measured to it, not to the opposite kerb (čl. 65/4/10).
    const cl = country.centreLine && !oneway && !trams.length && ctx.lanesImage ? centreLine(ctx.lanesImage, run.s, run.e) : null;
    if (cl && country.centreLine.required) lawful = cl.found;
    const solidAt = cl?.found && cl.kind === "solid" && country.centreLine.solid ? cl.t : null;
    const lo = trams.length ? Math.min(...trams) - RAIL_HALF : Infinity, hi = trams.length ? Math.max(...trams) + RAIL_HALF : -Infinity;
    // Keeping left (Cyprus, Malta) cars stand along the kerb on the driver's left: on a one-way street that kerb is tried
    // first (the estimate is no part of the data, so it may sit there; review of 23. 11. 2026).
    const leftKerb = country.leftHand && oneway && dirAt((s + e) / 2) === "backward";
    const order = country.leftHand && !leftKerb ? [["L", sideL], ["R", sideR]] : [["R", sideR], ["L", sideL]];
    for (const [side, st] of order) {
      if (!lawful) break;
      if (!(ctx.kerbOpen ?? ["L", "R"]).includes(side) || ctx.kerbBare?.includes(side) || parked.includes(side) || st.parkingNo || edge.some((x) => x.side === side && x.type === "parking")) continue;
      // Switzerland (countries/CH.js parkByCycleLane: VRV Art. 19 Abs. 2): no parking on the roadway beside a cycle lane.
      if (!country.parkByCycleLane && edge.some((x) => x.side === side && (x.type === "cycle_lane" || x.type === "advisory_cycle_lane"))) continue;
      const rest = width - edge.reduce((a, x) => a + x.w, 0) - GUESS_PARK_W;
      // The car's outer side, from the curb strips of this side and the strip itself.
      const own = edge.filter((x) => x.side === side).reduce((a, x) => a + x.w, 0) + GUESS_PARK_W;
      if (solidAt !== null ? (side === "R" ? solidAt - (s + own) : (e - own) - solidAt) < lawLane() - 1e-6 : rest < need - 1e-6) continue;
      const railGap = side === "R" ? lo - (s + own) : (e - own) - hi;
      if (railGap < LAW_RAIL - 1e-6) continue;
      edge.push({ side, type: "parking", w: GUESS_PARK_W, orient: "parallel", source: "estimate" });
    }
  }
  // Parking sits at the curb, the bike lane between it and the traffic.
  edge.sort((a, b) => (a.type === "parking" ? -1 : 0) - (b.type === "parking" ? -1 : 0));
  const leftEdge = [], rightEdge = [];
  // § 25(3) holds for cars across the kerb too: the free width left beside them (lawFree), for the notice.
  const oneway = isOnewayTags(tags) || tags.junction === "roundabout";
  const lawFree = edge.some((x) => x.position) ? width - edge.reduce((a, x) => a + x.w, 0) : null;
  const lawNeed = lawNeedFor(oneway, lanesTotal);
  for (const x of edge) {
    const extra = x.position ? { position: x.position, ...(lawFree < lawNeed - 1e-6 ? { lawFree, lawNeed } : {}) } : {};
    if (x.side === "L") { leftEdge.push({ type: x.type, s: e - x.w, e, orient: x.orient, source: x.source, ...extra }); e -= x.w; }
    else { rightEdge.push({ type: x.type, s, e: s + x.w, orient: x.orient, source: x.source, ...extra }); s += x.w; }
  }
  let mid = trams.length ? tramLanes(s, e, trams, dirAt) : [];
  // All the street's lanes fit beside the tracks (Národní: lanes=2, one on each side; Spálená: lanes:forward=1
  // and lanes:backward=1): cars do not drive on the tracks, so they are a reserved tram lane in the roadway,
  // level with it (Bára; the tram in a lane with cars is OSM's embedded_rails where the lanes do not fit). Only where OSM counts the lanes, so an unmapped parking lane is not taken for one.
  // Where the lanes fit only with the tram kept to a 3.0 m lane (axis ± TRAM_LANE_HALF; Spálená: 2.4 m beside
  // the usual envelope, 2.7 m beside this one), the narrower one is taken.
  if (trams.length && (tags.lanes || tags["lanes:forward"] || tags["lanes:backward"])) {
    const lo = Math.min(...trams), hi = Math.max(...trams);
    // The lanes OSM counts include those with the rails (railway:lanes…=tram|no: Hybešova, Dukelská in Brno, lanes=4 of
    // which two are the tram's; Bára 18. 11. 2026): the cars need the rest.
    const railLanes = ["railway:lanes", "railway:lanes:forward", "railway:lanes:backward"].reduce((a, k) => a + String(tags[k] || "").split("|").filter((v) => v === "tram").length, 0);
    const fitsBeside = (m) => {
      const cars = m.filter((x) => x.type === "lane");
      const bothSides = cars.some((x) => x.e <= lo) && cars.some((x) => x.s >= hi);
      return cars.length >= Math.max(1, ctx.lanesTotal - railLanes) && (bothSides || isOnewayTags(tags));
    };
    const narrow = !fitsBeside(mid) && tramLanes(s, e, trams, dirAt, TRAM_LANE_HALF); if (narrow && fitsBeside(narrow)) mid = narrow;
    if (fitsBeside(mid)) for (const x of mid) if (x.type === "tram_mixed") x.type = "tram_lane";
    mid = lanesByDirection(mid, tags, along); // OSM's count per direction
  }
  // Tracks between the two carriageways of a dual road, which OSM maps as two one-way ways with the rails apart
  // (no embedded_rails), lie on a separate bed even where the map draws one roadway over all of it (Střelničná:
  // MTVU's 24 m roadway, the photo shows two lanes each way and a ballast bed between; Bára 23. 11. 2026).
  // Each carriageway takes its OSM lanes (up to the lane cap), the rest between is the bed.
  const sep = trams.length && dualBed(ctx.axes, trams);
  if (sep) {
    const cap = LANE_CAP_CLASS[ctx.roadClass] ?? LANE_CAP[tags.highway] ?? LANE_CAP_DEFAULT;
    const lo = Math.min(...trams) - TRAM_HALF, hi = Math.max(...trams) + TRAM_HALF;
    const wR = Math.min(lo - s, sep.R * cap), wL = Math.min(e - hi, sep.L * cap);
    if (wR >= sep.R * CAR_MIN && wL >= sep.L * CAR_MIN) {
      const src = trams.measured ? "dtm" : "osm";
      const lanesOf = (a, b, n) => Array.from({ length: n }, (_, k) => ({ type: "lane", s: a + (k * (b - a)) / n, e: a + ((k + 1) * (b - a)) / n, dir: dirAt(a + ((k + 0.5) * (b - a)) / n), source: src }));
      const bs = s + wR, be = e - wL, bed = trackPair(bs, be);
      mid = [...lanesOf(s, bs, sep.R),
        ...bed.map(([a, b, dir]) => ({ type: "tramway", s: a, e: b, dir, bed: "panels", bedSource: "estimate", source: "estimate" })),
        ...lanesOf(be, e, sep.L)];
    }
  }
  if (!trams.length && !layDualRoad(ctx, { s, e, tags, dirAt }, { rightEdge, leftEdge, mid })) {
    if (!pair) lanesTotal = Math.max(lanesTotal, lanesByWidth(e - s, isOnewayTags(tags) || tags.junction === "roundabout", ctx, [s, e], parkRoomOf(ctx, sideL, sideR, leftEdge, rightEdge)) ?? 0); // main roads OSM does not count
    // One lane on a two-way street carries both directions (no arrow).
    const twoWaySingle = !ctx.bed && lanesTotal === 1 && !isOnewayTags(tags) && tags.junction !== "roundabout";
    // Lanes wider than the cap leave the rest as a shoulder / hatched area at the curbs (estimate):
    // the technical map has no lane markings, so an even split would make 5–8 m lanes.
    const cap = roomyCap((e - s) / lanesTotal, lanesTotal, LANE_CAP_CLASS[ctx.roadClass] ?? LANE_CAP[tags.highway] ?? LANE_CAP_DEFAULT);
    const excess = (e - s) - lanesTotal * cap;
    // Strips under KRAJNICE_MIN stay in the lanes (a lane 3.7 m wide is no error); a pedestrian or residential zone is one paved roadway, no shoulder.
    const zone = tags.highway === "pedestrian" || tags.highway === "living_street";
    if (!twoWaySingle && !zone && excess >= KRAJNICE_MIN) {
      // A carriageway of a divided road has its shoulder on the outer edge, the driver's right, not along
      // the median; other roadways, one-way town streets too, at both curbs (Bára). One-way by the OSM
      // axis in this roadway, not the clicked street (a divided road's other half).
      const oneway = single && ctx.axesOneway && ctx.divided;
      const both = !ctx.bed && !oneway && excess >= 2 * KRAJNICE_MIN; // a half beside a tram bed: its rest at the bed (ctx.bed)
      const outerL = ctx.bed ? ctx.bed === "L" : oneway && dirAt((s + e) / 2) === (country.leftHand ? "forward" : "backward");
      const wR = both ? excess / 2 : outerL ? 0 : excess, wL = both ? excess / 2 : outerL ? excess : 0;
      if (wR) { rightEdge.push({ type: "shoulder", s, e: s + wR, source: "estimate" }); s += wR; }
      if (wL) { leftEdge.unshift({ type: "shoulder", s: e - wL, e, source: "estimate" }); e -= wL; }
    }
    [s, e] = livingWidth(tags, s, e, rightEdge, leftEdge); const lw = (e - s) / lanesTotal;
    // A two-way street of one OSM axis has half its lanes each way, wherever the axis lies (an axis off
    // the middle of the roadway turned both lanes one way; Jihlava, Polenská).
    // Only for an axis running in this roadway: a divided road mapped as one way on its median keeps the
    // side of the axis (Prague č. 21, 42).
    const halves = single && ctx.axisInside && !ctx.axesOneway && lanesTotal > 1;
    for (let i = 0; i < lanesTotal; i++) {
      const ls = s + i * lw, le = ls + lw;
      const half = 2 * i + 1 === lanesTotal ? null : (2 * i + 1 < lanesTotal) !== !!country.leftHand ? "forward" : "backward";
      mid.push({ type: "lane", s: ls, e: le, dir: twoWaySingle ? undefined : (halves && half) || dirAt((ls + le) / 2) });
    }
    if (single) applyLaneTags(mid, tags, along); else if (!off("busaxes")) busOfAxes(mid, ctx.axes);
  }
  // Shared lane markings (piktokoridor) sit in the lane next to the curb; cyclists ride with
  // the traffic, or against it on a contraflow side.
  const flip = (d) => (d === "backward" ? "forward" : "backward");
  // tramLanes() lists car lanes before the tram envelopes: sort so the ends are the curb lanes.
  mid = layByWays(mid, ctx.axes, trams.length > 0, sideTags);
  const curbLane = { R: mid[0], L: mid.at(-1) };
  for (const [side, st] of [["R", sideR], ["L", sideL]]) {
    const lane = curbLane[side];
    if (st.sharrow && lane?.type === "lane") {
      lane.type = "sharrow_lane";
      lane.bikeDir = cycleOwnDir(tags, st.osmSide, along) ?? (st.contra ? flip(lane.dir) : lane.dir);
    }
  }
  for (const x of [...rightEdge, ...leftEdge]) {
    if (x.type !== "cycle_lane" && x.type !== "advisory_cycle_lane") continue;
    const side = x.s >= e - 1e-6 ? "L" : "R";
    const st = side === "L" ? sideL : sideR;
    const base = curbLane[side]?.dir || ((pair || (!off("advisory") && !isOnewayTags(tags))) && (side === "L") !== !!country.leftHand ? "backward" : "forward"); // a lane of both directions has none
    x.dir = cycleOwnDir(tags, st.osmSide, along) ?? (st.contra ? flip(base) : base);
    if (st.bikeColor) x.color = st.bikeColor; addSeparator(x, st.separation, side);
  }
  // Bus lanes along the curb.
  for (const [side, st] of [["R", sideR], ["L", sideL]]) {
    const lane = curbLane[side];
    // bus:lanes / psv:lanes, when present, already placed the bus lanes lane by lane.
    const perLane = single && Object.keys(tags).some((k) => k.startsWith("bus:lanes") || k.startsWith("psv:lanes"));
    if (st.bus && !perLane && lane?.type === "lane" && mid.length > 1) lane.type = "bus";
    if (st.shareBus && lane?.type === "bus") lane.type = "bus_bike";
  }
  // A bus lane OSM tags along a kerb where all the lanes it counts are the cars' (lanes=1, oneway=yes, busway:left=lane
  // with oneway:psv=no: the contraflow bus lane of Rue La Fayette in Paris): the shoulder the cap left at that kerb, wide
  // enough for a bus, is the bus lane; contraflow on a one-way street's left (busway:<side>:oneway=-1). ?off=buskrajnice.
  if (!ORTHO_P.off?.has("busshoulder")) {
    for (const [side, st, list] of [["R", sideR, rightEdge], ["L", sideL, leftEdge]]) {
      const lane = curbLane[side], k = side === "R" ? list.at(-1) : list[0];
      if (!st.bus || lane?.type === "bus" || lane?.type === "bus_bike" || k?.type !== "shoulder" || k.e - k.s < BUS_FROM_SHOULDER) continue;
      const against = tags[`busway:${st.osmSide}:oneway`] === "-1" || (isOnewayTags(tags) && st.osmSide === drivingLeft(tags) && tags["oneway:psv"] === "no");
      k.type = st.shareBus ? "bus_bike" : "bus"; k.dir = against ? flip(lane?.dir || "forward") : lane?.dir || "forward"; k.source = "osm";
    }
  }
  // One-way street open to cyclists both ways with no marking: they share the lane in contraflow.
  const anyContra = [sideL, sideR].some((st) => st.contra);
  if (isOnewayTags(tags) && tags["oneway:bicycle"] === "no" && !anyContra) {
    const wayLeft = sideL.osmSide === drivingLeft(tags) ? "L" : "R";
    const lane = curbLane[wayLeft];
    if (lane && !lane.bikeDir) lane.bikeDir = flip(lane.dir);
  }
  return [...rightEdge, ...mid, ...leftEdge]
    .map((x) => ({ type: x.type, s: x.s, e: x.e, dir: x.dir, turn: x.turn, orient: x.orient, bikeDir: x.bikeDir, color: x.color, source: x.source || "osm",
      ...(TRAM_KINDS.has(x.type) && tags.embedded_rails === "tram" ? { embedded: true } : {}),
      ...(x.position ? { position: x.position, lawFree: x.lawFree, lawNeed: x.lawNeed } : {}), ...(x.items ? { items: x.items } : {}) }))
    .sort((a, b) => a.s - b.s);
}

// A roadway of several one-way axes (the two carriageways of a street drawn as one surface: Manchester Street in Christchurch,
// user test 2. 12. 2026, bus:lanes:forward=yes|designated on the way of the other carriageway only): the bus lanes of each
// one-way axis mark the lanes nearest to it, counted from the driver's left as applyLaneTags does. Only where the axis lists as
// many lanes as it has here. ?off=busaxes: as before (no bus lane).
function busOfAxes(lanes, axes) {
  const nearest = (l) => axes.reduce((b, x) => (Math.abs(x.t - (l.s + l.e) / 2) < Math.abs(b.t - (l.s + l.e) / 2) ? x : b));
  for (const a of axes || []) {
    if (!a.oneway || !a.tags) continue;
    const list = turnList(a.tags["bus:lanes:forward"] || a.tags["bus:lanes"] || a.tags["bus:lanes:backward"] || a.tags["psv:lanes:forward"] || a.tags["psv:lanes"]);
    if (!list) continue;
    const closed = turnList(a.tags["access:lanes:forward"] || a.tags["access:lanes"] || a.tags["motor_vehicle:lanes:forward"] || a.tags["motor_vehicle:lanes"]);
    const mine = lanes.filter((l) => l.type === "lane" && nearest(l).id === a.id);
    if (mine.length !== list.length) continue;
    const ordered = a.along ? [...mine].sort((p, q) => q.s - p.s) : [...mine].sort((p, q) => p.s - q.s);
    ordered.forEach((l, i) => { if (list[i] === "designated" || (["yes", "permissive"].includes(list[i]) && closed?.[i] === "no")) l.type = "bus"; });
  }
}

// lanes:forward / lanes:backward and turn:lanes(:forward|:backward) for a single carriageway.
// Lanes come in t order (right side of the cut's street first).
function applyLaneTags(lanes, tags, along) {
  const oneway = isOnewayTags(tags);
  const wayFwd = parseInt(tags["lanes:forward"], 10), wayBwd = parseInt(tags["lanes:backward"], 10);
  // Lanes travelling with the cut's street sit on its right (low t); keeping left on its left (high t).
  if (!oneway && wayFwd >= 0 && wayBwd >= 0 && wayFwd + wayBwd === lanes.length) {
    const ours = along ? wayFwd : wayBwd;
    lanes.forEach((l, i) => (l.dir = (country.leftHand ? i >= lanes.length - ours : i < ours) ? "forward" : "backward"));
  }
  const wayFwdTurns = turnList(tags["turn:lanes:forward"] || (oneway ? tags["turn:lanes"] : undefined));
  const wayBwdTurns = turnList(tags["turn:lanes:backward"]);
  const sameAsWay = along !== (tags.oneway === "-1");
  const fwdTurns = sameAsWay ? wayFwdTurns : wayBwdTurns;
  const bwdTurns = sameAsWay ? wayBwdTurns : wayFwdTurns;
  // turn:lanes are listed from the driver's left: for our forward lanes that is high t first,
  // for backward lanes low t first (keeping left too: there the driver's left is the kerb, high t for forward lanes).
  const fwd = lanes.filter((l) => l.dir === "forward").reverse();
  const bwd = lanes.filter((l) => l.dir === "backward");
  if (fwdTurns?.length === fwd.length) fwd.forEach((l, i) => (l.turn = fwdTurns[i]));
  if (bwdTurns?.length === bwd.length) bwd.forEach((l, i) => (l.turn = bwdTurns[i]));
  // bus:lanes / psv:lanes list lanes like turn:lanes; "designated" marks a bus lane.
  const busList = (suffix) => turnList(tags[`bus:lanes${suffix}`] || tags[`psv:lanes${suffix}`]);
  // "designated" is a bus lane; "yes" / "permissive" just let buses use an ordinary lane, unless the lane is
  // closed to other traffic (access:lanes / motor_vehicle:lanes = no, e.g. Českobrodská: bus:lanes:forward=|yes
  // with access:lanes:forward=|no).
  const closedList = (suffix) => turnList(tags[`access:lanes${suffix}`] || tags[`motor_vehicle:lanes${suffix}`] || tags[`vehicle:lanes${suffix}`]);
  const isBus = (v, closed) => v === "designated" || (["yes", "permissive"].includes(v) && closed === "no");
  const wayFwdBus = busList(":forward") || (oneway ? busList("") : null);
  const wayBwdBus = busList(":backward");
  const wayFwdClosed = closedList(":forward") || (oneway ? closedList("") : null), wayBwdClosed = closedList(":backward");
  const fwdBus = sameAsWay ? wayFwdBus : wayBwdBus, bwdBus = sameAsWay ? wayBwdBus : wayFwdBus;
  const fwdClosed = sameAsWay ? wayFwdClosed : wayBwdClosed, bwdClosed = sameAsWay ? wayBwdClosed : wayFwdClosed;
  if (fwdBus?.length === fwd.length) fwd.forEach((l, i) => { if (isBus(fwdBus[i], fwdClosed?.[i])) l.type = "bus"; });
  if (bwdBus?.length === bwd.length) bwd.forEach((l, i) => { if (isBus(bwdBus[i], bwdClosed?.[i])) l.type = "bus"; });
  // bicycle:lanes marks the bus lanes cyclists may use.
  const bikeList = (suffix) => turnList(tags[`bicycle:lanes${suffix}`]);
  const wayFwdBike = bikeList(":forward") || (oneway ? bikeList("") : null);
  const wayBwdBike = bikeList(":backward");
  const fwdBike = sameAsWay ? wayFwdBike : wayBwdBike, bwdBike = sameAsWay ? wayBwdBike : wayFwdBike;
  const bikeOk = (v) => v === "designated" || v === "yes";
  if (fwdBike?.length === fwd.length) fwd.forEach((l, i) => { if (l.type === "bus" && bikeOk(fwdBike[i])) l.type = "bus_bike"; });
  if (bwdBike?.length === bwd.length) bwd.forEach((l, i) => { if (l.type === "bus" && bikeOk(bwdBike[i])) l.type = "bus_bike"; });
  // lanes:bus / lanes:psv on a one-way street: that many lanes from the right curb, keeping left from the left
  // one (country.leftHand; Lonsdale Street in Melbourne). ?off=busleft: from the right everywhere.
  const nBus = parseInt(tags["lanes:bus"] || tags["lanes:psv"], 10);
  if (oneway && nBus > 0 && nBus < lanes.length) {
    const ours = lanes.filter((l) => l.dir === (sameAsWay ? "forward" : "backward"));
    const fromKerb = sameAsWay !== (!!country.leftHand && !off("busleft")) ? ours : [...ours].reverse();
    fromKerb.slice(0, nBus).forEach((l) => (l.type = "bus"));
  }
}
