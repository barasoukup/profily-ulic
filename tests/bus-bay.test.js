// A bus bay at the kerb (a user's report of 6. 12. 2026, Hodžova in Trenčín): from OSM's bus_bay tag (derive/bus-bay.js) and from
// the orthophoto's lines beside a stop of OSM (ortho/lanes.js). ?off=busbay: neither. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { busBaysByTag, baySides } from "../app/public/derive/bus-bay.js";
import { P } from "../app/public/ortho-osm.js";

const lanes = (...w) => [{ type: "sidewalk", width: 2 }, ...w.map((width, i) => ({ type: "lane", width, source: "osm", dir: i < w.length / 2 ? "backward" : "forward" })), { type: "sidewalk", width: 2 }];
const shape = (segs) => segs.map((s) => `${s.type} ${s.width}${s.dir ? " " + s.dir : ""}`);

test("bus_bay=right: dva pruhy po 4,1 m dají pruhy po 3 m a záliv 2,2 m u pravé obruby", () => {
  const segs = lanes(4.1, 4.1);
  assert.equal(busBaysByTag(segs, { bus_bay: "right" }, true), 1);
  assert.deepEqual(shape(segs), ["sidewalk 2", "lane 3 backward", "lane 3 forward", "bus 2.2 forward", "sidewalk 2"]);
});

test("bus_bay: strana podle směru cesty, both na obou stranách", () => {
  assert.deepEqual(baySides({ bus_bay: "left" }, true), { L: true, R: false });
  assert.deepEqual(baySides({ bus_bay: "left" }, false), { L: false, R: true });
  assert.deepEqual(baySides({ bus_bay: "both" }, false), { L: true, R: true });
  assert.deepEqual(baySides({}, true), { L: false, R: false });
  const segs = lanes(4.1, 4.1);
  busBaysByTag(segs, { bus_bay: "left" }, false);
  assert.equal(segs.at(-2).type, "bus");
});

test("bus_bay: pruh změřený z ortofota vedle se nemění, záliv bere jen pruh u obruby", () => {
  const segs = lanes(3.27, 4.93);
  segs[1].source = "orthophoto";
  busBaysByTag(segs, { bus_bay: "right" }, true);
  assert.deepEqual(shape(segs), ["sidewalk 2", "lane 3.27 backward", "lane 3 forward", "bus 1.93 forward", "sidewalk 2"]);
});

test("bus_bay: krajnice z pravidel u obruby je záliv; úzká vozovka zůstane bez zálivu; ?off=busbay nic", () => {
  const sh = [{ type: "lane", width: 3.5, dir: "backward" }, { type: "lane", width: 3.5, dir: "forward" }, { type: "shoulder", width: 2.4, source: "estimate" }];
  busBaysByTag(sh, { bus_bay: "right" }, true);
  assert.deepEqual(shape(sh), ["lane 3.5 backward", "lane 3.5 forward", "bus 2.4 forward"]);
  const narrow = lanes(3.2, 3.2);
  assert.equal(busBaysByTag(narrow, { bus_bay: "both" }, true), 0);
  assert.deepEqual(shape(narrow), shape(lanes(3.2, 3.2)));
  P.off = new Set(["busbay"]);
  try { const segs = lanes(4.1, 4.1); assert.equal(busBaysByTag(segs, { bus_bay: "right" }, true), 0); assert.equal(segs.length, 4); } finally { P.off = null; }
});

// ---- the bay read on the orthophoto beside a stop of OSM (ortho/lanes.js) ----
import { applyLanes } from "../app/public/lanes-ortho.js";
import { partLabel } from "../app/public/types.js";

// A drawn carriageway [-half, half] (asphalt 100, lighter sidewalks) with dashed lines at the given t (as tests/lanes-ortho.test.js).
function drawn(half, lines) {
  const res = 0.1, t0 = -half - 6, nt = Math.round((2 * half + 12) / res), nu = 400, L = new Float32Array(nt * nu);
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
    const t = t0 + (i + 0.5) * res, u = 20 - (j + 0.5) * res;
    let v = Math.abs(t) > half ? 140 : 100;
    for (const l of lines) if (Math.abs(t - l) < 0.07 && ((u + 40) % 9) < 3) v = 190;
    L[j * nt + i] = v;
  }
  return { source: "ipr", st: { nt, nu, res, t0, L, fine: true } };
}
const road = (half) => ({ extent: [-half - 2, half + 2], segments: [{ type: "sidewalk", width: 2, source: "estimate" }, { type: "lane", width: half, source: "osm", dir: "backward" }, { type: "lane", width: half, source: "osm", dir: "forward" }, { type: "sidewalk", width: 2, source: "estimate" }],
  runs: [{ code: 702, s: -40, e: -half }, { code: 701, s: -half, e: half }, { code: 702, s: half, e: 40 }] });
