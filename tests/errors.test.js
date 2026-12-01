// errors.js (a plain script before the modules): a module that does not load is "the app was updated" only when version.json
// names another build than the page's; the same build, no answer or no id of the build (the local server) is a failed load
// (review 29. 11. 2026: a network failure was told as an update). Every language has every message.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const SRC = fs.readFileSync(new URL("../app/public/errors.js", import.meta.url), "utf8");

// A page with errors.js loaded: build = the page's id (meta profily-build), answer = what version.json gives (an Error: no answer).
function page({ build, answer, session = null }) {
  const status = { textContent: "", className: "", children: [], appendChild(c) { this.children.push(c); } };
  const handlers = {};
  const asked = [], timers = [];
  let reloads = 0;
  const ctx = {
    location: { search: "?lang=cs", origin: "https://example.org", reload() { reloads++; } },
    ...(session && { sessionStorage: session }),
    localStorage: { getItem: () => null },
    navigator: { languages: ["cs"] },
    HTMLScriptElement: { prototype: { noModule: false } },
    document: {
      readyState: "complete",
      getElementById: (id) => (id === "status" ? status : null),
      querySelector: (q) => (build && /profily-build/.test(q) ? { getAttribute: () => build } : null),
      createElement: () => ({ style: {} }),
      addEventListener() {},
    },
    addEventListener: (name, f) => { handlers[name] = f; },
    setTimeout: (f, ms) => { timers.push({ f, ms }); },
    fetch: async (url, opts) => {
      asked.push({ url, opts });
      if (answer instanceof Error) throw answer;
      return { ok: true, json: async () => answer };
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(SRC, ctx);
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { ctx, status, handlers, asked, settle, timers, reloads: () => reloads };
}
const T = (lang) => vm.runInNewContext(`${SRC.split("(function () {")[0]}; PROFILY_ERROR_TEXTS`, {})[lang];
const failedImport = new TypeError("Failed to fetch dynamically imported module: https://example.org/profily/america.abc.js");

test("chyba modulu po novém nasazení (jiné id ve version.json) řekne, že se aplikace aktualizovala", async () => {
  const p = page({ build: "aaaaaaaaaaaa", answer: { build: "bbbbbbbbbbbb" } });
  p.ctx.profilyReady = true;
  assert.equal(p.ctx.profilyModuleFailed(failedImport), true);
  await p.settle();
  assert.equal(p.status.textContent, T("cs").stale);
  assert.match(p.asked[0].url, /^version\.json\?t=\d+$/);
  assert.equal(p.asked[0].opts.cache, "no-store");
});

test("chyba modulu při stejném sestavení, bez odpovědi nebo bez id stránky je chyba načtení, ne aktualizace", async () => {
  for (const setup of [{ build: "aaaaaaaaaaaa", answer: { build: "aaaaaaaaaaaa" } }, { build: "aaaaaaaaaaaa", answer: new TypeError("offline") },
    { build: null, answer: { build: "bbbbbbbbbbbb" } }]) {
    const p = page(setup);
    p.ctx.profilyReady = true;
    p.ctx.profilyModuleFailed(failedImport);
    await p.settle();
    assert.equal(p.status.textContent, T("cs").load, JSON.stringify(setup));
  }
});

test("modul stránky, který se nenačetl (událost error skriptu), jde stejnou cestou", async () => {
  const p = page({ build: "aaaaaaaaaaaa", answer: { build: "bbbbbbbbbbbb" } });
  p.handlers.error({ target: { tagName: "SCRIPT", type: "module", src: "https://example.org/profily/app.abc.js" } });
  await p.settle();
  assert.equal(p.status.textContent, T("cs").stale);
});

test("jiná chyba než nenačtený modul se za aktualizaci nevydává", () => {
  const p = page({ build: "aaaaaaaaaaaa", answer: { build: "bbbbbbbbbbbb" } });
  assert.equal(p.ctx.profilyModuleFailed(new Error("IPR 503")), false);
  assert.equal(p.asked.length, 0);
});

test("errors.js má každou hlášku v každém jazyce", () => {
  const all = vm.runInNewContext(`${SRC.split("(function () {")[0]}; PROFILY_ERROR_TEXTS`, {});
  const keys = Object.keys(all.cs).sort();
  for (const [lang, texts] of Object.entries(all)) assert.deepEqual(Object.keys(texts).sort(), keys, lang);
  assert.ok(keys.includes("load") && keys.includes("stale"));
});

// A tab's sessionStorage, shared by the loads of one test.
const tabStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
test("modul, který se nenačetl před spuštěním (503 Pages po nasazení), načte stránku jednou znovu; podruhé do minuty hláška s tlačítkem", async () => {
  const tab = tabStorage();
  const script = { target: { tagName: "SCRIPT", type: "module", src: "https://example.org/profily/app/cutcontrols.abc.js" } };
  const first = page({ build: "aaaaaaaaaaaa", answer: { build: "aaaaaaaaaaaa" }, session: tab });
  first.handlers.error(script);
  await first.settle();
  assert.equal(first.status.textContent, "", "nic neříká, načte se znovu");
  assert.equal(first.asked.length, 0);
  const again = first.timers.find((t) => t.ms === 1500);
  assert.ok(again, "znovu po krátké pauze");
  again.f();
  assert.equal(first.reloads(), 1);
  // The reloaded page fails again within the minute: the message with the button.
  const second = page({ build: "aaaaaaaaaaaa", answer: { build: "aaaaaaaaaaaa" }, session: tab });
  second.handlers.error(script);
  await second.settle();
  assert.equal(second.status.textContent, T("cs").start);
  assert.equal(second.status.children.length, 1, "tlačítko Načíst znovu");
  assert.equal(second.reloads(), 0);
});

test("pojistka po 8 s nesmaže tlačítko a po spuštění aplikace se znovu nenačítá", async () => {
  const p = page({ build: "aaaaaaaaaaaa", answer: { build: "aaaaaaaaaaaa" }, session: tabStorage() });
  p.handlers.load();
  const late = p.timers.find((t) => t.ms === 8000);
  late.f();
  assert.equal(p.status.textContent, T("cs").start);
  assert.equal(p.status.children.length, 1, "s tlačítkem");
  const ready = page({ build: "aaaaaaaaaaaa", answer: { build: "aaaaaaaaaaaa" }, session: tabStorage() });
  ready.ctx.profilyReady = true;
  ready.ctx.profilyModuleFailed(failedImport);
  await ready.settle();
  assert.equal(ready.reloads(), 0);
  assert.equal(ready.status.textContent, T("cs").load);
});
