// A wide lawn beside the street on a surface map (app/public/derive/lawn-edge.js): shown up to a fence within the reach, 5 m of it
// without one, a wood only up to a fence within 5 m.
import { test } from "node:test";
import assert from "node:assert/strict";
import { P, trimToEnds } from "../app/public/ortho-osm.js";
import { localFrame, deriveProfile } from "../app/public/derive.js";

const frame = localFrame(50.08, 14.43), dir = [0, 1];
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const ring = (a, b) => [[a, -60], [b, -60], [b, 60], [a, 60], [a, -60]];
const box = (code, a, b) => ({ code, label: "", bbox: [a, -60, b, 60], rings: [ring(a, b)] });

// The right side of a 6 m roadway with a lawn from its kerb: [what is drawn beyond the roadway, the edge].
function side({ fence = null, wood = null, land = { natural: "wood" }, beyond = null } = {}) {
  const elements = [{ type: "way", id: 1, tags: { highway: "residential" }, geometry: [ll(0, -60), ll(0, 60)] }];
  if (fence) elements.push({ type: "way", id: 2, tags: { barrier: "fence" }, geometry: [ll(3 + fence, -60), ll(3 + fence, 60)] });
  if (wood !== null) elements.push({ type: "area", id: 3, tags: land, geometry: ring(3 + wood, 45).map(([x, y]) => ll(x, y)) });
  const p = deriveProfile({ center: [0, 0], dir, half: 40, polys: [box(701, -3, 3), ...(beyond ? [box(401, 3, 3 + beyond[1]), box(beyond[0], 3 + beyond[1], 45)] : [box(401, 3, 45)])], osm: { elements }, frame, way: elements[0], noParkGuess: true });
  return [p.segments.filter((s) => s.type === "green").map((s) => Math.round(s.width * 5) / 5), p.edges.right];
}

test("a lawn on a surface map goes up to a fence within the reach, without one 5 m of it", () => {
  assert.deepEqual(side({ fence: 4 }), [[4], "fence"]);
  assert.deepEqual(side({ fence: 12 }), [[12], "fence"]);
  assert.deepEqual(side(), [[], "green"]);
  assert.deepEqual(side({ fence: 26 }), [[], "green"]);
});

test("a wood is no lawn: its fence ends the profile within 5 m only", () => {
  assert.deepEqual(side({ fence: 4, wood: 0 }), [[4], "fence"]);
  assert.deepEqual(side({ fence: 12, wood: 0 }), [[], "green"]);
});

test("a lawn goes up to a wood, a field, a garden or water within the reach, a fence beyond the wood's edge does not count", () => {
  assert.deepEqual(side({ wood: 12 }), [[12], "green"]);
  assert.deepEqual(side({ wood: 12, fence: 15 }), [[12], "green"]);
  assert.deepEqual(side({ wood: 12, fence: 9 }), [[9], "fence"]);
  assert.deepEqual(side({ wood: 24 }), [[], "green"]);
  assert.deepEqual(side({ beyond: [100, 12] }), [[12], "green"]);
  assert.deepEqual(side({ beyond: [300, 12] }), [[12], "garden"]);
  assert.deepEqual(side({ beyond: [501, 12] }), [[12], "water"]);
});

test("other land of OSM that ends the street's space: a field, water, allotments, a pitch; a residential zone does not", () => {
  const upTo = (land) => side({ wood: 12, land });
  assert.deepEqual(upTo({ landuse: "farmland" }), [[12], "green"]);
  assert.deepEqual(upTo({ natural: "water" }), [[12], "water"]);
  assert.deepEqual(upTo({ landuse: "allotments" }), [[12], "garden"]);
  assert.deepEqual(upTo({ leisure: "pitch" }), [[12], "open"]);
  assert.deepEqual(side({ wood: 10, land: { natural: "water" }, beyond: [501, 12] }), [[12], "water"]); // the map's river is the more exact one
  assert.deepEqual(upTo({ landuse: "residential" }), [[], "green"]);
});

test("?off=lawnaround: the profile ends where the lawn begins", () => {
  P.off = new Set(["lawnaround"]);
  try {
    assert.deepEqual(side(), [[], "green"]);
    assert.deepEqual(side({ fence: 12 }), [[], "green"]);
    assert.deepEqual(side({ fence: 4 }), [[4], "fence"]);
  } finally { P.off = null; }
});

test("trimToEnds: a side with nothing of OSM ends at the street, its edge greenery by the photo; a garden's or a car park's edge found by the profile is kept", () => {
  const cut = (edge, ends) => {
    const r = trimToEnds({ extent: [-8, 3], edges: { left: "building", right: edge }, segments: [{ type: "lane", width: 6 }, { type: "unknown", width: 5 }] }, { A: -3, B: null, soft: { A: true }, ...ends });
    return [r.segments.map((s) => `${s.type} ${s.width}`).join(" | "), r.edges.right];
  };
  assert.deepEqual(cut("open", { green: { A: true } }), ["lane 6", "green"]);
  assert.deepEqual(cut("open", {}), ["lane 6", "open"]);
  assert.deepEqual(cut("garden", { green: { A: true } }), ["lane 6 | green 5", "garden"]);
  assert.deepEqual(cut("car_park", {}), ["lane 6 | paved_area 5", "car_park"]);
  assert.deepEqual(cut("water", { green: { A: true }, land: { A: true } }), ["lane 6", "green"]); // land of OSM nearer than the water
});
