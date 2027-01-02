// The technical maps' "přidružená plocha" beside the roadway (derive/adjoining.js) and a bay beside a measured roadway (derive/lanes.js baysBeside).
import test from "node:test";
import assert from "node:assert/strict";
import { adjoiningAreas } from "../app/public/derive/adjoining.js";
import { splitRoadway } from "../app/public/derive/lanes.js";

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
