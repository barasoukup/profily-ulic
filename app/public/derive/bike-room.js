// A cycle lane OSM tags is never dropped for a few centimetres (the street database, 31. 12. 2026: of 59 Czech streets with
// one, 4 drew it on one side only): how wide the tagged lanes of a roadway are where they do not fit at their usual width,
// and which of them found no room at all.
import { P as ORTHO_P } from "../ortho/settings.js";

const BIKE_MIN = 1.2; // m: the narrowest cycle lane drawn from a tag (advisory.js WIDTH_MIN)
const LANE_GIVE = 0.3; // m: what each lane of cars gives up for it at most (lanes.js OSM_LANE_GIVE, the same for tagged parking)

/**
 * The widths of the tagged cycle lanes where they do not fit, else null (the usual rules decide).
 * Without tracks the lanes share what the cars leave, down to BIKE_MIN; the cars' lanes then give up to LANE_GIVE each
 * (Třídvorská in Kolín: 7.1 m, both lanes narrow on the orthophoto). Beside tracks only the strip between the tram's
 * envelope and the kerb counts (Bubenské nábřeží in Prague: 1.32 m). ?off=bikeroom: a lane that does not fit goes.
 * @param {{side: "L"|"R", w: number}[]} want the tagged lanes and their usual widths
 * @param {number} left the metres over beside the cars' lanes and the tagged parking
 * @param {number} lanes how many lanes of cars
 * @param {{L: number, R: number}} clear the free strip beside the tracks, Infinity without them
 */
export function bikeRoom(want, left, lanes, clear) {
  if (ORTHO_P.off?.has("bikeroom") || !want.length) return null;
  const strips = want.map((x) => ({ ...x, w: Math.min(x.w, Math.max(clear[x.side], 0)) })).filter((x) => x.w >= BIKE_MIN - 1e-9);
  if (!strips.length) return null;
  const sum = strips.reduce((n, x) => n + x.w, 0);
  if (left >= sum - 1e-9) return strips.some((x) => x.w < want.find((y) => y.side === x.side).w - 0.1 - 1e-9) ? strips : null;
  const each = Math.max(BIKE_MIN, left / strips.length);
  if (each * strips.length > left + LANE_GIVE * lanes + 1e-9) return null;
  return strips.map((x) => ({ side: x.side, w: Math.min(x.w, each) }));
}

/** The tagged cycle lanes of a roadway that are not among its parts, for the output (Profile.bikeMissed). */
export function missedBikes(sides, parts) {
  const middle = (Math.min(...parts.map((x) => x.s)) + Math.max(...parts.map((x) => x.e))) / 2;
  return ["L", "R"].filter((side) => sides[side].bike && !parts.some((x) => x.type === sides[side].bike && (x.s + x.e) / 2 > middle === (side === "L")))
    .map((side) => ({ side: side === "L" ? "left" : "right", type: sides[side].bike, reason: "room", ...(sides[side].contra && { contra: true }) }));
}

/**
 * The cycle lanes OSM tags on a side of a way that faces another way of the same roadway and that are not drawn there (Ke
 * Štvanici in Prague: a two-way street and a one-way one in one surface, the lane between them; the street database 31. 12. 2026).
 * @param {object[]} axes the roadway's ways (profile-roadway.js roadwayAxes)
 * @param {{s: number, e: number}} run the roadway
 * @param {object} sides the tags of its two kerbs, L and R
 * @param {object[]} parts what was drawn
 * @param {Function} sideTags lanes.js sideTags
 */
export function missedBetween(axes, run, sides, parts, sideTags) {
  const ways = [...new Map(axes.map((a) => [a.id, a])).values()], inner = [];
  if (ways.length < 2) return [];
  const nearest = (t) => axes.reduce((b, x) => (Math.abs(x.t - t) < Math.abs(b.t - t) ? x : b));
  for (const a of ways) for (const osm of ["left", "right"]) {
    const st = sideTags(a.tags, osm), side = (osm === "left") === a.geomAlong ? "L" : "R", kerb = nearest(side === "L" ? run.e : run.s);
    // The kerb's own way, or a kerb that took this street's lane over (bikeramp): missedBikes tells.
    if (!st.bike || kerb.id === a.id || (sides[side].bike && !sideTags(kerb.tags, (side === "L") === kerb.geomAlong ? "left" : "right").bike)) continue;
    inner.push({ side: side === "L" ? "left" : "right", type: st.bike, reason: "between", ...(st.contra && { contra: true }) });
  }
  const atKerbs = 2 - ["L", "R"].filter((k) => !sides[k].bike).length - missedBikes(sides, parts).length;
  return inner.slice(Math.max(0, parts.filter((x) => BIKES.has(x.type)).length - atKerbs));
}

