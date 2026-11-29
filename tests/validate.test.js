import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanProfile, cleanCut } from "../app/public/validate.js";

test("soubor bez částí nebo s vadnou šířkou se odmítne", () => {
  assert.throws(() => cleanProfile({ segments: [] }), /chybí části/);
  assert.throws(() => cleanProfile({ segments: [{ type: "lane", width: "abc" }] }), /vadná šířka/);
  assert.throws(() => cleanProfile({ segments: [{ type: "lane", width: -1 }] }), /vadná šířka/);
});

test("neznámý typ, zdroj a prvek se zneškodní", () => {
  const p = cleanProfile({ segments: [{ type: "<b>zlo</b>", width: 3, source: "x", items: [{ kind: "lamp", f: 0.5 }, { kind: "<i>", f: 0.2 }, { kind: "bench", f: "a" }] }] });
  assert.equal(p.segments[0].type, "unknown");
  assert.equal(p.segments[0].source, "user");
  assert.deepEqual(p.segments[0].items, [{ kind: "lamp", f: 0.5 }]);
});

test("nečíselné údaje o budově se zahodí, čísla zůstanou", () => {
  const p = cleanProfile({ segments: [{ type: "sidewalk", width: 2 }], edges: { left: "building", leftInfo: { height: "abc", levels: 5 } } });
  assert.deepEqual(p.edges.leftInfo, { levels: 5 });
});

test("poloha řezu mimo Prahu nebo s vadným dosahem", () => {
  assert.equal(cleanCut({ lat: 10, lon: 14, bearing: 0 }), null);
  const c = cleanCut({ lat: 50.08, lon: 14.42, bearing: 90, name: 5, reach: { left: "x", right: 20 } });
  assert.equal(c.name, "5");
  assert.equal(c.reach, undefined);
  assert.deepEqual(cleanCut({ lat: 50.08, lon: 14.42, bearing: 90, reach: { left: 10, right: 22 } }).reach, { left: 10, right: 22 });
});

test("vadné směry, orientace, účel a odbočení se zahodí", () => {
  const p = cleanProfile({ segments: [{ type: "parking", width: 2, dir: "nahoru", orient: 5, use: "x", turn: 7 }, { type: "lane", width: 3, dir: "backward", turn: "left|through" },
    { type: "lane", width: 3, turn: "slight_left;through" }] });
  assert.deepEqual(Object.keys(p.segments[0]).sort(), ["items", "type", "width"]);
  assert.equal(p.segments[1].dir, "backward");
  // Only words the drawing can name (TURNS), joined by ";" as in OSM turn:lanes.
  assert.equal(p.segments[1].turn, undefined);
  assert.equal(p.segments[2].turn, "slight_left;through");
});

test("tabulka zůstane jen u známé dvojice značky a tabulky", () => {
  const p = cleanProfile({ segments: [{ type: "lane", width: 3, signs: [{ k: "oneway", plate: "contraflow" }, { k: "b1", plate: "perpendicular" }] },
    { type: "parking", width: 2, signs: [{ k: "ip11a", plate: "angled" }, { k: "b20a", v: 30, plate: "access_only" }] }] });
  assert.deepEqual(p.segments[0].signs, [{ k: "oneway", plate: "contraflow" }, { k: "b1" }]);
  assert.deepEqual(p.segments[1].signs, [{ k: "ip11a", plate: "angled" }, { k: "b20a", v: 30 }]);
});

test("změna typu části v Návrhu odloží, co k novému typu nepatří", async () => {
  const { retype } = await import("../app/public/validate.js");
  // Parking on the sidewalk made a lane: no position (the lane would be drawn in the sidewalk's paving), a direction.
  const lane = retype({ type: "parking", width: 5, orient: "perpendicular", position: "on_kerb", use: "disabled", items: [], signs: [{ k: "ip11d" }] }, "lane");
  assert.deepEqual(lane, { type: "lane", width: 5, dir: "forward", items: [], signs: [{ k: "ip11d" }] });
  // A lane made a sidewalk: no arrows, cyclist, wires or class; a tram bed made a lane: no bed or buses.
  const walk = retype({ type: "lane", width: 3, dir: "backward", turn: "left", bikeDir: "forward", trolley: true, wires: true, roadClass: "local3" }, "sidewalk");
  assert.deepEqual(walk, { type: "sidewalk", width: 3 });
  assert.deepEqual(retype({ type: "tramway", width: 3.5, dir: "forward", bed: "grass", bedGuess: true, withBus: true }, "lane"), { type: "lane", width: 3.5, dir: "forward" });
  // Between lanes everything stays; a bus lane keeps its wires.
  assert.deepEqual(retype({ type: "lane", width: 3, dir: "forward", turn: "right", wires: true }, "bus"), { type: "bus", width: 3, dir: "forward", turn: "right", wires: true });
});

