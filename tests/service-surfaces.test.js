// Findings of a user test of 2. 12. 2026 (Wellington, Dunedin, Auckland, Christchurch): a service road across a car park,
// a way inside a building, a bus stop island mapped as an area, a path of told width on a wider surface. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, deriveProfile, nearestStreet } from "../app/public/derive.js";
import { platformPositions, insertPlatforms } from "../app/public/derive/items.js";
import { P } from "../app/public/ortho-osm.js";

const frame = localFrame(-41.29, 174.78), dir = [0, 1]; // the street runs north; t across it = -x
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const ring = (x0, x1, y0 = -30, y1 = 30) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const poly = (code, x0, x1) => ({ code, label: "x", rings: [ring(x0, x1)], bbox: [x0, -30, x1, 30] });
const way = (id, tags, pts) => ({ type: "way", id, tags, geometry: pts.map(([x, y]) => ll(x, y)) });
const area = (id, tags, r) => ({ type: "area", id, tags, geometry: r.map(([x, y]) => ll(x, y)) });
const run = (elements, polys, w) => deriveProfile({ center: [0, 0], dir, half: 40, polys, osm: { elements }, frame, way: w, reach: { left: 40, right: 40 } });
const parts = (p) => p.segments.map((s) => [s.type, Math.round((s.width ?? s.e - s.s) * 100) / 100]);
const withOff = (id, f) => { P.off = new Set([id]); try { return f(); } finally { P.off = new Set(); } };

test("obslužná komunikace na 24 m široké ploše parkoviště má 5,5 m, po stranách jsou stání", () => {
  const road = way(1, { highway: "service" }, [[0, -60], [0, 60]]);
  const lot = area(2, { amenity: "parking" }, ring(-12, 12, -40, 40));
  const make = () => run([road, lot], [poly(701, -12, 12)], road);
  const p = make();
  const types = p.segments.map((s) => s.type);
  assert.deepEqual(types.filter((x) => x !== "unknown"), ["parking", "access_road", "parking"], JSON.stringify(parts(p)));
  const rd = p.segments.find((s) => s.type === "access_road");
  assert.ok(Math.abs((rd.width ?? rd.e - rd.s) - 5.5) < 0.01);
  // The switch off: the whole surface an access road as before.
  const old = withOff("accessroad", make);
  assert.equal(old.segments.filter((s) => s.type === "access_road").length, 1);
  assert.ok(Math.abs((old.segments.find((s) => s.type === "access_road").width) - 24) < 0.01);
});

test("ulička parkoviště: 6 m ulička a stání po obou stranách, i bez plochy parkoviště v OSM", () => {
  const aisle = way(1, { highway: "service", service: "parking_aisle" }, [[0, -60], [0, 60]]);
  const p = run([aisle], [poly(701, -10, 10)], aisle);
  assert.deepEqual(p.segments.filter((s) => s.type !== "unknown").map((s) => s.type), ["parking", "access_road", "parking"], JSON.stringify(parts(p)));
});

test("úzká obslužná komunikace zůstane celá, plocha mimo parkoviště je zpevněná plocha", () => {
  const road = way(1, { highway: "service" }, [[0, -60], [0, 60]]);
  assert.deepEqual(parts(run([road], [poly(701, -3, 3)], road)).filter(([ty]) => ty !== "unknown"), [["access_road", 6]]);
  const wide = run([road], [poly(701, -9, 9)], road);
  assert.deepEqual(wide.segments.filter((s) => s.type !== "unknown").map((s) => s.type), ["paved_area", "access_road", "paved_area"], JSON.stringify(parts(wide)));
});

