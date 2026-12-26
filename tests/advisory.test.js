// Protective cycle lanes from OSM (derive/advisory.js; Bára 8. 12. 2026, Maliesingel in Utrecht).
import { test } from "node:test";
import assert from "node:assert/strict";
import { bikeKind, advisoryPair } from "../app/public/derive/advisory.js";
import { P } from "../app/public/ortho-osm.js";

const both = [{ bike: "advisory_cycle_lane" }, { bike: "advisory_cycle_lane" }];

test("cycleway:lane=advisory je ochranný pruh; ?off=advisory jako dřív", () => {
  assert.equal(bikeKind("lane", "advisory"), "advisory_cycle_lane");
  assert.equal(bikeKind("lane", "exclusive"), "cycle_lane");
  assert.equal(bikeKind("track", "advisory"), null);
  P.off = new Set(["advisory"]);
  assert.equal(bikeKind("lane", "advisory"), "cycle_lane");
  assert.equal(advisoryPair(both, 6.4, false, 2.5), null);
  P.off = null;
});

test("dva ochranné pruhy na 6,4 m vozovky: uprostřed jeden pruh; na 8,5 m dva, v jednosměrce nic", () => {
  assert.equal(advisoryPair(both, 6.42, false, 2.5), 1.5);
  assert.ok(Math.abs(advisoryPair(both, 5.2, false, 2.5) - 1.35) < 1e-9);
  assert.equal(advisoryPair(both, 8.5, false, 2.5), null);
  assert.equal(advisoryPair(both, 4.5, false, 2.5), null);
  assert.equal(advisoryPair(both, 6.42, true, 2.5), null);
  assert.equal(advisoryPair([both[0], { bike: null }], 6.42, false, 2.5), null);
});

test("vyhrazené pruhy po obou stranách bez počtu pruhů v OSM zůstanou oba (Hoogstraat v Eindhovenu); ?off=lanepair", () => {
  const plain = [{ bike: "cycle_lane" }, { bike: "cycle_lane" }], pair = (uncounted, w = 5.94) => advisoryPair(plain, w, false, 2.5, w, uncounted);
  assert.equal(pair(true), 1.5);
  assert.equal(pair(false), null, "OSM counts two lanes");
  assert.equal(pair(true, 8.5), null, "two lanes fit");
  P.off = new Set(["lanepair"]);
  assert.equal(pair(true), null);
  P.off = null;
});

test("ulice s jedním jízdním pruhem má značku rychlosti", async () => {
  const { deriveSigns } = await import("../app/public/signs.js");
  const p = { segments: [{ type: "lane", width: 3.2 }] };
  deriveSigns(p, { highway: "tertiary", maxspeed: "30" }, { country: "NL" });
  assert.deepEqual(p.segments[0].signs, [{ k: "b20a", v: 30 }]);
});

test("dvojice počítá se stáním z OSM; kde se k němu nevejde ani pruh, rozhoduje celá šířka", () => {
  assert.equal(advisoryPair(both, 8.4 - 2, false, 2.5, 8.4), 1.5);
  assert.equal(advisoryPair(both, 8.4 - 4, false, 2.5, 8.4), null);
  assert.equal(advisoryPair(both, 7 - 4, false, 2.5, 7), 1.5);
});

test("pruh pro oba směry s různou rychlostí ukáže obě", async () => {
  const { deriveSigns } = await import("../app/public/signs.js");
  const p = { segments: [{ type: "lane", width: 3.2 }] };
  deriveSigns(p, { highway: "tertiary", "maxspeed:forward": "30", "maxspeed:backward": "40" }, { country: "CZ" });
  assert.deepEqual(p.segments[0].signs.map((s) => s.v), [30, 40]);
});
