// Who is drawn in a lane of a zone or on a shared space (zones.js; Bára 29. 11. 2026): in a home zone children at play,
// a pram, a cyclist and a slow car, even where the street has kerbs and sidewalks; in a shared zone people with
// shopping, a cyclist and a car, no children at play; in a cycle street cyclists in the middle of the lane and a car only
// where OSM lets cars in. The people of Streetmix, the child with a ball, the shopper and the pram adapted from them
// (streetmix/people-child-ball, people-bags, people-stroller; CC BY-SA 4.0).
import { sprite } from "./art.js";
import { ZONE_LANES } from "../zones.js";

const bike = (forward) => (forward ? "biker-01-outbound" : "biker-01-inbound");

// What stands where across the part (f: share of its width), in the order drawn: vehicles behind, people in front.
// odd: the second lane of a street of two, which shows the people the first one has no room for (no second car).
export function zoneCast(zone, { w, forward, odd, car }) {
  const auto = forward ? "car-outbound" : "car-inbound";
  if (zone === "cycle" || zone === "cycleCars") {
    // Where cars may come, one in the first lane with a cyclist beside it (both judges of 29. 11. 2026: a cyclist drawn
    // over the car was unclear).
    if (zone === "cycleCars" && car && !odd && w >= 180) return [[auto, 0.42], [bike(forward), 0.86]];
    return w >= 220 ? [[bike(true), 0.38], [bike(false), 0.62]] : [[bike(forward), 0.5]];
  }
  const [kid, other] = zone === "home" ? ["people-child-ball", "people-stroller"] : ["people-bags", "people-12"];
  if (odd) return w >= 300 ? [[bike(forward), 0.5], [other, 0.2], [kid, 0.82]] : [[other, 0.5]];
  // One lane: the car in the middle, a cyclist beside it where there is room, the people at the edges.
  return [
    ...(car && zone !== "pedestrian" && w >= 220 ? [[auto, 0.5]] : []),
    ...(w >= 450 ? [[bike(forward), 0.78]] : []),
    [kid, 0.12],
    ...(w >= 350 ? [[other, 0.9]] : []),
  ];
}

const inZone = (s) => !!s && (s.type === "shared_space" || (!!s.zone && ZONE_LANES.has(s.type)));
// g: the part's group, x and w its place (cm), top its surface; the part is segs[i] (every other part of the zone's is
// odd). False when the part is no zone's.
export function drawZone(g, segs, i, { x, w, top, forward }) {
  const s = segs[i];
  if (!inZone(s)) return false;
  if (w < 140) return true;
  const odd = segs.slice(0, i).filter(inZone).length % 2 === 1;
  for (const [name, f] of zoneCast(s.zone || "shared", { w, forward, odd, car: !s.noCar })) sprite(g, name, x + w * f, top);
  return true;
}
