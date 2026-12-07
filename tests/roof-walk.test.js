// A sidewalk OSM maps as its own way under the outline of the first house (Adelaide Road in Wellington, the user test of
// 2. 12. 2026: a sidewalk of 0.35 m between the house and the cycle track, 3 m on the street): the facade is behind the
// sidewalk. ortho/osm-along.js walkUnderRoof, ?off=roofwalk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { osmAlong } from "../app/public/ortho/osm-along.js";
import { P } from "../app/public/ortho/settings.js";

const tu = (x, y) => [x, y]; // lon = t across the cut, lat = u along it
const pt = ([lon, lat]) => ({ lon, lat });
const street = { type: "way", id: 1, tags: { highway: "secondary" }, geometry: [[0, -60], [0, 60]].map(pt) };
const house = { type: "area", tags: { building: "yes" }, geometry: [[8.5, -30], [50, -30], [50, 30], [8.5, 30]].map(pt) };
const walk = (t, tags = {}) => ({ type: "way", id: 2, tags: { highway: "footway", footway: "sidewalk", ...tags }, geometry: [[t, -40], [t, 40]].map(pt) });
const facadeB = (...els) => osmAlong([street, house, ...els], tu, 1);

test("chodník z OSM 1,7 m uvnitř obrysu domu: fasáda půl chodníku za jeho čarou, úsek pod obrysem je chodník", () => {
  P.off = null;
  const o = facadeB(walk(10.2));
  assert.equal(o.facade.B, 11.45);
  assert.deepEqual(o.roofWalk.B, [8.5, 11.45]);
  assert.equal(o.facade.A, null);
});

test("chodník před domem nebo těsně za obrysem (nepřesná kresba): fasáda na obrysu", () => {
  P.off = null;
  for (const t of [7, 8.9, 9.4]) {
    const o = facadeB(walk(t));
    assert.equal(o.facade.B, 8.5, `chodník v ${t} m`);
    assert.equal(o.roofWalk.B, undefined);
  }
});

test("hluboko v domě (průchod), podloubí, tunel, jiná úroveň a jiná cesta než chodník: fasáda na obrysu", () => {
  P.off = null;
  assert.equal(facadeB(walk(14)).facade.B, 8.5);
  assert.equal(facadeB(walk(10.2, { covered: "arcade" })).facade.B, 8.5);
  assert.equal(facadeB(walk(10.2, { tunnel: "building_passage" })).facade.B, 8.5);
  assert.equal(facadeB(walk(10.2, { layer: "1", bridge: "yes" })).facade.B, 8.5);
  assert.equal(facadeB({ ...walk(10.2), tags: { highway: "service" } }).facade.B, 8.5);
});

test("vypínač roofwalk: fasáda na obrysu jako dřív", () => {
  P.off = new Set(["roofwalk"]);
  const o = facadeB(walk(10.2));
  assert.equal(o.facade.B, 8.5);
  assert.deepEqual(o.roofWalk, {});
  P.off = null;
});
