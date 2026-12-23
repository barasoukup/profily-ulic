import { test } from "node:test";
import assert from "node:assert/strict";
import { packProfile, unpackProfile, designParams, cutHash, parseCutHash, sameCut } from "../app/public/share.js";

test("návrh projde odkazem beze změny (bez údajů o budovách)", async () => {
  const p = {
    segments: [{ type: "sidewalk", width: 3.75, source: "dtm" }, { type: "cycle_lane", width: 1.5, dir: "forward", source: "user" }, { type: "lane", width: 3, turn: "left|through" }],
    edges: { left: "building", right: "green", leftStyle: "functionalist", leftInfo: { levels: 5 } },
  };
  const text = await packProfile(p);
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  const back = await unpackProfile(text);
  assert.deepEqual(back.segments, p.segments);
  assert.deepEqual(back.edges, { left: "building", right: "green", leftStyle: "functionalist" });
});

test("parametry návrhu z adresy", () => {
  assert.deepEqual(designParams("#rez=50.1,14.4,10,22.0,22.0&navrh=abc&stav=def"), { proposal: "abc", existing: "def" });
  assert.deepEqual(designParams("#rez=50.1,14.4,10,22.0,22.0"), { proposal: null, existing: null });
});

test("barva cyklopruhu z OSM projde odkazem a kontrolou, jiná než hex se zahodí", async () => {
  const { cleanProfile } = await import("../app/public/validate.js");
  const p = { segments: [{ type: "cycle_lane", width: 1.5, dir: "forward", color: "#c0503f", source: "osm" }], edges: {} };
  const back = await unpackProfile(await packProfile(p));
  assert.equal(back.segments[0].color, "#c0503f");
  assert.equal(cleanProfile(back).segments[0].color, "#c0503f");
  assert.equal(cleanProfile({ segments: [{ type: "cycle_lane", width: 1.5, color: "url(#x)" }] }).segments[0].color, undefined);
});

test("okraj upravený ručně: podlaží jdou do odkazu, nahradí data a vadná se zahodí", async () => {
  const { packProfile, unpackProfile } = await import("../app/public/share.js");
  const { edgeInfo } = await import("../app/public/profile.js");
  const { cleanProfile } = await import("../app/public/validate.js");
  // Bára 12. 11. 2026: a "panel house" that is a two-storey town house.
  const p = { segments: [{ type: "sidewalk", width: 3 }], edges: { left: "building", leftStyle: "town_house", leftLevels: 2, leftInfo: { levels: 8, height: 25, cornice: 7, roof: 1 } } };
  const back = await unpackProfile(await packProfile(p));
  assert.equal(back.edges.leftLevels, 2);
  assert.deepEqual(edgeInfo(p.edges, "left"), { levels: 2, cornice: undefined, roof: undefined, height: undefined });
  assert.equal(edgeInfo(p.edges, "right"), undefined);
  for (const bad of [0, 2.5, 99, "3"]) assert.equal(cleanProfile({ ...p, edges: { left: "building", leftLevels: bad } }, "x").edges.leftLevels, undefined, String(bad));
});

test("odkaz dá přesně řez kliknutí (poloha a azimut bez zaokrouhlení)", () => {
  // Korunní, Prague (Fable 1. 12. 2026): the link of 6 decimals and 0.1° gave another Stav than the click.
  const cut = { lat: 50.075369141936875, lon: 14.446900011853819, bearing: 89.4886054620877, wayId: 31556976 };
  const back = parseCutHash(cutHash(cut, { left: 22, right: 35 }));
  assert.deepEqual(back, { lat: cut.lat, lon: cut.lon, bearing: cut.bearing, reach: { left: 22, right: 35 }, way: 31556976 });
  assert.ok(sameCut(back, cut));
  // The link of before (6 decimals, 0.1°) still opens at its own position and is the same cut for a reload.
  assert.deepEqual(parseCutHash("#cut=50.075369,14.446900,89.5,22.0,22.0,31556976"), { lat: 50.075369, lon: 14.4469, bearing: 89.5, reach: { left: 22, right: 22 }, way: 31556976 });
  assert.ok(sameCut(parseCutHash("#cut=50.075369,14.446900,89.5,22.0,22.0,31556976"), cut));
});

