// The carriageways beside the clicked one and their lanes (the street database, 25. 12. 2026; docs/backlog.md): the other half
// under another name, a third carriageway, the Flemish map's other half, a road of another level on the same image, the
// lanes OSM counts beside parked cars and on a half of a divided street.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, carveCycleways, nearestStreet } from "../app/public/derive.js";
import { dualPartner } from "../app/public/derive/crossings.js";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { limits, partnerOf } from "../app/public/ortho/road-tags.js";
import { fitLanes } from "../app/public/ortho/kerbs.js";
import { sidewalkUse } from "../app/public/derive/walkways.js";
import { parkFromAi, parkSkip } from "../app/public/ai-kerbs.js";
import { grbAlong } from "../app/public/towns/belgium.js";

const without = (id, run) => { P.off = new Set([id]); try { return run(); } finally { P.off = null; } };
const frame = localFrame(50.8, 4.4), ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
// A one-way road at x; up: it drives along the cut's street (the way is drawn as it drives).
const road = (id, x, up, tags = {}) => ({ type: "way", id, tags: { highway: "primary", oneway: "yes", lanes: "2", name: "A", ...tags }, geometry: up ? [ll(x, -60), ll(x, 60)] : [ll(x, 60), ll(x, -60)] });
// Houses 22 m off on both sides (without them the side's last mapped things are drawn, polys-sides.js addNearThings).
const houses = [[22, 34], [-34, -22]].map(([a, b], q) => ({ type: "area", id: 100 + q, tags: { building: "yes" }, geometry: [ll(a, -20), ll(b, -20), ll(b, 20), ll(a, 20), ll(a, -20)] }));
// The carriageways of the estimate without an image (the kerbs where OSM expects them): the middles, from the lowest t (x = -t).
const middles = (...ways) => orthoOsmPolys({ osm: { elements: [...ways, ...houses] }, frame, dir: [0, 1], way: ways[0], st: null })
  .filter((p) => p.code === 701).map((p) => { const xs = p.rings[0].map((q) => q[0]); return Math.round((Math.min(...xs) + Math.max(...xs)) / 2); }).sort((a, b) => a - b);

test("the other half under another name is found by the road's number; ?off=refpair", () => {
  const own = road(1, 0, true, { ref: "R22" }), other = (tags, up = false) => road(2, -10, up, { name: "B", ...tags });
  assert.deepEqual(middles(own, other({ ref: "R22" })), [-10, 0]);
  assert.deepEqual(without("refpair", () => middles(own, other({ ref: "R22" }))), [0]);
  assert.deepEqual(middles(own, other({ ref: "R23" })), [0], "a parallel street of another number");
  assert.deepEqual(middles(own, other({ ref: "R22" }, true)), [0], "it drives the same way");
  assert.deepEqual(middles(own, other({ ref: "R22", highway: "residential" })), [0], "another class");
  assert.deepEqual(middles(own, other({ ref: "R22", junction: "circular" })), [0], "a ring round a square");
  const cross = [{ t: 0, d: [0, 1], way: own }, { t: 10, d: [0, -1], way: other({ ref: "R22" }) }];
  assert.equal(dualPartner(cross, own, 40)?.way.id, 2);
  assert.equal(without("refpair", () => dualPartner(cross, own, 40)), null);
});

test("of two carriageways about as far the other half is the one that drives the other way (Sølvgade); ?off=furtherroads", () => {
  const ways = [road(1, 0, true), road(2, 9, true, { lanes: "1" }), road(3, -9.5, false)];
  const other = () => partnerOf({ own: { t: 0, d: [0, 1], along: 1, id: 1, tags: ways[0].tags }, ways: [{ t: -9, d: [0, 1], along: 1, id: 2, tags: ways[1].tags }, { t: 9.5, d: [0, -1], along: -1, id: 3, tags: ways[2].tags }], level: 0 }).id;
  assert.equal(other(), 3);
  assert.equal(without("furtherroads", other), 2);
});

