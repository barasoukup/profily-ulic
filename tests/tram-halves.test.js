import { test } from "node:test";
import assert from "node:assert/strict";
import { sideTags } from "../app/public/derive/lanes.js";
import { withoutRailLanes } from "../app/public/derive/rail-lanes.js";
import { walkInHalf } from "../app/public/derive/road-in-walk.js";
import { cycleTrack } from "../app/public/derive/walkways.js";
import { markIslands } from "../app/public/derive/parking.js";
import { dividedByMap } from "../app/public/derive/profile-parts.js";
import { evenPairs } from "../app/public/derive/tram.js";
import { P } from "../app/public/ortho/settings.js";

const off = (name, f) => { const was = P.off; P.off = new Set([name]); try { return f(); } finally { P.off = was; } };
const TAGS = { highway: "tertiary", lanes: "5", "lanes:backward": "3", "railway:lanes:forward": "tram|no", "railway:lanes:backward": "tram|no|no",
  "access:lanes:forward": "no|yes", "access:lanes:backward": "no|yes|yes",
  "psv:lanes:backward": "yes|no|no", "turn:lanes:backward": "none|left|right" };

test("the lanes with rails leave the counts and the lists by lane", () => {
  const t = withoutRailLanes(TAGS);
  assert.deepEqual([t.lanes, t["lanes:forward"], t["lanes:backward"], t["psv:lanes:backward"], t["turn:lanes:backward"]], ["3", "1", "2", "no|no", "left|right"]);
  assert.equal(TAGS.lanes, "5");
  const plain = { highway: "tertiary", lanes: "2" };
  assert.equal(withoutRailLanes(plain), plain);
  assert.equal(withoutRailLanes({ lanes: "4", "railway:lanes:forward": "tram|no", "psv:lanes:forward": "yes|no" }).lanes, "3"); // Křenová
  const open = { lanes: "4", "railway:lanes:forward": "tram|no" }; // cars may use the lane with rails (Kounicova)
  assert.equal(withoutRailLanes(open), open);
});

// Křenová in Brno: the map's roadway beside the bed goes on to the houses, OSM's sidewalk in it.
const way = { id: 1, tags: { highway: "tertiary", lanes: "4", "railway:lanes:forward": "tram|no", "railway:lanes:backward": "tram|no",
  "access:lanes:forward": "no|yes", "access:lanes:backward": "no|yes" } };
const at = (t, id, tags) => ({ t, way: { id, tags }, d: [0, 1] });
const walk = at(-10.7, 2, { highway: "footway", footway: "sidewalk" });
const runs = [{ s: -16, e: -3.3, code: 701 }, { s: -3.3, e: 3.3, code: 705 }, { s: 3.3, e: 8.7, code: 701 }];
const read = (cross) => walkInHalf(runs, { cross, way, dir: [0, 1], axisT: 0, tramTs: [-1.5, 1.5] }, sideTags).map((r) => [r.code, r.s, +r.e.toFixed(2)]);
const same = runs.map((r) => [r.code, r.s, r.e]);

test("a half beside the tram bed with OSM's sidewalk in it is a roadway of OSM's lanes and the sidewalk", () => {
  assert.deepEqual(read([at(0, 1, way.tags), walk]), [[702, -16, -6.55], [701, -6.55, -3.3], [705, -3.3, 3.3], [701, 3.3, 8.7]]);
  assert.deepEqual(read([at(0, 1, way.tags)]), same); // no sidewalk of OSM in it
  assert.deepEqual(read([at(0, 1, way.tags), walk, at(-6, 3, { highway: "tertiary" })]), same); // a way for cars of its own
  assert.deepEqual(off("walkinhalf", () => read([at(0, 1, way.tags), walk])), same);
});

test("a cycle track of the map is what OSM's sign says: shared, or the walkers' alone", () => {
  const types = (tags) => cycleTrack({ s: -2, e: 1.9, code: 703 }, [at(0, 5, tags)], [0, 1]).map((x) => x.type);
  const shared = { highway: "cycleway", bicycle: "designated", foot: "designated", segregated: "no" };
  assert.deepEqual(types(shared), ["shared_path"]);
  assert.deepEqual(types({ highway: "footway", foot: "designated" }), ["sidewalk"]);
  assert.deepEqual(types({ highway: "footway" }), ["cycle_track"]);
  assert.deepEqual(types({ ...shared, segregated: "yes" }), ["cycle_track", "cycle_track"]);
  assert.deepEqual(off("tracksign", () => types(shared)), ["cycle_track", "cycle_track"]);
});

test("a path for cyclists between two roadways is no island", () => {
  const between = (type) => markIslands([{ type: "lane", s: 0, e: 3 }, { type, s: 3, e: 7.5 }, { type: "lane", s: 7.5, e: 11 }])[1].type;
  assert.equal(between("shared_path"), "shared_path");
  assert.equal(between("sidewalk"), "median");
  assert.equal(off("islandpath", () => between("shared_path")), "median");
});

test("a cycle track and a sidewalk of the map side by side are a divided path", () => {
  const track = { s: 8.5, e: 11.15, code: 703 }, foot = { s: 11.15, e: 12.8, code: 702 }, away = { s: 13, e: 15, code: 702 };
  assert.equal(dividedByMap([track, foot], foot), true);
  assert.equal(dividedByMap([track, foot], track), true);
  assert.equal(dividedByMap([track, away], track), false);
});

test("a double track cut into pieces no tram fits in is two equal tracks", () => {
  const cut = (segs, rails) => { evenPairs(segs, rails); return segs.map((x) => [x.type, +(x.e - x.s).toFixed(2), x.dir]); };
  const belt = () => [{ type: "lane", s: -6, e: -2 }, { type: "tramway", s: -2, e: -0.6, bed: "panels" }, { type: "tram_lane", s: -0.6, e: 4.73, dir: "backward" }];
  assert.deepEqual(cut(belt(), [-0.4, 3.2]), [["lane", 4, undefined], ["tramway", 3.37, "forward"], ["tramway", 3.37, "backward"]]);
  assert.equal(cut(belt(), [1.2]).length, 3); // one track
  assert.equal(cut([{ type: "tram_lane", s: 0, e: 3 }, { type: "tram_lane", s: 3, e: 6 }], [1.5, 4.5])[0][0], "tram_lane"); // both fit
  assert.equal(off("evenpair", () => cut(belt(), [-0.4, 3.2])[1][1]), 1.4);
});
