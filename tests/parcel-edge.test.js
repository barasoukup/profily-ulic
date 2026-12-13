import { test } from "node:test";
import assert from "node:assert/strict";
import { parcelEnd, streetParcels } from "../app/public/derive/parcel-edge.js";

// A cut along y (normal [0, 1]); parcels as rectangles across it from t0 to t1, in lon/lat = metres (frame.toXY identity).
const frame = { toXY: (lon, lat) => [lon, lat] };
// RÚIAN's codes as gis.js ruianParcels reads them: the street's uses, a garden's or a house's kind.
const asRuian = (a) => (a ? { street: [15, 16, 17, 18, 19].includes(a.zpusobyvyuzitipozemku), garden: [5, 13].includes(a.druhpozemkukod) } : { street: null });
const parcel = (t0, t1, attributes) => ({ attributes: asRuian(attributes), geometry: { rings: [[[-20, t0], [20, t0], [20, t1], [-20, t1], [-20, t0]]] } });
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

test("without uses, a sidewalk's own parcel is the street's and the yard beyond it is not", () => {
  const ctx = cut([parcel(-20, 2.5), parcel(2.5, 3.85), parcel(3.85, 7.8), parcel(7.8, 20)], RUNS);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), { t: 3.9, edge: "open" });
});

test("without uses, a sidewalk's edge a little over the yard's parcel does not make the yard the street's", () => {
  const ctx = cut([parcel(-20, 3.6), parcel(3.6, 7.8), parcel(7.8, 20)], RUNS);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 6.8, step: 1 }), { t: 3.9, edge: "open" });
});

test("a verge on a parcel of its own before the sidewalk does not end the profile", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 300, s: 2.5, e: 5 }, { code: 702, s: 5, e: 7 }, { code: 300, s: 7, e: 15 }];
  const ctx = cut([parcel(-20, 2.5, STREET), parcel(2.5, 5, { druhpozemkukod: 14, zpusobyvyuzitipozemku: 26 }), parcel(5, 7, STREET), parcel(7, 20, { druhpozemkukod: 5 })], runs);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 14, step: 1 }), { t: 7, edge: "garden" });
});

test("a row of trees at the roadway's edge on a parcel of its own stays", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 401, s: 2.5, e: 5.5 }, { code: 300, s: 5.5, e: 15 }];
  const ctx = cut([parcel(-20, 2.5, STREET), parcel(2.5, 20, { druhpozemkukod: 5 })], runs);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 14, step: 1 }), { t: 5.5, edge: "garden" });
});

test("a lawn beyond the sidewalk on land that is no garden stays", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 4.5 }, { code: 300, s: 4.5, e: 12 }, { code: 1003, s: 12, e: 20 }];
  const ctx = cut([parcel(-20, 4.5, STREET), parcel(4.5, 20, { druhpozemkukod: 14, zpusobyvyuzitipozemku: 26 })], runs);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 19, step: 1 }), { t: 12, edge: "open" });
});

test("without uses, a lawn on a parcel with a house is the house's garden", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 4.5 }, { code: 300, s: 4.5, e: 10 }, { code: 601, s: 10, e: 20 }];
  const ctx = cut([parcel(-20, 2.5), parcel(2.5, 4.5), parcel(4.5, 20)], runs);
  assert.deepEqual(parcelEnd(ctx, { from: 2.5, to: 9.5, step: 1 }), { t: 4.5, edge: "garden" });
});
