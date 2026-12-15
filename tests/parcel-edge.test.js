import { test } from "node:test";
import assert from "node:assert/strict";
import { parcelEnd, streetParcels } from "../app/public/derive/parcel-edge.js";

// A cut along y (normal [0, 1]); parcels as rectangles across it from t0 to t1, in lon/lat = metres (frame.toXY identity).
const frame = { toXY: (lon, lat) => [lon, lat] };
// RÚIAN's codes as gis.js ruianParcels reads them: the street's uses, a garden's or a house's kind.
const asRuian = (a) => (a ? { street: [15, 16, 17, 18, 19].includes(a.zpusobyvyuzitipozemku), garden: [5, 13].includes(a.druhpozemkukod) } : { street: null });
// 100 m along the street: longer than a plot (parcelplot), so only the parcel's use or its house decides.
const parcel = (t0, t1, attributes) => ({ attributes: asRuian(attributes), geometry: { rings: [[[-50, t0], [50, t0], [50, t1], [-50, t1], [-50, t0]]] } });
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

test("where the roadway lies on no parcel (the public domain left out: France), a lawn on a parcel beyond the sidewalk is a front garden", () => {
  // Montreuil, Avenue de la République: roadway and sidewalk without a parcel, the gardens on parcels of their own (the
  // houses off the cut, so the garden is no house's plot by the rule without uses).
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 4.5 }, { code: 300, s: 4.5, e: 20 }];
  assert.deepEqual(parcelEnd(cut([parcel(4.5, 20)], runs), { from: 2.5, to: 9.5, step: 1 }), { t: 4.5, edge: "garden" });
  // The roadway on a parcel (a cadastre with the streets in it): the lawn is the street's verge, as before.
  assert.equal(parcelEnd(cut([parcel(-20, 4.5), parcel(4.5, 20)], runs), { from: 2.5, to: 9.5, step: 1 }), null); // 100 m along: a verge
});

test("a lawn on a short parcel by a small house is its front garden; by a block of flats, or a long one, the street's", () => {
  const runs = [{ code: 701, s: -2.5, e: 2.5 }, { code: 702, s: 2.5, e: 4.5 }, { code: 300, s: 4.5, e: 20 }];
  const rect = (t0, t1, half) => ({ attributes: { street: null }, geometry: { rings: [[[-half, t0], [half, t0], [half, t1], [-half, t1], [-half, t0]]] } });
  // A house beside the cut (off it, so the rule of a house on the parcel across the cut does not decide), on the next parcel.
  const house = (w, d) => ({ type: "area", tags: { building: "yes" }, geometry: [[-w / 2, 20], [w / 2, 20], [w / 2, 20 + d], [-w / 2, 20 + d], [-w / 2, 20]].map(([x, y]) => ({ lon: x + 30, lat: y })) });
  const withHouse = (ctx, h) => Object.assign(ctx, { osm: { elements: [h] }, frame });
  const plots = [parcel(-20, 4.5), rect(4.5, 20, 8), rect(20, 40, 50)];
  const small = { ...house(12, 10), geometry: house(12, 10).geometry.map((g) => ({ lon: g.lon - 30, lat: g.lat })) };
  assert.deepEqual(parcelEnd(withHouse(cut(plots, runs), small), { from: 2.5, to: 19, step: 1 }), { t: 4.5, edge: "garden" });
  // A block of flats mapped an entrance a building (Slovakia): two of 250 m² wall to wall, one tagged flats.
  const entrance = (x0, tags) => ({ type: "area", tags, geometry: [[x0, 20], [x0 + 20, 20], [x0 + 20, 32.5], [x0, 32.5], [x0, 20]].map(([x, y]) => ({ lon: x, lat: y })) });
  const flats = [entrance(-20, { building: "apartments" }), entrance(0, { building: "yes" })];
  assert.equal(parcelEnd(Object.assign(cut(plots, runs), { osm: { elements: flats }, frame }), { from: 2.5, to: 19, step: 1 }), null);
  // A long house without tags, 60 m wall to wall in pieces: over SMALL_HOUSE together.
  const row = [-30, -10, 10].map((x) => ({ ...entrance(x, { building: "yes" }), geometry: entrance(x, {}).geometry.map((g) => ({ ...g, lat: g.lat === 32.5 ? 45 : g.lat })) }));
  assert.equal(parcelEnd(Object.assign(cut(plots, runs), { osm: { elements: row }, frame }), { from: 2.5, to: 19, step: 1 }), null);
  assert.equal(parcelEnd(withHouse(cut([parcel(-20, 4.5), rect(4.5, 20, 100)], runs), small), { from: 2.5, to: 19, step: 1 }), null);
  assert.equal(parcelEnd(cut(plots, runs), { from: 2.5, to: 19, step: 1 }), null); // no house at all: a verge
});
