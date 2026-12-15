// The typical cut of a street (derive/section.js, derive/typical.js; Bára 15. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { streetSection, sectionOffsets, sameStreet } from "../app/public/derive/section.js";
import { typicalCut, roadWidth } from "../app/public/derive/typical.js";

const LAT = 50, LON = 14.4, KY = 6371000 * (Math.PI / 180), KX = KY * Math.cos((LAT * Math.PI) / 180);
const at = (x, y) => ({ lat: LAT + y / KY, lon: LON + x / KX });
const line = (id, pts, tags) => ({ type: "way", id, tags, geometry: pts.map(([x, y]) => at(x, y)) });

// A residential street east–west, a residential side street crossing at x = 200, a footway at x = 100.
const street = { highway: "residential", name: "Dlouhá" };
const osm = { elements: [
  line(1, [[-300, 0], [0, 0], [200, 0]], street),
  line(2, [[200, 0], [500, 0]], street),
  line(3, [[200, -100], [200, 0], [200, 100]], { highway: "residential", name: "Příčná" }),
  line(4, [[100, -50], [100, 0], [100, 50]], { highway: "footway" }),
] };

test("the section runs to a junction of the street's class, past a footway, along ways of its name", () => {
  const s = streetSection(osm, at(0, 0), osm.elements[0]);
  assert.ok(Math.abs(s.ahead - 200) <= 10, `ahead ${s.ahead}`);
  assert.ok(s.back >= 290, `back ${s.back}`);
  assert.equal(s.at(300), undefined);
  assert.ok(Math.abs(s.at(-100).lon - at(-100, 0).lon) < 1e-6);
});

test("a change of lanes ends the section", () => {
  const more = { elements: [line(1, [[-300, 0], [0, 0]], { ...street, lanes: "2" }), line(5, [[0, 0], [300, 0]], { ...street, lanes: "4" })] };
  const s = streetSection(more, at(-100, 0), more.elements[0]);
  assert.ok(s.ahead <= 110, `ahead ${s.ahead}`);
});

test("turning lanes at a junction do not end the section; another lane count does", () => {
  const flared = (turn) => ({ elements: [
    line(1, [[-300, 0], [0, 0]], { ...street, lanes: "2" }),
    line(2, [[0, 0], [60, 0]], { ...street, lanes: "3", ...(turn && { "turn:lanes": "left|through|through" }) }),
    line(3, [[60, 0], [300, 0]], { ...street, lanes: "2" }),
  ] });
  assert.ok(streetSection(flared(true), at(-40, 0), flared(true).elements[0], { max: 200 }).ahead >= 190);
  assert.ok(streetSection(flared(false), at(-40, 0), flared(false).elements[0], { max: 200 }).ahead < 60);
});

test("cuts every 50 m, none within 15 m of the ends, at most 12", () => {
  assert.deepEqual(sectionOffsets({ back: 120, ahead: 60 }), [-100, -50]);
  const long = sectionOffsets({ back: 1000, ahead: 1000 });
  assert.ok(long.length <= 12 && long.every((m) => m % 10 === 0));
});

test("one street under two spellings", () => {
  assert.ok(sameStreet("Karlova Straße", "Karlova Str."));
  assert.ok(!sameStreet("Karlova", "Karlovo náměstí"));
});

const seg = (type, width, dir) => ({ type, width, ...(dir && { dir }) });
const usual = (park = 2) => [seg("sidewalk", 2), seg("parking", park), seg("lane", 3, "forward"), seg("lane", 3, "backward"), seg("sidewalk", 2)];

test("the typical cut is the one most others are like, not the point in a flare", () => {
  const flare = [seg("sidewalk", 2), seg("shoulder", 4), seg("lane", 4.5, "forward"), seg("lane", 4.5, "backward"), seg("sidewalk", 2)];
  const cuts = [{ m: 0, segments: flare }, { m: -100, segments: usual() }, { m: -50, segments: usual(2.2) }, { m: 50, segments: usual() }];
  const p = typicalCut(cuts);
  assert.equal(p.typical, 2);
  assert.equal(p.alike, 3);
  assert.equal(roadWidth(flare), 13);
});

test("the point stays where it is typical", () => {
  assert.equal(typicalCut([{ m: 0, segments: usual() }, { m: -50, segments: usual() }, { m: 50, segments: usual(2.4) }]).typical, 0);
});

test("a cut of one carriageway of two is no cut of the street; too few cuts give none", () => {
  const half = [seg("sidewalk", 2), seg("lane", 3.5, "forward"), seg("lane", 3.5, "forward"), seg("green", 3)];
  const p = typicalCut([{ m: 0, segments: usual() }, { m: 50, segments: half }, { m: 100, segments: usual() }, { m: -50, segments: usual() }]);
  assert.ok(!p.kept.includes(1));
  assert.equal(typicalCut([{ m: 0, segments: usual() }, { m: 50, segments: half }]), null);
});

test("the point caught one carriageway of two, most cuts both (Kaplířova): the cuts of both are the street", () => {
  const half = [seg("shoulder", 9), seg("lane", 4, "backward"), seg("lane", 4, "backward"), seg("tramway", 6.4, "backward")];
  const p = typicalCut([{ m: 0, segments: half }, { m: -50, segments: usual() }, { m: -100, segments: usual() }, { m: -150, segments: usual(2.3) }], { oneway: true });
  assert.deepEqual(p.kept, [0, 1, 2, 3]);
  assert.equal(p.typical, 1);
});

test("no two cuts alike: the narrowest stands in", () => {
  const w = (p) => [seg("lane", 3, "forward"), seg("lane", 3, "backward"), seg("parking", p)];
  const p = typicalCut([{ m: 0, segments: w(6) }, { m: 50, segments: w(2) }, { m: 100, segments: w(4) }]);
  assert.equal(p.typical, 1);
  assert.equal(p.narrowest, 1);
});

test("as wide but with another number of lanes is another street", () => {
  const three = [seg("lane", 3, "forward"), seg("lane", 3, "forward"), seg("lane", 3, "backward"), seg("sidewalk", 2)];
  const two = [seg("lane", 3, "forward"), seg("parking", 3), seg("lane", 3, "backward"), seg("sidewalk", 2)];
  const p = typicalCut([{ m: 0, segments: three }, { m: 50, segments: two }, { m: 100, segments: two }]);
  assert.equal(p.typical, 1);
});

