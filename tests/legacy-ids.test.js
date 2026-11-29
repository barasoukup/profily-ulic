// The English ids of the data (Bára 28. 11. 2026, docs/english-ids.md): every Czech id of before has its new name, the new
// and the old form load the same (a saved file, a link with a design, the browser's storage, the switches of the address),
// and no code writes an old id any more.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { LEGACY, newId, profileNow, savedNow, paramsNow } from "../app/public/legacy-ids.js";
import { TYPES, SOURCES, ITEMS, TRAM_BEDS, HDV_UNDER, SURFACES, PARKING_USE } from "../app/public/types.js";
import { SIGNS, PLATES } from "../app/public/signs.js";
import { BUILDING_STYLES } from "../app/public/profile.js";
import { ORIENT_LABEL } from "../app/public/draw/parts.js";
import { cleanProfile, cleanCut } from "../app/public/validate.js";
import { packProfile, unpackProfile, designParams, parseCutHash, isCutHash } from "../app/public/share.js";
import { CITY_IDS, cityById } from "../app/public/city.js";
import { FLAGS, flagsOf, offOf, flag } from "../app/public/flags.js";
import { ROOT, PUB, walkScripts } from "./helpers/files.js";
import { withLocation, fakeStorage } from "./helpers/browser.js";

const FIX = path.join(ROOT, "tests/fixtures/legacy");
const json = (f) => JSON.parse(fs.readFileSync(path.join(FIX, f), "utf8"));
// The ids the code knew on 28. 11. 2026 (d06bb84f), by table.
const OLD = json("old-ids.json");

test("každé staré id má nový název, který dnešní kód zná", () => {
  const known = {
    type: TYPES, source: SOURCES, item: ITEMS, bed: TRAM_BEDS, under: HDV_UNDER, permeable: SURFACES, use: PARKING_USE,
    orient: ORIENT_LABEL, sign: SIGNS, plate: PLATES, style: BUILDING_STYLES,
  };
  for (const [table, ids] of Object.entries(known)) {
    for (const old of OLD[table]) assert.ok(Object.hasOwn(ids, newId(table, old)), `${table} ${old} → ${newId(table, old)}`);
  }
  // The roadClass words go to the rules (validate.js keeps only these).
  for (const old of OLD.roadClass) assert.match(newId("roadClass", old), /^(motorway|local[1-4]|road[1-3])$/, old);
  // An edge's kind: validate.js turns an unknown one into "open".
  for (const old of OLD.edge) {
    const p = cleanProfile({ segments: [{ type: "lane", width: 3 }], edges: { left: old } });
    assert.equal(p.edges.left, newId("edge", old), old);
    assert.notEqual(p.edges.left, old === "volno" ? "volno" : old, old);
  }
  for (const old of OLD.city) assert.ok(cityById(newId("city", old)), `město ${old}`);
  const flags = new Set(FLAGS.map((f) => f.id)), fixes = new Set(FLAGS.filter((f) => f.how.startsWith("?off=")).map((f) => f.id));
  for (const old of OLD.flag) assert.ok(flags.has(newId("param", newId("off", old))), `vypínač ${old}`);
  for (const old of OLD.fix) assert.ok(fixes.has(newId("off", old)), `?off=${old}`);
});

test("nový název není starým id téže tabulky, dnešní kód starý název nezná (soubor načtený dvakrát vyjde stejně)", () => {
  for (const [table, map] of Object.entries(LEGACY)) {
    if (table === "value") continue;
    for (const now of Object.values(map)) assert.ok(!Object.hasOwn(map, now), `${table}: ${now}`);
  }
  for (const old of Object.keys(LEGACY.type)) assert.ok(!(old in TYPES), `typ ${old}`);
  for (const old of Object.keys(LEGACY.city)) assert.ok(!CITY_IDS.includes(old), `město ${old}`);
  for (const old of [...Object.keys(LEGACY.param), ...Object.keys(LEGACY.off)]) assert.ok(!FLAGS.some((f) => f.id === old), `vypínač ${old}`);
  const once = savedNow(json("sample-315-old.json")), twice = savedNow(structuredClone(once));
  assert.deepEqual(twice, once);
});

