// A house's private plot of the surface map (a Dutch erf) at the end of the profile: a front garden or paving
// (visitors' corrections of 15. 12. 2026; derive/profile-finish.js). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, deriveProfile } from "../app/public/derive.js";

const frame = localFrame(52.15, 5.39), dir = [0, 1]; // the street runs north; t across it = -x
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const ring = (x0, x1, y = 30) => [[x0, -y], [x1, -y], [x1, y], [x0, y], [x0, -y]];
const poly = (code, x0, x1, more = {}) => ({ code, label: "x", rings: [ring(x0, x1)], bbox: [x0, -30, x1, 30], ...more });
// East of the roadway a sidewalk to x = 5, a plot of `wide` m and a house `along` m long along the street.
function eastEnd({ wide, along = 8, plot = true }) {
  const way = { type: "way", id: 1, tags: { highway: "residential" }, geometry: [ll(0, -50), ll(0, 50)] };
  const x = 5 + wide, house = { type: "area", id: 2, tags: { building: "house" }, geometry: ring(x, x + 10, along / 2).map(([a, b]) => ll(a, b)) };
  const polys = [poly(701, -3, 3), poly(702, 3, 5), poly(603, 5, x, { plot }), poly(601, x, x + 10), poly(702, -5, -3)];
  return deriveProfile({ center: [0, 0], dir, half: 25, polys, osm: { elements: [way, house] }, frame, way, noParkGuess: true }).segments.at(-1).type;
}
test("a wide private plot before a small house is its front garden", () => assert.equal(eastEnd({ wide: 5 }), "front_garden"));
test("a narrow plot, one before a large building and a yard that is no private plot stay paving", () => {
  assert.equal(eastEnd({ wide: 2 }), "paved_area");
  assert.equal(eastEnd({ wide: 5, along: 40 }), "paved_area");
  assert.equal(eastEnd({ wide: 5, plot: false }), "paved_area");
});
