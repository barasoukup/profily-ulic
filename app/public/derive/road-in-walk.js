// The cut's own street on a surface the map calls a sidewalk: one area drawn over a roadway and its sidewalk (Plzeň, Kaplířova:
// ČÚZK's technical map has the northbound half 10 m wide as "chodník"; the street database, 31. 12. 2026).
import { P as ORTHO_P } from "../ortho-osm.js";
import { country } from "../city.js";
import { withoutRailLanes } from "./rail-lanes.js";
import { CAR_ROADS, isOnewayTags } from "./tags.js";

const INSIDE = 2; // m: the way runs at least this far from the area's edges (nearer, OSM or the map may be a little off)
const LANE = 3.25, BIKE = 1.5; // m
const REST = 1.5; // m: a narrower strip beside the roadway belongs to it
const NEAR = 10; // m: a roadway this near with no way of its own is the way's, drawn a little off
const ROAD = new Set([700, 701]);

/**
 * @param {{s: number, e: number, code: number}[]} runs the surfaces along the cut
 * @param {{t: number, way: object, d: number[]}[]} cross the ways it crosses
 * @param {object} way the cut's way
 * @param {number[]} dir the street's direction
 * @param {Function} sideTags lanes.js sideTags
 */
export function roadInWalk(runs, cross, way, dir, sideTags) {
  if (ORTHO_P.off?.has("roadinwalk")) return runs;
  const cars = cross.filter((c) => CAR_ROADS.has(c.way.tags?.highway) && c.way.tags.area !== "yes");
  const own = cars.filter((c) => (c.way.id === way.id || (way.tags?.name && c.way.tags.name === way.tags.name)) && Math.abs(c.d[0] * dir[0] + c.d[1] * dir[1]) > 0.9);
  const within = (r, list) => list.filter((c) => c.t >= r.s && c.t <= r.e);
  const strayRoad = (t) => runs.some((r) => ROAD.has(r.code) && !within(r, cars).length && Math.min(Math.abs(r.s - t), Math.abs(r.e - t)) < NEAR);
  return runs.flatMap((r) => {
    const here = r.code === 702 ? within(r, own) : [];
    if (here.length !== 1 || here[0].t - r.s < INSIDE || r.e - here[0].t < INSIDE || strayRoad(here[0].t)) return [r];
    const { t, way: { tags } } = here[0];
    const width = (parseInt(tags.lanes, 10) || (isOnewayTags(tags) ? 1 : 2)) * LANE + ["left", "right"].filter((side) => sideTags(tags, side).bike).length * BIKE;
    // From the kerb where only a strip would be left there.
    let s = Math.max(r.s, t - width / 2), e = Math.min(r.e, s + width);
    if (s - r.s < REST) { s = r.s; e = Math.min(r.e, s + width); } else if (r.e - e < REST) { e = r.e; s = Math.max(r.s, e - width); }
    if (r.e - e < REST) e = r.e;
    return [{ ...r, e: s }, { ...r, s, e, code: 701, guess: true }, { ...r, s: e }].filter((x) => x.e - x.s > 0.01);
  });
}

// The half of a street beside the tram bed in its middle that the map draws as one roadway up to the houses, with OSM's sidewalk
// in it and no way for cars (Brno's map, Křenová: 12.7 m, all of it drawn as a sidewalk; the photo shows a lane at the bed; the street
// database, 31. 12. 2026). Only where OSM says that direction has lanes without rails (railway:lanes): they lie at the bed, the
// rest is the sidewalk. ?off=walkinhalf: not.
const BED_AXIS = 5; // m: a track this near the street's axis
export function walkInHalf(runs, { cross, way, dir, axisT, tramTs }, sideTags) {
  const tags = way.tags || {}, own = cross.find((c) => c.way.id === way.id);
  if (ORTHO_P.off?.has("walkinhalf") || !own || !CAR_ROADS.has(tags.highway) || isOnewayTags(tags)) return runs;
  const track = tramTs.find((t) => Math.abs(t - axisT) < BED_AXIS), at = runs.findIndex((r) => r.code === 705 && track > r.s && track < r.e);
  if (at < 0) return runs;
  const along = own.d[0] * dir[0] + own.d[1] * dir[1] >= 0;
  return runs.flatMap((r, i) => {
    if (Math.abs(i - at) !== 1 || !ROAD.has(r.code)) return [r];
    const up = i > at, inIt = cross.filter((c) => c.t > r.s && c.t < r.e && c.way.tags?.highway);
    // That side's direction of travel, seen along the way.
    const travel = (up === !!country.leftHand) === along ? "forward" : "backward";
    const free = withoutRailLanes(tags), lanes = free[`railway:lanes:${travel}`] !== tags[`railway:lanes:${travel}`] ? parseInt(free[`lanes:${travel}`], 10) : 0;
    const width = lanes * LANE + (sideTags(tags, up === along ? "left" : "right").bike ? BIKE : 0), kerb = up ? r.s + width : r.e - width;
    const beyond = (c) => c.way.tags.footway === "sidewalk" && (up ? c.t > kerb : c.t < kerb);
    if (!lanes || !inIt.length || !inIt.every(beyond) || r.e - r.s < width + REST) return [r];
    const walk = { ...r, code: 702, guess: true };
    return up ? [{ ...r, e: kerb, guess: true }, { ...walk, s: kerb }] : [{ ...walk, e: kerb }, { ...r, s: kerb, guess: true }];
  });
}