// What app/files.js restore does with a file (savedNow, then validate.js), without the page.
const loaded = (data) => {
  savedNow(data);
  cleanProfile(data.existing, "Stav");
  cleanProfile(data.proposal, "Návrh");
  return { cut: cleanCut(data.cut), existing: data.existing, proposal: data.proposal, proposalEdited: !!data.proposalEdited };
};
for (const name of ["sample-315", "sample-320", "sample-200"]) {
  test(`starý uložený soubor (${name}, verze 1 starým kódem) dá stejný řez, Stav i Návrh jako nový`, () => {
    const old = json(`${name}-old.json`), now = json(`${name}-new.json`);
    assert.ok("stav" in old && "navrh" in old && old.version === 1);
    assert.deepEqual(loaded(old), loaded(now));
  });
}

test("starý odkaz s návrhem (#rez=…&navrh=…&stav=…) dá stejný profil jako nový", async () => {
  const old = json("sample-320-old.json"), now = json("sample-320-new.json");
  const hash = `#rez=50.1,14.4,10,22.0,22.0,123&navrh=${await packProfile(old.navrh)}&stav=${await packProfile(old.stav)}`;
  assert.ok(isCutHash(hash) && isCutHash("#cut=50.1,14.4,10"));
  assert.deepEqual(parseCutHash(hash), parseCutHash("#cut=50.1,14.4,10,22.0,22.0,123"));
  const design = designParams(hash);
  const fresh = designParams(`#cut=50.1,14.4,10,22.0,22.0,123&proposal=${await packProfile(now.proposal)}&existing=${await packProfile(now.existing)}`);
  for (const k of ["proposal", "existing"]) {
    assert.deepEqual(cleanProfile(await unpackProfile(design[k]), k), cleanProfile(await unpackProfile(fresh[k]), k), k);
  }
});

test("starý obsah prohlížeče: klíče se přestěhují, poslední řez a jeho vypínače dostanou nová jména", async () => {
  const { savedCut, storedItem } = await import("../app/public/app/storage.js");
  const old = json("sample-200-old.json");
  const store = fakeStorage({ "profily-rezim": "navrh", "profily-site": "1" });
  assert.equal(newId("mode", storedItem(store, "profily-mode")), "proposal");
  assert.equal(store.getItem("profily-rezim"), null, "starý klíč je pryč");
  assert.equal(storedItem(store, "profily-networks"), "1");
  assert.equal(storedItem(store, "profily-help"), null);
  const text = JSON.stringify({ cut: old.cut, stav: old.stav, navrh: old.navrh, navrhEdited: true, opts: "off=srafy,ulicky&pasport=0" });
  const back = savedCut(text);
  assert.equal(back.opts, "off=hatching,alleys&passport=0");
  assert.deepEqual(loaded(back), loaded({ ...json("sample-200-new.json") }));
});

test("staré vypínače v adrese (?mesto=, ?off=srafy, ?osm=balik, ?stit=cely, ?pasport=0) fungují jako nové", () => withLocation(null, () => {
  globalThis.location = { search: "?mesto=praha&off=srafy,ulicky,zones&osm=balik&stit=cely&pasport=0&orto=0&site=1", href: "https://x.test/" };
  try {
    assert.equal(flag("city"), "prague");
    assert.ok(offOf(null)("hatching") && offOf(null)("alleys") && offOf(null)("zones"));
    assert.equal(flag("osm"), "pack");
    assert.equal(flag("gable"), "full");
    assert.equal(flag("passport"), "0");
    assert.equal(flag("ortho"), "0");
    assert.equal(flag("networks"), "1");
    assert.equal(flag("mesto"), null, "staré jméno se v kódu nečte");
  } finally { delete globalThis.location; }
  // A script's switches (globalThis[scope], evaluation/) too.
  globalThis.PROFILY_LEGACY = { pasport: "0", off: "srafy" };
  try {
    assert.equal(flagsOf("PROFILY_LEGACY")("passport"), "0");
    assert.ok(offOf("PROFILY_LEGACY")("hatching"));
  } finally { delete globalThis.PROFILY_LEGACY; }
  assert.deepEqual(paramsNow([["mesto", "cesko"], ["off", "mostdeska"], ["wien", "0"]]), [["city", "czechia"], ["off", "bridgedeck"], ["wien", "0"]]);
}));

