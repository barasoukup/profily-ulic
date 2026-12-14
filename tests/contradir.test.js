import test from "node:test";
import assert from "node:assert/strict";
import { trackAlongRoad, contraStrips } from "../app/public/derive/adjust.js";
import { cycleOwnDir } from "../app/public/derive/tags.js";

const road = () => [{ type: "sidewalk", width: 4, source: "estimate" }, { type: "lane", width: 4, dir: "forward" }, { type: "sidewalk", width: 4, source: "estimate" }];

test("cycleway:<side>:oneway counts along the way's geometry", () => {
  assert.equal(cycleOwnDir({ "cycleway:left:oneway": "-1" }, "left", true), "backward");
  assert.equal(cycleOwnDir({ "cycleway:left:oneway": "-1" }, "left", false), "forward");
  assert.equal(cycleOwnDir({ "cycleway:right:oneway": "yes" }, "right", true), "forward");
  assert.equal(cycleOwnDir({}, "left", true), null);
});

test("a contraflow track of a one-way street rides against the cars (Kronprinsessegade)", () => {
  const s = road();
  trackAlongRoad(s, { highway: "residential", oneway: "yes", "oneway:bicycle": "no", "cycleway:left": "track", "cycleway:left:oneway": "-1" });
  assert.equal(s.find((x) => x.type === "cycle_track").dir, "backward");
});

test("a side-less track with a contraflow on the left is on both sides (Bremerholm)", () => {
  const s = road();
  trackAlongRoad(s, { highway: "tertiary", oneway: "yes", "oneway:bicycle": "no", cycleway: "track", "cycleway:left:oneway": "-1" });
  assert.deepEqual(s.filter((x) => x.type === "cycle_track").map((x) => x.dir), ["backward", "forward"]);
});

test("a left track on a two-way street keeps its own direction with oneway=-1", () => {
  const s = road();
  trackAlongRoad(s, { highway: "tertiary", "cycleway:left": "track", "cycleway:left:oneway": "-1" });
  assert.equal(s.find((x) => x.type === "cycle_track").dir, "backward");
});

test("a map's strip with no direction on the contraflow side is ridden against the cars (Budovatelu)", () => {
  const s = [{ type: "parking", width: 3 }, { type: "sharrow_lane", width: 3.2, dir: "backward" }, { type: "cycle_track", width: 1.45, source: "dtm" }, { type: "parking", width: 2 }];
  assert.equal(contraStrips(s, { oneway: "yes", "oneway:bicycle": "no" }, false), 1);
  assert.equal(s[2].dir, "forward");
});

test("the second track comes out of wide lanes where it would leave no sidewalk (Bremerholm)", () => {
  const s = [{ type: "sidewalk", width: 4, source: "estimate" }, { type: "lane", width: 3.93, dir: "backward" }, { type: "lane", width: 3.93, dir: "backward" }, { type: "sidewalk", width: 1.75, source: "estimate" }];
  trackAlongRoad(s, { oneway: "yes", "oneway:bicycle": "no", cycleway: "track", "cycleway:left:oneway": "-1" }, false);
  assert.equal(s.filter((x) => x.type === "cycle_track").length, 2);
  assert.ok(s.filter((x) => x.type === "lane").every((x) => x.width >= 3));
  assert.equal(s.filter((x) => x.type === "sidewalk").length, 2);
});

test("a segregated path with no width in a wide run: the cycle half as wide as a track (tr. Osvobozeni)", async () => {
  const { sidewalkUse } = await import("../app/public/derive/walkways.js");
  const path = { t: 5, d: [0, 1], way: { id: 2, tags: { highway: "cycleway", segregated: "yes", foot: "designated" } } };
  const parts = sidewalkUse({ s: 0, e: 14 }, [path], { id: 1, tags: {} }, -5, [0, 1]);
  assert.deepEqual(parts.map((p) => [p.type, Math.round((p.e - p.s) * 100) / 100]), [["cycle_track", 2.5], ["sidewalk", 11.5]]);
  const narrow = sidewalkUse({ s: 0, e: 5 }, [{ ...path, t: 2 }], { id: 1, tags: {} }, -5, [0, 1]);
  assert.deepEqual(narrow.map((p) => p.e - p.s), [2.5, 2.5]);
});

