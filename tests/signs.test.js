import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveSigns, signFile, plateFile, streetSigns, signLabel, keepDrawable } from "../app/public/signs.js";

const keys = (list) => (list || []).map((s) => s.k + (s.v ? `:${s.v}` : "") + (s.plate ? `+${s.plate}` : ""));
const files = (p) => p.segments.map((s) => (s.signs || []).map((x) => signFile(x, s)));

test("žádné značky přes celý profil; zóna, rychlost a jednosměrka pod jízdními pruhy", () => {
  const p = deriveSigns({ segments: [{ type: "sidewalk" }, { type: "lane", dir: "backward" }, { type: "lane" }, { type: "sidewalk" }] }, { highway: "living_street", maxspeed: "20" }, { inZps: true });
  assert.equal(p.zones, undefined);
  assert.deepEqual(p.segments.map((s) => keys(s.signs)), [[], ["ip26a"], ["ip26a"], []]);
  assert.deepEqual(keys(streetSigns({ highway: "residential", "zone:maxspeed": "CZ:30" })), ["zone30"]);
  const q = deriveSigns({ segments: [{ type: "lane" }, { type: "lane", dir: "backward" }] }, { highway: "primary", maxspeed: "40" });
  assert.deepEqual(q.segments.map((s) => keys(s.signs)), [["b20a:40"], ["b20a:40"]]);
});

test("jednosměrka pod pruhem: IP 4b ve směru pohledu, IP 4c s cyklisty v protisměru, B 2 proti; Otočit je vymění", () => {
  const p = deriveSigns({ segments: [{ type: "parking", source: "parking_data", orient: "perpendicular" }, { type: "lane", dir: "forward" }] }, { highway: "residential", oneway: "yes", "oneway:bicycle": "no" });
  assert.deepEqual(files(p), [["IP11b"], ["IP4c"]]);
  p.segments[1].dir = "backward"; // after Otočit the lane comes towards the viewer
  assert.deepEqual(files(p)[1], ["B2"]);
  const q = deriveSigns({ segments: [{ type: "lane" }] }, { highway: "residential", oneway: "yes" });
  assert.deepEqual(files(q), [["IP4b"]]);
});

test("šikmé stání má stejnou značku jako kolmé", () => {
  const p = deriveSigns({ segments: [{ type: "parking", source: "parking_data", orient: "angled" }, { type: "parking", source: "parking_data", orient: "parallel" }] }, {});
  assert.deepEqual(files(p), [["IP11b"], ["IP11c"]]);
});

test("pruh BUS, cyklopruhy a odhadnuté stání", () => {
  const p = deriveSigns({ segments: [{ type: "bus" }, { type: "cycle_lane" }, { type: "advisory_cycle_lane" }, { type: "parking", source: "estimate" }, { type: "parking", source: "parking_data", use: "disabled" }] }, {});
  assert.deepEqual(p.segments.map((s) => keys(s.signs)), [["ip20a"], [], [], [], ["disabled"]]);
});

test("zákaz vjezdu s výjimkou dopravní obsluhy a rychlost po pruzích", () => {
  assert.deepEqual(keys(streetSigns({ highway: "residential", motor_vehicle: "destination" })), ["b11+access_only"]);
  const p = deriveSigns({ segments: [{ type: "lane" }, { type: "lane" }] }, { highway: "primary", "maxspeed:lanes": "50|70" });
  assert.deepEqual(p.segments.map((s) => keys(s.signs)), [["b20a:50"], ["b20a:70"]]);
});

test("zákaz zastavení u pravé obruby na krajním pruhu", () => {
  const p = deriveSigns({ segments: [{ type: "lane", dir: "backward" }, { type: "lane" }] }, { highway: "tertiary", "parking:right:restriction": "no_stopping" });
  assert.deepEqual(p.segments.map((s) => keys(s.signs)), [[], ["b28"]]);
});

test("stání na chodníku a napůl na chodníku: IP 11d až g", () => {
  const p = deriveSigns({ segments: [
    { type: "parking", source: "osm", position: "on_kerb" }, { type: "parking", source: "osm", position: "on_kerb", orient: "perpendicular" },
    { type: "parking", source: "osm", position: "half_on_kerb" }, { type: "parking", source: "osm", position: "half_on_kerb", orient: "angled" },
  ] }, {});
  assert.deepEqual(files(p), [["IP11e"], ["IP11d"], ["IP11g"], ["IP11f"]]);
});

