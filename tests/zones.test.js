// Zones in the drawing and the shared space (Bára 29. 11. 2026, app/public/zones.js, draw/zones.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { zoneOf, markZones } from "../app/public/zones.js";
import { zoneCast } from "../app/public/draw/zones.js";
import { castFor, CAST_FILES, RIDERS, WALKERS } from "../app/public/draw/cast.js";
import { streetSigns, signFile } from "../app/public/signs.js";
import { toStreetmix } from "../app/public/streetmix.js";
import { cleanProfile } from "../app/public/validate.js";
import { P as ORTHO_P } from "../app/public/ortho/settings.js";

const living = { highway: "living_street" };
const seg = (type, width = 3, source = "dtm") => ({ type, width, source });

test("zóna podle státu: living_street je obytná zóna, ve Švýcarsku a ve Francii sdílená", () => {
  for (const c of ["CZ", "SK", "DE", "AT", "NL", "BE", null]) assert.equal(zoneOf(living, c), "home", c);
  for (const c of ["CH", "LI", "FR"]) assert.equal(zoneOf(living, c), "shared", c);
  // Spain: a zona de coexistencia, at 10 km/h the zone for staying and play (S-28).
  assert.equal(zoneOf({ ...living, maxspeed: "20" }, "ES"), "shared");
  assert.equal(zoneOf({ ...living, maxspeed: "10" }, "ES"), "home");
  assert.equal(zoneOf({ highway: "pedestrian" }, "CZ"), null);
  assert.equal(zoneOf({ highway: "residential" }, "CZ"), null);
});

test("sdílená zóna: v Česku jen podle značky IZ 10a, jinde i shared_space=yes", () => {
  assert.equal(zoneOf({ highway: "residential", shared_space: "yes" }, "CZ"), null);
  assert.equal(zoneOf({ highway: "residential", traffic_sign: "CZ:IZ10a" }, "CZ"), "shared");
  assert.equal(zoneOf({ highway: "residential", shared_space: "yes" }, "AT"), "shared");
  assert.deepEqual(streetSigns({ highway: "residential", shared_space: "yes" }, "AT"), [{ k: "shared_zone" }]);
});

test("značka sdílené zóny ve Švýcarsku 2.59.5 (Begegnungszone) a ve Francii B52 (zone de rencontre)", () => {
  assert.deepEqual(streetSigns(living, "CH"), [{ k: "shared_zone" }]);
  assert.equal(signFile({ k: "shared_zone" }, null, "CH"), "2.59.5");
  assert.deepEqual(streetSigns(living, "FR"), [{ k: "shared_zone" }]);
  assert.equal(signFile({ k: "shared_zone" }, null, "FR"), "B52");
  assert.deepEqual(streetSigns(living, "CZ"), [{ k: "ip26a" }]);
});

test("cyklistická ulice: auto jen tam, kde ho OSM pouští", () => {
  assert.equal(zoneOf({ highway: "residential", bicycle_road: "yes" }, "DE"), "cycle");
  assert.equal(zoneOf({ highway: "residential", bicycle_road: "yes", motor_vehicle: "destination" }, "DE"), "cycleCars");
  assert.equal(zoneOf({ highway: "residential", bicycle_road: "yes", vehicle: "yes" }, "DE"), "cycleCars");
  // A Dutch fietsstraat: cars are guests unless banned.
  assert.equal(zoneOf({ highway: "residential", cyclestreet: "yes" }, "NL"), "cycleCars");
  assert.equal(zoneOf({ highway: "residential", cyclestreet: "yes", motor_vehicle: "no" }, "NL"), "cycle");
});

const names = (zone, o = {}) => (castFor([]), zoneCast(zone, { w: 500, forward: true, odd: false, car: true, ...o }).map(([n]) => n));
test("kdo je v pruhu zóny", () => {
  const home = names("home");
  for (const n of ["people-child-ball", "people-stroller", "car-outbound", "biker-01-outbound"]) assert.ok(home.includes(n), n);
  const shared = names("shared");
  assert.ok(shared.includes("people-bags") && shared.includes("car-outbound") && shared.includes("biker-01-outbound"));
  assert.ok(!shared.includes("people-child-ball"), "sdílená zóna bez hrajících si dětí");
  // A cycle street: cyclists in the middle, no people; a car only where OSM lets it in.
  const cycle = names("cycle");
  assert.equal(cycle.length, 2);
  assert.ok(RIDERS.some(([o]) => o === cycle[0]) && RIDERS.some(([, b]) => b === cycle[1]), "jeden tam, druhý proti");
  assert.ok(names("cycleCars").includes("car-outbound"));
  assert.ok(!names("home", { car: false }).some((n) => n.startsWith("car")), "pruh bez aut (noCar) bez auta");
});

