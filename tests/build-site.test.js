// tools/build_site.mjs (what pages.yml runs to assemble the site): the layout of the built site, the secrets only where they
// belong, the inputs the deploy builds from the network only when they are there, the output folder deleted only when it is
// an earlier build.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { buildSite } from "../tools/build_site.mjs";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profily-build-site-"));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const from = path.join(tmp, "in");
fs.mkdirSync(path.join(from, "site-brno/data/parking"), { recursive: true });
fs.mkdirSync(path.join(from, "site-osm"), { recursive: true });
fs.writeFileSync(path.join(from, "site-zps.json"), '{"zps":1}');
fs.writeFileSync(path.join(from, "site-brno/data/parking/a.json"), "{}");
fs.writeFileSync(path.join(from, "site-osm/index.json"), "{}");
fs.writeFileSync(path.join(from, "site-osm/cz.posm"), "x");
// A copy of the app's sources with a local key file and an agent's working file in it (ignored by git, never on the web).
const appDir = path.join(tmp, "app");
fs.cpSync(new URL("../app/public/", import.meta.url).pathname, appDir, { recursive: true, filter: (f) => !/(config\.local|\/zz-[^/]*|\/evaluation-[^/]*)/.test(f) });
fs.writeFileSync(path.join(appDir, "config.local.js"), 'export const MAPY_KEY = "local-secret";\n');
fs.writeFileSync(path.join(appDir, "zz-test.js"), "export const x = 1;\n");
const env = { MAPY_KEY: 'a$&"b', LOG_URL: "https://log.example.org/x", DK_TOKEN: "" };
const sha10 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
const allFiles = (dir) => fs.readdirSync(dir, { recursive: true }).map(String);

const out = path.join(tmp, "out");
buildSite(out, from, env, appDir);
const html = fs.readFileSync(path.join(out, "profiles/index.html"), "utf8");
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;

test("sestavení webu: aplikace v profiles/, kořen a přesměrování vedle, data z vstupů", () => {
  for (const f of ["index.html", "404.html", ".nojekyll", "profiles/index.html", "profiles/version.json", "profiles/brno/index.html", "profiles/data/zps.json",
    "profiles/data/brno/parking/a.json", "profiles/data/osm-pack/cz.posm", "profiles/data/osm-pack/index.json", "profiles/data/README.txt",
    "profiles/data/LICENSES-AND-SOURCES.md", "profiles/data/LICENCE-A-ZDROJE.md", "profily/index.html", "profile/index.html",
    "profiles/cs/index.html", "profiles/de/index.html", "profiles/en/index.html"]) assert.ok(fs.existsSync(path.join(out, f)), f);
  assert.ok(!fs.existsSync(path.join(out, "profiles/data/built-up-age")), "bez vstupu žádná dlaždice");
  assert.match(html.match(/connect-src [^;]*/)[0], /https:\/\/log\.example\.org/);
});

test("sestavení webu: místní klíče a pracovní soubory agentů do výstupu nejdou", () => {
  const files = allFiles(out);
  assert.deepEqual(files.filter((f) => /config\.local|zz-test/.test(f)), []);
  assert.ok(!files.some((f) => fs.statSync(path.join(out, f)).isFile() && fs.readFileSync(path.join(out, f), "utf8").includes("local-secret")));
});

test("sestavení webu: config.js s klíči má v mapě verzi podle obsahu po zapsání klíčů", () => {
  const to = map["./config.js"];
  const m = to.match(/^\.\/config\.([0-9a-f]{10})\.js$/);
  assert.ok(m, to);
  const file = path.join(out, "profiles", to.slice(2));
  assert.equal(sha10(file), m[1]);
  const config = fs.readFileSync(file, "utf8");
  assert.match(config, /STATIC = true;/);
  assert.ok(config.includes(`MAPY_KEY = ${JSON.stringify('a$&"b')}`), "klíč jako řetězec JSON, bez zvláštních náhrad");
  assert.ok(config.includes('LOG_URL = "https://log.example.org/x"'));
  assert.ok(config.includes('DK_TOKEN = ""'));
});

test("sestavení webu: bez pásem zón se nesestaví", () => {
  assert.throws(() => buildSite(path.join(tmp, "out2"), path.join(tmp, "nic"), env, appDir), /site-zps\.json/);
});

test("sestavení webu: smaže jen prázdnou složku nebo předchozí stavbu, cizí složku ne", () => {
  const foreign = path.join(tmp, "foreign");
  fs.mkdirSync(foreign);
  fs.writeFileSync(path.join(foreign, "thesis.docx"), "x");
  assert.throws(() => buildSite(foreign, from, env, appDir), /not an earlier build/);
  assert.ok(fs.existsSync(path.join(foreign, "thesis.docx")));
  const empty = path.join(tmp, "empty");
  fs.mkdirSync(empty);
  buildSite(empty, from, env, appDir);
  assert.ok(fs.existsSync(path.join(empty, "profiles/index.html")));
  fs.writeFileSync(path.join(empty, "stale.txt"), "x");
  buildSite(empty, from, env, appDir);
  assert.ok(!fs.existsSync(path.join(empty, "stale.txt")), "an earlier build is replaced");
});

// The link previews (Bára 30. 11. 2026, docs/promotion.md): real pages with the preview in their language and their own
// address; the app's page in English, the root and the old /profily/ in Czech.
test("sestavení webu: náhledy odkazů podle jazyka, staré adresy jako skutečné stránky", () => {
  const read = (f) => fs.readFileSync(path.join(out, f), "utf8");
  const og = (html, p) => html.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`))?.[1];
  assert.equal(og(html, "title"), "Street Profiles");
  assert.equal(og(html, "locale"), "en_GB");
  assert.equal(og(html, "url"), "https://streetspace.eu/profiles/");
  const de = read("profiles/de/index.html");
  assert.equal(og(de, "title"), "Straßenprofile");
  assert.equal(og(de, "url"), "https://streetspace.eu/profiles/de/");
  assert.match(de, /<link rel="canonical" href="https:\/\/streetspace\.eu\/profiles\/de\/">/);
  assert.match(de, /lang=de/);
  for (const f of ["index.html", "profily/index.html"]) {
    assert.equal(og(read(f), "title"), "Profily ulic", f);
    assert.equal(og(read(f), "locale"), "cs_CZ", f);
    assert.ok(!/noindex/.test(read(f)), f);
  }
  assert.equal(og(read("profile/index.html"), "locale"), "en_GB");
  assert.equal(og(read("profiles/cs/index.html"), "image"), "https://streetspace.eu/profiles/og/cs.png");
  assert.equal(og(html, "image"), "https://streetspace.eu/profiles/og/en.png");
  // Every page's image is there.
  for (const lang of ["cs", "en", "de", "el", "bg"]) assert.ok(fs.existsSync(path.join(out, `profiles/og/${lang}.png`)), lang);
});
