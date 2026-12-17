// Australia (Bára 17. 12. 2026), so far the City of Melbourne: loaded late (late.js, australia.js), the city's surface map and register
// of parking bays (towns/australia.js), traffic keeping left, no orthophoto, the signs (countries/AU.js). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../app/public/australia.js";
import * as M from "../app/public/towns/australia.js";
const PUB = new URL("../app/public/", import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, PUB), "utf8"));
const runs = (...list) => { let s = 0; return list.map(([code, w, gap]) => { const r = { code, s, e: (s += w), ...(gap && { gap: true }) }; return r; }); };
const show = (list) => list.map((r) => `${r.code}:${+(r.e - r.s).toFixed(2)}${r.gap ? "g" : ""}`).join(" ");

test("Austrálie se načítá, až když tam řez nebo mapa je", async () => {
  const L = await import("../app/public/late.js");
  const far = read("states-australia.json");
  assert.deepEqual(Object.keys(far).sort(), ["australia", "closed_au"]);
  for (const f of ["states.json", "states-america.json", "states-oceania.json"]) assert.ok(!("australia" in read(f)), f);
  for (const [x, y] of far.australia.flat()) assert.ok(L.isLate(y, x), `${x},${y}`);
  const native = globalThis.fetch, asked = [];
  globalThis.fetch = async (f) => { asked.push(f); return { ok: true, json: async () => read(f) }; };
  try {
    await L.ensurePlace(-37.8141, 144.9631);
    assert.deepEqual(asked.sort(), ["states-australia.json", "towns-au.json"]);
  } finally { globalThis.fetch = native; }
});

test("Austrálie: Melbourne podle hranice města, zbytek země zatím ne", async () => {
  const C = await import("../app/public/city.js");
  C.loadBounds(read("towns.json"));
  C.loadStates({ ...read("states.json"), ...read("states-oceania.json"), ...read("states-australia.json") });
  C.loadTowns(read("towns-au.json"));
  // Bourke Street Mall, Carlton, Kensington, Docklands; Wellington stays New Zealand's.
  for (const [lat, lon] of [[-37.8136, 144.9649], [-37.799, 144.9672], [-37.795, 144.929], [-37.8205, 144.949]]) assert.equal(C.cityAt(lat, lon), "melbourne", `${lat},${lon}`);
  assert.equal(C.countryOfCity("melbourne").code, "AU");
  assert.equal(C.countryOfCity("melbourne").leftHand, true);
  assert.equal(C.countryOfCity("melbourne").laneOrtho, "none", "bez ortofota");
  assert.equal(C.cityAt(-41.2839, 174.7763), "new_zealand");
  // Sydney, Geelong.
  for (const [lat, lon] of [[-33.8688, 151.2093], [-38.1499, 144.3617]]) assert.equal(C.cityAt(lat, lon), "abroad", `${lat},${lon}`);
});

test("Melbourne: druhy mapy povrchů", () => {
  const code = (type, surfacematerial = "") => M.streetCode({ type, surfacematerial })?.[0];
  assert.equal(code("Road Arterial", "HMA"), 701);
  assert.equal(code("Road Channel", "1 Row Bluestone Pitcher"), 701, "žlábek patří k vozovce");
  assert.equal(code("Road Footway", "Bluestone Paver"), 702);
  assert.equal(code("Road Median", "Turf"), 401);
  assert.equal(code("Road Median", "Granitic Gravel"), 401);
  assert.equal(code("Road Median", "HMA"), 9950);
  assert.equal(code("Road Tram Formation", "Concrete"), 705);
  assert.equal(code("Něco jiného"), undefined);
});