test("obytná zóna s obrubami a chodníky: lidé v pruhu, dělení zůstává", () => {
  const p = { segments: [seg("sidewalk", 2), seg("lane", 4), seg("sidewalk", 2)] };
  assert.equal(markZones(p, living, { code: "CZ", measured: true }), 1);
  assert.deepEqual(p.segments.map((s) => [s.type, s.zone]), [["sidewalk", undefined], ["lane", "home"], ["sidewalk", undefined]]);
});

test("jednolitá plocha jen bez obrub: jedna vozovka mapy od fasády k fasádě", () => {
  const p = { segments: [seg("green", 1), seg("lane", 2.5), seg("lane", 2.5)] };
  markZones(p, { ...living, sidewalk: "both" }, { code: "CZ", measured: true });
  assert.deepEqual(p.segments.map((s) => [s.type, s.width, s.zone]), [["green", 1, undefined], ["shared_space", 5, "home"]]);
  // In Switzerland the same street is a shared zone.
  const q = { segments: [seg("lane", 5)] };
  markZones(q, living, { code: "CH", measured: true });
  assert.deepEqual(q.segments.map((s) => [s.type, s.zone]), [["shared_space", "shared"]]);
});

test("jednolitá plocha jen z mapy povrchů, v odhadu nikdy (ani při sidewalk=no); s plochou v datech zůstává pruh", () => {
  const est = () => ({ segments: [seg("lane", 4.5, "estimate")] });
  for (const tags of [living, { ...living, sidewalk: "no" }, { ...living, sidewalk: "both" }]) {
    const b = est();
    markZones(b, tags, { code: "DE" });
    assert.equal(b.segments[0].type, "lane", "odhad z OSM a ortofota sdílený prostor nedělá (Bára 29. 11. 2026)");
  }
  const c = { segments: [seg("paved_area", 1), seg("lane", 3)] };
  markZones(c, living, { code: "CZ", measured: true });
  assert.deepEqual(c.segments.map((s) => s.type), ["paved_area", "lane"]);
  // A cycle street is no shared space.
  const d = { segments: [seg("lane", 4)] };
  markZones(d, { highway: "residential", bicycle_road: "yes" }, { code: "DE", measured: true });
  assert.deepEqual([d.segments[0].type, d.segments[0].zone], ["lane", "cycle"]);
});

test("vypínač ?off=zones: žádná zóna ani jednolitá plocha", () => {
  const p = { segments: [seg("lane", 5)] };
  ORTHO_P.off = new Set(["zones"]);
  try { assert.equal(markZones(p, living, { code: "CZ", measured: true }), 0); } finally { ORTHO_P.off = null; }
  assert.deepEqual(p.segments, [seg("lane", 5)]);
});

test("export do Streetmixu: sdílený prostor je jízdní pruh v úrovni vozovky; uložený soubor zónu drží", () => {
  const { data } = toStreetmix({ segments: [{ type: "shared_space", width: 5, zone: "home" }], edges: { left: "building", right: "building" } }, "Ulice");
  const s = data.street.segments[0];
  assert.deepEqual([s.type, s.variantString, s.elevation], ["drive-lane", "outbound|car", 0]);
  const p = cleanProfile({ segments: [{ type: "shared_space", width: 5, zone: "home" }, { type: "lane", width: 3, zone: "nic" }, { type: "sidewalk", width: 2, zone: "home" }] });
  assert.equal(p.segments[0].zone, "home");
  assert.equal(p.segments[1].zone, undefined, "neznámá zóna");
});

test("pestré postavy: v profilu se chodec neopakuje, soubory existují", async () => {
  const { existsSync } = await import("node:fs");
  for (const n of CAST_FILES) assert.ok(existsSync(new URL(`../app/public/streetmix/${n}.svg`, import.meta.url)), n);
  assert.equal(new Set(WALKERS).size, WALKERS.length);
  const { walker } = await import("../app/public/draw/cast.js");
  castFor([{ type: "sidewalk", width: 3 }, { type: "drive_lane", width: 3.5 }]);
  const seen = Array.from({ length: WALKERS.length }, walker);
  assert.equal(new Set(seen).size, WALKERS.length);
  assert.ok(!WALKERS.some((n) => /people-3[2-9]|bernie/.test(n)), "bez plavek a Bernieho");
});
