// Lanes from the orthophoto (app/public/lanes-ortho.js, prototype) on a drawn image: an 8 m carriageway with a
// dashed line in its middle, where the rules drew a shoulder and two lanes over 9.9 m.
import { test } from "node:test";
import assert from "node:assert/strict";
import { brightMap, laneLines, applyLanes } from "../app/public/lanes-ortho.js";

// The image on the cut's grid: asphalt 100, kerbs at ±4 m, a dashed line (3 m of every 9 m) at t = lineAt.
function image(lineAt = 0, res = 0.1) {
  const t0 = -10, nt = 200, nu = 400, L = new Float32Array(nt * nu);
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
    const t = t0 + (i + 0.5) * res, u = 20 - (j + 0.5) * res;
    let v = Math.abs(t) > 4 ? 140 : 100; // sidewalks are lighter
    if (Math.abs(t - lineAt) < 0.07 && ((u + 40) % 9) < 3) v = 190;
    L[j * nt + i] = v;
  }
  return { source: "cuzk", st: { nt, nu, res, t0, L } };
}

test("ortofoto: čára uprostřed vozovky dá dva pruhy, zbytek profilu zůstane krajnicí", () => {
  const img = image();
  const lines = laneLines(img.st, brightMap(img.st), -4, 4);
  assert.equal(lines.length, 1);
  assert.ok(Math.abs(lines[0]) < 0.15);
  const result = {
    extent: [-6.95, 6.95],
    segments: [{ type: "sidewalk", width: 2, source: "dtm" }, { type: "shoulder", width: 2.4, source: "estimate" }, { type: "lane", width: 3.75, source: "osm", dir: "forward" }, { type: "lane", width: 3.75, source: "osm", dir: "backward" }, { type: "sidewalk", width: 2, source: "dtm" }],
    runs: [{ code: 702, s: -40, e: -4 }, { code: 701, s: -4, e: 4 }, { code: 702, s: 4, e: 40 }],
  };
  assert.equal(applyLanes(result, img), 1);
  const lanes = result.segments.filter((s) => s.type === "lane");
  assert.equal(lanes.length, 2);
  assert.ok(lanes.every((s) => Math.abs(s.width - 4) < 0.2 && s.source === "orthophoto"));
  assert.deepEqual(lanes.map((s) => s.dir), ["forward", "backward"]);
  const total = result.segments.reduce((a, s) => a + s.width, 0);
  assert.ok(Math.abs(total - 13.9) < 0.011);
});

test("ortofoto: bez čar se profil nemění", () => {
  const img = image(99);
  const result = { extent: [-4, 4], segments: [{ type: "lane", width: 4, source: "osm" }, { type: "lane", width: 4, source: "osm" }], runs: [{ code: 701, s: -4, e: 4 }] };
  assert.equal(applyLanes(result, img), 0);
  assert.deepEqual(result.segments.map((s) => s.width), [4, 4]);
});

// A drawn carriageway [-half, half] (asphalt 100, lighter sidewalks), with lines { t, dashed, v } and, optionally, a
// band of paving at the low kerb ([-half, -half + band], uneven 150–250).
function drawn({ half = 4, lines = [], band = 0, fine = false, res = 0.1 }) {
  const t0 = -half - 6, nt = Math.round((2 * half + 12) / res), nu = 400, L = new Float32Array(nt * nu);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
    const t = t0 + (i + 0.5) * res, u = 20 - (j + 0.5) * res;
    let v = Math.abs(t) > half ? 140 : 100;
    if (band && t >= -half && t < -half + band) v = 150 + 100 * rnd();
    for (const l of lines) if (Math.abs(t - l.t) < 0.07 && (!l.dashed || ((u + 40) % 9) < 3)) v = l.v ?? 190;
    L[j * nt + i] = v;
  }
  return { source: fine ? "ipr" : "cuzk", st: { nt, nu, res, t0, L, fine } };
}
const road = (half, segments) => ({ extent: [-half - 2, half + 2], segments: [{ type: "sidewalk", width: 2, source: "dtm" }, ...segments, { type: "sidewalk", width: 2, source: "dtm" }], runs: [{ code: 702, s: -40, e: -half }, { code: 701, s: -half, e: half }, { code: 702, s: half, e: 40 }] });
const kinds = (r) => r.segments.filter((s) => s.type !== "sidewalk").map((s) => s.type);
// Widths within a pixel or so of the drawing (a line is found at its pixel's middle).
const near = (r, widths) => r.segments.filter((s) => s.type !== "sidewalk").every((s, i) => Math.abs(s.width - widths[i]) <= 0.11);

