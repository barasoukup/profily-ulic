import { test } from "node:test";
import assert from "node:assert/strict";
import { sideTags } from "../app/public/derive/lanes.js";
import { roadInWalk } from "../app/public/derive/road-in-walk.js";
import { P } from "../app/public/ortho/settings.js";

const way = (id, tags = {}) => ({ id, tags: { highway: "tertiary", name: "Kaplířova", oneway: "yes", ...tags } });
const at = (t, w, d = [0, 1]) => ({ t, way: w, d });
const cut = way(1), other = way(2, { lanes: "2", "cycleway:right": "soft_lane" });
// Kaplířova over ČÚZK's map: the cut's own half has its roadway, the other lies in a "sidewalk" 10.35 m wide.
const runs = [{ s: -10, e: -6, code: 701 }, { s: 5, e: 15.35, code: 702 }];
const shown = (list) => list.map((r) => [r.code, Math.round(r.s * 100) / 100, Math.round(r.e * 100) / 100]);
const read = (cross, list = runs) => shown(roadInWalk(list, cross, cut, [0, 1], sideTags));

test("a street inside a sidewalk of the map gets its roadway by OSM's lanes, the rest stays a sidewalk", () => {
  assert.deepEqual(read([at(-8, cut), at(8.1, other)]), [[701, -10, -6], [701, 5, 13], [702, 13, 15.35]]);
});

test("the sidewalk stays where the way is another street, crosses it, runs at its edge or has its roadway beside it", () => {
  const same = shown(runs);
  assert.deepEqual(read([at(-8, cut), at(8.1, way(3, { name: "Jiná" }))]), same);
  assert.deepEqual(read([at(-8, cut), at(8.1, other, [1, 0])]), same);
  assert.deepEqual(read([at(-8, cut), at(6, other)]), same);
  const beside = [...runs, { s: 15.35, e: 22, code: 701 }];
  assert.deepEqual(read([at(-8, cut), at(8.1, other)], beside), shown(beside));
});

test("?off=roadinwalk keeps the map's sidewalk", () => {
  const was = P.off;
  P.off = new Set(["roadinwalk"]);
  try { assert.deepEqual(read([at(-8, cut), at(8.1, other)]), shown(runs)); } finally { P.off = was; }
});
