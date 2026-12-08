// Turnout branches and a tram bed between two roadways (Ostrava, 28. října at 1. máje; 8. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeTrackAxes, splitPairAxes, withoutBranches } from "../app/public/derive/tram.js";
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