test("Melbourne: obruba patří tomu, co je za ní, mezera u domu k chodníku, předpolí v centru je dlažba", () => {
  assert.equal(show(M.kerbs(runs([702, 3], [-1, 0.2], [701, 6], [-1, 0.2], [401, 2], [-1, 0.2], [701, 6], [-1, 0.2], [702, 3]))), "702:3.2 701:6 401:2.4 701:6 702:3.2");
  assert.equal(show(M.kerbs(runs([701, 3], [-1, 0.5], [701, 3]))), "701:3 9950:0.5 701:3", "obruba mezi vozovkami dělí");
  assert.equal(show(M.kerbs(runs([701, 3], [-1, 0.15], [701, 3]))), "701:6.15");
  assert.equal(show(M.pavedGaps(runs([601, 5], [401, 1.2, true], [702, 3]))), "601:5 702:4.2");
  assert.equal(show(M.pavedGaps(runs([601, 5], [401, 4, true], [702, 3]))), "601:5 401:4g 702:3", "předzahrádka zůstane");
  assert.equal(show(M.forecourts(runs([702, 3], [401, 8, true]), () => false)), "702:3 1003:8");
  assert.equal(show(M.forecourts(runs([702, 3], [401, 8, true]), () => true)), "702:3 401:8g", "park z OSM zůstane zelení");
});

test("Melbourne: pruh za ostrůvkem je cyklostezka, kde ji má OSM (La Trobe Street)", () => {
  const street = () => runs([702, 4], [701, 2], [9950, 1], [701, 5.5], [705, 6], [701, 5.5], [9950, 1], [701, 2.3], [702, 3]).map((r) => ({ ...r, s: r.s - 15, e: r.e - 15 }));
  assert.equal(show(M.islandTracks(street(), [{ kerb: "lo" }, { kerb: "hi" }])), "702:4 703:2 9950:1 701:5.5 705:6 701:5.5 9950:1 703:2.3 702:3");
  assert.equal(show(M.islandTracks(street(), [])), show(street()), "bez cyklostezky OSM beze změny");
});

test("Melbourne: cizí tramvajové těleso pod středem řezu je křižovatka", () => {
  const at = (w) => M.MELBOURNE_MAP.adjust([{ code: 705, s: -w / 2, e: w / 2 }]).junction;
  assert.equal(at(70), true);
  assert.equal(at(6), undefined);
});

test("Melbourne: místa k stání z registru, řazení podle rozestupu", () => {
  const row = (step, n = 4) => Array.from({ length: n }, (_, i) => ({ latitude: -37.8 + (i * step) / 110574, longitude: 144.96, roadsegmentdescription: "Pelham Street between A Street and B Street" }));
  const kinds = (step) => M.melbourneBays(row(step)).map((b) => b.orient);
  assert.deepEqual(new Set(kinds(6)), new Set(["parallel"]));
  assert.ok(!kinds(2.6).includes("parallel"), "kolmo nebo šikmo");
  assert.equal(M.melbourneBays(row(6))[0].street, "Pelham Street");
  assert.equal(M.melbourneBays([]), null);
});

test("Melbourne: výška domu z terénu a střechy, dotazy jen na obdélník řezu", () => {
  assert.ok(Object.keys(M.melbourneHouse({ footprint_max_elevation: 30, structure_min_elevation: 10 })).length);
  assert.deepEqual(M.melbourneHouse({ footprint_max_elevation: 10, structure_min_elevation: 10 }), {});
  const u = new URL(M.melbourneUrl("street", "144.96,-37.81,144.961,-37.809"));
  assert.equal(u.host, "data.melbourne.vic.gov.au");
  assert.match(u.searchParams.get("where"), /^intersects\(json_geometry, geom'POLYGON/);
});

test("Austrálie: značky mají soubor i volnou licenci", async () => {
  const { COUNTRIES } = await import("../app/public/countries/index.js");
  const { dir } = COUNTRIES.AU.signs;
  const files = fs.readdirSync(new URL(`${dir}/`, PUB)).filter((f) => f.endsWith(".svg"));
  assert.ok(files.length >= 10);
  const licences = JSON.stringify(JSON.parse(fs.readFileSync(new URL("../evaluation/australia/signs-licence.json", import.meta.url), "utf8")));
  for (const f of files) assert.ok(licences.includes(f.replace(/\.svg$/, "")), f);
});
