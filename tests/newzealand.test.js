// New Zealand (Bára 1. 12. 2026): loaded late (late.js, oceania.js), traffic keeping left, LINZ's orthophoto with the app's key,
// Wellington's kerb lines, the norms (countries/NZ.js). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../app/public/oceania.js";
import { esriRect, deriveOn } from "./helpers/osm.js";
const read = (f) => JSON.parse(fs.readFileSync(new URL(`../app/public/${f}`, import.meta.url), "utf8"));

test("Nový Zéland se načítá, až když tam řez nebo mapa je (late.js), nezávisle na Severní Americe", async () => {
  const L = await import("../app/public/late.js");
  const far = read("states-oceania.json");
  assert.deepEqual(Object.keys(far), ["new_zealand"]);
  for (const f of ["states.json", "states-america.json"]) assert.ok(!("new_zealand" in read(f)), f);
  for (const [x, y] of far.new_zealand.flat()) assert.ok(L.isLate(y, x), `${x},${y}`);
  for (const [id, rings] of Object.entries(read("states.json"))) for (const [x, y] of rings.flat()) assert.ok(!L.isLate(y, x), `${id} ${x},${y}`);
  // No module of the app's start imports Oceania's.
  const dir = new URL("../app/public/", import.meta.url), seen = new Set();
  const walk = (u) => { if (seen.has(u.href)) return; seen.add(u.href); for (const m of fs.readFileSync(u, "utf8").matchAll(/^\s*(?:import|export)\b[^;'"]*?["'](\.[^"']+\.js)["']/gm)) walk(new URL(m[1], u)); };
  walk(new URL("app.js", dir));
  for (const f of ["oceania.js", "countries/NZ.js", "towns/newzealand.js"]) assert.ok(!seen.has(new URL(f, dir).href), f);
  // Wellington asks only Oceania's files, and once.
  const native = globalThis.fetch, asked = [];
  globalThis.fetch = async (f) => { asked.push(f); return { ok: true, json: async () => read(f) }; };
  try {
    await L.ensurePlace(-41.2865, 174.7762);
    await L.ensurePlace(-36.85, 174.76);
    assert.deepEqual(asked.sort(), ["states-oceania.json", "towns-nz.json"]);
    assert.equal(L.lateReady(-41.2865, 174.7762), true);
  } finally { globalThis.fetch = native; }
});

test("Nový Zéland: stát a města podle hranic, mimo hlavní ostrovy cizina", async () => {
  const C = await import("../app/public/city.js");
  C.loadBounds(read("towns.json"));
  C.loadStates({ ...read("states.json"), ...read("states-oceania.json") });
  C.loadTowns(read("towns-nz.json"));
  const at = (lat, lon) => C.cityAt(lat, lon);
  // Lambton Quay, Queens Wharf (on the water), Queen Street, Cathedral Square; Hamilton, Dunedin, Lower Hutt, Stewart Island.
  assert.equal(at(-41.2839, 174.7763), "wellington");
  assert.equal(at(-41.2847, 174.7795), "wellington", "Queens Wharf");
  assert.equal(at(-36.8485, 174.7633), "auckland");
  assert.equal(at(-43.5309, 172.6366), "christchurch");
  assert.equal(at(-37.787, 175.279), "new_zealand", "Hamilton");
  assert.equal(at(-45.8788, 170.5028), "new_zealand", "Dunedin");
  assert.equal(at(-41.2092, 174.9081), "new_zealand", "Lower Hutt");
  assert.equal(at(-46.899, 168.127), "new_zealand", "Stewart Island");
  // The Chatham Islands (beyond 180° W) and Sydney are no place of the app.
  assert.equal(at(-43.95, -176.56), "abroad");
  assert.equal(at(-33.8688, 151.2093), "abroad");
  for (const id of ["new_zealand", "wellington", "auckland", "christchurch"]) assert.equal(C.countryOfCity(id).code, "NZ", id);
});

test("Nový Zéland jezdí vlevo: obousměrná ulice má pruhy obráceně než v Česku, jednosměrka stání vlevo", async () => {
  const C = await import("../app/public/city.js");
  const { localFrame, mtvuPolygons } = await import("../app/public/derive.js");
  const was = C.city.id;
  const cut = (tags, road) => {
    const frame = localFrame(-41.29, 174.78);
    const rect = esriRect(frame);
    const polys = mtvuPolygons({ features: [rect(-road / 2 - 3, -road / 2, 702), rect(-road / 2, road / 2, 701), rect(road / 2, road / 2 + 3, 702)] }, frame);
    const geometry = [frame.toLonLat(0, -100), frame.toLonLat(0, 100)].map(([lon, lat]) => ({ lat, lon }));
    const way = { type: "way", id: 1, tags, geometry };
    return deriveOn({ polys, elements: [way], frame, way }).segments;
  };
  const kinds = (segs) => segs.map((x) => x.type + (x.dir ? (x.dir === "forward" ? "↑" : "↓") : "")).join(" | ");
  try {
    C.setCity("wellington");
    assert.equal(C.country.code, "NZ");
    assert.equal(C.country.leftHand, true);
    assert.equal(kinds(cut({ highway: "residential" }, 6.1)), "sidewalk | lane↑ | lane↓ | sidewalk");
    assert.equal(kinds(cut({ highway: "residential", oneway: "yes" }, 5.5)), "sidewalk | parking | lane↑ | sidewalk");
    C.setCity("czechia");
    assert.equal(kinds(cut({ highway: "residential" }, 6.1)), "sidewalk | lane↓ | lane↑ | sidewalk", "Česko beze změny");
  } finally { C.setCity(was); }
});

test("Nový Zéland: ortofoto LINZ jen s klíčem aplikace, klíč v adrese dlaždice", async () => {
  const K = await import("../app/public/keys.js");
  const L = await import("../app/public/lanes-ortho.js");
  const { tileUrlOf } = await import("../app/public/ortho/service.js");
  const s = L.SOURCES.nz;
  const was = K.nzLinzKey();
  try {
    K.setNzLinzKey("");
    assert.equal(s.key(), "");
    await assert.rejects(L.laneImage({ source: "nz", frame: { toLonLat: () => [174.78, -41.29] }, dir: [0, 1], t0: -20, t1: 20, timeout: 1000 }), (e) => e.noKey === true);
    K.setNzLinzKey("test-key");
    const u = new URL(tileUrlOf(s.service, 1033360, 656545));
    assert.equal(u.host, "basemaps.linz.govt.nz");
    assert.equal(u.pathname, "/v1/tiles/aerial/WebMercatorQuad/20/1033360/656545.webp");
    assert.equal(u.searchParams.get("api"), "test-key");
    assert.deepEqual(s.keyRefused, [400, 401, 403], "LINZ odmítá klíč stavem 400");
    // A key turned away (LINZ: 400 "API Key Invalid") on every tile: no key, not an empty image; a server error: an outage.
    globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { drawImage() {}, getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) }; } };
    const opts = { source: "nz", frame: { toLonLat: (x, y) => [174.7763 + x / 83700, -41.2839 + y / 111000] }, dir: [1, 0], t0: -10, t1: 10, timeout: 2000 };
    const asked = [];
    await assert.rejects(L.laneImage({ ...opts, fetchImpl: async (url) => { asked.push(url); return new Response("{}", { status: 400 }); } }), (e) => e.noKey === true);
    assert.ok(asked.length > 0 && asked.every((x) => x.includes("api=test-key")));
    await assert.rejects(L.laneImage({ ...opts, fetchImpl: async () => new Response("", { status: 503 }) }), (e) => e.outage === true);
  } finally { K.setNzLinzKey(was); }
});

test("Wellington: čáry obrubníků (kerb, ostrůvek, okraj vozovky) jen ve Wellingtonu a s vypínačem", async () => {
  const W = await import("../app/public/towns/newzealand.js");
  const line = (code, pts) => ({ type: "Feature", properties: { feat_code: code }, geometry: { type: "LineString", coordinates: pts } });
  const json = { features: [line("kerb", [[174.77, -41.28], [174.771, -41.28]]), line("ti", [[1, 2], [3, 4]]), line("eos", [[5, 6], [7, 8]]), line("other", [[9, 9], [9, 8]])] };
  assert.equal(W.kerbPaths(json).length, 3);
  assert.throws(() => W.kerbPaths({ ...json, properties: { exceededTransferLimit: true } }), "víc než 2000 čar není tiše useknutý výsledek");
  const u = new URL(W.kerbUrl("174.77,-41.29,174.78,-41.28"));
  assert.equal(u.searchParams.get("outSR"), "4326");
  assert.equal(u.searchParams.get("f"), "geojson");
  assert.match(u.pathname, /Roads\/MapServer\/1\/query$/);
  // Outside Wellington City no request at all.
  const native = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("no request expected"); };
  try {
    const r = await W.sources.lines("174.76,-36.85,174.77,-36.84");
    assert.deepEqual(r.edges, []);
    globalThis.PROFILY_NZ = { wcckerb: "0" };
    assert.deepEqual((await W.sources.lines("174.77,-41.29,174.78,-41.28")).edges, []);
  } finally { globalThis.fetch = native; delete globalThis.PROFILY_NZ; }
});

test("Nový Zéland: normy jen oranžově, kde zdroj chybí, s poznámkou", async () => {
  const { COUNTRIES } = await import("../app/public/countries/index.js");
  const NZ = COUNTRIES.NZ;
  const lim = (s, segs = [s], i = 0) => NZ.limits(s, segs, i);
  for (const s of [{ type: "sidewalk" }, { type: "lane" }, { type: "bus" }, { type: "cycle_lane" }, { type: "cycle_track" }, { type: "parking" }, { type: "bus_bike" }]) assert.equal(lim(s).min, 0, s.type);
  assert.equal(lim({ type: "sidewalk" }).zaklad, 1.8);
  assert.equal(lim({ type: "lane", roadClass: "local3" }).zaklad, 3);
  assert.equal(lim({ type: "lane", roadClass: "local4" }).zaklad, 2.7);
  assert.equal(lim({ type: "cycle_lane" }).zaklad, 1.6);
  const segs = [{ type: "parking", orient: "parallel" }, { type: "cycle_lane" }];
  assert.equal(lim(segs[1], segs, 1).zaklad, 1.8);
  assert.equal(lim({ type: "parking" }).zaklad, 1.9);
  assert.equal(NZ.tramBelt([], 5).length, 0);
  assert.equal(NZ.signs.drawable({ k: "b29" }), false);
});

test("Nový Zéland: značky NZTA (signs-NZ), co nemá, se nekreslí, a každý soubor má v licenčním přehledu autora a licenci", async () => {
  const { COUNTRIES } = await import("../app/public/countries/index.js");
  const { signLabel } = await import("../app/public/signs.js");
  const f = COUNTRIES.NZ.signs.file;
  assert.equal(f({ k: "b20a", v: 50 }), "R1-1-50");
  assert.equal(f({ k: "b20a", v: 100 }), "R1-1-100");
  assert.equal(f({ k: "b20a", v: 25 }), null);
  assert.equal(f({ k: "oneway", dir: "backward" }), "R3-4");
  assert.equal(f({ k: "oneway", dir: "backward", plate: "contraflow" }), "R3-4-plus-R3-5-2");
  assert.equal(f({ k: "oneway", dir: "forward" }), null);
  assert.equal(f({ k: "ip20a" }), "R4-7-1");
  assert.equal(f({ k: "ip20a", plate: "cycles_allowed" }), "R4-7");
  assert.equal(f({ k: "c10a", walk: "left" }), "R4-11-1");
  assert.equal(f({ k: "c10a" }), "R4-11-2");
  for (const k of ["b29", "b11", "ip11a", "zone30", "ip26a", "ip15a", "cycle_zone"]) assert.equal(f({ k }), null, k);
  assert.equal(f({ k: "b1", plate: "access_only" }), null);
  assert.equal(signLabel({ k: "b28" }, "NZ"), "R6-10 Zákaz zastavení");
  assert.match(signLabel({ k: "b20a", v: 50 }, "NZ"), /^R1-1 .* 50/);
  const dir = new URL("../app/public/signs-NZ/", import.meta.url);
  const lic = JSON.parse(fs.readFileSync(new URL("../evaluation/new-zealand/signs-licence.json", import.meta.url), "utf8"));
  const svgs = fs.readdirSync(dir).filter((x) => x.endsWith(".svg")).map((x) => x.slice(0, -4)).sort();
  assert.deepEqual(Object.keys(lic).sort(), svgs);
  // Every file a key can ask for is there, and each has a viewBox with spaces (profile.js loadSign reads the size from it).
  const asked = new Set();
  for (const k of ["b1", "b8", "b30", "b28", "ip14a", "ip20a", "shared_zone", "c8a", "c9a", "c10a", "c7a", "ip27a", "disabled", "oneway"])
    for (const extra of [{}, { dir: "backward" }, { walk: "left" }, { plate: "cycles_allowed" }, { dir: "backward", plate: "contraflow" }]) { const x = f({ k, ...extra }); if (x) asked.add(x); }
  for (const v of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]) asked.add(f({ k: "b20a", v }));
  for (const a of asked) assert.ok(svgs.includes(a), a);
  for (const x of svgs) assert.match(fs.readFileSync(new URL(`${x}.svg`, dir), "utf8"), /viewBox="[-\d.]+ [-\d.]+ [\d.]+ [\d.]+"/, x);
  for (const [k, v] of Object.entries(lic)) assert.ok(v.lic && v.artist && v.url, k);
});