const parts = (r) => r.segments.filter((s) => s.type !== "sidewalk");
const about = (r, widths) => parts(r).every((s, i) => Math.abs(s.width - widths[i]) <= 0.11);

test("ortofoto u zastávky: kus za středovou čárou širší než pruh (4,93 m) je pruh a záliv, ne zahozené čáry", () => {
  const r = road(4.1);
  assert.equal(applyLanes(r, drawn(4.1, [0.83]), { stops: [{ t: -7.6, d: 0 }] }), 1);
  assert.deepEqual(parts(r).map((s) => s.type), ["lane", "lane", "bus"]);
  assert.ok(about(r, [3.27, 3.27, 1.66]), JSON.stringify(parts(r)));
  const bay = parts(r).at(-1);
  assert.equal(bay.dir, "forward");
  assert.equal(bay.bay, true);
  assert.equal(partLabel(bay), partLabel({ type: "bus", bay: true }));
  assert.notEqual(partLabel(bay), partLabel({ type: "bus" }));
});

test("ortofoto u zastávky: pruh o 1,46 m širší než druhý (obruba modelu o 0,2 m blíž) dá tentýž záliv", () => {
  const r = road(4);
  applyLanes(r, drawn(4, [0.73]), { stops: [{ t: -7.6, d: 0 }] });
  assert.deepEqual(parts(r).map((s) => s.type), ["lane", "lane", "bus"]);
  assert.ok(about(r, [3.27, 3.27, 1.46]), JSON.stringify(parts(r)));
});

test("ortofoto bez zastávky, se zastávkou u druhé obruby a s ?off=busbay: jako dřív", () => {
  const wide = road(4.1), other = road(4), plain = road(4), off = road(4);
  assert.equal(applyLanes(wide, drawn(4.1, [0.83])), 0); // 4.93 m is no lane: the rules' lanes stay
  applyLanes(other, drawn(4, [0.73]), { stops: [{ t: 7.6, d: 0 }] });
  applyLanes(plain, drawn(4, [0.73]));
  P.off = new Set(["busbay"]);
  try { applyLanes(off, drawn(4, [0.73]), { stops: [{ t: -7.6, d: 0 }] }); } finally { P.off = null; }
  for (const r of [other, plain, off]) { assert.deepEqual(parts(r).map((s) => s.type), ["lane", "lane"]); assert.ok(about(r, [3.27, 4.73])); }
});

// ---- the bay's own surface beyond the model's kerb (?off=baysurface) ----
// The model's kerbs at ±4 m, the centre line at 0.73 m, asphalt (100) from it to `from` (−2.54 m) and then the bay's concrete
// (130) to its kerb at `kerb`; beyond it the sidewalk (`walk`), 4 m wide in the profile.
function bayDrawn(kerb, walk, from = -2.54) {
  const img = drawn(4, [0.73]), { nt, nu, res, t0, L } = img.st;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
    const t = t0 + (i + 0.5) * res;
    if (t < from) L[j * nt + i] = t > kerb ? 130 : walk;
  }
  return img;
}
const bayRoad = () => { const r = road(4); r.segments.at(-1).width = 4; r.extent[0] = -8; return r; };

test("záliv na vlastním povrchu: beton zálivu za obrubou modelu patří zálivu, šířku dá chodník vedle", () => {
  const r = bayRoad();
  assert.equal(applyLanes(r, bayDrawn(-5.9, 160), { stops: [{ t: -7.6, d: 0 }] }), 1);
  assert.deepEqual(parts(r).map((s) => s.type), ["lane", "lane", "bus"]);
  assert.ok(about(r, [3.27, 3.27, 3.36]), JSON.stringify(parts(r)));
  assert.ok(Math.abs(r.segments.at(-1).width - 2.1) <= 0.11, "the sidewalk beside gave the bay its 1.9 m");
  assert.ok(Math.abs(r.segments.reduce((a, x) => a + x.width, 0) - 14) < 0.02, "the profile keeps its width");
});

