// The technical maps' "přidružená plocha" beside the roadway (derive/adjoining.js) and a bay beside a measured roadway (derive/lanes.js baysBeside).
import test from "node:test";
import assert from "node:assert/strict";
import { adjoiningAreas } from "../app/public/derive/adjoining.js";
import { splitRoadway } from "../app/public/derive/lanes.js";
import { roadwayParts } from "../app/public/derive/profile-roadway.js";

const area = (code, x0, x1, more) => ({ code, rings: [[[x0, -5], [x1, -5], [x1, 5], [x0, 5], [x0, -5]]], ...more });
const at = { center: [0, 0], normal: [1, 0], half: 20, axisT: 0 };
const codes = (polys) => adjoiningAreas(polys, at).map((p) => p.code);

test("an adjoining area beside the roadway is a paved area, in the roadway or under its axis it is roadway", () => {
  assert.deepEqual(codes([area(701, -3, 3), area(1003, 3, 4.5, { adjoining: true })]), [701, 1003]);
  assert.deepEqual(codes([area(701, -3, 3), area(1003, 3, 4, { adjoining: true }), area(701, 4, 7)]), [701, 701, 701]);
  assert.deepEqual(codes([area(1003, -2, 2, { adjoining: true })]), [701]);
  assert.deepEqual(codes([area(701, -3, 3), area(1003, 3, 4.5)]), [701, 1003]); // any other paved area as it was
});

const parked = (width, tags, guess = false) => {
  const all = { highway: "secondary", lanes: "3", "parking:right": "street_side", "parking:right:orientation": "parallel", ...tags };
  const parts = splitRoadway({ s: 0, e: width, code: 701, guess }, { tags: all, trams: [], dirAt: () => "forward", along: true, single: true, parked: [], lanesTotal: Number(all.lanes), axes: [], inZps: true });
  return parts.filter((p) => p.type === "parking").length;
};
test("a bay beside the carriageway takes nothing of a measured main road whose lanes would be under 3 m", () => {
  assert.equal(parked(10.46, {}), 0); // Úvoz in Brno: 2.8 m a lane with the bay, 3.5 m without
  assert.equal(parked(12.5, {}), 1); // room for both: the map's roadway takes the bay in
  assert.equal(parked(10.46, { highway: "residential" }), 1);
  assert.equal(parked(10.46, { "parking:right": "lane" }), 1);
  assert.equal(parked(10.46, {}, true), 1); // an estimated roadway
});

// A roadway surface no road of OSM crosses (derive/profile-roadway.js yardBeside), and the road each part is of (segment.wayId).
const way = (id, x, tags, y0 = -50, y1 = 50) => ({ type: "way", id, tags: { highway: "residential", ...tags }, geometry: [{ lat: y0 * 1e-5, lon: x * 1e-5 }, { lat: y1 * 1e-5, lon: x * 1e-5 }] });
const frame = { toXY: (lon, lat) => [lon * 1e5, lat * 1e5] };
const ends = { center: [0, 0], dir: [0, 1], normal: [-1, 0], axisT: 0, half: 22 };
const derive = (runs, ways) => {
  const cross = ways.map((w) => ({ way: w, t: -w.geometry[0].lon * 1e5, d: [0, 1] }));
  const ctx = { ...ends, runs, kept: runs, cross, way: ways[0], tramTs: [], lines: [], roads: [], segs: [], osm: { elements: ways }, frame, polys: [], edges: {}, inMedian: () => false, at: (t) => [-t, 0], inZps: true };
  for (const r of runs.filter((x) => x.code === 701)) roadwayParts(ctx, r);
  return ctx.segs;
};
test("a yard beside the street is no street with lanes, the street's other half is", () => {
  const street = way(1, 0, { lanes: "3" }), road = { s: -5, e: 5, code: 701 }, walk = { s: 5, e: 8, code: 702 }, yard = { s: 8, e: 19, code: 701 };
  const segs = derive([road, walk, yard], [street]);
  assert.deepEqual(segs.filter((x) => x.s >= 8).map((x) => x.type), ["paved_area"]);
  assert.ok(segs.filter((x) => x.type === "lane").every((x) => x.wayId === 1));
  // The street's roadway too narrow for its lanes: the surface beside may be its other half.
  assert.ok(derive([{ ...road, s: -2, e: 2 }, { ...walk, s: 2, e: 4 }, { ...yard, s: 4, e: 8 }], [street]).some((x) => x.s >= 4 && x.type === "lane" && !x.wayId));
  // A road of its own.
  assert.ok(derive([road, walk, yard], [street, way(2, -13, {})]).some((x) => x.s >= 8 && x.type === "lane" && x.wayId === 2));
});

// Fajtlova in Prague (way 475157693; the street database, 2. 1. 2027): highway=service, lanes=3 on 10.9 m.
test("a service road with its lanes in OSM has them, on a surface as wide as they are", () => {
  const types = (width, tags) => derive([{ s: -width / 2, e: width / 2, code: 701 }], [way(3, 0, { highway: "service", ...tags })]).map((x) => x.type);
  assert.deepEqual(types(10.9, { lanes: "3" }), ["lane", "lane", "lane"]);
  for (const [width, tags] of [[10.9, {}], [10.9, { lanes: "1" }], [5, { lanes: "2" }], [18, { lanes: "3" }], [10.9, { lanes: "3", service: "driveway" }]])
    assert.ok(types(width, tags).includes("access_road"), `${width} ${JSON.stringify(tags)}`);
});
