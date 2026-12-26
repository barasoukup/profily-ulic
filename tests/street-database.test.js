// Errors of cuts the street database's reviews found (22. 12. 2026; docs/backlog.md): a roadway of shoulders only, a roadway
// the model read too narrow for two cars, cycle tracks of OSM at the kerb and in the median.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addSidewalks } from "../app/public/ortho/polys-sides.js";
import { localFrame, carveCycleways } from "../app/public/derive.js";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { applyLanes } from "../app/public/lanes-ortho.js";
import { cycleTrack, sidewalkUse } from "../app/public/derive/walkways.js";

const without = (id, run) => { P.off = new Set([id]); try { return run(); } finally { P.off = null; } };
const types = (segments) => segments.map((s) => [s.type, s.width]);

test("a roadway the lines cut into shoulders only keeps its lane (Karvasmäentie); ?off=laneless", () => {
  // Asphalt of 4.2 m with a solid line in its middle on a sharp image.
  const run = () => {
    const nt = 200, nu = 400, res = 0.1, t0 = -10, L = new Float32Array(nt * nu);
    for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
      const t = t0 + (i + 0.5) * res;
      L[j * nt + i] = Math.abs(t) > 2.1 ? 140 : Math.abs(t) < 0.07 ? 190 : 100;
    }
    const r = { extent: [-2.1, 2.1], segments: [{ type: "lane", width: 4.2, dir: "backward", source: "osm" }], runs: [{ code: 701, s: -2.1, e: 2.1 }] };
    applyLanes(r, { source: "city", st: { nt, nu, res, t0, L, fine: true } });
    return r.segments.map((s) => s.type);
  };
  assert.deepEqual(run(), ["lane"]);
  assert.deepEqual(without("laneless", run), ["shoulder", "shoulder"]);
});

test("a roadway the model read under 4 m on a two-way street of two tagged lanes: the image's kerbs (Via Bacchelli); ?off=narrowmodel", () => {
  const frame = localFrame(44.85, 11.62), ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
  // Asphalt 8 m wide between lighter sidewalks, no colours.
  const nt = 400, nu = 400, res = 0.1, t0 = -20, st = { nt, nu, res, t0, L: new Float32Array(nt * nu), G: new Float32Array(nt * nu), S: new Float32Array(nt * nu).fill(8), fine: true };
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 24;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) st.L[j * nt + i] = (Math.abs(t0 + (i + 0.5) * res) < 4 ? 90 : 150) + noise();
  const width = (tags, half = 1.9) => {
    const way = { type: "way", id: 1, tags: { highway: "secondary", ...tags }, geometry: [ll(0, -60), ll(0, 60)] };
    const k = orthoOsmPolys({ osm: { elements: [way] }, frame, dir: [0, 1], way, st, ai: () => ({ A: -half, B: half }) }).kerbs;
    return k.B - k.A;
  };
  assert.ok(width({ lanes: "2" }) > 7);
  assert.ok(Math.abs(width({ lanes: "2" }, 2.2) - 4.4) < 0.1, "4.4 m stays the model's");
  assert.ok(Math.abs(width({}) - 3.8) < 0.1, "no count of lanes");
  assert.ok(Math.abs(width({ lanes: "2", oneway: "yes" }) - 3.8) < 0.1);
  assert.ok(Math.abs(without("narrowmodel", () => width({ lanes: "2" })) - 3.8) < 0.1);
});

test("a cycle track of OSM just inside the kerb is the paved strip beyond it (Ronda del Guinardó); ?off=kerbtrack", () => {
  const run = (at, strip = 1.9) => {
    const segs = [{ type: "sidewalk", width: 2.5, source: "estimate" }, { type: "paved_area", width: strip, source: "estimate" }, { type: "bus", width: 3.75, source: "osm" }, { type: "lane", width: 3.75, source: "osm" }];
    carveCycleways(segs, [{ at, tags: { highway: "cycleway", width: "2.5", oneway: "yes" } }]);
    return types(segs);
  };
  assert.deepEqual(run(5.1)[1], ["cycle_track", 1.9]);
  assert.deepEqual(run(7.2, 4)[1], ["paved_area", 1.5], "a wider strip: the track at the kerb, the rest stays paved");
  assert.deepEqual(run(7)[1], ["paved_area", 1.9], "2.6 m inside the kerb");
  assert.deepEqual(run(5.1, 1)[1], ["paved_area", 1], "too narrow a strip");
  assert.deepEqual(without("kerbtrack", () => run(5.1))[1], ["paved_area", 1.9]);
});