test("šipky nabízené v Návrhu mají jméno a převod do Streetmixu", async () => {
  const { TURN_CHOICES, TURNS, isTurn } = await import("../app/public/types.js");
  const { turnLabel } = await import("../app/public/profile.js");
  const { toStreetmix } = await import("../app/public/streetmix.js");
  for (const v of TURN_CHOICES) {
    assert.ok(isTurn(v), v);
    assert.ok(v.split(";").every((x) => turnLabel(v).includes(TURNS[x])), v);
    assert.equal(toStreetmix({ segments: [{ type: "lane", width: 3, turn: v }] }, "T").data.street.segments[0].type, "turn-lane", v);
  }
});

test("výška lampy a stojan podél ulice projdou, nesmysly se zahodí", () => {
  const p = cleanProfile({ segments: [{ type: "sidewalk", width: 3, items: [{ kind: "lamp", f: 0.2, h: 6 }, { kind: "lamp", f: 0.5, h: 7 }, { kind: "bike_rack", f: 0.8, along: true }, { kind: "bench", f: 0.9, along: true, h: 4 }, { kind: "lamp", f: 0.6, h: "6" }, { kind: "bike_rack", f: 0.7, along: false }] }] });
  const it = p.segments[0].items;
  assert.equal(it[0].h, 6);
  assert.equal(it[1].h, undefined);
  assert.equal(it[2].along, true);
  assert.equal(it[3].along, undefined);
  assert.equal(it[3].h, undefined);
  assert.equal(it[4].h, undefined); // a string
  assert.equal("along" in it[5], false);
});

// The two bugs found in the review of the rebuild (docs/architecture-countries.md, step 2): a saved cut in Košice or
// Graz was dropped (only 48–52° N, 12–19° E), and a Slovak or Austrian cut lost the credits of its sources.
test("uložený řez v Košicích, Grazu, Innsbrucku a Berlíně zůstane, daleko od států ne", () => {
  for (const [lat, lon] of [[48.719, 21.258], [47.0707, 15.4395], [47.2654, 11.3927], [48.2085, 16.3731], [50.08, 14.42]]) assert.ok(cleanCut({ lat, lon, bearing: 0 }), `${lat},${lon}`);
  assert.ok(cleanCut({ lat: 52.5, lon: 13.4, bearing: 0 }), "Berlín (Německo)");
  assert.ok(cleanCut({ lat: 48.85, lon: 2.35, bearing: 0 }), "Paříž (Francie)");
  assert.ok(cleanCut({ lat: 40.42, lon: -3.7, bearing: 0 }), "Madrid (Španělsko)");
  assert.ok(cleanCut({ lat: 28.12, lon: -15.43, bearing: 0 }), "Las Palmas (Kanárské ostrovy)");
  for (const [lat, lon] of [[47.5, 19.04], [37.98, 23.73], [41.01, 28.98]]) assert.equal(cleanCut({ lat, lon, bearing: 0 }), null, `${lat},${lon}`);
});
test("uložený řez si nechá klíče zdrojů všech států, neznámé zahodí", () => {
  const c = cleanCut({ lat: 48.144, lon: 17.11, bearing: 0, sources: { skTown: "bratislava", skEdges: "bratislava-tm", skTm: true, zbgis: true, orthoCity: "sk", atTown: "wien", atSigns: "salzburg",
    passport: "roznov", ortho: true, dmvs: true, region: "Kraj", skTown2: "x", orthoCity2: "y" } });
  assert.deepEqual(c.sources, { region: "Kraj", dmvs: true, ortho: true, orthoCity: "sk", passport: "roznov", skTm: true, skTown: "bratislava", skEdges: "bratislava-tm", atSigns: "salzburg", atTown: "wien", zbgis: true });
  assert.deepEqual(cleanCut({ lat: 48.144, lon: 17.11, bearing: 0, sources: { skTown: "nic", orthoCity: "xx", zbgis: 1 } }).sources, {});
});
