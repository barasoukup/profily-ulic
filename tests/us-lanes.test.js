// Busways and the inventory's parking side (Bára 1. 12. 2026: Van Ness Avenue in San Francisco, L Street NW in Washington).
// No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, nearestStreet, streetAround } from "../app/public/derive.js";

const frame = localFrame(37.7775, -122.4197);
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lat, lon }; };
const way = (id, tags, xy) => ({ type: "way", id, tags, geometry: xy.map(([x, y]) => ll(x, y)) });
const north = (x) => [[x, -80], [x, 80]], south = (x) => [[x, 80], [x, -80]];
const brt = { highway: "busway", access: "no", bus: "designated", oneway: "yes", name: "Van Ness Bus Rapid Transit" };
const avenue = { highway: "trunk", oneway: "yes", lanes: "2", name: "Van Ness Avenue" };

test("busway mezi dvěma jednosměrnými vozovkami ulice: řez patří ulici, ne buswayi", () => {
  const els = [way(1, brt, north(1.7)), way(2, brt, south(-1.7)), way(3, avenue, north(8.4)), way(4, avenue, south(-8.4))];
  const osm = { elements: els }, near = nearestStreet(osm, frame, [0.5, 0]);
  assert.equal(near.way.tags.highway, "busway");
  const got = streetAround(osm, frame, near);
  assert.equal(got.way.tags.name, "Van Ness Avenue");
});

test("busway jen vedle jedné ulice (Schottenring) zůstává ulicí řezu", () => {
  const els = [way(1, { ...brt, name: "Schottenring" }, north(0)), way(3, { ...avenue, name: "Franz-Josefs-Kai" }, north(9))];
  const osm = { elements: els }, near = nearestStreet(osm, frame, [0, 0]);
  assert.equal(streetAround(osm, frame, near).way.id, 1);
});

test("DC: jediné stání z inventáře nejde k obrubě, kde leží jiná cesta ulice (L Street NW, ?off=ddotside)", async () => {
  const U = await import("../app/public/towns/usa.js");
  const runs = () => [{ code: 702, s: -12, e: -8.6 }, { code: 701, s: -8.6, e: 7.6 }, { code: 702, s: 7.6, e: 12 }];
  const one = { a: { TOTALPARKINGLANES: 1, TOTALPARKINGLANEWIDTH: 10 }, along: false };
  // The line's right is "lo" here; OSM's primary_link of the street runs 2 m inside that kerb.
  assert.deepEqual(U.carveParking(runs(), one), ["lo"]);
  const r = runs();
  assert.deepEqual(U.carveParking(r, one, {}, true, { others: [-6.6] }), ["hi"]);
  assert.ok(r.some((x) => x.code === 704 && Math.abs(x.e - 7.6) < 0.01));
  // An axis well inside the roadway changes nothing.
  assert.deepEqual(U.carveParking(runs(), one, {}, true, { others: [0] }), ["lo"]);
});
