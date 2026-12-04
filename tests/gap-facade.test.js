// A cut through a gap between two houses ends on their street front (Bára 4. 12. 2026, Zvolen, Jozefa Kozáčeka: "to B dát
// v úrovni uliční fronty těch okolních domů"). ortho/osm-along.js gapFacade, ?off=gapfacade.
import { test } from "node:test";
import assert from "node:assert/strict";
import { osmAlong } from "../app/public/ortho/osm-along.js";
import { P } from "../app/public/ortho/settings.js";

const tu = (x, y) => [x, y]; // lon = t across the cut, lat = u along it
const pt = ([lon, lat]) => ({ lon, lat });
const street = { type: "way", id: 1, tags: { highway: "residential", name: "Hlavní" }, geometry: [[0, -60], [0, 60]].map(pt) };
const house = (t0, t1, u0, u1) => ({ type: "area", tags: { building: "yes" }, geometry: [[t0, u0], [t1, u0], [t1, u1], [t0, u1]].map(pt) });

test("řez mezerou mezi domy končí na jejich uliční čáře (bližší z obou)", () => {
  P.off = null;
  const o = osmAlong([street, house(12, 30, 2.5, 20), house(14, 30, -20, -4.5)], tu, 1);
  assert.equal(o.facade.B, 12);
  assert.equal(o.facade.A, null); // nothing on the other side
});

test("domy každý jinde (víc než 4 m od sebe) nebo jen jeden: strana zůstává bez fasády", () => {
  P.off = null;
  assert.equal(osmAlong([street, house(12, 30, 3, 20), house(20, 30, -20, -5)], tu, 1).facade.B, null);
  assert.equal(osmAlong([street, house(12, 30, 3, 20)], tu, 1).facade.B, null);
});

test("široká mezera (zahrada mezi vilami, přes 8 m): strana zůstává bez fasády", () => {
  P.off = null;
  assert.equal(osmAlong([street, house(12, 30, 6, 20), house(14, 30, -20, -6)], tu, 1).facade.B, null);
});

test("širší mezera, kterou vede ulice z OSM (do 20 m): konec na uliční čáře; vjezd k domu se nepočítá", () => {
  P.off = null;
  const side = (tags) => ({ type: "way", id: 2, tags, geometry: [[5, 0], [40, 0]].map(pt) });
  const houses = [house(12, 30, 6, 20), house(14, 30, -20, -6)];
  assert.equal(osmAlong([street, ...houses, side({ highway: "residential" })], tu, 1).facade.B, 12);
  assert.equal(osmAlong([street, ...houses, side({ highway: "service", service: "driveway" })], tu, 1).facade.B, null);
  assert.equal(osmAlong([street, house(12, 30, 12, 30), house(14, 30, -30, -12), side({ highway: "residential" })], tu, 1).facade.B, null); // 24 m
});

test("vypínač gapfacade: konec jako dřív", () => {
  P.off = new Set(["gapfacade"]);
  assert.equal(osmAlong([street, house(12, 30, 2.5, 20), house(14, 30, -20, -4.5)], tu, 1).facade.B, null);
  P.off = null;
});