test("ortofoto: plná vodicí čára 30 cm od obruby dá úzkou krajnici", () => {
  const img = drawn({ lines: [{ t: -3.7 }, { t: 0, dashed: true }, { t: 3.7 }] });
  const r = road(4, [{ type: "lane", width: 4, source: "osm", dir: "forward" }, { type: "lane", width: 4, source: "osm", dir: "backward" }]);
  assert.equal(applyLanes(r, img), 1);
  assert.deepEqual(kinds(r), ["shoulder", "lane", "lane", "shoulder"]);
  assert.ok(near(r, [0.3, 3.7, 3.7, 0.3]));
});

test("ortofoto: pás mezi dvěma plnými čarami s pruhy po obou stranách je středová krajnice, ne pruh", () => {
  const img = drawn({ half: 9, lines: [{ t: -5.5, dashed: true }, { t: -2 }, { t: 2 }, { t: 5.5, dashed: true }] });
  const lane = (dir) => ({ type: "lane", width: 4.5, source: "osm", dir });
  const r = road(9, [lane("forward"), lane("forward"), lane("backward"), lane("backward")]);
  assert.equal(applyLanes(r, img), 1);
  assert.deepEqual(kinds(r), ["lane", "lane", "shoulder", "lane", "lane"]);
  assert.ok(near(r, [3.5, 3.5, 4, 3.5, 3.5]));
  assert.deepEqual(r.segments.filter((s) => s.type === "lane").map((s) => s.dir), ["forward", "forward", "backward", "backward"]);
});

test("ortofoto: úzký kus u obruby za přerušovanou čarou patří k pruhu (přidávání pruhu), ne krajnice", () => {
  const img = drawn({ half: 4.5, lines: [{ t: -2.5, dashed: true }, { t: 1, dashed: true }] });
  const r = road(4.5, [{ type: "lane", width: 4.5, source: "osm" }, { type: "lane", width: 4.5, source: "osm" }]);
  assert.equal(applyLanes(r, img), 1);
  assert.ok(!r.segments.some((s) => s.type === "shoulder"));
  assert.deepEqual(kinds(r), ["lane", "lane"]);
  assert.ok(r.segments.some((s) => s.type === "lane" && Math.abs(s.width - 5.5) < 0.05));
});

test("ortofoto: na městském ortofotu ojetý asfalt (slabé světlé pásy) není čára", () => {
  const img = drawn({ half: 3.5, fine: true, lines: [{ t: -1.65, v: 125 }, { t: 0, v: 190 }, { t: 1.65, v: 125 }] });
  const r = road(3.5, [{ type: "lane", width: 3.5, source: "osm", dir: "forward" }, { type: "lane", width: 3.5, source: "osm", dir: "backward" }]);
  applyLanes(r, img);
  assert.ok(!r.segments.some((s) => s.type === "shoulder"));
  assert.deepEqual(kinds(r), ["lane", "lane"]);
  assert.ok(near(r, [3.5, 3.5]));
});

test("ortofoto: stání z dlažby u obruby se oddělí od pruhu jako podélné stání", () => {
  const img = drawn({ band: 2.1 });
  const r = road(4, [{ type: "lane", width: 8, source: "osm" }]);
  assert.ok(applyLanes(r, img) >= 1);
  const park = r.segments.find((s) => s.type === "parking");
  assert.ok(park && Math.abs(park.width - 2.1) < 0.2 && park.source === "orthophoto" && park.orient === "parallel");
  // The low kerb (s) is the profile's last part in screen order: the parking comes after the lane.
  assert.ok(r.segments.indexOf(park) > r.segments.findIndex((s) => s.type === "lane"));
  assert.ok(Math.abs(r.segments.reduce((a, s) => a + s.width, 0) - 12) < 0.011);
});