test("a third carriageway of the street is drawn too (Chorzowska); ?off=furtherroads", () => {
  const ways = [road(1, 15, true, { highway: "secondary" }), road(2, -2, true), road(3, -15, false)];
  assert.deepEqual(middles(...ways), [-15, -2, 15]);
  assert.equal(without("furtherroads", () => middles(...ways)).length, 2);
  assert.deepEqual(middles(ways[1], ways[0], ways[2]), [-15, -2, 15], "clicked on the middle one");
  assert.equal(middles(...ways.slice(0, 2), road(3, -15, false, { name: "B" })).length, 2, "another street");
  assert.equal(middles(...ways.slice(0, 2), road(3, -15, false, { highway: "primary_link" })).length, 2, "a slip road");
  const branch = road(3, -15, false); branch.geometry[1].lon += (branch.geometry[1].lat - branch.geometry[0].lat) * 0.5;
  assert.equal(middles(...ways.slice(0, 2), branch).length, 2, "one that turns off");
});

test("a strip of the Flemish map with a carriageway of the street in it is a roadway (Groenendaallaan)", () => {
  // The corridor ±20 m; from the axis: the roadway's edge at -4, the kerbs at -15 and 6.
  const wbn = [[[[-20, -5], [20, -5], [20, 5], [-20, 5], [-20, -5]]]], line = (x, type) => ({ type, pts: [[x, -5], [x, 5]] });
  const wgo = [line(-4, "wrb"), line(-15, "wcz"), line(6, "wcz")];
  const codeAt = (roads, x) => grbAlong(wbn, wgo, [1, 0], 25, "road", 0.5, roads).find((p) => p.from <= x && x < p.to).code;
  assert.equal(codeAt([], -10), 1003);
  assert.equal(codeAt([-10], -10), 701);
  assert.equal(codeAt([-18], -10), 1003, "the road lies elsewhere");
});

test("a road of another level beside the street bounds its kerb, one under its own lanes does not (Nelson Street); ?off=levelroads", () => {
  const at = (t, tags) => ({ id: 2, t, d: [0, 1], along: 1, tags: { highway: "residential", oneway: "yes", ...tags } });
  const lim = (w) => limits({ own: { id: 1, t: 0, along: 1, tags: { highway: "primary", oneway: "yes", lanes: "4", layer: "1" } }, ways: [w], facade: { A: null, B: null } }, 0);
  assert.equal(lim(at(-14)).A, -7);
  assert.equal(without("levelroads", () => lim(at(-14))).A, -25);
  assert.equal(lim(at(-6)).A, -6.5, "four lanes of 3.25 m keep their room");
  assert.equal(lim(at(-14, { tunnel: "yes" })).A, -25);
});

test("beside the model's cars two counted lanes need 2.5 m each (Avenue de la Corse); ?off=countedlanes", () => {
  const cars = (t) => (Math.abs(t) > 2.75 && Math.abs(t) < 4.7 ? 0.9 : 0);
  const lanes = (tags, n = 2) => {
    const r = { extent: [-6.7, 6.7], segments: [{ type: "sidewalk", width: 2 }, ...["backward", "forward", "forward"].slice(0, n).map((dir) => ({ type: "lane", width: 9.4 / n, dir })), { type: "sidewalk", width: 2 }] };
    parkFromAi(r, cars, parkSkip(tags));
    return r.segments.filter((s) => s.type === "lane").length;
  };
  assert.equal(lanes({ lanes: "2" }), 2);
  assert.equal(lanes({}), 1);
  assert.equal(lanes({ lanes: "2" }, 3), 2, "never more than OSM counts by the lesser width (Brostykkevej)");
  assert.equal(without("countedlanes", () => lanes({ lanes: "2" })), 1);
});

