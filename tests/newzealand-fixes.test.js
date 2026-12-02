// The findings of the user test of 2. 12. 2026 in New Zealand (Bára): kerbside parking guessed on collectors (nzparkroads),
// the model's cars off the footpath (nzkerbpark), a terrace not squeezing street parking (seatpark), no sliver of sidewalk
// beside a cycle track at the kerb (trackgap), low houses of unknown floors outside the CBDs (nzlowfloors). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import "../app/public/oceania.js";
import { deriveProfile } from "../app/public/derive.js";
import { parkFromAi, layLaw } from "../app/public/ai-kerbs.js";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { buildingForm } from "../app/public/draw/buildings/form.js";
import { buildingStyle } from "../app/public/profile.js";
import { mtvuRect, osmAt, deriveOn } from "./helpers/osm.js";

const C = await import("../app/public/city.js");
const withCity = async (id, fn) => { const was = C.city.id; C.setCity(id); try { return await fn(); } finally { C.setCity(was); } };
const withOff = (id, fn) => { P.off = new Set(id.split(",")); try { return fn(); } finally { P.off = null; } };
const parked = (p) => p.segments.filter((s) => s.type === "parking");

function wide(highway, w) {
  const { frame, street } = osmAt(-41.29, 174.78);
  const way = street({ highway, lanes: "2" });
  return deriveOn({ polys: [mtvuRect(702, -w / 2 - 3, -w / 2), mtvuRect(701, -w / 2, w / 2), mtvuRect(702, w / 2, w / 2 + 3)], elements: [way], frame, way, inZps: false });
}

test("Nový Zéland: stání u obruby se odhaduje i na třídě tertiary (Picton Avenue, Wakefield Street), vypínač nzparkroads to vrací", async () => {
  await withCity("wellington", () => {
    assert.equal(parked(wide("tertiary", 12)).length, 2, "dvě strany stání, ne krajnice");
    assert.ok(!wide("tertiary", 12).segments.some((s) => s.type === "shoulder"));
    assert.equal(parked(withOff("nzparkroads", () => wide("tertiary", 12))).length, 0, "dřív");
    assert.equal(parked(wide("primary", 12)).length, 0, "hlavní silnice (primary) zůstává bez odhadu");
  });
  await withCity("czechia", () => assert.equal(parked(wide("tertiary", 12)).length, 0, "Česko beze změny"));
});

test("Nový Zéland: stání z modelu nejde na obrubu (Road User Rule 6.14), jinde ano", async () => {
  // A roadway of a lane and a shoulder of 2 m at its high end, a sidewalk beyond; the model sees cars from 1 m before the kerb to 1.5 m beyond.
  const make = () => ({ extent: [8, 0], segments: [{ type: "sidewalk", width: 2.5 }, { type: "shoulder", width: 2 }, { type: "lane", width: 3.5 }] });
  const pAt = (t) => (t >= 6.4 && t <= 8 ? 0.9 : t > 8 && t <= 9.6 ? 0.9 : t < 6.4 ? 0 : null);
  const run = (skip) => { const r = make(); r.extent = [10, 0]; r.segments = [{ type: "sidewalk", width: 2.5 }, { type: "shoulder", width: 2 }, { type: "lane", width: 3.5 }]; parkFromAi(r, pAt, skip); return r.segments.find((s) => s.type === "parking"); };
  const open = run({}), banned = run({ noKerb: true });
  assert.ok(!open || open.position, "bez zákazu stojí auta na obrubě, pokud je model vidí");
  assert.ok(!banned?.position, "se zákazem ne");
  await withCity("auckland", () => assert.equal(C.country.parkOnKerb, false));
  await withCity("czechia", () => assert.equal(C.country.parkOnKerb, true));
});

test("terasa z OSM přes stání z OSM stání nestlačí (Nelson, Trafalgar Street), ?off=seatpark vrací terasu první", async () => {
  const { frame, ll, street } = osmAt(-41.272, 173.284);
  const area = (x0, x1, tags) => ({ type: "area", id: 500 + x0, tags, geometry: [[x0, -20], [x1, -20], [x1, 20], [x0, 20], [x0, -20]].map(([x, y]) => ll(x, y)) });
  const road = street({ highway: "unclassified" });
  const elements = [road, area(-9.8, -5, { amenity: "parking", parking: "street_side", "parking:both:orientation": "diagonal" }), area(-9.8, -6.35, { leisure: "outdoor_seating" })];
  const cut = () => deriveOn({ polys: [mtvuRect(702, 5, 9.8), mtvuRect(701, -5, 5), mtvuRect(702, -12, -9.8)], elements, frame, way: road, inZps: false });
  const run = (p) => p.segments.find((s) => s.type === "parking" && s.source === "osm");
  const w = (p) => run(p)?.width ?? 0;
  assert.ok(w(cut()) > 4, `stání ${w(cut())} m`);
  assert.ok(!cut().segments.some((s) => s.type === "outdoor_seating"), "terasa nad stáním se zahodí");
  assert.ok(w(withOff("seatpark,seatbay", cut)) < 2, "dřív stlačené na 1,4 m");
});

