import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveProfile } from "../app/public/derive.js";
import { estimateFromOsm } from "../app/public/derive/estimate.js";
import { P } from "../app/public/ortho/settings.js";

const off = (name, f) => { const was = P.off; P.off = new Set([name]); try { return f(); } finally { P.off = was; } };
const short = (segs) => segs.map((s) => `${s.type}${s.dir ? ` ${s.dir}` : ""}`);

// The cut looks north, the way is drawn to the south or the north.
const estimate = (tags, y) => { const way = { id: 1, tags }; return short(estimateFromOsm(way, { dir: [0, 1], cross: [{ t: 0, way, d: [0, y] }] }).segments); };

test("a profile of the tags alone has the sides and directions of the cut, whichever way OSM draws the street", () => {
  const tags = { highway: "residential", oneway: "yes", lanes: "1", "parking:right": "lane", "sidewalk:left": "yes" };
  assert.deepEqual(estimate(tags, 1), ["sidewalk", "lane forward", "parking"]);
  assert.deepEqual(estimate(tags, -1), ["parking", "lane backward", "sidewalk"]);
  assert.deepEqual(estimate({ ...tags, oneway: "-1" }, 1), ["sidewalk", "lane backward", "parking"]);
});

test("a two-way street keeps right however it is drawn, only its sides change", () => {
  const tags = { highway: "residential", lanes: "2", "cycleway:right": "lane" };
  assert.deepEqual(estimate(tags, 1), ["lane backward", "lane forward", "cycle_lane"]);
  assert.deepEqual(estimate(tags, -1), ["cycle_lane", "lane backward", "lane forward"]);
});

// A roadway beside the street's axis, which lies on a strip of the map (Vorgartenstraße in Vienna: on the tram bed).
const frame = { toXY: (lon, lat) => [lon, lat] };
const line = (id, x, up, tags) => ({ type: "way", id, tags, geometry: (up ? [-50, 50] : [50, -50]).map((lat) => ({ lon: x, lat })) });
const area = (code, a, b) => ({ code, bbox: [a, -50, b, 50], rings: [[[a, -50], [b, -50], [b, 50], [a, 50], [a, -50]]] });
const polys = [area(702, -12, -9), area(701, -9, -4), area(705, -4, 4), area(702, 4, 12)];
const street = { highway: "tertiary", name: "Vorgartenstraße", oneway: "yes", lanes: "1" };
const lanes = (up, more = []) => {
  const way = line(1, 0, up, street);
  const r = deriveProfile({ half: 20, extent: null, reach: { left: 12, right: 12 }, center: [0, 0], dir: [0, 1], osm: { elements: [way, ...more] }, frame, way, polys, tracks: [], points: [], parking: [] });
  return [...new Set(r.segments.filter((s) => s.type === "lane").map((s) => s.dir))];
};

test("a roadway without an axis of its own in a one-way street runs as the street does", () => {
  assert.deepEqual(lanes(true), ["forward"]);
  assert.deepEqual(lanes(false), ["backward"]);
  assert.deepEqual(off("onewaydir", () => lanes(false)), ["forward"]);
});

test("where a road the other way crosses the cut, the roadway may be that one's: along the cut as before", () => {
  assert.deepEqual(lanes(false, [line(2, 8, true, { ...street, name: "Kai" })]), ["forward"]);
});

test("a street for buses alone has bus lanes in the profile of its tags, a busway with cars let in has not", () => {
  const bus = { highway: "busway", oneway: "yes" };
  assert.deepEqual(estimate(bus, 1), ["bus forward"]);
  assert.deepEqual(estimate({ ...bus, highway: "residential", motor_vehicle: "no", bus: "yes" }, 1), ["bus forward"]);
  assert.deepEqual(estimate({ ...bus, motor_vehicle: "yes" }, 1), ["lane forward"]);
});
