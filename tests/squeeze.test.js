// Driving lanes are squeezed last (user test of 2. 12. 2026, Christchurch): the profiles of the three streets as the cut gave them.
import test from "node:test";
import assert from "node:assert/strict";
import { restoreCycleLanes, moveKerbsOut } from "../app/public/derive/squeeze.js";

const widths = (s) => s.map((x) => x.width);
const withOff = (name, fn) => { globalThis.PROFILY_OPTS = { off: name }; try { return fn(); } finally { delete globalThis.PROFILY_OPTS; } };

test("cyklopruh pod základní šířkou si vezme z přilehlého pruhu, jen co je nad 3 m (Riccarton Road)", () => {
  const s = [{ type: "shoulder", width: 2.47, source: "orthophoto" }, { type: "lane", width: 3.3, source: "orthophoto" }, { type: "lane", width: 4.7, source: "orthophoto" }, { type: "cycle_lane", width: 0.93, source: "osm" }];
  assert.equal(restoreCycleLanes(s), 1);
  assert.deepEqual(widths(s), [2.47, 3.3, 4.13, 1.5]);
  const narrow = [{ type: "lane", width: 3.2, source: "osm" }, { type: "cycle_lane", width: 1.2, source: "osm" }];
  restoreCycleLanes(narrow);
  assert.deepEqual(widths(narrow), [3, 1.4], "pruh zůstane na 3 m, i když cyklopruhu pořád chybí");
});

test("odhadnutá obruba ustoupí, když pruhy z OSM nevycházejí a chodník je široký (Colombo Street)", () => {
  const colombo = () => [
    { type: "sidewalk", width: 7.35, source: "estimate" }, { type: "parking", width: 2, source: "osm" }, { type: "sharrow_lane", width: 2.2, source: "osm" },
    { type: "sharrow_lane", width: 2.2, source: "osm" }, { type: "parking", width: 2, source: "osm" }, { type: "sidewalk", width: 5.6, source: "estimate" },
  ];
  const s = colombo();
  assert.equal(moveKerbsOut(s, true), 2);
  assert.deepEqual(widths(s).slice(2, 4), [2.5, 2.5]);
  const total = (x) => +widths(x).reduce((a, b) => a + b, 0).toFixed(2);
  assert.equal(total(s), total(colombo()), "obruba se jen posune, ulice zůstane stejně široká");
  assert.ok(s[0].width >= 3 && s[5].width >= 3);
  // The kerbs of a map are measured: they stay.
  const m = colombo();
  assert.equal(moveKerbsOut(m, false), 0);
  assert.deepEqual(widths(m), widths(colombo()));
  // A narrow sidewalk gives only what is above 3 m, shared by what each has.
  const t = colombo();
  t[0].width = 3.2; t[5].width = 3.1;
  moveKerbsOut(t, true);
  assert.deepEqual([t[0].width, t[5].width], [3, 3]);
});

test("vypínače cyclebase a kerbout vrátí původní šířky", () => {
  const b = [{ type: "lane", width: 4.7, source: "osm" }, { type: "cycle_lane", width: 0.93, source: "osm" }];
  withOff("cyclebase", () => assert.equal(restoreCycleLanes(b), 0));
  assert.deepEqual(widths(b), [4.7, 0.93]);
  const k = [{ type: "sidewalk", width: 7, source: "estimate" }, { type: "lane", width: 2.2, source: "osm" }, { type: "sidewalk", width: 6, source: "estimate" }];
  withOff("kerbout", () => assert.equal(moveKerbsOut(k, true), 0));
  assert.deepEqual(widths(k), [7, 2.2, 6]);
});

test("cyklopruh pod základní šířkou si vezme nejdřív z krajnice vedle (Riccarton Road)", async () => {
  const { restoreCycleLanes } = await import("../app/public/derive/squeeze.js");
  const segs = [{ type: "lane", width: 4, source: "orthophoto" }, { type: "shoulder", width: 2.47, source: "orthophoto" }, { type: "cycle_lane", width: 0.93, source: "osm" }];
  assert.equal(restoreCycleLanes(segs), 1);
  assert.deepEqual(segs.map((x) => [x.type, x.width]), [["lane", 4], ["shoulder", 1.9], ["cycle_lane", 1.5]]);
});
