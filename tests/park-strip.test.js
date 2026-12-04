// A paved strip of a car's width between the roadway and a sidewalk is a parking strip (Bára 4. 12. 2026, Lüchower Straße
// in Dannenberg: users corrected the estimate's "paved area" to parking). derive/park-strip.js, ?off=parkstrip.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parkStrips } from "../app/public/derive/park-strip.js";
import { setCity } from "../app/public/city.js";
import { P as ORTHO_P } from "../app/public/ortho-osm.js";

const seg = (type, width, source = "estimate") => ({ type, width, source });
const luchower = () => [seg("shared_path", 2.5), seg("paved_area", 2.6), seg("lane", 4.07, "orthophoto"), seg("lane", 4, "orthophoto"), seg("shoulder", 1.93), seg("sidewalk", 1.6)];
const types = (parts) => parts.map((x) => x.type);
const off = (v) => { ORTHO_P.off = new Set(v ? [v] : []); };

test("zpevněný pás 2,6 m mezi stezkou a pruhem je podélné stání", () => {
  setCity("germany"); off("");
  const parts = parkStrips(luchower(), { highway: "primary", maxspeed: "50" });
  assert.deepEqual(types(parts), ["shared_path", "parking", "lane", "lane", "shoulder", "sidewalk"]);
  assert.equal(parts[1].orient, "parallel");
});

test("zůstává zpevněnou plochou: mapa povrchů, jiná šířka, rychlá silnice, chybí chodník", () => {
  setCity("germany"); off("");
  const city = luchower(); city[1].source = "dtm";
  assert.equal(parkStrips(city, {})[1].type, "paved_area");
  const wide = luchower(); wide[1].width = 4.35;
  assert.equal(parkStrips(wide, {})[1].type, "paved_area");
  assert.equal(parkStrips(luchower(), { highway: "trunk" })[1].type, "paved_area");
  assert.equal(parkStrips(luchower(), { maxspeed: "70" })[1].type, "paved_area");
  const yard = luchower(); yard[0] = seg("green", 2.5);
  assert.equal(parkStrips(yard, {})[1].type, "paved_area");
});

test("vypínač parkstrip nechá pás být", () => {
  setCity("germany"); off("parkstrip");
  assert.equal(parkStrips(luchower(), {})[1].type, "paved_area");
  off("");
});
