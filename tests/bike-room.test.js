import { test } from "node:test";
import assert from "node:assert/strict";
import { bikeFloor, bikeFromWalk, bikeRoom, missedBetween, missedBikes } from "../app/public/derive/bike-room.js";
import { sideTags } from "../app/public/derive/lanes.js";
import { sidewalkUse } from "../app/public/derive/walkways.js";
import { P } from "../app/public/ortho/settings.js";

const FREE = { L: Infinity, R: Infinity }, both = [{ side: "L", w: 1.5 }, { side: "R", w: 1.5 }];
const without = (name, run) => { const was = P.off; P.off = new Set([name]); try { return run(); } finally { P.off = was; } };

test("two tagged cycle lanes a little too wide for the roadway are both drawn narrower (Třídvorská, Kolín)", () => {
  assert.deepEqual(bikeRoom(both, 2.1, 2, FREE), [{ side: "L", w: 1.2 }, { side: "R", w: 1.2 }]);
  assert.deepEqual(bikeRoom(both, 2.8, 2, FREE).map((x) => x.w), [1.4, 1.4]);
  assert.equal(bikeRoom(both, 3, 2, FREE), null);
  assert.equal(bikeRoom(both, 1.7, 2, FREE), null); // the cars would have under 2.2 m each
  assert.equal(without("bikeroom", () => bikeRoom(both, 2.1, 2, FREE)), null);
});

test("beside tracks 1.2 m between the tram and the kerb are enough (Bubenské nábřeží, Prague)", () => {
  assert.deepEqual(bikeRoom(both, 6.4, 2, { L: 3.8, R: 1.32 }), [{ side: "L", w: 1.5 }, { side: "R", w: 1.32 }]);
  assert.deepEqual(bikeRoom([both[1]], 6.4, 2, { L: 3.8, R: 1.1 }), null);
});

test("a cycle lane the orthophoto's lines made too narrow takes from the widest lanes, down to 2.2 m", () => {
  const row = (...w) => w.map((width, i) => ({ type: i && i < w.length - 1 ? "lane" : "cycle_lane", width, source: "osm" }));
  const a = row(0.64, 2.63, 2.75, 1.09);
  assert.equal(bikeFloor(a), 2);
  assert.deepEqual([a[0].width, a[3].width], [1.2, 1.2]);
  assert.ok(Math.abs(a.reduce((n, x) => n + x.width, 0) - 7.11) < 1e-6);
  const b = row(0.6, 2.3, 2.2, 1.2); bikeFloor(b);
  assert.deepEqual(b.map((x) => x.width), [0.7, 2.2, 2.2, 1.2]);
});

test("a tagged cycle lane that found no room is told in the output", () => {
  const sides = { L: { bike: "cycle_lane" }, R: { bike: "cycle_lane" } };
  assert.deepEqual(missedBikes(sides, [{ type: "cycle_lane", s: 0, e: 1.5 }, { type: "lane", s: 1.5, e: 4.5 }]), [{ side: "left", type: "cycle_lane", reason: "room" }]);
});

test("cycleway=lane wins over cycleway:both=no (Vrbenského, Prague)", () => {
  const tags = { highway: "secondary", cycleway: "lane", "cycleway:both": "no" };
  assert.equal(sideTags(tags, "left").bike, "cycle_lane");
  assert.equal(sideTags({ ...tags, cycleway: undefined }, "left").bike, null);
  assert.equal(without("bikeno", () => sideTags(tags, "left").bike), null);
});

test("a way for cyclists alone just beside a sidewalk is its cycle track (Havlíčkovo nábřeží, Ostrava)", () => {
  const cross = [{ t: 0.02, d: [0, 1], way: { id: 1, tags: { highway: "cycleway", foot: "no" } } }], r = { s: 0.77, e: 5.42 };
  const parts = sidewalkUse(r, cross, { id: 2, tags: {} }, 0, [0, 1]);
  assert.deepEqual(parts.map((x) => x.type), ["cycle_track", "cycle_track", "sidewalk"]);
  assert.deepEqual(without("biketrack", () => sidewalkUse(r, cross, { id: 2, tags: {} }, 0, [0, 1])).map((x) => x.type), ["sidewalk"]);
});

test("a cycle lane with no room in a measured roadway lies in the wide sidewalk behind the kerb (Matiční, Ostrava)", () => {
  const street = (walk, source = "dtm") => ({ segments: [{ type: "sidewalk", width: walk, source }, { type: "lane", width: 2.6, dir: "forward", source: "osm" }], bikeMissed: [{ side: "left", type: "cycle_lane", reason: "room", contra: true }] });
  const a = street(5.05);
  assert.equal(bikeFromWalk(a), 1);
  assert.deepEqual(a.segments.map((x) => [x.type, x.width, x.dir]), [["sidewalk", 3.55, undefined], ["cycle_lane", 1.5, "backward"], ["lane", 2.6, "forward"]]);
  assert.equal(a.bikeMissed, undefined);
  for (const b of [street(3.2), street(5.05, "estimate")]) { assert.equal(bikeFromWalk(b), 0); assert.equal(b.bikeMissed.length, 1); }
  assert.equal(without("bikewalk", () => bikeFromWalk(street(5.05))), 0);
});

test("a cycle lane between two ways of one roadway that is not drawn is told (Ke Štvanici, Prague)", () => {
  const street = { id: 1, t: 0, geomAlong: true, tags: { highway: "tertiary", "cycleway:left": "soft_lane" } }, other = { id: 2, t: 8, geomAlong: false, tags: { highway: "residential", oneway: "yes" } };
  const run = { s: -5, e: 11 }, sides = { L: { bike: null }, R: { bike: null } }, lanes = [{ type: "lane", s: -5, e: 3 }, { type: "lane", s: 3, e: 11 }];
  assert.deepEqual(missedBetween([street, other], run, sides, lanes, sideTags), [{ side: "left", type: "advisory_cycle_lane", reason: "between" }]);
  assert.deepEqual(missedBetween([street], run, sides, lanes, sideTags), []);
  assert.deepEqual(missedBetween([street, other], run, sides, [...lanes, { type: "advisory_cycle_lane", s: 2, e: 3.5 }], sideTags), []);
});