test("pruh pro BUS a cyklisty: symbol autobusu a pod ním modré kolo", () => {
  const p = deriveSigns({ segments: [{ type: "bus_bike", dir: "forward" }] }, {});
  assert.deepEqual(keys(p.segments[0].signs), ["ip20a+cycles_allowed"]);
  assert.equal(plateFile(p.segments[0].signs[0], p.segments[0]), "C8a");
});

test("zákaz zastavení u pravé strany cesty, když se profil dívá proti směru cesty, je vlevo", () => {
  const p = deriveSigns({ segments: [{ type: "lane", dir: "backward" }, { type: "lane" }] }, { highway: "tertiary", "parking:right:restriction": "no_stopping" }, { alongWay: false });
  assert.deepEqual(p.segments.map((s) => keys(s.signs)), [["b28"], []]);
});

test("každá značka s tabulkou z dat jde v Návrhu vybrat jako vlastní položka a její soubory existují", async () => {
  const { SIGN_CHOICES, signChoice, signLabel, SIGNS, PLATES } = await import("../app/public/signs.js");
  const { existsSync } = await import("node:fs");
  // What the data make with a plate: zones and bans of the street, the parts' own signs.
  const made = [
    ...streetSigns({ highway: "pedestrian", bicycle: "yes" }), ...streetSigns({ highway: "residential", access: "destination" }),
    ...streetSigns({ highway: "residential", motor_vehicle: "destination" }),
    ...deriveSigns({ segments: [{ type: "bus_bike" }, { type: "parking", source: "parking_data", orient: "parallel" }, { type: "parking", source: "parking_data", orient: "perpendicular" },
      { type: "parking", source: "parking_data", orient: "angled" }, { type: "lane" }] }, { highway: "residential", oneway: "yes", "oneway:bicycle": "no" }).segments.flatMap((s) => s.signs || []),
  ].filter((x) => x.plate);
  assert.ok(made.length >= 8);
  for (const x of made) assert.ok(signChoice(x), `${x.k}+${x.plate} chybí v SIGN_CHOICES`);
  for (const [key, c] of Object.entries(SIGN_CHOICES)) {
    assert.equal(key, `${c.k}+${c.plate}`);
    assert.ok(SIGNS[c.k] && PLATES[c.plate], key);
    assert.equal(signLabel(c), c.label);
    for (const dir of ["forward", "backward"]) {
      for (const f of [signFile(c, { dir }), plateFile(c, { dir })].filter(Boolean)) assert.ok(existsSync(`app/public/signs-CZ/${f}.svg`), `${key}: ${f}.svg`);
    }
  }
  // Labelled as drawn: the manner of parking is IP 11b or IP 11c, not "IP 11a".
  assert.equal(signLabel({ k: "ip11a", plate: "perpendicular" }), "IP 11b Parkoviště (kolmé stání)");
  assert.equal(signLabel({ k: "ip11a" }), "IP 11a Parkoviště");
});

test("ulice ze dvou vozovek: každá má značky své cesty z OSM (Hradec, Hlavní: obytná zóna jen u jednopruhové vozovky)", () => {
  // Screen order from extent[1] = 12 down to extent[0] = 0: the living street (2.9 m) right of the main road.
  const living = { highway: "living_street", oneway: "yes" };
  const main = { highway: "residential", maxspeed: "30" };
  const p = deriveSigns({
    segments: [{ type: "sidewalk", width: 2 }, { type: "lane", width: 2.55, dir: "backward" }, { type: "lane", width: 2.55 },
      { type: "green", width: 2 }, { type: "lane", width: 2.9 }],
    extent: [0, 12],
    roads: [{ s: 0, e: 2.9, tags: living }, { s: 4.9, e: 10, tags: main }],
  }, living);
  const keys = (s) => (s.signs || []).map((x) => x.k);
  assert.deepEqual(keys(p.segments[1]), ["b20a"]);
  assert.deepEqual(keys(p.segments[2]), ["b20a"]);
  assert.deepEqual(keys(p.segments[4]), ["ip26a"]);
  assert.equal(p.roads, undefined);
});