test("terasa z OSM těsně vedle stání (1,35 + 3,45 m = hloubka stání) je půda stání, ?off=seatbay vrací terasu", () => {
  const { frame, ll, street } = osmAt(-41.272, 173.284);
  const area = (x0, x1, tags) => ({ type: "area", id: 600 + x0, tags, geometry: [[x0, -20], [x1, -20], [x1, 20], [x0, 20], [x0, -20]].map(([x, y]) => ll(x, y)) });
  const road = street({ highway: "unclassified" });
  const elements = [road, area(-6.55, -5, { amenity: "parking", parking: "street_side", orientation: "diagonal" }), area(-10, -6.6, { leisure: "outdoor_seating" })];
  const cut = () => deriveOn({ polys: [mtvuRect(702, 5, 9.8), mtvuRect(701, -5, 5), mtvuRect(702, -13, -10)], elements, frame, way: road, inZps: false });
  const bay = (p) => p.segments.find((s) => s.type === "parking" && s.source === "osm");
  assert.ok(bay(cut()).width > 4.5 && !cut().segments.some((s) => s.type === "outdoor_seating"));
  assert.ok(bay(withOff("seatbay", cut)).width < 2 && withOff("seatbay", cut).segments.some((s) => s.type === "outdoor_seating"));
});

test("cyklostezka z OSM u obruby: pruh chodníku pod 0,6 m mezi nimi se nekreslí (Adelaide Road), ?off=trackgap vrací pruh", () => {
  const { frame, ll } = osmAt(-41.303, 174.779);
  const road = { type: "way", id: 1, tags: { highway: "secondary", lanes: "4", sidewalk: "both" }, geometry: [ll(0, -60), ll(0, 60)] };
  const track = { type: "way", id: 2, tags: { highway: "cycleway", oneway: "yes" }, geometry: [ll(-8.3, -60), ll(-8.3, 60)] };
  const osm = { elements: [road, track] };
  const nt = 500, nu = 400, res = 0.1, t0 = -25, L = new Float32Array(nt * nu);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 24;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) L[j * nt + i] = (Math.abs(t0 + (i + 0.5) * res) < 6.95 ? 90 : 150) + rnd();
  const st = { nt, nu, res, t0, L, G: new Float32Array(nt * nu), S: new Float32Array(nt * nu).fill(8), fine: true };
  const make = () => deriveProfile({ center: [0, 0], dir: [0, 1], half: 40, osm, frame, way: road, polys: orthoOsmPolys({ osm, frame, dir: [0, 1], way: road, st }) });
  const order = (p) => p.segments.map((s) => s.type).join(" ");
  assert.match(order(withOff("trackgap", make)), /cycle_track sidewalk lane/, "dřív: pruh chodníku mezi cyklostezkou a obrubou");
  assert.match(order(make()), /cycle_track lane/, order(make()));
});

test("Nový Zéland: dům bez podlaží a výšky mimo CBD je nízký (hala 1 podlaží), v centru a se známými daty beze změny", async () => {
  const hall = { footprint: 900, block: { length: 40, width: 22, fill: 0.9, parts: 1, area: 900 }, point: [172.6, -43.53] }; // Picton Avenue, Christchurch
  const office = { office: true, footprint: 300, block: { length: 20, width: 15, fill: 0.9, parts: 1, area: 300 }, point: [176.917, -39.493] }; // Dalton Street, Napier
  const form = (info) => { const kind = buildingStyle(info); return { kind, n: buildingForm(info, kind).n }; };
  await withCity("christchurch", () => {
    assert.deepEqual(form(hall), { kind: "stripmall", n: 1 });
    assert.equal(form(office).n, 2, "kancelář mimo CBD");
    assert.equal(form({ ...office, levels: 5 }).n, 5, "podlaží z OSM vyhrávají");
    assert.equal(form({ ...office, point: [172.637, -43.532] }).n, 5, "centrum Christchurch (CBD) beze změny");
    globalThis.PROFILY_OPTS = { off: "nzlowfloors" };
    try { assert.equal(form(office).n, 5, "vypínač vrací 5"); } finally { delete globalThis.PROFILY_OPTS; }
  });
});

test("krajnice šířky stání u obruby zůstane odhadnutým stáním, i když snímek nevidí auta (Picton Avenue); bez open krajnice", () => {
  // A cut from t = 5 to t = -5: a shoulder of 3.1 m at the kerb at 5, two lanes of 3.45 m, a sidewalk; the model sees no car anywhere.
  const make = () => ({ extent: [-5, 5], segments: [{ type: "shoulder", width: 3.1, source: "estimate" }, { type: "lane", width: 3.45 }, { type: "lane", width: 3.45 }, { type: "sidewalk", width: 2 }] });
  const lay = (open) => { const r = make(); layLaw(r, [{ t: 5, sg: -1 }], () => 0, () => 6, { open }); return r.segments.map((s) => `${s.type} ${s.width}`).join(" | "); };
  assert.equal(lay(false), "shoulder 3.1 | lane 3.45 | lane 3.45 | sidewalk 2");
  assert.equal(lay(true), "parking 2 | shoulder 1.1 | lane 3.45 | lane 3.45 | sidewalk 2");
});