test("a separate cycle track over an estimated edge lane goes to the edge (Berlin, Müllerstraße)", async () => {
  const { carveCycleways } = await import("../app/public/derive/adjust.js");
  const seg = (type, width, source) => ({ type, width, source });
  const s = [seg("sidewalk", 6.35, "passport"), seg("lane", 4, "osm"), seg("lane", 4, "osm"), seg("shoulder", 1.8, "estimate"), seg("paved_area", 5.2, "passport")];
  assert.equal(carveCycleways(s, [{ at: 7.7, tags: { highway: "cycleway", oneway: "yes", width: "2" } }]), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width]), [["sidewalk", 6.35], ["cycle_track", 2], ["lane", 3.9], ["lane", 3.9], ["paved_area", 5.2]]);
  // Lanes the orthophoto read stay.
  const read = [seg("sidewalk", 6, "passport"), seg("lane", 4, "orthophoto"), seg("lane", 4, "orthophoto")];
  assert.equal(carveCycleways(read, [{ at: 7, tags: { highway: "cycleway" } }]), 0);
});

test("a map's narrow parking with a separate OSM cycle track in it is that track (L Street, parktrack)", async () => {
  const { carveCycleways } = await import("../app/public/derive/adjust.js");
  const seg = (type, width, source) => ({ type, width, source });
  const s = [seg("sidewalk", 4, "dtm"), seg("parking", 3.53, "dtm"), seg("lane", 3.3, "dtm"), seg("lane", 3.3, "dtm")];
  assert.equal(carveCycleways(s, [{ at: 5.5, tags: { highway: "cycleway" } }]), 1);
  assert.deepEqual(s.map((x) => x.type), ["sidewalk", "cycle_track", "lane", "lane"]);
  // Wider than 4 m, a path open to bicycles, or a track the map has a metre off: the parking stays.
  const wide = [seg("sidewalk", 4, "dtm"), seg("parking", 5, "dtm"), seg("lane", 3.3, "dtm")];
  carveCycleways(wide, [{ at: 6, tags: { highway: "cycleway" } }]);
  assert.equal(wide[1].type, "parking");
  const path = [seg("sidewalk", 4, "dtm"), seg("parking", 3, "dtm"), seg("lane", 3.3, "dtm")];
  carveCycleways(path, [{ at: 5.5, tags: { highway: "footway", bicycle: "designated" } }]);
  assert.equal(path[1].type, "parking");
  const had = [seg("sidewalk", 4, "dtm"), seg("cycle_track", 2, "dtm"), seg("parking", 2.5, "dtm"), seg("lane", 3.3, "dtm")];
  carveCycleways(had, [{ at: 6.5, tags: { highway: "cycleway" } }]);
  assert.deepEqual(had.map((x) => x.type), ["sidewalk", "cycle_track", "parking", "lane"]);
});

test("a Berlin median under an OSM lawn is green, without the image (Müllerstraße)", async () => {
  const { medianGapsByImage } = await import("../app/public/ortho/estimate-info.js");
  const rect = (y0, y1) => [[[-20, y0], [20, y0], [20, y1], [-20, y1], [-20, y0]]];
  const median = { code: 9950, medianGap: true, rings: rect(2, 6) };
  const polys = [median, { code: 401, rings: rect(1, 7) }];
  assert.equal(medianGapsByImage(polys, [1, 0], null), 1);
  assert.equal(median.code, 401);
  // A lawn of the map itself does not tell (it is no OSM lawn), nor no lawn at all.
  const bare = { code: 9950, medianGap: true, rings: rect(2, 6) };
  assert.equal(medianGapsByImage([bare, { code: 401, passport: true, rings: rect(1, 7) }], [1, 0], null), 0);
});
