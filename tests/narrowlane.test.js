import test from "node:test";
import assert from "node:assert/strict";
import { narrowLanes } from "../app/public/derive/slivers.js";

const parts = (list) => list.map(([type, width, dir]) => ({ type, width, ...(dir && { dir }), source: "osm" }));
const say = (s) => s.map((x) => `${x.type} ${x.width}`);

test("a sliver beside rails its direction has no other lane than: driven along the rails (Merhautova)", () => {
  const s = parts([["lane", 3.55, "backward"], ["tramway", 2.8, "backward"], ["tramway", 2.8, "forward"], ["lane", 1.3, "forward"], ["parking", 2.1]]);
  narrowLanes(s);
  assert.deepEqual(say(s), ["lane 3.55", "tramway 2.8", "tram_mixed 4.1", "parking 2.1"]);
});

test("a narrow sliver joins a neighbour, from 1 m it is a shoulder", () => {
  const s = parts([["lane", 3, "forward"], ["green", 1.75], ["lane", 0.35], ["sidewalk", 3]]);
  narrowLanes(s);
  assert.deepEqual(say(s), ["lane 3", "green 2.1", "sidewalk 3"]);
  const t = parts([["parking", 2], ["lane", 1.3, "forward"], ["lane", 3, "forward"]]);
  narrowLanes(t);
  assert.deepEqual(say(t), ["parking 2", "shoulder 1.3", "lane 3"]);
});

test("a lane of 1.5 m and more stays", () => {
  const s = parts([["sharrow_lane", 1.55, "forward"], ["cycle_track", 2.1]]);
  assert.equal(narrowLanes(s), 0);
});