test("ulice ze dvou vozovek: padesátka se kreslí, když druhá vozovka má jinou rychlost (Bára, Poncarova)", () => {
  const a = { highway: "secondary", oneway: "yes", maxspeed: "70" };
  const b = { highway: "secondary", oneway: "yes", maxspeed: "50" };
  const make = (tb) => deriveSigns({
    segments: [{ type: "lane", width: 4, dir: "backward" }, { type: "lane", width: 4, dir: "backward" }, { type: "green", width: 3 },
      { type: "lane", width: 4 }, { type: "lane", width: 4 }],
    extent: [0, 19],
    roads: [{ s: 0, e: 8, tags: tb }, { s: 11, e: 19, tags: a }],
  }, a);
  const speeds = (p) => p.segments.map((s) => (s.signs || []).find((x) => x.k === "b20a")?.v);
  assert.deepEqual(speeds(make(b)), [70, 70, undefined, 50, 50]);
  // Both roadways at the town's 50: no sign, as before.
  const both50 = deriveSigns({
    segments: [{ type: "lane", width: 4, dir: "backward" }, { type: "green", width: 3 }, { type: "lane", width: 4 }],
    extent: [0, 11],
    roads: [{ s: 0, e: 4, tags: b }, { s: 7, e: 11, tags: { ...a, maxspeed: "50" } }],
  }, a);
  assert.deepEqual(speeds(both50), [undefined, undefined, undefined]);
});

// The state SK (city.country): its own numbers and files (app/public/signs-SK/), the names stay.
test("značky státu SK: každá značka a tabulka má soubor, popisek se slovenským číslem", async () => {
  const { SIGN_CHOICES, signLabel, SIGNS } = await import("../app/public/signs.js");
  const { existsSync } = await import("node:fs");
  const all = [...Object.keys(SIGNS).map((k) => ({ k, ...(k === "b20a" ? { v: 50 } : {}) })), ...Object.values(SIGN_CHOICES)];
  for (const x of all) for (const dir of ["forward", "backward"])
    for (const f of [signFile(x, { dir }, "SK"), plateFile(x, { dir }, "SK")].filter(Boolean)) assert.ok(existsSync(`app/public/signs-SK/${f}.svg`), `${x.k}: ${f}.svg`);
  assert.equal(signLabel({ k: "b1" }, "SK"), "231 Zákaz vjezdu pro všechna vozidla");
  // The Slovak sign's own meaning (323 Bicyklová cesta, not the Czech cycling zone), in Slovak its official name.
  assert.equal(signLabel({ k: "cycle_zone" }, "SK"), "323 Cyklistická ulice");
  const SK = JSON.parse((await import("node:fs")).readFileSync("app/public/locales/sk.json", "utf8"));
  assert.equal(SK["country.sk.cycleStreet"], "Bicyklová cesta");
  assert.equal(SK["country.sk.noEntryAllVehicles"], "Zákaz vjazdu pre všetky vozidlá");
  assert.equal(signLabel({ k: "b20a", v: 30 }, "SK"), "253 Nejvyšší dovolená rychlost 30 km/h");
  assert.equal(signLabel({ k: "oneway", plate: "contraflow" }, "SK"), "321 + 514 / 230 + 507 Jednosměrný provoz, cyklisté v protisměru");
  assert.equal(signLabel({ k: "disabled" }, "SK"), "272 Parkoviště pro ZTP");
  assert.equal(signFile({ k: "oneway" }, { dir: "backward" }, "SK"), "230");
  assert.equal(plateFile({ k: "oneway", plate: "contraflow" }, { dir: "backward" }, "SK"), "507-bicycle");
  assert.equal(signFile({ k: "b20a", v: 25 }, {}, "SK"), "253");
  assert.equal(signLabel({ k: "b1" }), "B 1 Zákaz vjezdu všech vozidel", "CZ beze změny");
});

test("C 10a ukazuje chodce na jejich straně (dál od vozovky), IZ 10a podle značky, C 7a na pěší cestě se značkou v OSM", () => {
  const seg = (type, width = 3) => ({ type, width });
  const p = { segments: [seg("building"), seg("shared_path"), seg("lane"), seg("lane"), seg("sidewalk")] };
  deriveSigns(p, { highway: "residential", segregated: "yes" });
  const c10 = p.segments[1].signs.find((x) => x.k === "c10a");
  assert.equal(c10.walk, "left", "vozovka vpravo: chodci vlevo");
  assert.equal(signFile(c10, p.segments[1]), "C10a");
  assert.equal(signFile({ ...c10, walk: "right" }, p.segments[1]), "C10a-walk-right");
  assert.equal(signFile({ k: "c10a" }, {}), "C10a-walk-right", "bez dat jako vzor vyhlášky");
  assert.equal(signFile(c10, p.segments[1], "SK"), "223-51");
  assert.equal(signFile({ ...c10, walk: "right" }, p.segments[1], "SK"), "223-50");
  assert.deepEqual(streetSigns({ highway: "residential", traffic_sign: "CZ:IZ10a" }), [{ k: "shared_zone" }]);
  assert.equal(signFile({ k: "shared_zone" }, {}, "SK"), null, "SK sdílenou zónu nemá");
  // A footway: C 7a only where OSM has the sign (Bára after Fable); with cyclists the shared path.
  const f = () => ({ segments: [seg("green"), seg("sidewalk", 2.5), seg("green")] });
  const plain = f(); deriveSigns(plain, { highway: "footway" });
  assert.equal(plain.segments[1].signs, undefined);
  const signed = f(); deriveSigns(signed, { highway: "footway", traffic_sign: "CZ:C7a" });
  assert.deepEqual(signed.segments[1].signs, [{ k: "c7a" }]);
  const sk = f(); deriveSigns(sk, { highway: "footway", foot: "designated" });
  assert.deepEqual(sk.segments[1].signs, [{ k: "c7a" }]);
  const bikes = f(); deriveSigns(bikes, { highway: "footway", bicycle: "yes" });
  assert.deepEqual(bikes.segments[1].signs, [{ k: "c9a" }]);
});

