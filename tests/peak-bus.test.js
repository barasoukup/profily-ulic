// A kerb lane the buses' only at some hours (16th Street NW, Washington): the parking strip at that direction's kerb is
// marked with the hours (derive/peak-bus.js). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { markPeakBus, peakHours } from "../app/public/derive/peak-bus.js";
import { P } from "../app/public/ortho-osm.js";
import { cleanProfile } from "../app/public/validate.js";

const profile = () => [
  { type: "sidewalk", width: 2.1 }, { type: "parking", width: 2.8 }, { type: "lane", width: 3.1, dir: "backward" },
  { type: "lane", width: 3.2, dir: "backward" }, { type: "lane", width: 3, dir: "forward" }, { type: "parking", width: 3.4 }, { type: "sidewalk", width: 2.5 },
];
const TAGS = { highway: "primary", lanes: "4", "lanes:psv:backward:conditional": "1 @ (Mo-Fr 07:00-09:30)" };

test("the hours of a conditional bus lane", () => {
  assert.equal(peakHours(TAGS, "backward"), "Mo-Fr 07:00-09:30");
  assert.equal(peakHours(TAGS, "forward"), null);
  assert.equal(peakHours({ "lanes:bus:forward:conditional": "1 @ Mo-Fr 16:00-18:30" }, "forward"), "Mo-Fr 16:00-18:30");
});

test("the parking strip at the backward lanes' kerb is marked, the other kept", () => {
  const segs = profile();
  assert.equal(markPeakBus(segs, TAGS), 1);
  assert.equal(segs[1].peakBus, "Mo-Fr 07:00-09:30");
  assert.equal(segs[5].peakBus, undefined);
});

test("a bus lane drawn already: nothing marked; ?off=peakbus: nothing", () => {
  const segs = profile();
  segs.splice(2, 0, { type: "bus", width: 3.3, dir: "backward" });
  assert.equal(markPeakBus(segs, TAGS), 0);
  P.off = new Set(["peakbus"]);
  try { assert.equal(markPeakBus(profile(), TAGS), 0); } finally { P.off = null; }
});

test("a saved profile keeps the hours on parking only", () => {
  const p = { segments: [{ type: "parking", width: 2.8, peakBus: "Mo-Fr 07:00-09:30" }, { type: "lane", width: 3, peakBus: "x" }, { type: "parking", width: 2, peakBus: "<b>" }] };
  cleanProfile(p);
  assert.deepEqual(p.segments.map((s) => s.peakBus), ["Mo-Fr 07:00-09:30", undefined, undefined]);
});

test("a one-way street: marked only where one kerb has parking; hours a saved profile drops are not marked", () => {
  const P = (w) => ({ type: "parking", width: w });
  const L = { type: "lane", width: 3, dir: "forward" };
  const tags = { "lanes:psv:forward:conditional": "1 @ (Mo-Fr 07:00-09:30)" };
  const both = [P(2), L, L, P(2)];
  assert.equal(markPeakBus(both, tags), 0);
  const one = [P(2), L, L, { type: "sidewalk", width: 2 }];
  assert.equal(markPeakBus(one, tags), 1);
  assert.equal(one[0].peakBus, "Mo-Fr 07:00-09:30");
  assert.equal(peakHours({ "lanes:bus:forward:conditional": "1 @ (Mo-Fr 07:00-09:30 \"peak\")" }, "forward"), null);
});
