import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, streetPieces } from "../app/public/derive/classify.js";

// Jasanová in Rožnov pod Radhoštěm: the area between the DTM's lines runs out into a yard and comes back under the cut
// at −9 to −5 m, over a parcel of a yard.
const box = (a, b) => ({ rings: [[[a, -20], [b, -20], [b, 20], [a, 20], [a, -20]]] });
const area = { code: 701, guess: true, fromLines: true, bbox: [-9, -20, 3, 20], rings: [...box(-9, -5).rings, ...box(-2, 3).rings] };
const yard = { code: 100, bbox: [-40, -20, 40, 20], ...box(-40, 40) };
const roads = (axes, axisT, poly = area) => classify([0, 0], [1, 0], 20, streetPieces([poly, yard], axes, axisT, [0, 0], [1, 0], 20))
  .filter((r) => r.code === 701).map((r) => [Math.round(r.s), Math.round(r.e)]);

test("a roadway read from lines is only the piece the street runs through", () => {
  assert.deepEqual(roads([0], 0), [[-2, 3]]);
  assert.deepEqual(roads([], -2.5), [[-2, 3]], "no axis inside: the nearest piece");
});

test("the other carriageway of the same area stays, and a measured area is left as it is", () => {
  assert.deepEqual(roads([0, -7], 0), [[-9, -5], [-2, 3]]);
  assert.deepEqual(roads([0], 0, { ...area, fromLines: false }), [[-9, -5], [-2, 3]]);
});