test("převod profilu nesahá na to, co už je nové, ani na neznámé", () => {
  const p = { segments: [{ type: "lane", width: 3, source: "osm", items: [{ kind: "tree" }], signs: [{ k: "b1" }] }, { type: "xyz", width: 1 }], edges: { left: "building", rightStyle: "brownstone" } };
  assert.deepEqual(profileNow(structuredClone(p)), p);
});

// ---------- The guard: no code writes an old id ----------
// The old ids of the data (a word that is also a new id somewhere stays out: none is today).
const OLD_IDS = new Set(["type", "source", "item", "bed", "under", "permeable", "orient", "use", "roadClass", "sign", "plate", "edge", "style", "city", "mode",
  "file", "link", "off", "logKind", "logDetail", "logReport", "logTopic", "logEdit", "storage"].flatMap((t) => Object.keys(LEGACY[t])));
// (The names of the switches are checked by FLAGS above: none of its ids is an old one. The API by its paths below.)
// Where an old word is no id of ours: the names of the services' data and the Czech texts (file → words, why).
const ALLOWED = {
  "app/public/dmvs.js": ["budova", "cyklostezka", "zahrada"], // the names of the JVF types of the decree, matched by text
  "app/public/dtmwfs.js": ["zed"], // a layer of the regions' WFS (ms:zps_pl_zed)
  "app/public/towns/karvina.js": ["cyklostezka"], // the kinds of the town's passport (T-MAPY PaKom)
  "app/public/towns/passports.js": ["cyklostezka"], // the same, of the other towns
  "app/public/towns/jihlava.js": ["stav", "pristresek", "lavicka"], // the fields of the town's services
  "app/public/search/rank.js": ["praha"], // a name of a municipality as RÚIAN writes it
  "app/public/i18n.js": ["ortofoto"], // a Czech word of the credits (legacy-cs-keys)
  "app/public/search/ruian.js": ["ulice"], // a field of RÚIAN's search layer
  "app/public/ortho/kerbs.js": ["mapa"], "app/public/ortho/polys-sides.js": ["mapa"], // why a kerb was taken (inside a cut, never kept)
};
test("kód nikde nezapisuje staré id (soubory, odkaz, adresa, úložiště, log, API)", () => {
  const files = [...walkScripts(PUB).filter((f) => !f.endsWith("/legacy-ids.js") && !f.includes("/locales/")), path.join(ROOT, "app/server.mjs"), ...walkScripts(path.join(ROOT, "logging"))];
  const bad = [];
  const QUOTED = /(["'`])([a-z][a-z0-9_-]*)\1|[{,]\s*([a-z][a-z0-9_]*)\s*:(?!:)/g;
  for (const f of files) {
    const rel = path.relative(ROOT, f), allowed = new Set(ALLOWED[rel] || []);
    const text = fs.readFileSync(f, "utf8").replace(/^\s*\/\/.*$/gm, "");
    for (const m of text.matchAll(QUOTED)) {
      const w = m[2] ?? m[3];
      if (OLD_IDS.has(w) && !allowed.has(w)) bad.push(`${rel}: ${w}`);
    }
    for (const m of text.matchAll(/\/api\/([a-z]+)/g)) {
      if (Object.hasOwn(LEGACY.api, m[1]) && !rel.endsWith("server.mjs")) bad.push(`${rel}: /api/${m[1]}`);
    }
  }
  assert.deepEqual([...new Set(bad)], [], "staré id v kódu: použij nové (legacy-ids.js), nebo ho přidej do ALLOWED s důvodem");
});
