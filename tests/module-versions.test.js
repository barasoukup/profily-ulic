// The built site (tools/version_modules.mjs, as pages.yml runs it): every module is renamed by the hash of its content, every
// import of every module goes through the import map, every file the map names exists and no unhashed module is left (an old
// page gets a 404, never a newer file), the page's CSP has the hash of the map's inline script, the build's id is in the
// page and in version.json.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { versionSite, moduleFiles } from "../tools/version_modules.mjs";

const SRC = new URL("../app/public/", import.meta.url).pathname;
const STATIC_RE = /^\s*(?:import|export)\s[^;'"]*?from\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm;
const DYNAMIC_RE = /\bimport\(\s*["']([^"']+)["']\s*\)/g;
// Only local (git-ignored) files may be missing from the site.
const LOCAL_ONLY = new Set(["config.local.js"]);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profily-site-"));
fs.cpSync(SRC, tmp, { recursive: true, filter: (f) => !f.endsWith("config.local.js") && !/\/(zz|evaluation)-[^/]*$/.test(f) });
const before = moduleFiles(tmp);
const { build } = versionSite(tmp);
const html = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
const inline = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
const map = JSON.parse(inline[1]).imports;
const hashOf = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);

test("sestavený web: každý modul je přejmenovaný podle hashe obsahu, mapa na něj ukazuje a jméno bez hashe nezůstane", () => {
  assert.deepEqual(Object.keys(map), before.map((f) => `./${f}`));
  for (const [key, value] of Object.entries(map)) {
    const m = value.match(/^\.\/(.+)\.([0-9a-f]{10})(\.m?js)$/);
    assert.ok(m, `${key} -> ${value}`);
    assert.equal(`./${m[1]}${m[3]}`, key);
    assert.equal(hashOf(path.join(tmp, value.slice(2))), m[2], `${value}: the hash is of its content`);
    assert.ok(!fs.existsSync(path.join(tmp, key.slice(2))), `${key} left without a hash`);
  }
});

test("sestavený web: každý statický i dynamický import jde přes mapu", () => {
  const unmapped = [];
  for (const [key, value] of Object.entries(map)) {
    const rel = key.slice(2);
    const src = fs.readFileSync(path.join(tmp, value.slice(2)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const specs = [...[...src.matchAll(STATIC_RE)].map((m) => m[1] || m[2]), ...[...src.matchAll(DYNAMIC_RE)].map((m) => m[1])];
    for (const spec of specs.filter((s) => s.startsWith("."))) {
      const to = "./" + path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
      if (!map[to] && !LOCAL_ONLY.has(path.posix.basename(spec))) unmapped.push(`${rel} imports ${spec}`);
    }
  }
  assert.deepEqual(unmapped, []);
});

test("sestavený web: vstupní modul stránky má hash a CSP má hash import mapy, ne unsafe-inline", () => {
  const entries = [...html.matchAll(/<script\s+type="module"\s+src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(entries.length);
  for (const src of entries) assert.ok(Object.values(map).includes(`./${src}`), src);
  const hash = "sha256-" + crypto.createHash("sha256").update(inline[1]).digest("base64");
  const scriptSrc = html.match(/script-src ([^;"]*)/)[1];
  assert.ok(scriptSrc.includes(`'${hash}'`));
  assert.ok(!scriptSrc.includes("unsafe-inline"));
});

test("sestavený web: id sestavení je ve stránce před errors.js a ve version.json", () => {
  assert.match(build, /^[0-9a-f]{12}$/);
  assert.ok(html.indexOf(`<meta name="profily-build" content="${build}">`) >= 0);
  assert.ok(html.indexOf("profily-build") < html.indexOf('src="errors.js"'));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, "version.json"), "utf8")), { build });
});

after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test("zdroje zůstávají beze změny (verze jen ve výstupu)", () => {
  assert.ok(!/importmap|profily-build/.test(fs.readFileSync(path.join(SRC, "index.html"), "utf8")));
});
