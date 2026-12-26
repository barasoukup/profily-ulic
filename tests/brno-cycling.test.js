// Brno's cycling measures as tags of OSM's streets (towns/brno-cycling.js; Údolní and Tvrdého, 26. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { addCycling } from "../app/public/towns/brno-cycling.js";
import { P } from "../app/public/ortho/settings.js";

const LANE = "Vyhrazený jízdní pruh pro cyklisty - V14", SOFT = "Ochranný jízdní pruh pro cyklisty", CONTRA = "Jízda cyklistů v protisměru";
// A street drawn north along x = 0, 100 m, in metres (kx = ky = 1).
const street = (tags) => ({ type: "way", id: 1, tags: { highway: "tertiary", ...tags }, geometry: [{ lon: 0, lat: 0 }, { lon: 0, lat: 100 }] });
const measure = (typ_opatreni, ...paths) => ({ attributes: { typ_opatreni }, geometry: { paths } });
const north = (x) => [[x, -50], [x, 150]], south = (x) => [[x, 150], [x, -50]];
const run = (tags, ...measures) => {
  const e = street(tags), list = [e];
  addCycling(list, measures, 1, 1);
  assert.deepEqual(e.tags, { highway: "tertiary", ...tags }, "the cached tile keeps OSM's tags");
  return Object.fromEntries(Object.entries(list[0].tags).filter(([k]) => /cycle/.test(k)));
};

test("a measure with a line on each side is a lane on both, also against OSM's none (Údolní); ?off=brnocycle", () => {
  const go = () => run({ "cycleway:both": "no" }, measure(SOFT, north(5), south(-6)));
  assert.deepEqual(go(), { "cycleway:right": "soft_lane", "cycleway:left": "soft_lane" });
  const was = P.off;
  P.off = new Set(["brnocycle"]);
  try { assert.deepEqual(go(), { "cycleway:both": "no" }); } finally { P.off = was; }
});

test("the side: the line's place, by the axis and on a one-way street its direction (Tvrdého)", () => {
  assert.deepEqual(run({}, measure(LANE, north(-0.4))), { "cycleway:right": "lane" });
  assert.deepEqual(run({}, measure(LANE, north(-3))), { "cycleway:left": "lane" });
  assert.deepEqual(run({ oneway: "yes" }, measure(LANE, north(-3))), { "cycleway:right": "lane" });
});

test("what OSM says of a lane stays; a measure across the street or along a short part of it is not the street's", () => {
  assert.deepEqual(run({ "cycleway:left": "lane", "cycleway:right": "no" }, measure(SOFT, north(5))), { "cycleway:left": "lane", "cycleway:right": "no" });
  assert.deepEqual(run({}, measure(LANE, [[-50, 50], [50, 50]])), {});
  assert.deepEqual(run({}, measure(LANE, [[3, 0], [3, 30]])), {});
  assert.deepEqual(run({ oneway: "yes" }, measure(CONTRA, south(0))), { "oneway:bicycle": "no" });
  assert.deepEqual(run({ "cycleway:both": "no", oneway: "yes" }, measure(CONTRA, south(0))), { "cycleway:both": "no" });
});
