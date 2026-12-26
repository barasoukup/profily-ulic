// Where the rails lie in the parts, tracks out of service among them (derive/rail-places.js; Bára 26. 12. 2026, Królewska).
import { test } from "node:test";
import assert from "node:assert/strict";
import { placeRails } from "../app/public/derive/rail-places.js";
import { railX } from "../app/public/draw/overhead.js";
import { cleanProfile, retype } from "../app/public/validate.js";
import { P } from "../app/public/ortho/settings.js";

// The street runs north, the cut from x = 0 (left) to 12 m; extent as the profile has it: offsets of the right and left end.
const frame = { toXY: (lon, lat) => [lon, lat] };
const line = (x, type = "way", tags = { railway: "tram" }) => ({ type, id: x, tags, geometry: [{ lon: x, lat: -50 }, { lon: x, lat: 50 }] });
const parts = () => [["lane", 3], ["tram_mixed", 5], ["sidewalk", 4]].map(([type, width]) => ({ type, width, source: "osm" }));
const place = (elements, tracks = []) => {
  const s = parts();
  placeRails(s, { osm: { elements }, frame, dir: [0, 1], extent: [-12, 0], way: null, tracks });
  return s;
};

test("a track off the middle of its part is drawn where it lies; ?off=railplace", () => {
  const s = place([line(4.5)]);
  assert.equal(s[1].rail, -1);
  assert.equal(railX(s[1], 300), 450);
  assert.equal(place([line(5.6)])[1].rail, undefined, "nearly in the middle");
  assert.equal(place([line(4.2), line(7)])[1].rail, undefined, "two tracks in one part");
  assert.equal(place([line(4.5)], [[[6.5, -50], [6.5, 50]]])[1].rail, 1, "the map's axis before OSM's");
  const was = P.off;
  P.off = new Set(["railplace"]);
  try { assert.equal(place([line(4.5)])[1].rail, undefined); } finally { P.off = was; }
});

test("the tram stays inside its part", () => {
  assert.equal(railX({ width: 3, rail: 1.4 }, 0), 170);
  assert.equal(railX({ width: 2.4, rail: 1 }, 0), 120);
});

test("rails out of service go into the surface they lie in, each its own", () => {
  const s = place([line(3.2, "deadtram")]);
  assert.deepEqual(s.map((x) => x.deadRails), [[0.98], [-1.58], undefined]);
  assert.equal(s[1].rail, undefined);
});

test("a saved profile keeps only numbers, a part that is no track drops the axis", () => {
  const p = cleanProfile({ segments: [{ type: "tramway", width: 3, rail: "x", deadRails: [1, "a"] }, { type: "tramway", width: 5, rail: 1, deadRails: [0.5] }] }).segments;
  assert.ok(!("rail" in p[0]) && !("deadRails" in p[0]));
  assert.deepEqual([p[1].rail, p[1].deadRails], [1, [0.5]]);
  assert.equal("rail" in retype(p[1], "lane"), false);
});
