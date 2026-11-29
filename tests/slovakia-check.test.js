// Fixes from the check of 1000 Slovak cuts (evaluation/slovakia/check/REPORT.md, Bára 16. 11. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { splitTwoWayLane, capWideLanes } from "../app/public/derive.js";

const seg = (type, width, extra = {}) => ({ type, width, source: "orthophoto", ...extra });

test("obousměrka s jedním pruhem od 5 m má dva pruhy, jednosměrka a lanes=1 ne", () => {
  const s = [seg("sidewalk", 2), seg("lane", 6), seg("sidewalk", 2)];
  assert.equal(splitTwoWayLane(s, { highway: "residential" }), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width, x.dir]), [["sidewalk", 2, undefined], ["lane", 3, "backward"], ["lane", 3, "forward"], ["sidewalk", 2, undefined]]);
  assert.equal(splitTwoWayLane([seg("lane", 4.9)], { highway: "residential" }), 0);
  assert.equal(splitTwoWayLane([seg("lane", 6)], { highway: "residential", oneway: "yes" }), 0);
  assert.equal(splitTwoWayLane([seg("lane", 6)], { highway: "residential", lanes: "1" }), 0);
  assert.equal(splitTwoWayLane([seg("lane", 6)], { highway: "living_street" }), 0);
});

test("pruh širší než strop o metr a víc: zbytek krajnice, k té, co už u pruhu je", () => {
  const s = [seg("sidewalk", 2), seg("lane", 6.1, { dir: "forward" }), seg("sidewalk", 2)];
  assert.equal(capWideLanes(s, { highway: "residential", oneway: "yes" }), 1);
  assert.equal(s.filter((x) => x.type === "lane")[0].width, 4.5);
  assert.equal(s.filter((x) => x.type === "shoulder").reduce((a, x) => a + x.width, 0).toFixed(2), "1.60");
  const k = [seg("green", 2), seg("lane", 6.3), seg("shoulder", 1.87), seg("lane", 2.98)];
  capWideLanes(k, { highway: "residential" });
  assert.deepEqual(k.map((x) => [x.type, x.width]), [["green", 2], ["lane", 4.5], ["shoulder", 3.67], ["lane", 2.98]]);
  const z = [seg("lane", 6.3)];
  assert.equal(capWideLanes(z, { highway: "living_street" }), 0);
  const mid = [seg("lane", 3), seg("lane", 6), seg("lane", 3)];
  assert.equal(capWideLanes(mid, { highway: "primary" }), 0);
});

test("obousměrka s OSM lanes=2: pruh a krajnice od 1,5 m jsou dva pruhy, užší krajnice zůstane", () => {
  const s = [seg("sidewalk", 2), seg("lane", 4.03), seg("shoulder", 2.17), seg("sidewalk", 2)];
  assert.equal(splitTwoWayLane(s, { highway: "residential", lanes: "2" }), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width]), [["sidewalk", 2], ["lane", 3.1], ["lane", 3.1], ["sidewalk", 2]]);
  const t = [seg("shoulder", 1.2), seg("lane", 3.9), seg("sidewalk", 2)];
  assert.equal(splitTwoWayLane(t, { highway: "residential", lanes: "2" }), 0);
  const u = [seg("lane", 4.03), seg("shoulder", 2.17)];
  assert.equal(splitTwoWayLane(u, { highway: "residential" }), 0);
});

test("obousměrka s krajnicí od 1,5 m po obou stranách: k pruhům jen užší", () => {
  const s = [seg("shoulder", 2.27), seg("lane", 3.9), seg("shoulder", 3.43)];
  assert.equal(splitTwoWayLane(s, { highway: "secondary", lanes: "2" }), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width]), [["lane", 3.09], ["lane", 3.08], ["shoulder", 3.43]]);
});

test("cyklostezka z OSM přes odhadnutý díl: vyřízne se pás její šířky, ne z pruhu ani poblíž jiného dílu pro kola", async () => {
  const { carveCycleways } = await import("../app/public/derive.js");
  const s = [seg("green", 3.95), seg("sidewalk", 6), seg("shoulder", 4.15), seg("paved_area", 3.5)];
  assert.equal(carveCycleways(s, [{ at: 12.7, tags: { highway: "cycleway" } }]), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width]), [["green", 3.95], ["sidewalk", 6], ["shoulder", 1.5], ["cycle_track", 2.65], ["paved_area", 3.5]]);
  const lane = [seg("lane", 4.5), seg("sidewalk", 2)];
  assert.equal(carveCycleways(lane, [{ at: 2, tags: { highway: "cycleway" } }]), 0);
  const near = [seg("cycle_track", 2), seg("paved_area", 3)];
  assert.equal(carveCycleways(near, [{ at: 2.5, tags: { highway: "cycleway" } }]), 0);
});

test("vozovka jen z krajnic dostane pruh; koleje z OSM v odhadnutém dílu jsou tramvajový pás", async () => {
  const { lanesFromShoulders, carveTramTracks } = await import("../app/public/derive.js");
  const s = [seg("sidewalk", 2.6), seg("shoulder", 1.67), seg("shoulder", 2.43), seg("sidewalk", 2.65)];
  assert.equal(lanesFromShoulders(s, { highway: "residential" }), 1);
  assert.deepEqual(s.map((x) => [x.type, x.width]), [["sidewalk", 2.6], ["lane", 4.1], ["sidewalk", 2.65]]);
  const w = [seg("shoulder", 3), seg("shoulder", 3)];
  lanesFromShoulders(w, { highway: "residential" });
  assert.deepEqual(w.map((x) => [x.type, x.width, x.dir]), [["lane", 3, "backward"], ["lane", 3, "forward"]]);
  assert.equal(lanesFromShoulders([seg("lane", 3), seg("shoulder", 2)], {}), 0);
  const t = [seg("lane", 3), seg("median", 3.5, { source: "estimate" }), seg("lane", 4)];
  assert.equal(carveTramTracks(t, [{ at: 4.7, tags: { railway: "tram" } }]), 1);
  assert.deepEqual(t.map((x) => [x.type, x.width]), [["lane", 3], ["tramway", 3.5], ["lane", 4]]);
  const twice = [seg("unknown", 3.5, { source: "estimate" })];
  carveTramTracks(twice, [{ at: 1.8, tags: { railway: "tram" } }, { at: 1.91, tags: { railway: "tram" } }]);
  assert.deepEqual(twice.map((x) => [x.type, x.width]), [["tramway", 3.5]]);
});
