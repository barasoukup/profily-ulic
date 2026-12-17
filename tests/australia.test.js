// Australia (Bára 17. 12. 2026), so far the City of Melbourne: loaded late (late.js, australia.js), the city's surface map and register
// of parking bays (towns/australia.js), traffic keeping left, no orthophoto, the signs (countries/AU.js). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../app/public/australia.js";
import { netAt, drainLines } from "../app/public/site.js";
import * as M from "../app/public/towns/australia.js";
import { setCity } from "../app/public/city.js";
import { trackPair, twoTracks } from "../app/public/derive/tram.js";
import { isPlatformTags } from "../app/public/derive/tags.js";
import { insertTrees } from "../app/public/derive/items.js";
import { splitRoadway } from "../app/public/derive/lanes.js";
import { axisBeside } from "../app/public/derive/profile-roadway.js";
import { censusHouse, snapBox } from "../app/public/towns/melbourne-street.js";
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
  assert.equal(code("Road Median", "Granitic Gravel"), 9950);
  assert.equal(code("Road Median", "HMA"), 9950);
  assert.equal(code("Road Tram Formation", "Concrete"), 705);
  assert.equal(code("Něco jiného"), undefined);
});

test("Melbourne: obruba patří tomu, co je za ní, mezera u domu k chodníku, předpolí v centru je dlažba", () => {
  assert.equal(show(M.kerbs(runs([702, 3], [-1, 0.2], [701, 6], [-1, 0.2], [401, 2], [-1, 0.2], [701, 6], [-1, 0.2], [702, 3]))), "702:3.2 701:6 401:2.4 701:6 702:3.2");
  assert.equal(show(M.kerbs(runs([701, 3], [-1, 0.5], [701, 3]))), "701:3 9950:0.5 701:3", "obruba mezi vozovkami dělí");
  assert.equal(show(M.kerbs(runs([701, 3], [-1, 0.15], [701, 3]))), "701:6.15");
  assert.equal(show(M.kerbs(runs([702, 2.3], [701, 0.3], [702, 3.7], [701, 7]))), "702:6.3 701:7", "žlábek v chodníku");
  assert.equal(show(M.pavedGaps(runs([601, 5], [401, 1.2, true], [702, 3]))), "601:5 702:4.2");
  assert.equal(show(M.pavedGaps(runs([601, 5], [401, 4, true], [702, 3]))), "601:5 401:4g 702:3", "předzahrádka zůstane");
  assert.equal(show(M.forecourts(runs([702, 3], [401, 8, true]), () => false)), "702:3 1003:8g", "odhad, ne měření");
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

test("Melbourne: podlaží ze sčítání budov, jen když sedí na výšku, OSM má přednost", async () => {
  const rec = (year, floors, use = "House/Townhouse", built = "1901") => ({ census_year: year, number_of_floors_above_ground: floors, predominant_space_use: use, construction_year: built });
  assert.deepEqual(censusHouse([rec("2025", 1), rec("2026", 2)], 8), { cornice: 2, roof: 0, total: 2, fromHeight: true, built: 1901, type: "house" }, "nejnovější rok");
  assert.equal(censusHouse([rec("2025", 40, "Office")], 12).cornice, undefined, "počet věže neplatí pro podnož");
  assert.equal(M.melbourneHouse({ footprint_max_elevation: 22, structure_min_elevation: 10 }, [rec("2025", 40, "Office")]).cornice, 3, "podnož z výšky");
  assert.equal(censusHouse([rec("2025", 2, "Hospital/Clinic")], 8).type, undefined);
  assert.deepEqual(censusHouse([], 8), {});
});

test("Melbourne: zahrádka stojí u fasády na ulici z adresy", async () => {
  const { terraces } = await import("../app/public/towns/melbourne-street.js");
  const lat = -37.8, kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110574, at = (x, y) => ({ lon: 144.96 + x / kx, lat: lat + y / ky });
  const way = (name, pts) => ({ type: "way", tags: { highway: "tertiary", name }, geometry: pts.map((p) => at(...p)) });
  const house = { type: "area", tags: { building: "yes" }, geometry: [[10, -5], [25, -5], [25, 5], [10, 5], [10, -5]].map((p) => at(...p)) };
  const elements = [way("Lygon Street", [[0, -50], [0, 50]]), way("Faraday Street", [[-50, 12], [50, 12]]), house];
  const cafe = (address, x = 18) => ({ x: at(x, 0).lon, y: at(x, 0).lat, building_address: address });
  const [t, ...rest] = terraces([cafe("263 Lygon Street CARLTON VIC 3053"), cafe("263 Lygon Street CARLTON VIC 3053")], elements, lat);
  assert.equal(rest.length, 0, "dvě kavárny v jednom domě jsou jedna zahrádka");
  const x = (t.geometry[0].lon - 144.96) * kx;
  assert.ok(x > 7.5 && x < 10, `před domem, ${x.toFixed(1)} m od osy`);
  assert.equal(t.tags.leisure, "outdoor_seating");
  assert.equal(terraces([cafe("1 Swanston Street MELBOURNE")], elements, lat).length, 0, "jiná ulice");
  assert.equal(terraces([cafe("1 Lygon Street CARLTON", 40)], elements, lat).length, 0, "místo mimo dům");
});

test("Melbourne: dešťová kanalizace mezi sítěmi, dotazy na výřez", async () => {
  const { pointsUrl } = await import("../app/public/towns/melbourne-street.js");
  assert.equal(netAt("melbourne", -37.81, 144.96).id, "melbourne");
  const [d] = drainLines({ features: [{ properties: { diameter: 300 }, geometry: { type: "LineString", coordinates: [[144.96, -37.81], [144.961, -37.81]] } }] });
  assert.deepEqual([d.kind, d.profil, d.paths.length], ["kanalizace", 300, 1]);
  assert.match(new URL(pointsUrl("trees", "144.96,-37.81,144.961,-37.809")).searchParams.get("where"), /^in_bbox\(geolocation, -37\.81, 144\.96, -37\.809, 144\.961\)$/);
});

// The review of 17. 12. 2026.
test("Melbourne: ulice na hranici města, jejíž mapa končí uprostřed, je odhad", () => {
  const inTown = (x) => x < 5, more = { place: (t) => [t, 0], tracks: () => [], streets: () => [] };
  const runs = (gap) => [{ code: 601, s: -15, e: -10 }, { code: 702, s: -10, e: -6 }, { code: 701, s: -6, e: 4 }, { code: 705, s: 4, e: 7 }, { code: 401, s: 7, e: 30, gap }];
  assert.equal(M.cutByBoundary(runs(true), more, inTown), true);
  assert.equal(M.cutByBoundary(runs(false), more, inTown), false, "zelená z mapy není mezera");
  assert.equal(M.cutByBoundary(runs(true), more, () => true), false, "uvnitř města");
  // A street beyond the houses, outside the city, says nothing of this one.
  const closed = [{ code: 701, s: -4, e: 4 }, { code: 702, s: 4, e: 6 }, { code: 601, s: 6, e: 15 }, { code: 401, s: 15, e: 30, gap: true }];
  assert.equal(M.cutByBoundary(closed, { ...more, streets: () => [{ t: 20 }] }, inTown), false, "za domem");
});

test("Melbourne: křižovatku poznají vozovky, ne tramvajové těleso", () => {
  const test = M.MELBOURNE_MAP.junction.test, description = "Intersection of Swanston Street and Collins Street";
  assert.equal(test({ description, type: "Road Carriageway" }), true);
  assert.equal(test({ description, type: "Road Tram Formation" }), false);
});

test("Melbourne: věž a podnož, z více domů v půdorysu ten u fasády", () => {
  const rec = (x, floors) => ({ census_year: "2025", construction_year: "1990", number_of_floors_above_ground: floors, predominant_space_use: "Office", x, y: 0 });
  assert.equal(censusHouse([rec(0, 3), rec(0.001, 4)], 12, [0.001, 0]).cornice, 4);
  assert.equal(M.melbourneHouse({ footprint_max_elevation: 20, structure_min_elevation: 10 }).facadeH, 10);
});

test("koleje: kde se jezdí vlevo, jede vlevo i tramvaj; dvě koleje od 4,5 m", () => {
  try {
    setCity("australia");
    assert.deepEqual(trackPair(0, 6).map((x) => x[2]), ["backward", "forward"]);
    setCity("praha");
    assert.deepEqual(trackPair(0, 6).map((x) => x[2]), ["forward", "backward"]);
  } finally { setCity("australia"); }
  assert.equal(twoTracks(0, 4.94, [1, 4]), true);
  assert.equal(twoTracks(0, 4.94, [2.5]), false);
  assert.equal(twoTracks(0, 3.5, [0.5, 3]), false);
});

test("nástupiště pod zemí pozná i layer nebo level bez tunelu", () => {
  const p = { railway: "platform" };
  assert.equal(isPlatformTags({ ...p, layer: "-1" }), false);
  assert.equal(isPlatformTags({ ...p, level: "-2" }), false);
  assert.equal(isPlatformTags({ ...p, level: "0" }), true);
});

test("strom na úzkém jediném chodníku stojí na něm, na širokém má pás", () => {
  const segs = (w) => [{ type: "sidewalk", s: 0, e: w }, { type: "lane", s: w, e: w + 5 }, { type: "sidewalk", s: w + 5, e: w + 7 }];
  const items = [];
  assert.deepEqual(insertTrees(segs(1.4), [{ t: 0.7, src: "osm" }], items).map((x) => x.type), ["sidewalk", "lane", "sidewalk"]);
  assert.equal(items.length, 1);
  assert.ok(insertTrees(segs(4), [{ t: 3, src: "osm" }]).some((x) => x.type === "tree_row"));
});

test("Melbourne: proužek za dělicí obrubou je cyklostezka, dotazy na mřížce", () => {
  assert.equal(show(M.kerbedTracks(M.kerbs(runs([705, 6], [701, 3.6], [-1, 0.3], [701, 1.4], [-1, 0.3], [702, 4])))), "705:6 701:3.6 9950:0.3 703:1.4 702:4.3");
  assert.equal(snapBox("144.96012,-37.81031,144.96110,-37.80990"), snapBox("144.96020,-37.81020,144.96115,-37.80995"));
});

test("Melbourne: štěrk a mulč jsou volné povrchy, trávník zeleň", () => {
  const code = (type, surfacematerial) => M.streetCode({ type, surfacematerial });
  assert.deepEqual([code("Road Median", "Granitic Gravel")[0], code("Road Median", "Granitic Gravel")[3]], [9950, "unpaved"]);
  assert.deepEqual([code("Road Nature Strip", "Mulch")[0], code("Road Nature Strip", "Mulch")[3]], [1003, "bark"]);
  assert.deepEqual(code("Road Nature Strip", "Turf"), [401, 2]);
  assert.equal(code("Road Footway", "Crushed Rock")[3], "unpaved");
  const r = M.kerbs([{ code: 701, s: 0, e: 3 }, { code: -1, s: 3, e: 3.2 }, { code: 9950, s: 3.2, e: 6, loose: "unpaved" }, { code: 9950, s: 6, e: 7 }, { code: 701, s: 7, e: 10 }]);
  assert.deepEqual(r.map((x) => [x.code, x.s, x.e, x.loose]), [[701, 0, 3, undefined], [9950, 3, 6, "unpaved"], [9950, 6, 7, undefined], [701, 7, 10, undefined]]);
});

test("pruh BUS z lanes:bus je u obruby na straně, kde se jezdí", () => {
  const tags = { highway: "secondary", oneway: "yes", lanes: "2", "lanes:bus": "1" };
  const bus = (along) => splitRoadway({ s: 0, e: 7 }, { tags, trams: [], dirAt: () => (along ? "forward" : "backward"), along, single: true, parked: [], lanesTotal: 2, axes: [], guessPark: false })
    .filter((x) => /lane|bus/.test(x.type)).map((x) => x.type).join();
  try {
    setCity("australia");
    assert.deepEqual([bus(true), bus(false)], ["lane,bus", "bus,lane"]);
    setCity("praha");
    assert.deepEqual([bus(true), bus(false)], ["bus,lane", "lane,bus"]);
  } finally { setCity("australia"); }
});

test("Melbourne: cyklopruh se vejde, když pruh s kolejí ustoupí stání z registru", () => {
  const bay = { parking: true, surveyed: true, parkingWidth: 2.1, parkingOrient: "parallel" };
  const parts = splitRoadway({ s: 0, e: 6.7 }, { tags: { highway: "tertiary", oneway: "yes", lanes: "2" }, trams: [], dirAt: () => "forward", along: true, single: true, parked: [], lanesTotal: 2, axes: [], guessPark: false,
    sides: { L: { ...bay, bike: "advisory_cycle_lane", osmSide: "left" }, R: { parkingNo: true, osmSide: "right" } } });
  assert.deepEqual(parts.map((x) => x.type), ["lane", "advisory_cycle_lane", "parking"]);
});

test("Melbourne: registr je úplný jen v centru a místo platí i kousek za sebe", () => {
  const bays = (latitude, longitude) => M.melbourneBays([{ latitude, longitude, roadsegmentdescription: "X Street between A and B" }])[0];
  assert.equal(bays(-37.8141, 144.9631).full, true);
  assert.equal(bays(-37.79015, 144.93984).full, undefined);
  assert.equal(bays(-37.79015, 144.93984).len, 8);
});

test("vozovka bez vlastní osy bere jednosměrnou osu kousek vedle, ne cestu řezu", () => {
  const way = (id, t) => ({ t, way: { id, tags: { highway: "tertiary", oneway: "yes" } } });
  const runs = [{ code: 701, s: -12, e: -6 }, { code: 701, s: 0, e: 5 }], road = () => true;
  const ids = (cross) => axisBeside({ cross, runs }, runs[1], road).map((c) => c.way.id);
  assert.deepEqual(ids([way(1, -9), way(2, 5.5)]), [2]);
  assert.deepEqual(ids([way(1, -9), way(2, 8)]), [], "dál než 1,5 m");
});
