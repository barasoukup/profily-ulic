// Christchurch's on-street parking (Bára 2. 12. 2026, towns/newzealand-parking.js): the council's lines and points as the parking
// tags of the cut's way. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import "../app/public/oceania.js";

const LAT = -43.5321, LON = 172.6362, KX = 111320 * Math.cos((LAT * Math.PI) / 180), KY = 110574;
// A point east and north of the cut's centre, in metres.
const at = (e, n) => [LON + e / KX, LAT + n / KY];
const line = (spaces, ...pts) => ({ type: "Feature", properties: { ParkingSpaces: spaces }, geometry: { type: "LineString", coordinates: pts.map(([e, n]) => at(e, n)) } });
const point = (e, n) => ({ type: "Feature", properties: { ParkingSpaces: 1 }, geometry: { type: "Point", coordinates: at(e, n) } });
// A street running east (its left is the north side).
const street = (tags = {}) => ({ type: "way", id: 1, tags: { highway: "residential", ...tags }, geometry: [at(-100, 0), at(100, 0)].map(([lon, lat]) => ({ lat, lon })) });

test("Christchurch: metry obruby na místo rozhodují o řazení, kolmé a šikmé stání jsou kratší než podélné", async () => {
  const P = await import("../app/public/towns/newzealand-parking.js");
  assert.equal(P.orientOf(5.6), "parallel");
  assert.equal(P.orientOf(3.8), "diagonal");
  assert.equal(P.orientOf(2.6), "perpendicular");
});

test("Christchurch: čára stání vedle ulice dá té straně parking:<strana> s řazením, strana bez čáry nic", async () => {
  const { parkingTags } = await import("../app/public/towns/newzealand-parking.js");
  const casual = [line(3, [-9, 4.5], [8, 4.5]), line(3, [-4, -9], [3.5, -9])];
  assert.deepEqual(parkingTags(street(), [LON, LAT], { casual }), {
    "parking:left": "lane", "parking:left:orientation": "parallel", "parking:right": "lane", "parking:right:orientation": "perpendicular" });
  assert.deepEqual(parkingTags(street(), [LON, LAT], { casual: [casual[0]] }), { "parking:left": "lane", "parking:left:orientation": "parallel" });
});

test("Christchurch: čára napříč ulicí, daleko podél ní nebo za vozovkou nic neřekne; stání označené v OSM zůstane", async () => {
  const { parkingTags } = await import("../app/public/towns/newzealand-parking.js");
  const none = (casual, way = street()) => assert.deepEqual(parkingTags(way, [LON, LAT], { casual }), {});
  none([line(3, [2, 3], [2, 20])], street());
  none([line(3, [60, 4.5], [77, 4.5])]);
  none([line(3, [-9, 25], [8, 25])]);
  none([line(0, [-9, 4.5], [8, 4.5])]);
  none([line(3, [-9, 4.5], [8, 4.5])], street({ "parking:left": "no" }));
  none([line(3, [-9, 4.5], [8, 4.5])], street({ "parking:both": "lane" }));
  // A short bit of kerb (a driveway's width) is no parking lane.
  none([line(1, [0, 4.5], [2.5, 4.5])]);
});

test("Christchurch: bod stání pro invalidy nebo nakládku bez čáry označí stranu jako podélné stání", async () => {
  const { parkingTags } = await import("../app/public/towns/newzealand-parking.js");
  assert.deepEqual(parkingTags(street(), [LON, LAT], { restricted: [point(3, 4.5)] }), { "parking:left": "lane", "parking:left:orientation": "parallel" });
  assert.deepEqual(parkingTags(street(), [LON, LAT], { restricted: [point(60, 4.5)] }), {});
});

test("Christchurch: dotazy na dvě vrstvy jen aktivní stání bez zákazu zastavení, víc než 2000 prvků je výpadek", async () => {
  const P = await import("../app/public/towns/newzealand-parking.js");
  const a = new URL(P.casualUrl("172.6,-43.54,172.65,-43.53"));
  assert.match(a.pathname, /OpenData\/Road\/FeatureServer\/10\/query$/);
  assert.match(a.searchParams.get("where"), /Active.*Clearway='No'/);
  assert.equal(a.searchParams.get("f"), "geojson");
  const b = new URL(P.restrictedUrl("172.6,-43.54,172.65,-43.53"));
  assert.match(b.pathname, /FeatureServer\/11\/query$/);
  assert.doesNotMatch(b.searchParams.get("where"), /Bus|Taxi|Coach/);
  assert.throws(() => P.featuresOf({ properties: { exceededTransferLimit: true }, features: [] }));
});

test("Christchurch: zdroj ploch dá tagy a zásluhu jen v Christchurchi a s vypínačem, nedostupná služba je hláška", async () => {
  const { sources } = await import("../app/public/towns/newzealand.js");
  const bbox = (c) => [c[0] - 0.0005, c[1] - 0.0004, c[0] + 0.0005, c[1] + 0.0004].join(",");
  const here = bbox([LON, LAT]);
  const native = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(String(url));
    const layer10 = /FeatureServer\/10\//.test(url);
    return { ok: true, json: async () => ({ features: layer10 ? [line(3, [-9, 4.5], [8, 4.5])] : [] }) };
  };
  try {
    const r = await sources.surfaces(here, {}, street());
    assert.deepEqual(r.wayTags, { "parking:left": "lane", "parking:left:orientation": "parallel" });
    assert.equal(r.nzParking, true);
    assert.equal(asked.length, 2, "dvě vrstvy, jeden dotaz na každou");
    await sources.surfaces(here, {}, street());
    assert.equal(asked.length, 2, "stejná oblast se neptá podruhé");
    // Wellington and Auckland ask nothing.
    globalThis.fetch = async () => { throw new Error("no request expected"); };
    for (const c of [[174.7762, -41.2865], [174.7633, -36.8485]]) assert.equal((await sources.surfaces(bbox(c), {}, street())).wayTags, undefined);
    globalThis.PROFILY_NZ = { chchpark: "0" };
    assert.equal((await sources.surfaces(here, {}, street())).wayTags, undefined);
    delete globalThis.PROFILY_NZ;
    // A service that does not answer: no tags, said so; the next cut asks again.
    const other = bbox([LON + 0.01, LAT]);
    let calls = 0;
    globalThis.fetch = async () => { calls++; return { ok: false, status: 503 }; };
    assert.equal((await sources.surfaces(other, {}, street())).nzFailed, "parking");
    await sources.surfaces(other, {}, street());
    assert.ok(calls >= 4, "výpadek se neukládá");
  } finally { globalThis.fetch = native; delete globalThis.PROFILY_NZ; }
});