test("cesta v budově nebo na střeše parkovací budovy není ulice řezu, klik vezme nejbližší venkovní", () => {
  const roof = way(1, { highway: "service", service: "parking_aisle", layer: "3", level: "4" }, [[-2, -20], [-2, 20]]);
  const indoor = way(2, { highway: "footway", indoor: "yes", level: "0" }, [[-1, -20], [-1, 20]]);
  const road = way(3, { highway: "residential", name: "Hanover Street" }, [[20, -60], [20, 60]]);
  assert.equal(nearestStreet({ elements: [roof, indoor, road] }, frame, [0, 0]).way.id, 3);
  assert.equal(withOff("indoorway", () => nearestStreet({ elements: [roof, road] }, frame, [0, 0]).way.id), 1);
  // A service road on a bridge (layer 1, bridge=yes) stays a street.
  const bridge = way(4, { highway: "service", layer: "1", bridge: "yes" }, [[-1, -20], [-1, 20]]);
  assert.equal(nearestStreet({ elements: [bridge, road] }, frame, [0, 0]).way.id, 4);
});

test("zastávkový ostrůvek mapovaný jako plocha je nástupiště a přilehlé škraloupy se k němu přidají", () => {
  const island = area(5, { highway: "platform", public_transport: "platform", area: "yes", shelter: "yes" }, ring(3.5, 5.8, 3, 12));
  const center = [0, 0], normal = [1, 0];
  const found = platformPositions({ elements: [island] }, frame, center, normal, 40);
  assert.equal(found.length, 1);
  assert.ok(found[0].area && Math.abs(found[0].t - 4.65) < 0.05);
  // The cut lies 3 m before the polygon's end: still the same island. A cut 25 m away is not.
  assert.equal(platformPositions({ elements: [island] }, frame, [0, -30], normal, 40).length, 0);
  const segs = [{ type: "lane", s: 0, e: 3 }, { type: "sidewalk", s: 3, e: 3.45, source: "estimate" }, { type: "green", s: 3.45, e: 5.5, source: "estimate" }, { type: "sidewalk", s: 5.5, e: 6, source: "estimate" }, { type: "cycle_track", s: 6, e: 8 }];
  const out = insertPlatforms(segs, found, 0);
  assert.deepEqual(out.map((s) => [s.type, s.s, s.e]), [["lane", 0, 3], ["platform", 3, 6], ["cycle_track", 6, 8]]);
  withOff("platformarea", () => assert.equal(platformPositions({ elements: [island] }, frame, center, normal, 40).length, 0));
});

test("stezka s udanou šířkou na širší ploše je jen tak široká, zbytek je chodník", () => {
  const road = way(1, { highway: "residential", name: "R" }, [[0, -60], [0, 60]]);
  const path = way(2, { highway: "cycleway", foot: "designated", segregated: "no", bicycle: "designated", width: "4" }, [[14, -60], [14, 60]]);
  const polys = [poly(701, -4, 4), poly(702, 4, 18)];
  const make = () => run([road, path], polys, road);
  const types = (p) => p.segments.map((s) => s.type).filter((x) => x !== "unknown");
  const p = make();
  assert.ok(types(p).includes("shared_path") && types(p).includes("sidewalk"), JSON.stringify(parts(p)));
  const sp = p.segments.find((s) => s.type === "shared_path");
  assert.ok(Math.abs((sp.width ?? sp.e - sp.s) - 4) < 0.01, JSON.stringify(parts(p)));
  const old = withOff("pathwidth", make);
  assert.ok(Math.abs(old.segments.find((s) => s.type === "shared_path").width - 14) < 0.01);
});

test("buspruh na druhé vozovce ulice se dvěma jednosměrnými cestami v jednom pásu vozovky se čte z její cesty", () => {
  // Two one-way halves of one street, lanes 2 each, driving opposite ways; the bus lane (the second) tagged on one of them only.
  const a = way(1, { highway: "secondary", name: "M", oneway: "yes", lanes: "2" }, [[-3.7, -60], [-3.7, 60]]);
  const b = way(2, { highway: "secondary", name: "M", oneway: "yes", lanes: "2", "bus:lanes:forward": "yes|designated" }, [[3.7, 60], [3.7, -60]]);
  const p = run([a, b], [poly(701, -7.3, 7.3)], a);
  assert.equal(p.segments.filter((s) => s.type === "bus").length, 1, JSON.stringify(parts(p)));
});
