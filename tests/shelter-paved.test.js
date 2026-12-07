// A stop's shelter stands on paving (a user's report of 6. 12. 2026, Trenčín, Hodžova): the estimate's stretch between the kerb
// and the sidewalk OSM maps apart, green on the image along the street (a lawn begins beside the stop), is a paved area
// where OSM has the stop's shelter in it by the cut (?off=shelterpaved: greenery as before). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { localFrame } from "../app/public/derive.js";

const frame = localFrame(48.8968, 18.0591), dir = [0, 1]; // the street runs north; t across it = −x (west is +t)
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const street = { type: "way", id: 1, tags: { highway: "residential", width: "8" }, geometry: [ll(0, -60), ll(0, 60)] };
const sidewalk = { type: "way", id: 2, tags: { highway: "footway", footway: "sidewalk" }, geometry: [ll(-10, -60), ll(-10, 60)] };
const stop = (y, tags = { highway: "bus_stop", public_transport: "platform", shelter: "yes" }) => ({ type: "node", id: 3, tags, geometry: [ll(-7, y)] });
// Asphalt for |t| < 4 m, a lawn from the kerb to the sidewalk's line on the west (t 4 … 8.75), paving elsewhere.
function image() {
  const t0 = -25, nt = 500, nu = 400, res = 0.1, L = new Float32Array(nt * nu), G = new Float32Array(nt * nu), S = new Float32Array(nt * nu).fill(8);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 24;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
    const t = t0 + (i + 0.5) * res, q = j * nt + i;
    L[q] = (Math.abs(t) < 4 ? 90 : 150) + rnd();
    if (t > 4 && t < 8.75) G[q] = 30;
  }
  return { nt, nu, res, t0, L, G, S, fine: true };
}
const run = (elements, off) => {
  P.off = off ? new Set([off]) : null;
  try { return orthoOsmPolys({ osm: { elements }, frame, dir, way: street, st: image() }); } finally { P.off = null; }
};
// The kind of the estimate's stretch at t = 6.5 m (between the kerb and the sidewalk): the first polygon holding the point.
const kindAt = (polys, t) => polys.find((p) => p.bbox[0] <= -t && p.bbox[2] >= -t && p.bbox[1] <= 0 && p.bbox[3] >= 0);

test("přístřešek zastávky u řezu: úsek mezi obrubou a chodníkem je zpevněná plocha, ne zeleň", () => {
  const p = kindAt(run([street, sidewalk, stop(2)]), 6.5);
  assert.equal(p?.code, 1003, p?.label);
  assert.equal(p.label, "zpevněná plocha zastávky (OSM)");
});

test("přístřešek zastávky: ?off=shelterpaved vrací zeleň podle snímku", () => {
  assert.equal(kindAt(run([street, sidewalk, stop(2)], "shelterpaved"), 6.5)?.code, 401);
});

test("přístřešek dál než 5 m podél ulice nebo zastávka bez přístřešku: zeleň zůstává", () => {
  assert.equal(kindAt(run([street, sidewalk, stop(12)]), 6.5)?.code, 401);
  assert.equal(kindAt(run([street, sidewalk, stop(2, { highway: "bus_stop" })]), 6.5)?.code, 401);
  assert.equal(kindAt(run([street, sidewalk]), 6.5)?.code, 401);
});