test("a half of a divided street read too narrow for its two lanes widens (Hasle Ringvej); ?off=duallanes", () => {
  const width = (apart) => {
    const ways = [road(1, 0, true), road(2, -apart, false)];
    const k = orthoOsmPolys({ osm: { elements: ways }, frame, dir: [0, 1], way: ways[0], st: null, ai: () => ({ A: -2, B: 2 }) }).kerbs;
    return +(k.B - k.A).toFixed(1);
  };
  assert.equal(width(14), 5.5);
  const k = { A: -2, B: 2, why: {} }, tags = { highway: "primary", oneway: "yes", lanes: "2" };
  fitLanes(k, { road: { lanes: 2, from: "lanes", reach: { A: 3.25, B: 3.25 } }, o: { own: { t: 0, d: [0, 1], along: 1, tags }, ways: [], facade: { A: null, B: null }, pairT: 5 }, axis: 0, divided: true });
  assert.equal(k.B, 2, "0.5 m short of the middle between the halves (Rødovre Parkvej)");
  assert.ok(k.A < -3);
  assert.equal(width(4.6), 4, "axes too near each other for the lanes of both (Blumauerstraße)");
  assert.equal(without("duallanes", () => width(14)), 4);
});

test("a shared path beside a sidewalk in one wide surface is a part of its own (Hamer Street); ?off=pathinwalk", () => {
  const at = (t, tags) => ({ t, d: [0, 1], way: { id: t, tags } }), walk = at(9, { highway: "footway", footway: "sidewalk" });
  const path = at(4, { highway: "cycleway", foot: "designated", bicycle: "designated" });
  const use = (e = 11, second = path) => sidewalkUse({ s: 0, e }, [walk, second], { id: 1, tags: {} }, -5, [0, 1]).map((p) => p.type);
  assert.deepEqual(use(), ["sidewalk", "shared_path", "sidewalk"]);
  assert.deepEqual(use(9.5), ["sidewalk", "shared_path", "sidewalk"]);
  assert.deepEqual(sidewalkUse({ s: 3, e: 10 }, [walk, path], { id: 1, tags: {} }, -5, [0, 1]).map((p) => p.type), ["sidewalk"], "too narrow for both");
  assert.deepEqual(use(11, at(4, { highway: "footway" })), ["sidewalk"]);
  assert.deepEqual(without("pathinwalk", use), ["sidewalk"]);
});

test("a cycle track of OSM in the parking at the kerb lies between it and the sidewalk (Molesworth Street); ?off=parkedtrack", () => {
  const run = (at, walk = 5, source = "estimate", flip = false) => {
    const segs = [{ type: "lane", width: 3, source: "osm" }, { type: "parking", width: 2, source: "osm" }, { type: "sidewalk", width: walk, source }];
    if (flip) segs.reverse();
    carveCycleways(segs, [{ at: flip ? 5 + walk - at : at, tags: { highway: "cycleway", oneway: "yes" } }]);
    return segs.map((s) => [s.type, s.width]);
  };
  const want = [["lane", 3], ["parking", 2], ["cycle_track", 2], ["sidewalk", 3]];
  assert.deepEqual(run(3.8), want);
  assert.deepEqual(run(6), want);
  assert.deepEqual(run(3.8, 5, "estimate", true), [...want].reverse());
  assert.equal(run(7).length, 3, "farther off");
  assert.equal(run(3.8, 3).length, 3, "no room left to walk");
  assert.equal(run(3.8, 5, "dtm").length, 3, "a sidewalk a map measured");
  assert.equal(without("parkedtrack", () => run(3.8)).length, 3);
});

test("a click on a motorway's viaduct over a street is the street's (Footscray Road); ?off=viaduct", () => {
  const over = road(1, 0, true, { highway: "motorway", bridge: "yes", layer: "3" });
  const at = (x, tags = {}) => nearestStreet({ elements: [over, road(2, x, true, tags)] }, frame, [0, 0]).way.id;
  assert.equal(at(4), 2);
  assert.equal(at(12), 1, "a street beside the viaduct");
  assert.equal(at(4, { highway: "service" }), 1);
  assert.equal(without("viaduct", () => at(4)), 1);
});
