// The lane at a kerb read too narrow, where OSM counts the lanes (ortho/kerb-lane.js; the street database's cuts, 26. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { lostKerbLane } from "../app/public/ortho/kerb-lane.js";
import { countedAxes } from "../app/public/derive/crossings.js";
import { P } from "../app/public/ortho/settings.js";

const lane = (width, dir = "forward") => ({ type: "lane", width, dir, source: "orthophoto" });
const strip = (width, more) => ({ type: "shoulder", width, source: "orthophoto", ...more });
const rules = (dirs) => dirs.map((dir) => ({ seg: { type: "lane", width: 3, dir, source: "osm" } }));
const road = { s: 0, e: 13 }, four = [{ t: 6, lanes: 4 }];
const widths = (segs) => segs.map((x) => `${x.type} ${x.width}`);

test("a strip at the kerb is the lane OSM counts and the lines missed", () => {
  // Fiskebækvej in Værløse: a turning lane of 2.23 m, drawn as a shoulder.
  const segs = [strip(2.23), lane(3.6), lane(4.1), lane(2.79)];
  assert.equal(lostKerbLane(rules(["forward", "forward", "forward", "forward"]), segs, road, four), false);
  assert.ok(segs.every((x) => x.type === "lane" && x.dir === "forward"));
  assert.equal(segs[0].width, 2.5);
  assert.equal(+segs.reduce((a, x) => a + x.width, 0).toFixed(2), 12.72);
  // One wide enough keeps the width read, and so do the others.
  const kept = [lane(3.2), lane(3), strip(2.6)];
  lostKerbLane(rules(["backward", "forward", "forward"]), kept, road, [{ t: 6, lanes: 3 }]);
  assert.deepEqual(widths(kept), ["lane 3.2", "lane 3", "lane 2.6"]);
  assert.deepEqual(kept.map((x) => x.dir), ["backward", "forward", "forward"]);
});

test("of strips at both kerbs the wider is the lane, two alike leave the rules' lanes", () => {
  const segs = [strip(2.48), lane(3.5), lane(2.8), strip(1.96)];
  assert.equal(lostKerbLane(rules(["forward", "forward", "forward"]), segs, road, [{ t: 5, lanes: 3 }]), false);
  assert.deepEqual(segs.map((x) => x.type), ["lane", "lane", "lane", "shoulder"]);
  assert.equal(lostKerbLane(rules(["forward", "forward"]), [strip(1.98), lane(3.3), strip(1.8)], road, [{ t: 5, lanes: 2 }]), true);
});

test("a shoulder stays where OSM counts no lanes, none is missing, it is narrow or hatched, or a cycleway leads there", () => {
  const cases = [
    [[strip(2.2), lane(3.5)], [{ t: 6, lanes: 0 }], 2],
    [[strip(2.2), lane(3.5)], [], 2],
    [[strip(2.2), lane(3.5), lane(3.5)], [{ t: 6, lanes: 2 }], 2],
    [[strip(1.5), lane(4)], [{ t: 6, lanes: 2 }], 2],
    [[strip(2.2, { hatched: true }), lane(3.5)], [{ t: 6, lanes: 2 }], 2],
    [[strip(2.2), lane(3.5)], [{ t: 6, lanes: 4 }], 4],
    [[strip(2.4), lane(3.5)], [{ t: 6, lanes: 2 }, { t: 1.5, bike: true }], 2],
  ];
  for (const [segs, axes, n] of cases) {
    const before = structuredClone(segs);
    assert.equal(lostKerbLane(rules(Array(n).fill("forward")), segs, road, axes), false);
    assert.deepEqual(segs, before);
  }
  const was = P.off, segs = [strip(2.2), lane(3.5)];
  P.off = new Set(["kerblane"]);
  try { lostKerbLane(rules(["forward", "forward"]), segs, road, [{ t: 6, lanes: 2 }]); } finally { P.off = was; }
  assert.equal(segs[0].type, "shoulder");
});

test("the lanes OSM counts on the streets a cut crosses, its cycleways, no footways", () => {
  const way = (id, x, tags) => ({ type: "way", id, tags, geometry: [{ lon: x, lat: -20 }, { lon: x, lat: 20 }] });
  const osm = { elements: [way(1, -5, { highway: "primary", lanes: "3" }), way(2, 5, { highway: "primary" }), way(3, 9, { highway: "footway" }), way(4, 12, { highway: "cycleway" })] };
  const axes = countedAxes(osm, { toXY: (lon, lat) => [lon, lat] }, [0, 1], 25, osm.elements[0]);
  assert.deepEqual(axes.map((a) => [Math.round(Math.abs(a.t)), a.bike ? "bike" : a.lanes]), [[5, 3], [5, 0], [12, "bike"]]);
});
