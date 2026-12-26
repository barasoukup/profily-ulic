// A tagged cycle lane in the narrow strip between tram tracks and the kerb (derive/rail-cycle.js; Údolní, 26. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleBesideRails } from "../app/public/derive/rail-cycle.js";
import { P } from "../app/public/ortho/settings.js";

const street = (w = 2.45) => [["sidewalk", 2], ["parking", 2], ["lane", 2.3, "backward"], ["tramway", 2.8, "backward"], ["tramway", 2.8, "forward"], ["lane", w, "forward"], ["parking", 2]]
  .map(([type, width, dir]) => ({ type, width, ...(dir && { dir }) }));
const say = (s) => s.map((x) => `${x.type} ${x.width}`).join(" | ");
const BOTH = { "cycleway:left": "soft_lane", "cycleway:right": "soft_lane" };

test("the strip is the cycle lane and cars drive along the rails (Údolní); ?off=railbike", () => {
  const s = street();
  assert.equal(cycleBesideRails(s, BOTH, true), 2);
  assert.equal(say(s), "sidewalk 2 | parking 2 | advisory_cycle_lane 1.75 | tram_mixed 3.35 | tram_mixed 3.5 | advisory_cycle_lane 1.75 | parking 2");
  assert.deepEqual([s[2].dir, s[5].dir], ["backward", "forward"]);
  const was = P.off;
  P.off = new Set(["railbike"]);
  try { assert.equal(cycleBesideRails(street(), BOTH, true), 0); } finally { P.off = was; }
});

test("only the tagged side, by the way's direction; a full lane, a one-way street and an untagged one stay", () => {
  const a = street(), b = street();
  assert.equal(cycleBesideRails(a, { "cycleway:right": "lane" }, true), 1);
  assert.equal(a[5].type, "cycle_lane");
  assert.equal(cycleBesideRails(b, { "cycleway:right": "lane" }, false), 1);
  assert.equal(b[2].type, "cycle_lane");
  assert.equal(cycleBesideRails(street(3.2), { "cycleway:right": "lane" }, true), 0);
  assert.equal(cycleBesideRails(street(), { ...BOTH, oneway: "yes" }, true), 0);
  assert.equal(cycleBesideRails(street(), {}, true), 0);
});

test("a street without rails, its first part a lane, stays (Aarhus, Sydhavnsgade)", () => {
  const s = [{ type: "lane", width: 2.8, dir: "backward" }, { type: "lane", width: 2.8, dir: "forward" }];
  assert.equal(cycleBesideRails(s, BOTH, true), 0);
  assert.equal(s.length, 2);
});
