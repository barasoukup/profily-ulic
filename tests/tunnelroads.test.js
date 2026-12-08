// A road in a tunnel under the street is no part of its cut (derive/crossings.js; Bára 8. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { crossings } from "../app/public/derive/crossings.js";
import { P } from "../app/public/ortho-osm.js";

const frame = { toXY: (x, y) => [x, y] };
const way = (id, x, tags) => ({ type: "way", id, tags, geometry: [{ lon: x, lat: -10 }, { lon: x, lat: 10 }] });
const street = way(1, 0, { highway: "secondary" });
const osm = { elements: [street, way(2, 3, { highway: "trunk", tunnel: "yes", layer: "-2" }), way(3, -3, { highway: "motorway", tunnel: "yes" }),
  way(4, 6, { highway: "service", tunnel: "building_passage" })] };
const ids = (own) => crossings(osm, frame, [0, 0], [1, 0], 20, own).map((c) => c.way.id).sort();

test("silnice v tunelu pod ulicí v řezu nejsou; průjezd domem ano", () => {
  assert.deepEqual(ids(street), [1, 4]);
  P.off = new Set(["tunnelroads"]);
  assert.deepEqual(ids(street), [1, 2, 3, 4]);
  P.off = null;
});

test("řez vedený tunelem silnice ve stejné hloubce nechává", () => {
  assert.deepEqual(ids(way(2, 3, { highway: "trunk", tunnel: "yes", layer: "-2" })), [1, 2, 3, 4]);
});
