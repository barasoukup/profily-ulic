import { test } from "node:test";
import assert from "node:assert/strict";
import { parcelEnd, streetParcels } from "../app/public/derive/parcel-edge.js";

// A cut along y (normal [0, 1]); parcels as rectangles across it from t0 to t1, in lon/lat = metres (frame.toXY identity).
const frame = { toXY: (lon, lat) => [lon, lat] };
const parcel = (t0, t1, attributes) => ({ attributes, geometry: { rings: [[[-20, t0], [20, t0], [20, t1], [-20, t1], [-20, t0]]] } });
const cut = (parcels, runs) => ({ center: [0, 0], normal: [0, 1], runs, parcels: streetParcels({ features: parcels }, frame) });
// Vilová: roadway to 2.5, sidewalk to 3.9, paving to the house at 7.8; the street's parcel ends at 3.75.
const RUNS = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 3.9 }, { code: 1003, s: 3.9, e: 7.8 }, { code: 601, s: 7.8, e: 20 }];
const STREET = { druhpozemkukod: 14, zpusobyvyuzitipozemku: 17 };

test("the profile ends at the sidewalk where the street's parcel ends and a front yard's begins", () => {
  const ctx = cut([parcel(-20, 3.75, STREET), parcel(3.75, 7.8, { druhpozemkukod: 14, zpusobyvyuzitipozemku: 26 }), parcel(7.8, 20, { druhpozemkukod: 13 })], RUNS);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), { t: 3.9, edge: "open" });
});

test("a garden's parcel beyond the sidewalk is the garden edge", () => {
  const ctx = cut([parcel(-20, 3.9, STREET), parcel(3.9, 20, { druhpozemkukod: 5 })], RUNS);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), { t: 3.9, edge: "garden" });
});

test("a brook behind a wall at the roadway stays in the profile", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 602, s: 2.5, e: 3.4 }, { code: 501, s: 3.4, e: 10 }, { code: 300, s: 10, e: 20 }];
  const ctx = cut([parcel(-20, 2.5, STREET), parcel(2.5, 20, { druhpozemkukod: 11 })], runs);
  assert.equal(parcelEnd(ctx, { from: 2.5, to: 20, step: 1 }), null);
});

test("a sidewalk lying partly on a house's parcel is kept whole", () => {
  const ctx = cut([parcel(-20, 3, STREET), parcel(3, 20, { druhpozemkukod: 13 })], RUNS);
  assert.equal(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }).t, 3.9);
});

test("the street's parcel up to the house leaves the profile to the house", () => {
  const ctx = cut([parcel(-20, 7.8, STREET), parcel(7.8, 20, { druhpozemkukod: 13 })], RUNS);
  assert.equal(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), null);
});

test("a gap in the cadastre does not end the street", () => {
  const ctx = cut([parcel(-20, 3.75, STREET)], RUNS);
  assert.equal(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), null);
});

test("a brook on a parcel of its own beside the street stays in the profile", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 3.9 }, { code: 501, s: 3.9, e: 8 }, { code: 300, s: 8, e: 20 }];
  const ctx = cut([parcel(-20, 3.9, STREET), parcel(3.9, 8, { druhpozemkukod: 11 }), parcel(8, 20, { druhpozemkukod: 5 })], runs);
  assert.equal(parcelEnd(ctx, { from: 2.5, to: 20, step: 1 }), null);
});