test("pěší zóna bez pruhů (celá šířka chodník z pasportu): značka zóny pod nejširší pěší částí (Poštová)", () => {
  const p = { segments: [{ type: "sidewalk_bikes", width: 3.1 }, { type: "tree_row", width: 1.5 }, { type: "sidewalk_bikes", width: 11.5 }] };
  deriveSigns(p, { highway: "pedestrian", bicycle: "yes" });
  assert.deepEqual(p.segments[2].signs, [{ k: "ip27a", plate: "cyclists" }]);
  assert.equal(p.segments[0].signs, undefined);
});

test("značky státu AT: soubory v signs-AT/, jednosměrka se nekreslí (čelní značku nemá), rychlost, co Rakousko nemá, se nekreslí", async () => {
  const fs = await import("node:fs");
  const { SIGNS } = await import("../app/public/signs.js");
  for (const k of Object.keys(SIGNS)) {
    const f = signFile({ k, v: 50 }, {}, "AT");
    if (f) assert.ok(fs.existsSync(new URL(`../app/public/signs-AT/${f}.svg`, import.meta.url)), `${k} → ${f}`);
  }
  // Austria has no one-way sign facing the driver (Bára): none under the lane.
  assert.equal(signFile({ k: "oneway" }, { dir: "forward" }, "AT"), null);
  assert.equal(signFile({ k: "b20a", v: 30 }, {}, "AT"), "10a-30");
  assert.equal(signFile({ k: "disabled" }, {}, "AT"), null);
  assert.equal(plateFile({ k: "b1", plate: "access_only" }, {}, "AT"), null);
  assert.match(signLabel({ k: "ip27a" }, "AT"), /^§ 53 Z 9a /);
});

test("SK a AT: odvozené značky bez vlastní kresby státu se zahodí, v AT i značky s dodatkovou tabulkou", () => {
  const p = () => ({ segments: [{ type: "lane", width: 3, signs: [{ k: "oneway" }, { k: "b1", plate: "access_only" }] }, { type: "sidewalk", width: 2, signs: [{ k: "shared_zone" }] }] });
  const at = keepDrawable(p(), "AT");
  assert.equal(at.segments[0].signs, undefined);
  assert.deepEqual(at.segments[1].signs, [{ k: "shared_zone" }], "AT Begegnungszone má");
  const cz = keepDrawable(p(), "CZ");
  assert.equal(cz.segments[0].signs.length, 2);
  const sk = keepDrawable(p(), "SK");
  assert.equal(sk.segments[1].signs, undefined, "SK sdílenou zónu nemá");
});

test("Salcburk: z katastru značek jen zákaz zastavení a stání, číslo StVO z VZNR", async () => {
  const { salzburgSigns } = await import("../app/public/towns/austria.js");
  const f = (vznr, street) => ({ geometry: { type: "Point", coordinates: [13.04, 47.80] }, properties: { VZNR: vznr, STRASSE: `${street}   ` } });
  const out = salzburgSigns({ features: [f("52-13b_WM       ", "Mirabellplatz"), f("52-13a", "Linzer Gasse"), f("53-25", "Rainerstraße")] });
  assert.deepEqual(out.map((x) => [x.restriction, x.street]), [["no_stopping", "Mirabellplatz"], ["no_parking", "Linzer Gasse"]]);
});

