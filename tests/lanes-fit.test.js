// Kerbs read on the image or by the model that leave less than the OSM lanes need move out where the limits allow it
// (ortho/kerbs.js fitLanes; Eisenhowerstraße in Wels, Kent Terrace in Wellington; ?off=lanesfit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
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
const kerbsFor = (tags, half = 3.5) => {
  const way = { type: "way", id: 1, tags: { highway: "residential", ...tags }, geometry: [ll(0, -60), ll(0, 60)] };
  return orthoOsmPolys({ osm: { elements: [way, house(8, 16), house(-16, -8)] }, frame, dir, way, st: image(half) }).kerbs;
};
const width = (k) => k.B - k.A;

test("three tagged lanes do not stay between kerbs 7 m apart: the roadway widens to what they need", () => {
  assert.ok(width(kerbsFor({ lanes: "3", oneway: "yes" })) >= 3 * 2.75 - 0.1);
});

test("with the switch off the kerbs stay where the image has them", () => {
  P.off = new Set(["lanesfit"]);
  try { assert.ok(Math.abs(width(kerbsFor({ lanes: "3", oneway: "yes" })) - 7) < 0.3); } finally { P.off = null; }
});

test("parking tagged on the carriageway needs room too", () => {
  assert.ok(width(kerbsFor({ lanes: "2", "parking:both": "yes", "parking:both:orientation": "parallel" })) >= 2 * 2.75 + 4 - 0.1);
});

test("without a lanes tag or with a width tag the kerbs are the image's", () => {
  assert.ok(Math.abs(width(kerbsFor({})) - 7) < 0.3);
  assert.ok(Math.abs(width(kerbsFor({ lanes: "3", width: "7" })) - 7) < 0.3);
});

test("the facade stays out of reach: a sidewalk of 1.5 m is left", () => {
  const k = kerbsFor({ lanes: "6", oneway: "yes" });
  assert.ok(k.B <= 8 - 1.5 + 1e-6 && k.A >= -8 + 1.5 - 1e-6, JSON.stringify(k));
});
