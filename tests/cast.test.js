// Who drives and what grows in a profile (draw/cast.js), the new items of a design and their looks (6. 12. 2026,
// after the review of the drawings).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { bloom, BLOOMS, castFor, CAST_FILES, driver, DRIVERS } from "../app/public/draw/cast.js";
import { attachItems, itemPositions } from "../app/public/derive/items.js";
import { cleanProfile } from "../app/public/validate.js";
import { ITEMS } from "../app/public/types.js";

const street = (w) => [{ type: "sidewalk", width: 3 }, { type: "lane", width: w }, { type: "lane", width: 3.5 }, { type: "lane", width: 3.5 }, { type: "front_garden", width: 2 }];
const drivers = (segs) => (castFor(segs), segs.filter((s) => s.type === "lane").map((s) => driver(true, s.width * 100, s.type)));

test("vozidla a květiny se při změně šířky nemění", () => {
  assert.deepEqual(drivers(street(3.0)), drivers(street(3.01)));
  castFor(street(3.0)); const a = bloom();
  castFor(street(3.4)); assert.equal(bloom(), a);
});

test("náklaďák jen v jízdním pruhu od 3,25 m, jinde auto", () => {
  castFor([]);
  const seen = new Set(DRIVERS.map(() => driver(true, 350, "lane")));
  assert.ok([...seen].some((v) => /lorry/.test(v)), "široký pruh má občas náklaďák");
  for (let k = 0; k < DRIVERS.length; k++) assert.ok(!/lorry/.test(driver(true, 300, "lane")), "úzký pruh");
  for (let k = 0; k < DRIVERS.length; k++) assert.ok(!/lorry/.test(driver(false, 400, "access_road")), "obslužná cesta");
  assert.match(driver(false, 400, "lane"), /-inbound$/);
});

test("kresby obsazení a nových předmětů existují", () => {
  const at = (n, own) => new URL(`../app/public/${own.has(n) ? "own" : "streetmix"}/${n}.svg`, import.meta.url);
  // Every sprite the drawing loads (draw/art.js SPRITE_FILES and our own pictures OWN_FILES, read from the source: the
  // module needs a browser).
  const src = readFileSync(new URL("../app/public/draw/art.js", import.meta.url), "utf8");
  const quoted = (from) => [...src.slice(src.indexOf(from), src.indexOf("]", src.indexOf(from))).matchAll(/"([a-z0-9-]+)"/g)]
    .map((m) => m[1]).filter((n) => !["inbound", "outbound"].includes(n));
  const own = new Set(quoted("const OWN_FILES"));
  for (const n of [...CAST_FILES, ...BLOOMS.filter(Boolean)]) assert.ok(existsSync(at(n, own)), n);
  const names = quoted("const SPRITE_FILES");
  assert.ok(names.includes("utility-pole-left") && own.has("foodtruck-right") && own.has("flowers-red"));
  for (const n of names) assert.ok(existsSync(at(n, own)), n);
  for (const d of ["inbound", "outbound"]) for (const side of ["left", "right"]) assert.ok(existsSync(at(`taxi-${d}-door-${side}`, own)));
  for (const k of ["parklet", "vendor", "food_truck", "utility_pole", "lane_divider"]) assert.ok(k in ITEMS, k);
});

test("historická lampa a betonové svodidlo projdou souborem, nesmysly se zahodí", () => {
  const p = cleanProfile({ segments: [{ type: "sidewalk", width: 3, items: [
    { kind: "lamp", f: 0.2, style: "historic", h: 6 }, { kind: "lamp", f: 0.4, style: "retro" }, { kind: "bench", f: 0.5, style: "historic", concrete: true },
    { kind: "crash_barrier", f: 0.6, concrete: true }, { kind: "crash_barrier", f: 0.7, concrete: "no" }, { kind: "parklet", f: 0.8 }] }] });
  const it = p.segments[0].items;
  assert.deepEqual([it[0].style, it[0].h], ["historic", undefined]);
  assert.equal("style" in it[1], false);
  assert.deepEqual(["style" in it[2], "concrete" in it[2]], [false, false]);
  assert.equal(it[3].concrete, true);
  assert.equal("concrete" in it[4], false);
  assert.equal(it[5].kind, "parklet");
});

test("svodidlo z OSM: jersey_barrier je betonové, guard_rail ocelové", () => {
  const frame = { toXY: (lon, lat) => [lon, lat] };
  const way = (barrier, x) => ({ type: "way", tags: { barrier }, geometry: [{ lon: x, lat: -20 }, { lon: x, lat: 20 }] });
  const items = itemPositions({ elements: [way("jersey_barrier", 1), way("guard_rail", 7)] }, frame, [0, 0], [1, 0], 15, []);
  const segs = attachItems([{ type: "median", s: 0, e: 2 }, { type: "lane", s: 2, e: 6 }, { type: "median", s: 6, e: 8 }], items);
  assert.deepEqual(segs[0].items.map((it) => [it.kind, it.concrete]), [["crash_barrier", true]]);
  assert.deepEqual(segs[2].items.map((it) => [it.kind, it.concrete]), [["crash_barrier", undefined]]);
});
