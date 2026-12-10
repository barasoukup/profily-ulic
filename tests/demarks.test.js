import test from "node:test";
import assert from "node:assert/strict";
import { marksAcross, withMapMarks } from "../app/public/ortho/lanes.js";

// A frame where lon/lat are metres already; the street runs along y (dir [0, 1]), the cut along x (normal [-1, 0]: t = −x).
const frame = { toXY: (lon, lat) => [lon, lat] };
const along = (x, kind = 1, solid = false) => ({ kind, solid, lines: [[[x, -10], [x, 10]]] });

test("a city's road markings across the cut: lines along the street only, side by side ones as one", () => {
  const stop = { kind: 2, solid: true, lines: [[[-5, 1], [5, 1.2]]] }; // across the street: a stop line
  const m = marksAcross([along(-3.9, 8, true), along(-3.54, 2, true), along(0.28), stop], frame, [0, 1], 20);
  assert.deepEqual(m.map((x) => [+x.t.toFixed(2), x.solid]), [[-0.28, false], [3.72, true]]);
});

test("the map's lines go on where every line read has one within 0.5 m (Kreuzbergstraße)", () => {
  const marks = [{ t: -3.72, solid: true }, { t: 0.28, solid: false }, { t: 3.84, solid: true }];
  const c = { s: -5.6, e: 5.7 };
  const read = Object.assign([-0.05, 3.55], { solid: [false, true] });
  const got = withMapMarks(read, marks, c, 3);
  assert.deepEqual([...got], [-3.72, 0.28, 3.84]);
  assert.equal(got.onlyMap, undefined);
  // More lines than the profile's parts have boundaries (Stuttgarter Platz): the image's alone.
  assert.equal(withMapMarks(read, marks, c, 2).fromMap, undefined);
  // A line read with none of the map near: the image's alone.
  assert.equal(withMapMarks(Object.assign([1.5], { solid: [false] }), marks, c).fromMap, undefined);
  // None read: the map's, as the map's alone.
  assert.equal(withMapMarks(Object.assign([], { solid: [] }), marks, c).onlyMap, true);
});
