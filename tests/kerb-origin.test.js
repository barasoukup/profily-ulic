// Where each kerb of the estimate comes from (polys.kerbs.from, cut.sources.estimate.kerbs; the street database 1. 1. 2027: a width
// from OSM must not pass for a measured one), and the model's roadway no wider than a lane on one surface (?off=modelproof).
import { test } from "node:test";
import assert from "node:assert/strict";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { modelTooNarrow } from "../app/public/ortho/kerbs.js";
import { localFrame } from "../app/public/derive.js";

const frame = localFrame(50.08, 14.43), dir = [0, 1];
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const house = (x0, x1) => ({ type: "area", id: 100 + x0, tags: { building: "yes" }, geometry: [ll(x0, -20), ll(x1, -20), ll(x1, 20), ll(x0, 20), ll(x0, -20)] });
// The image on the cut's grid: asphalt for |t| < half, paving beyond.
function image(half, noise = 24, res = 0.1) {
  const t0 = -25, nt = 500, nu = 400, L = new Float32Array(nt * nu), G = new Float32Array(nt * nu), S = new Float32Array(nt * nu).fill(8);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * noise;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) L[j * nt + i] = (Math.abs(t0 + (i + 0.5) * res) < half ? 90 : 150) + rnd();
  return { nt, nu, res, t0, L, G, S, fine: true };
}
const kerbsFor = (tags, { half = 2.4, ai = null, st = image(half) } = {}) => {
  const way = { type: "way", id: 1, tags: { highway: "tertiary", ...tags }, geometry: [ll(0, -60), ll(0, 60)] };
  return orthoOsmPolys({ osm: { elements: [way, house(8, 16), house(-16, -8)] }, frame, dir, way, st, ai: ai && (() => ai) }).kerbs;
};
const width = (k) => k.B - k.A;

test("the origin of each kerb: an edge of the image, the model, OSM without an image", () => {
  assert.deepEqual(kerbsFor({}).from, { A: "edge", B: "edge" });
  assert.deepEqual(kerbsFor({}, { ai: { A: -2.5, B: 2.5 } }).from, { A: "model", B: "model" });
  assert.deepEqual(kerbsFor({}, { st: null }).from, { A: "osm", B: "osm" });
});

test("a kerb moved out by the tagged lanes was not seen where it is drawn: OSM's", () => {
  assert.deepEqual(kerbsFor({ lanes: "3", oneway: "yes" }, { half: 3.5 }).from, { A: "osm", B: "osm" });
});

test("the model's roadway of 2.4 m on one surface of 4.8 m: the edges of the image; the switch gives the model's back", () => {
  const ai = { A: -0.7, B: 1.7 }, k = kerbsFor({}, { ai });
  assert.ok(Math.abs(width(k) - 4.8) < 0.3, JSON.stringify(k));
  assert.deepEqual(k.from, { A: "edge", B: "edge" });
  P.off = new Set(["modelproof"]);
  try { assert.ok(Math.abs(width(kerbsFor({}, { ai })) - 2.4) < 0.01); } finally { P.off = null; }
});

test("the model's wider roadway, or one the image shows far wider, stays the model's", () => {
  assert.equal(kerbsFor({}, { ai: { A: -3.2, B: 3.2 } }).from.A, "model");
  const nt = 200, cols = { nt, res: 0.1, ti: (t) => Math.round((t + 10) / 0.1), medL: new Float32Array(nt).fill(90), sat: new Float32Array(nt).fill(8), green: new Float32Array(nt), seen: new Float32Array(nt).fill(1) };
  const against = (half, from = "hrana") => modelTooNarrow({ A: -half, B: half, why: { A: "hrana", B: from }, cols }, -1.2, 1.2, 0);
  assert.deepEqual([against(2.4), against(5.5), against(2.4, "osm")], [true, false, false]);
});