test("...or the strip of an estimated sidewalk at the kerb, with room left to walk (Fontes Pereira de Melo); ?off=kerbwalk", () => {
  const run = (width = 4.2, source = "estimate", highway = "cycleway") => {
    const segs = [{ type: "lane", width: 3.5, source: "osm" }, { type: "bus", width: 3.5, source: "orthophoto" }, { type: "sidewalk", width, source }];
    carveCycleways(segs, [{ at: 6.5, tags: { highway, bicycle: "designated", width: "1.60", oneway: "yes" } }]);
    return types(segs).slice(2);
  };
  assert.deepEqual(run(), [["cycle_track", 1.6], ["sidewalk", 2.6]]);
  assert.deepEqual(run(3), [["sidewalk", 3]], "1.4 m left to walk");
  assert.deepEqual(run(4.2, "dtm"), [["sidewalk", 4.2]], "a sidewalk a map measured");
  assert.deepEqual(run(4.2, "estimate", "path"), [["sidewalk", 4.2]], "a path for both");
  assert.deepEqual(without("kerbwalk", run), [["sidewalk", 4.2]]);
});

test("a narrow stretch up to the house without a sidewalk by the model is one where OSM has it (Dunajska cesta); ?off=taggedwalk", () => {
  const run = (says = "yes", house = -6.2) => {
    const polys = [], rect = (code, label, s, e) => ({ code, s, e });
    const road = { sidewalk: { A: says, B: "no" }, sidewalkW: {} }, was = P.aiWalk;
    P.aiWalk = true;
    try {
      addSidewalks({ aiSurf: () => "zeleň", o: { facade: { A: house, B: null }, facadeU: { A: 0, B: 0 }, own: { t: 0 } }, edgeT: [], k: {}, outer: { A: { kerb: -4.3, road }, B: { kerb: 4.3, road } }, rect, polys, reached: {} });
    } finally { P.aiWalk = was; }
    return polys.map((p) => p.code);
  };
  assert.deepEqual(run(), [702]);
  assert.deepEqual(run(null), [401], "OSM says nothing");
  assert.deepEqual(run("yes", -4.8), [401], "half a metre is no sidewalk");
  assert.deepEqual(run("yes", -9), [401], "a wide stretch may be a lawn");
  assert.deepEqual(without("taggedwalk", run), [401]);
});

test("a cycle track of OSM in an estimated median is carved out of it (Eduard Maristany); ?off=mediantrack", () => {
  const run = (source = "estimate") => {
    const segs = [{ type: "lane", width: 3, source: "osm" }, { type: "median", width: 5, source }, { type: "lane", width: 3, source: "osm" }];
    carveCycleways(segs, [{ at: 5.5, tags: { highway: "cycleway", oneway: "yes" } }]);
    return types(segs);
  };
  assert.deepEqual(run(), [["lane", 3], ["median", 1.5], ["cycle_track", 2], ["median", 1.5], ["lane", 3]]);
  assert.equal(run("dtm").length, 3, "a median a map measured stays");
  assert.equal(without("mediantrack", run).length, 3);
});

test("a paved area of a map with one path through it is not a path that wide (Via Dezza); ?off=widepath", () => {
  const way = (tags, t) => ({ t, d: [0, 1], way: { id: 9, tags } });
  const shared = { highway: "cycleway", foot: "designated", segregated: "no" }, r = { s: 0, e: 15.5 };
  const parts = (list) => list.map((p) => [p.type, +p.s.toFixed(2), +p.e.toFixed(2)]);
  const use = (at = 8, tags = shared) => parts(sidewalkUse(r, [way(tags, at)], { id: 1, tags: {} }, 20, [0, 1]));
  assert.deepEqual(use(), [["sidewalk", 0, 6], ["shared_path", 6, 10], ["sidewalk", 10, 15.5]]);
  assert.deepEqual(use(1.5, { ...shared, width: "3" }), [["shared_path", 0, 3], ["sidewalk", 3, 15.5]]);
  assert.equal(without("widepath", use).length, 1);
  const track = (e) => parts(cycleTrack({ s: 0, e }, [way({ highway: "cycleway", oneway: "yes" }, 4)], [0, 1]));
  assert.deepEqual(track(8.75), [["sidewalk", 0, 3], ["cycle_track", 3, 5], ["sidewalk", 5, 8.75]]);
  assert.deepEqual(track(5), [["cycle_track", 0, 5]]);
});