test("ortofoto: na ČÚZK čára jen u jedné obruby krajnici nedělá (bývá to obruba nebo ojetý asfalt), na městském ortofotu ano", () => {
  const lanes = () => road(4, [{ type: "lane", width: 4, source: "osm", dir: "forward" }, { type: "lane", width: 4, source: "osm", dir: "backward" }]);
  const cuzk = lanes(), city = lanes();
  applyLanes(cuzk, drawn({ lines: [{ t: -2.8 }, { t: 0, dashed: true }] }));
  applyLanes(city, drawn({ fine: true, lines: [{ t: -2.8 }, { t: 0, dashed: true }] }));
  assert.ok(!cuzk.segments.some((s) => s.type === "shoulder"));
  assert.deepEqual(kinds(city), ["lane", "lane", "shoulder"]);
});

test("ortofoto: kus u obruby širší než pruh, kde pravidla mají krajnici, je pruh a krajnice za nenalezenou čárou", () => {
  // 12 m: lines at -2.5 and 1.0 leave 3.5, 3.5 and 5.0 m; the rules have three lanes and a shoulder at the high kerb.
  const r = road(6, [{ type: "shoulder", width: 1.5, source: "estimate" }, ...[1, 2, 3].map(() => ({ type: "lane", width: 3.5, source: "osm" }))]);
  applyLanes(r, drawn({ half: 6, fine: true, lines: [{ t: -2.5, dashed: true }, { t: 1, dashed: true }] }));
  assert.deepEqual(kinds(r), ["shoulder", "lane", "lane", "lane"]);
  const shoulder = r.segments.find((s) => s.type === "shoulder");
  assert.equal(shoulder.source, "estimate");
  assert.ok(near(r, [1.5, 3.5, 3.5, 3.5]));
});

// A two-way roadway of 8 m with one line (street database 22. 12. 2026).
const twoWay = () => ({ extent: [-4, 4], segments: [{ type: "lane", width: 4, source: "osm", dir: "backward" }, { type: "lane", width: 4, source: "osm", dir: "forward" }], runs: [{ code: 701, s: -4, e: 4 }] });
// A solid line at t = at on a city's sharp image.
const solidAt = (at) => {
  const img = image(at), { nt, nu, res, t0, L } = img.st;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) if (Math.abs(t0 + (i + 0.5) * res - at) < 0.07) L[j * nt + i] = 190;
  img.st.fine = true;
  return img;
};
const partsOf = (r) => r.segments.map((s) => [s.type, s.dir]);
test("orthophoto: one lane left of a two-way roadway goes both ways", () => {
  const r = twoWay();
  r.extent = [-3, 3]; r.runs[0] = { code: 701, s: -3, e: 3 }; r.segments.forEach((s) => { s.width = 3; });
  assert.equal(applyLanes(r, solidAt(1)), 1);
  assert.deepEqual(partsOf(r).filter(([type]) => type === "lane"), [["lane", undefined]]);
  assert.ok(r.segments.some((s) => s.type === "shoulder" && s.width < 2.5));
});
test("orthophoto: a shoulder as wide as a lane beside the only lane left is the other lane (Longanesi)", async () => {
  const { P } = await import("../app/public/ortho/settings.js");
  const run = () => {
    // Parked cars at both kerbs already apart, 7.4 m of roadway; the line 3.4 m from one kerb, the rules' shoulder there.
    const r = { extent: [-3.7, 3.7], segments: [{ type: "shoulder", width: 1, source: "estimate" }, { type: "lane", width: 3.2, dir: "backward" }, { type: "lane", width: 3.2, dir: "forward" }], runs: [{ code: 701, s: -3.7, e: 3.7 }] };
    applyLanes(r, solidAt(0.2));
    return r.segments.filter((s) => s.type === "lane").map((s) => s.dir);
  };
  assert.deepEqual(run(), ["backward", "forward"]);
  P.off = new Set(["shoulderlane", "bothways"]);
  try { assert.equal(run().length, 1); } finally { P.off = null; }
});
