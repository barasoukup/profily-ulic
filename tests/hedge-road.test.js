// A hedge between a street's main roadway and its own side road (a visitor, 16. 12. 2026: Hintham near 's-Hertogenbosch;
// derive/profile-reach.js keepRuns). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, deriveProfile } from "../app/public/derive.js";

const frame = localFrame(51.7, 5.35), dir = [0, 1]; // the street runs north; t across it = -x
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const ring = (x0, x1, y = 30) => [[x0, -y], [x1, -y], [x1, y], [x0, y], [x0, -y]];
const poly = (code, x0, x1) => ({ code, label: "x", rings: [ring(x0, x1)], bbox: [x0, -30, x1, 30] });
const line = (id, x, tags) => ({ type: "way", id, tags, geometry: [ll(x, -50), ll(x, 50)] });
// East of the roadway a verge with a hedge at x = 5, then the side road's cycle track and a sidewalk to the house at x = 14.
function eastEdge(side) {
  const way = line(1, 0, { highway: "tertiary", name: "Hintham" });
  const osm = { elements: [way, line(2, 5, { barrier: "hedge" }), line(3, 9, side)] };
  const polys = [poly(701, -3, 3), poly(401, 3, 7), poly(703, 7, 11), poly(702, 11, 14), poly(601, 14, 24), poly(702, -5, -3)];
  return deriveProfile({ center: [0, 0], dir, half: 25, polys, osm, frame, way, noParkGuess: true }).edges.right;
}
test("a hedge before the street's own side road does not end it", () => assert.equal(eastEdge({ highway: "residential", name: "Hintham" }), "building"));
test("a hedge before another street's road or a path ends it", () => {
  assert.equal(eastEdge({ highway: "residential", name: "Elsewhere" }), "fence");
  assert.equal(eastEdge({ highway: "footway", name: "Hintham" }), "fence");
});
