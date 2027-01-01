// A wide lawn beside the street on a surface map (app/public/derive/lawn-edge.js): shown up to a fence within the reach, 5 m of it
// without one, a wood only up to a fence within 5 m.
import { test } from "node:test";
import assert from "node:assert/strict";
import { P, trimToEnds, gardenEnds } from "../app/public/ortho-osm.js";
import { streetParcels } from "../app/public/derive/parcel-edge.js";
import { localFrame, deriveProfile } from "../app/public/derive.js";

const frame = localFrame(50.08, 14.43), dir = [0, 1];
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const ring = (a, b) => [[a, -60], [b, -60], [b, 60], [a, 60], [a, -60]];
const box = (code, a, b) => ({ code, label: "", bbox: [a, -60, b, 60], rings: [ring(a, b)] });

// The street's parcel up to from m beyond the kerb, a garden's from there on.
const parcels = (from) => streetParcels({ features: [[-20, 3 + from, 1, 0], [3 + from, 45, 0, 1]].map(([a, b, street, garden]) => ({ attributes: { street: !!street, garden: !!garden }, geometry: { rings: [ring(a, b).map(([x, y]) => { const q = ll(x, y); return [q.lon, q.lat]; })] } })) }, frame);

// The right side of a 6 m roadway with a lawn from its kerb: [what is drawn beyond the roadway, the edge].
function side({ fence = null, wood = null, land = { natural: "wood" }, beyond = null, garden = null } = {}) {
  const elements = [{ type: "way", id: 1, tags: { highway: "residential" }, geometry: [ll(0, -60), ll(0, 60)] }];
  if (fence) elements.push({ type: "way", id: 2, tags: { barrier: "fence" }, geometry: [ll(3 + fence, -60), ll(3 + fence, 60)] });
  if (wood !== null) elements.push({ type: "area", id: 3, tags: land, geometry: ring(3 + wood, 45).map(([x, y]) => ll(x, y)) });
  const p = deriveProfile({ center: [0, 0], dir, half: 40, polys: [box(701, -3, 3), ...(beyond ? [box(401, 3, 3 + beyond[1]), box(beyond[0], 3 + beyond[1], 45)] : [box(401, 3, 45)])], osm: { elements }, frame, way: elements[0], noParkGuess: true, parcels: garden === null ? [] : parcels(garden) });
  return [p.segments.filter((s) => s.type === "green").map((s) => Math.round(s.width * 5) / 5), p.edges.right];
}

test("a lawn on a surface map goes up to a fence within the reach, without one the profile ends where it begins", () => {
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

test("a lawn goes up to a garden of the cadastre within the reach; ?off=gardenbeyond: not", () => {
  for (const at of [6, 12]) {
    const [[width], edge] = side({ garden: at });
    assert.ok(edge === "garden" && Math.abs(width - at) <= 0.3, `${width} ${edge}`); // parcels are read in steps
  }
  assert.deepEqual(side({ garden: 26 }), [[], "green"]);
  assert.deepEqual(side({ garden: 12, fence: 9 }), [[9], "fence"]);
  P.off = new Set(["gardenbeyond"]);
  try { assert.deepEqual(side({ garden: 12 }), [[], "green"]); } finally { P.off = null; }
});

test("gardenEnds: only the garden's place is taken from the profile made once more, the street stays as it was", () => {
  const ends = { A: -3, B: 3, soft: { A: true, B: true }, green: { A: true, B: true } };
  assert.equal(gardenEnds(ends, { extent: [-3, 3], edges: { left: "green", right: "garden" } }), false);
  assert.equal(gardenEnds(ends, { extent: [-7, 9], edges: { left: "green", right: "garden" } }), true);
  const r = trimToEnds({ extent: [-20, 20], edges: { left: "open", right: "open" }, segments: [{ type: "unknown", width: 17 }, { type: "lane", width: 6 }, { type: "unknown", width: 17 }] }, ends);
  assert.deepEqual([r.segments.map((x) => `${x.type} ${x.width}`), r.edges, r.extent], [["lane 6", "green 4"], { left: "green", right: "garden" }, [-7, 3]]);
});
