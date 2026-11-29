// The tests of the app in a language other than Czech (i18n-en.test.js, i18n-de.test.js): the same five checks with the
// words of the language. The modules read the language once, when they load, so the test file sets
// globalThis.PROFILY_LANG before it calls this (and runs alone in its process).
import { test } from "node:test";
import assert from "node:assert/strict";

const CZECH = /[ěščřžůňťďáíéýú]/i;

// L: { labels: { chodnik, cyklopruh, odhad, walking }, rule, brno: { dataName, outage }, czechia: { data, art }, signs: [[sign, text]] }
export function languageSuite(L) {
  test("popisky částí, zdrojů a podílů", async () => {
    const { TYPES, SOURCES } = await import("../../app/public/types.js");
    const { shares } = await import("../../app/public/shares.js");
    assert.equal(TYPES.sidewalk.label, L.labels.sidewalk);
    assert.equal(TYPES.cycle_lane.label, L.labels.cycle_lane);
    assert.equal(SOURCES.estimate.label, L.labels.estimate);
    for (const [k, v] of Object.entries(TYPES)) assert.doesNotMatch(v.label, CZECH, k);
    assert.deepEqual(shares({ segments: [{ type: "sidewalk", width: 3 }] }).map((g) => g.label)[0], L.labels.walking);
  });

  test("normy: česká pravidla v jazyce, s jeho desetinným znaménkem", async () => {
    const { checkRules } = await import("../../app/public/rules.js");
    const { setCity } = await import("../../app/public/city.js");
    setCity("prague");
    const out = checkRules({ segments: [{ type: "sidewalk", width: 1.4 }, { type: "lane", width: 3 }] });
    assert.equal(out[0].text, L.rule);
  });

  test("výpadky zdrojů a texty měst", async () => {
    const { setCity, city } = await import("../../app/public/city.js");
    const { outage } = await import("../../app/public/sources.js");
    setCity("brno");
    assert.equal(city.dataName, L.brno.dataName);
    const no = { status: "rejected", reason: new Error("503") }, ok = { status: "fulfilled", value: { features: [] } };
    assert.equal(outage({ surfaces: no, lines: ok, parking: ok }).text, L.brno.outage);
    if (L.prague) { setCity("prague"); assert.match(outage({ surfaces: no, lines: ok, parking: ok }).text, L.prague.outage); }
    // A town with only its own vehicles takes the national texts.
    setCity("olomouc");
    assert.equal(city.server, "ČÚZK");
  });

  test("kredity exportu", async () => {
    const { setCity, creditLines } = await import("../../app/public/city.js");
    const [data, art] = creditLines(setCity("czechia"), { region: "Pardubický kraj", ortho: true });
    assert.equal(data, L.czechia.data);
    assert.match(art, L.czechia.art);
    for (const [city, rx] of Object.entries(L.credits || {})) assert.match(creditLines(setCity(city))[0], rx, city);
  });

  test("značky: popis v jazyce, česká čísla", async () => {
    const { setCity, city } = await import("../../app/public/city.js");
    const { signLabel } = await import("../../app/public/signs.js");
    setCity("prague");
    for (const [sign, text] of L.signs) assert.equal(signLabel(sign, city.country), text);
  });
}
