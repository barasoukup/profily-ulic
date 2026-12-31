import { test } from "node:test";
import assert from "node:assert/strict";
import { sideTags } from "../app/public/derive/lanes.js";
import { layByWays } from "../app/public/derive/slip-lane.js";
import { P } from "../app/public/ortho/settings.js";

const without = (name, run) => { const was = P.off; P.off = new Set(name.split(",")); try { return run(); } finally { P.off = was; } };
const lane = (s, e, dir = "backward") => ({ type: "lane", s, e, dir });
const way = (id, t, tags = {}, more = {}) => ({ id, t, oneway: true, counted: true, lanes: 1, along: false, geomAlong: false, tags: { oneway: "yes", lanes: "1", ...tags }, ...more });
// nábřeží Kapitána Jaroše: the street at 0 and its slip road at 5.7 (the kerb), both going back, 10 m beside the tracks.
const mid = () => [lane(-2.75, 0.58), lane(0.58, 3.91), lane(3.91, 7.24)];
const street = way(1, 0, { "cycleway:right": "lane" }), slip = way(2, 5.7, { "cycleway:right": "lane" });
const shown = (parts) => parts.map((x) => [x.type, Math.round((x.e - x.s) * 100) / 100]);

test("the street's cycle lane lies between it and its slip road, the rest is hatched", () => {
  assert.deepEqual(shown(layByWays(mid(), [street, slip], true, sideTags)), [["lane", 3.5], ["shoulder", 1.49], ["cycle_lane", 1.5], ["lane", 3.5]]);
});

test("beside tracks no more lanes than the one-way ways count", () => {
  const plain = [way(1, 0), way(2, 5.7)];
  assert.equal(layByWays(mid(), plain, true, sideTags).length, 2);
  assert.equal(layByWays(mid(), plain, false, sideTags).length, 3); // without tracks the lanes are counted elsewhere
  assert.equal(layByWays(mid(), [way(1, 0), { ...way(2, 5.7), counted: false }], true, sideTags).length, 3);
  assert.equal(layByWays(mid(), [{ ...way(1, 0), oneway: false }], true, sideTags).length, 3);
});

test("the switches keep the lanes by width", () => {
  assert.equal(without("slipbike,wayslanes", () => layByWays(mid(), [street, slip], true, sideTags)).length, 3);
});