test("značky státu DE: soubory v signs-DE/ i s tabulkami, jednosměrka jen Z 267 (Z 220 rovně neumí), rychlost, sdílená zóna se nekreslí", async () => {
  const fs = await import("node:fs");
  const { SIGNS, SIGN_CHOICES } = await import("../app/public/signs.js");
  const has = (f) => fs.existsSync(new URL(`../app/public/signs-DE/${f}.svg`, import.meta.url));
  for (const k of Object.keys(SIGNS)) for (const dir of ["forward", "backward"]) {
    const f = signFile({ k, v: 50 }, { dir }, "DE");
    if (f) assert.ok(has(f), `${k} → ${f}`);
  }
  for (const x of Object.values(SIGN_CHOICES)) for (const dir of ["forward", "backward"]) {
    const f = plateFile(x, { dir }, "DE");
    if (f) assert.ok(has(f), `${x.k}+${x.plate} → ${f}`);
  }
  assert.equal(signFile({ k: "oneway" }, { dir: "forward" }, "DE"), null, "Z 220 je jen šipka podél ulice (Bára 17. 11. 2026)");
  assert.equal(plateFile({ k: "oneway", plate: "contraflow" }, { dir: "forward" }, "DE"), null);
  assert.equal(signFile({ k: "oneway" }, { dir: "backward" }, "DE"), "267");
  assert.equal(plateFile({ k: "oneway", plate: "contraflow" }, { dir: "backward" }, "DE"), "1022-10");
  assert.equal(signFile({ k: "b20a", v: 30 }, {}, "DE"), "274-30");
  assert.equal(signFile({ k: "b20a", v: 25 }, {}, "DE"), "274");
  assert.equal(signFile({ k: "shared_zone" }, {}, "DE"), null);
  assert.equal(plateFile({ k: "b1", plate: "access_only" }, {}, "DE"), "1020-30");
  assert.match(signLabel({ k: "ip26a" }, "DE"), /^Z 325\.1 /);
  assert.match(signLabel({ k: "b1", plate: "access_only" }, "DE"), /^Z 250 \+ 1020-30 /);
  assert.ok(has("274"), "šablona rychlosti");
});

test("jednosměrka ne tam, kde je ulice rozdělená na dvě jednosměrné vozovky opačných směrů (Výškovická v Ostravě)", () => {
  const a = { highway: "tertiary", name: "Výškovická", oneway: "yes" }, b = { highway: "tertiary", name: "Výškovická", oneway: "yes" };
  // The other roadway has no lane in the profile (a shoulder), its traffic runs the other way along the cut.
  const twin = deriveSigns({ segments: [{ type: "lane", dir: "backward" }, { type: "tramway" }, { type: "shoulder" }], extent: [0, 10],
    roads: [{ s: 0, e: 4, tags: b, fwd: false }, { s: 6, e: 10, tags: a, fwd: true }] }, a);
  assert.deepEqual(twin.segments.map((s) => keys(s.signs)), [[], [], []]);
  // A one-way street alone, or two roadways of the same direction, keeps its sign.
  const alone = deriveSigns({ segments: [{ type: "lane", dir: "forward" }], extent: [0, 4], roads: [{ s: 0, e: 4, tags: a, fwd: true }] }, a);
  assert.deepEqual(keys(alone.segments[0].signs), ["oneway"]);
  const same = deriveSigns({ segments: [{ type: "lane", dir: "forward" }, { type: "shoulder" }], extent: [0, 10], roads: [{ s: 6, e: 10, tags: a, fwd: true }, { s: 0, e: 4, tags: b, fwd: true }] }, a);
  assert.deepEqual(keys(same.segments[0].signs), ["oneway"]);
});

// The cycle zone kinds named by the state (Bára 30. 11. 2026): every state has both names, the sign says the same as
// the Zone menu (a cycle street; in Czechia the zóna pro cyklisty).
test("cycle zone names: every state, the sign as the menu", async () => {
  const { countryOf, COUNTRIES } = await import("../app/public/countries/index.js");
  const { signLabel } = await import("../app/public/signs.js");
  for (const code of [...Object.keys(COUNTRIES), null]) {
    const n = countryOf(code).cycleNames();
    assert.ok(n.cycle && n.cycleCars, `${code}: ${JSON.stringify(n)}`);
    if (code !== "SK") assert.ok(signLabel({ k: "cycle_zone" }, code).includes(n.cycle), `${code}: ${signLabel({ k: "cycle_zone" }, code)}`);
  }
  assert.equal(signLabel({ k: "cycle_zone" }, "CZ"), "IZ 9a Zóna pro cyklisty");
});
