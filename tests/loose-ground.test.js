// The loose grounds of the surface maps (Bára 17. 12. 2026): fine gravel, sand and bark of the Netherlands, Hamburg and
// Helsinki, the map's sand a lawn or bare by the orthophoto. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, deriveProfile } from "../app/public/derive.js";
import { sandByImage } from "../app/public/ortho-osm.js";
import { bgtLoose } from "../app/public/towns/netherlands.js";
import { hamburgLoose } from "../app/public/towns/germany.js";
import { ylreLoose } from "../app/public/towns/finland.js";

const frame = localFrame(52.15, 5.39), dir = [0, 1]; // the street runs north; t across it = -x
const ring = (x0, x1, y = 30) => [[x0, -y], [x1, -y], [x1, y], [x0, y], [x0, -y]];
const poly = (code, x0, x1, more = {}) => ({ code, label: "x", rings: [ring(x0, x1)], bbox: [x0, -30, x1, 30], ...more });
const way = { type: "way", id: 1, tags: { highway: "residential" }, geometry: [-50, 50].map((y) => { const [lon, lat] = frame.toLonLat(0, y); return { lon, lat }; }) };
// A roadway, beside it a strip of `code` to x = 7 and a sidewalk.
const strip = (code, more) => deriveProfile({ center: [0, 0], dir, half: 25, polys: [poly(701, -3, 3), poly(code, 3, 7, more), poly(702, 7, 9), poly(601, 9, 20), poly(702, -5, -3), poly(601, -15, -5)],
  osm: { elements: [way] }, frame, way, noParkGuess: true }).segments.find((s) => Math.abs(s.width - 4) < 0.11);

test("the map's loose ground is the surface of the part", () => {
  assert.equal(strip(1003, { loose: "bark" }).permeable, "bark");
  assert.equal(strip(703, { loose: "unpaved" }).permeable, "unpaved");
  assert.equal(strip(1003, {}).permeable, undefined);
});
test("sand taken as green stays green until the orthophoto shows it bare", () => {
  assert.equal(strip(401, { loose: "sand" }).type, "green");
  const bare = strip(401, { loose: "sand", bare: true });
  assert.deepEqual([bare.type, bare.permeable], ["paved_area", "sand"]);
});
test("the orthophoto: light and sandy is bare, green or dark is not", () => {
  const image = (G, Y, L) => { const nt = 200, nu = 200, all = (v) => new Float32Array(nt * nu).fill(v); return { t0: -10, res: 0.1, nt, nu, G: all(G), Y: all(Y), D: all(0), L: all(0).map((_, i) => L + (i % 2 ? 8 : -8)), S: all(10) }; };
  const bare = (...means) => sandByImage([poly(401, 3, 7, { loose: "sand" })], dir, image(...means));
  assert.equal(bare(2, 15, 170), 1);
  assert.equal(bare(12, 15, 170), 0, "grass");
  assert.equal(bare(2, 15, 75), 0, "shade");
});
test("the kinds of the Netherlands, Hamburg and Helsinki", () => {
  const nl = (look, kind) => bgtLoose({ fysiek_voorkomen: look, plus_fysiek_voorkomen: kind });
  assert.deepEqual([nl("onverhard", "zand"), nl("onverhard", "boomschors"), nl("half verhard"), nl("half verhard", "grasklinkers"), nl("onverhard"), nl("open verharding", "tegels")], ["sand", "bark", "unpaved", null, null, null]);
  assert.equal(hamburgLoose({ inhalt: "wassergebunden (Grandfläche)" }), "unpaved");
  assert.equal(hamburgLoose({ inhalt: "Natursteinpflaster" }), null);
  assert.deepEqual(["Kivituhka", "Hiekka", "Asfalttibetoni"].map((materiaali) => ylreLoose({ materiaali })), ["unpaved", "sand", null]);
});
