// A town's bus lane in its surface map (Paris's Couloir bus, Bára 1. 12. 2026: a bus lane as the Czech one): the polygon
// carries BUS (towns/france.js), the roadway run its stretches (derive/classify.js busSpans), the lane over them is the buses'.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parisFeatures } from "../app/public/towns/france.js";
import { classify } from "../app/public/derive/classify.js";

const box = (x0, x1) => ({ code: 701, rings: [[[x0, -5], [x1, -5], [x1, 5], [x0, 5], [x0, -5]]], bbox: [x0, -5, x1, 5] });

test("Paříž: Couloir bus nese BUS, Couloir mixte bus-vélo BUS 2, vozovka nic", () => {
  const sq = { geometry: { type: "Polygon", coordinates: [[[2.3, 48.8], [2.31, 48.8], [2.31, 48.81], [2.3, 48.8]]] } };
  const f = parisFeatures([[{ lib_classe: "Couloir bus", geo_shape: sq }, { lib_classe: "Couloir mixte bus-vélo", geo_shape: sq }, { lib_classe: "Chaussée", geo_shape: sq }]]).features;
  assert.deepEqual(f.map((x) => [x.attributes.code, x.attributes.BUS]), [[701, 1], [701, 2], [701, undefined]]);
});

test("úsek vozovky nad pruhem pro autobusy: jeden běh vozovky, úsek BUS v něm", () => {
  const runs = classify([0, 0], [1, 0], 6, [{ ...box(-6, 0) }, { ...box(0, 6), bus: 1 }]);
  const road = runs.filter((r) => r.code === 701);
  assert.equal(road.length, 1);
  assert.equal(road[0].busSpans.length, 1);
  assert.ok(Math.abs(road[0].busSpans[0].s) < 0.2 && road[0].busSpans[0].bus === 1, JSON.stringify(road[0].busSpans));
});
