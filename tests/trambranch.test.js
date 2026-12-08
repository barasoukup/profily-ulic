// Turnout branches and a tram bed between two roadways (Ostrava, 28. října at 1. máje; 8. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { lanesByDirection, mergeTrackAxes, splitPairAxes, withoutBranches } from "../app/public/derive/tram.js";
import { markIslands } from "../app/public/derive/parking.js";
import { P } from "../app/public/ortho-osm.js";

const at = (t, deg) => ({ t, d: [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)] });
const tracks = (hits) => mergeTrackAxes(withoutBranches(hits, [1, 0]).map((c) => c.t));

test("odbočující větve neslijí dvě přímé koleje do jedné; ?off=trambranch jako dřív", () => {
  const hits = [at(-1.2, 1), at(0.2, 13), at(1.9, 0), at(3.4, -15)];
  assert.deepEqual(tracks(hits), [-1.2, 1.9]);
  P.off = new Set(["trambranch"]);
  assert.equal(tracks(hits).length, 1);
  P.off = null;
});

test("šikmá kolej bez přímé vedle sebe zůstává", () => {
  assert.deepEqual(tracks([at(0, 13)]), [0]);
});

test("pruh mezi vozovkami se dvěma kolejemi je tramvajové těleso, bez nich dělicí pás", () => {
  const segs = () => [{ type: "lane", s: -6, e: -2 }, { type: "paved_area", s: -2, e: 2.3, source: "dtm" }, { type: "lane", s: 2.3, e: 6 }];
  assert.deepEqual(markIslands(segs(), [], [-1.2, 1.5]).map((x) => x.type), ["lane", "tramway", "tramway", "lane"]);
  assert.deepEqual(markIslands(segs(), [], []).map((x) => x.type), ["lane", "median", "lane"]);
});

test("osa uprostřed dvoukolejky jsou obě koleje; osy po kolejích zůstanou", () => {
  assert.deepEqual(splitPairAxes([-0.63], [-1.91, 1.24]), [-1.91, 1.24]);
  assert.deepEqual(splitPairAxes([-1.9, 1.2], [-1.91, 1.24]), [-1.9, 1.2]);
  assert.deepEqual(splitPairAxes([-1.9], [-1.91, 1.24]), [-1.9]);
  assert.deepEqual(splitPairAxes([4], [-1.91, 1.24]), [4]);
});

test("vedle kolejí nejvýš tolik pruhů směru, kolik počítá OSM", () => {
  const mid = [{ type: "lane", s: 0, e: 4, dir: "forward" }, { type: "lane", s: 4, e: 8, dir: "forward" }, { type: "tram_lane", s: 8, e: 11 }, { type: "lane", s: 11, e: 14, dir: "backward" }, { type: "lane", s: 14, e: 17, dir: "backward" }];
  const out = lanesByDirection(mid, { "lanes:forward": "1", "lanes:backward": "2" }, true);
  assert.deepEqual(out.map((x) => [x.type, x.s, x.e]), [["lane", 0, 8], ["tram_lane", 8, 11], ["lane", 11, 14], ["lane", 14, 17]]);
  assert.equal(lanesByDirection(mid, {}, true).length, 5);
});