test("záliv na vlastním povrchu: povrch, který běží dál (dlažba chodníku), obruba modelu jen 0,6 m v něm, bez zastávky a s ?off=baysurface zůstane obruba modelu", () => {
  const on = bayRoad(), far = bayRoad(), none = bayRoad(), off = bayRoad(), near = bayRoad();
  applyLanes(near, bayDrawn(-5.9, 160, -3.4), { stops: [{ t: -7.6, d: 0 }] }); // a concrete sidewalk behind a kerb drawn a little off
  applyLanes(on, bayDrawn(-12, 160), { stops: [{ t: -7.6, d: 0 }] }); // the same paving all the way: no bay's kerb within 4 m
  applyLanes(far, bayDrawn(-5.9, 133), { stops: [{ t: -7.6, d: 0 }] }); // a sidewalk that looks like the bay
  applyLanes(none, bayDrawn(-5.9, 160));
  P.off = new Set(["baysurface"]);
  try { applyLanes(off, bayDrawn(-5.9, 160), { stops: [{ t: -7.6, d: 0 }] }); } finally { P.off = null; }
  for (const r of [on, far, off, near]) { assert.ok(about(r, [3.27, 3.27, 1.46]), JSON.stringify(parts(r))); assert.equal(r.segments.at(-1).width, 4); }
  assert.deepEqual(parts(none).map((s) => s.type), ["lane", "lane"]);
  assert.equal(none.segments.at(-1).width, 4);
});

test("záliv: sdílený odkaz i kontrola souboru ho drží, u jiného dílu než pruhu BUS ne", async () => {
  const { packProfile, unpackProfile } = await import("../app/public/share.js");
  const { cleanProfile } = await import("../app/public/validate.js");
  const p = { segments: [{ type: "lane", width: 3, source: "user" }, { type: "bus", bay: true, width: 2.5, source: "user" }], edges: {} };
  const back = cleanProfile(await unpackProfile(await packProfile(p)), "Návrh");
  assert.equal(back.segments[1].bay, true);
  assert.equal(partLabel(back.segments[1]), partLabel(p.segments[1]));
  const other = cleanProfile({ segments: [{ type: "lane", bay: true, width: 3, source: "user" }], edges: {} }, "Návrh");
  assert.equal("bay" in other.segments[0], false);
});

test("zastávka do 50 m podél ulice, dál ne; vzdálenost podél ulice d (Bubenečská)", async () => {
  const { busStopsAcross } = await import("../app/public/derive/bus-bay.js");
  const frame = { toXY: (lon, lat) => [lon, lat] }, stop = (x, y) => ({ type: "node", tags: { highway: "bus_stop" }, geometry: [{ lon: x, lat: y }] });
  const osm = { elements: [stop(4.5, 16), stop(-4, 70)] };
  assert.deepEqual(busStopsAcross(osm, frame, [0, 1]).map((s) => [s.t, s.d]), [[-4.5, 16]]);
  P.off = new Set(["stopfar"]);
  try { assert.equal(busStopsAcross(osm, frame, [0, 1]).length, 0); } finally { P.off = null; }
});

test("záliv u obruby nebrání rozdělit jediný pruh obousměrné ulice; záliv jede jako pruh vedle (Bubenečská)", async () => {
  const { splitTwoWayLane } = await import("../app/public/derive/adjust.js");
  const segs = [{ type: "sidewalk", width: 2 }, { type: "bus", bay: true, width: 3.87, dir: "forward" }, { type: "lane", width: 6.43, source: "orthophoto" }, { type: "sidewalk", width: 2 }];
  assert.equal(splitTwoWayLane(segs, { highway: "secondary", lanes: "2" }), 1);
  assert.deepEqual(shape(segs), ["sidewalk 2", "bus 3.87 backward", "lane 3.22 backward", "lane 3.21 forward", "sidewalk 2"]);
  const off = [{ type: "bus", bay: true, width: 3.87 }, { type: "lane", width: 6.43 }];
  P.off = new Set(["baysplit"]);
  try { assert.equal(splitTwoWayLane(off, { highway: "secondary" }), 0); } finally { P.off = null; }
});