test("odkaz na řez nese cestu OSM, starý odkaz se čte jako dřív", () => {
  const cut = { lat: 50.1, lon: -8.4, bearing: -98.6, wayId: 4441474 }, hash = cutHash(cut, { left: 22, right: 21.53 });
  assert.equal(hash, "#cut=50.1,-8.4,-98.6,22.0,21.5,4441474");
  assert.deepEqual(parseCutHash(hash), { lat: 50.1, lon: -8.4, bearing: -98.6, reach: { left: 22, right: 21.5 }, way: 4441474 });
  // With a design after it, and inside the copied position.
  assert.equal(parseCutHash(`50.1, -8.4 · azimut 171° (Ulice) https://x.example/${hash}&navrh=abc`).way, 4441474);
  assert.deepEqual(designParams(`${hash}&proposal=abc&existing=def`), { proposal: "abc", existing: "def" });
  // A link of before 29. 11. 2026: #rez= with &navrh= and &stav=.
  assert.deepEqual(designParams("#rez=50.1,14.4,10,22.0,22.0,4441474&navrh=abc&stav=def"), { proposal: "abc", existing: "def" });
  assert.deepEqual(parseCutHash("#rez=50.100000,-8.400000,-98.6,22.0,21.5,4441474"), parseCutHash(hash));
  // Without a usable way the link is the old one.
  for (const wayId of [undefined, null, -5, "x"]) assert.equal(cutHash({ ...cut, wayId }, { left: 22, right: 22 }), "#cut=50.1,-8.4,-98.6,22.0,22.0");
  assert.deepEqual(parseCutHash("#rez=50.1,14.4,10,22.0,22.0&navrh=abc"), { lat: 50.1, lon: 14.4, bearing: 10, reach: { left: 22, right: 22 }, way: null });
  assert.deepEqual(parseCutHash("#rez=50.1,14.4,10"), { lat: 50.1, lon: 14.4, bearing: 10, reach: null, way: null });
  assert.equal(parseCutHash("50.1, 14.4"), null);
  // The reader of 25.–28. 11. 2026 (#rez= with the way) takes the six numbers of the new link too.
  assert.deepEqual([...hash.replace("#cut=", "#rez=").match(/#rez=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+),([\d.]+))?/)].slice(1), ["50.1", "-8.4", "-98.6", "22.0", "21.5"]);
  assert.ok(sameCut(parseCutHash("#rez=50.1,-8.4,-99,22.0,22.0"), cut), "starý odkaz: uložená práce zůstane");
  assert.ok(sameCut(parseCutHash(hash), cut));
  assert.ok(!sameCut(parseCutHash(hash), { ...cut, wayId: 5 }), "jiná vozovka je jiný řez");
  // The bearing as the cut has it, no exponent and no "-0"; a link of 0.1° (25.–30. 11. 2026) is the same cut by its tenth.
  const at = (bearing) => cutHash({ ...cut, bearing }, { left: 22, right: 22 }).split(",")[2];
  assert.deepEqual([-99, 12.04, -0.02, 359.96, 0, -0, 1e-9].map(at), ["-99", "12.04", "-0.02", "359.96", "0", "0", "0"]);
  assert.ok(!sameCut(parseCutHash("#rez=50.1,-8.4,-98.2,22.0,22.0"), cut));
  assert.ok(sameCut(parseCutHash("#rez=50.1,-8.4,0,22.0,22.0"), { ...cut, bearing: -0.4 }));
  for (const b of [-179.96, -98.55, 0.05, 33.333, 179.95]) assert.ok(sameCut(parseCutHash(cutHash({ ...cut, bearing: b }, { left: 22, right: 22 })), { ...cut, bearing: b }), String(b));
});

test("slova autora jdou s návrhem v odkazu jako prostý text a jen do dané délky", async () => {
  const { cleanProfile } = await import("../app/public/validate.js");
  const p = { segments: [{ type: "sidewalk", width: 3 }], edges: {}, note: { title: "Víc stínu", why: "V létě\u0000 je tu horko. " + "x".repeat(400), jiné: 1 } };
  const back = cleanProfile(await unpackProfile(await packProfile(p)));
  assert.equal(back.note.title, "Víc stínu");
  assert.match(back.note.why, /^V létě je tu horko/);
  assert.equal(back.note.why.length, 300);
  assert.deepEqual(Object.keys(back.note), ["title", "why"]);
  for (const note of [{}, "text", { title: 5 }, null]) assert.ok(!("note" in cleanProfile(await unpackProfile(await packProfile({ ...p, note })))));
});

test("slova autora: znaky se neseknou, neviditelný název není název, emoji a perština zůstanou", async () => {
  const { cleanProfile } = await import("../app/public/validate.js");
  const title = (text) => cleanProfile({ segments: [{ type: "sidewalk", width: 3 }], edges: {}, note: { title: text } }).note?.title;
  assert.ok(title("x".repeat(79) + "🌳🌳").endsWith("x🌳"));
  assert.equal(title("\u3164\u2800\u200d"), undefined);
  assert.equal(title("👨\u200d👩 می\u200cخواهم"), "👨\u200d👩 می\u200cخواهم");
  assert.equal(title("Z" + "\u0301".repeat(60)).length, 5);
  assert.equal(title("a\u202eb\ud83d"), "a b");
});