const ROAD = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "shoulder"]);
const LANE_WIDTH = 1.5, WALK_KEEPS = 2; // m: the cycle lane, and what the sidewalk keeps beside it

/**
 * A tagged cycle lane that found no room in a measured roadway lies in the wide sidewalk the map draws right behind that kerb: on
 * a paving of its own the map counts to the sidewalk (Matiční in Ostrava: a roadway of 2.6 m, a "sidewalk" of 5.05 m). On the
 * finished profile, left to right; what was placed leaves bikeMissed. ?off=bikewalk: the lane stays missing.
 * @returns {number} how many cycle lanes were placed
 */
export function bikeFromWalk(profile) {
  const segments = profile.segments, missed = profile.bikeMissed || [];
  if (ORTHO_P.off?.has("bikewalk")) return 0;
  const placed = missed.filter((m) => {
    if (m.reason !== "room") return false;
    const left = m.side === "left", i = left ? segments.findIndex((x) => ROAD.has(x.type)) : segments.findLastIndex((x) => ROAD.has(x.type));
    const lane = segments[i], walk = segments[left ? i - 1 : i + 1];
    if (!lane || walk?.type !== "sidewalk" || walk.source !== "dtm" || walk.width < LANE_WIDTH + WALK_KEEPS) return false;
    walk.width = Math.round((walk.width - LANE_WIDTH) * 100) / 100;
    const dir = !lane.dir || !m.contra ? lane.dir : lane.dir === "forward" ? "backward" : "forward";
    segments.splice(left ? i : i + 1, 0, { type: m.type, width: LANE_WIDTH, source: "osm", ...(dir && { dir }) });
    return true;
  });
  if (placed.length) profile.bikeMissed = missed.filter((m) => !placed.includes(m));
  if (!profile.bikeMissed?.length) delete profile.bikeMissed;
  return placed.length;
}

const LANE_LEAST = 2.2; // m: a lane of cars beside a tagged cycle lane keeps this (MIN_LANE less LANE_GIVE)
const CARS = new Set(["lane", "sharrow_lane"]), BIKES = new Set(["cycle_lane", "advisory_cycle_lane"]);
const DRAWN = new Set([undefined, "osm", "estimate", "orthophoto"]); // widths of the app's own, not measured or the user's

/**
 * A tagged cycle lane that the orthophoto's lines left under BIKE_MIN takes what it lacks from the widest lanes of the same
 * roadway (Třídvorská in Kolín: 0.64 m beside lanes of 2.63 and 2.75 m). On the finished parts, left to right.
 * @returns {number} how many cycle lanes got wider
 */
export function bikeFloor(segments) {
  if (ORTHO_P.off?.has("bikeroom")) return 0;
  const cm = (x) => Math.round(x * 100) / 100, along = (x) => x && (CARS.has(x.type) || BIKES.has(x.type));
  let n = 0;
  segments.forEach((bike, i) => {
    if (!BIKES.has(bike.type) || bike.source !== "osm" || bike.width >= BIKE_MIN - 0.005) return;
    const lanes = [];
    for (const step of [1, -1]) for (let k = i + step; along(segments[k]); k += step) if (CARS.has(segments[k].type) && DRAWN.has(segments[k].source)) lanes.push(segments[k]);
    const need = Math.round((BIKE_MIN - bike.width) * 100);
    let given = 0;
    for (; given < need && lanes.length; given++) {
      const widest = lanes.reduce((a, b) => (b.width > a.width ? b : a));
      if (widest.width < LANE_LEAST + 0.01) break;
      widest.width = cm(widest.width - 0.01);
    }
    bike.width = cm(bike.width + given / 100);
    if (given) n++;
  });
  return n;
}
