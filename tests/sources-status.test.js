// The data of the status page (tools/sources_status.mjs, status/): services put together from the check's rows, the history, no keys.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { serviceOf, servicesOf, addRun, lostRows, newTroubles, since, databaseRows, MAX_RUNS } from "../tools/sources_status.mjs";
import { ORTHO_AT, imageUrl } from "../tools/check_sources_more.mjs";
import { SOURCES } from "../app/public/ortho/registry.js";
import { urlOf, tileUrlOf } from "../app/public/ortho/service.js";
import "../app/public/america.js";
import "../app/public/oceania.js";

const req = (url, kind = null, text = "") => ({ url, get: true, kind, text, ms: 100 });
const row = (city, name, requests, more = {}) => ({ city, name, country: "CZ", state: "ok", note: "", requests, ...more });
const AGS = "https://gis.x.cz/arcgis/rest/services/A/MapServer";

test("a service is its address without the layer and the tile", () => {
  assert.deepEqual(serviceOf(`${AGS}/5/query?f=json`), { key: "gis.x.cz/arcgis/rest/services/A/MapServer", host: "gis.x.cz", path: "/arcgis/rest/services/A/MapServer", layer: "5" });
  assert.equal(serviceOf(`${AGS}/tile/20/359080/572707`).key, serviceOf(`${AGS}/5/query`).key);
  assert.equal(serviceOf("https://w.x.at/a/normal/18/1/2.jpeg").path, "/a/normal");
  assert.equal(serviceOf("https://w.x.at/wfs?typeNames=a%3Ab").layer, "a:b");
});

test("the rows of several towns on one service are one line, its state from all requests", () => {
  const [s] = servicesOf([row("plzen", "plochy (mapa povrchů)", [req(`${AGS}/1/query`)]), row("prague", "parkování", [req(`${AGS}/2/query`, "fail", "gis.x.cz HTTP 503")])]);
  assert.deepEqual(s.uses, [{ place: "Plzeň", kind: "mapa povrchů" }, { place: "Praha", kind: "parkování" }]);
  assert.deepEqual([s.state, s.layers], ["partial", ["1", "2"]]);
  const state = (kind, text) => servicesOf([row("brno", "ortofoto", [req(AGS, kind, text)])])[0].state;
  assert.equal(state("fail", "gis.x.cz nepovoluje čtení z prohlížeče (CORS)"), "cors");
  assert.equal(state("fail", "gis.x.cz HTTP 403"), "blocked");
  assert.equal(state("slow", "timeout"), "slow");
  assert.equal(state("chain", "řetězec"), "ok");
});

test("no address with a key is kept, and the site's own data are no service", () => {
  const list = servicesOf([row("dk", "ortofoto", [req("https://wms.d.dk/WMS?apikey=abc&layers=x")]), row("nz", "ortofoto", [req("https://b.nz/tiles/20/1/2.webp?api=abc")]), row("most", "OSM", [req("https://data.streetspace.eu/osm/cz.posm")])]);
  assert.deepEqual(list.map((s) => s.url), [null, null]);
  assert.ok(!JSON.stringify(list).includes("abc"));
});

test("an empty answer is the fault of the only service asked; of several, the row is listed apart", () => {
  const one = [row("brno", "ortofoto", [req(AGS)], { state: "CHYBA", note: "prázdný snímek (800 B)" })];
  assert.equal(servicesOf(one)[0].state, "empty");
  assert.deepEqual(lostRows(one, servicesOf(one), (r) => r.state === "CHYBA"), []);
  const two = [row("brno", "plochy (mapa povrchů)", [req(AGS), req("https://y.cz/wfs")], { state: "CHYBA", note: "nic" })];
  assert.deepEqual(lostRows(two, servicesOf(two), (r) => r.state === "CHYBA"), [{ place: "Brno", kind: "mapa povrchů", note: "nic" }]);
});

test("the history holds a letter a run, for a service that came later or was not asked too", () => {
  const svc = (key, state) => ({ key, state, country: "CZ", note: "" });
  let d = addRun(null, { at: "1", services: [svc("a", "ok")] });
  d = addRun(d, { at: "2", services: [svc("a", "down"), svc("b", "ok")] });
  d = addRun(d, { at: "3", services: [svc("a", "down")] });
  assert.deepEqual(d.services.map((s) => [s.key, s.history]), [["a", "odd"], ["b", "-o-"]]);
  assert.equal(since(d.services[0], d.runs), "2");
  assert.equal(since(d.services[1], d.runs), null);
  for (let i = 4; i < MAX_RUNS + 10; i++) d = addRun(d, { at: String(i), services: [svc("a", "ok")] });
  assert.equal(d.runs.length, MAX_RUNS);
  assert.deepEqual(d.services.map((s) => [s.key, s.history.length]), [["a", MAX_RUNS]]);
});

test("an e-mail only for what is down twice in a row and was not before; the database's own service is not named", () => {
  const svc = (key, state, uses = [{}]) => ({ key, state, uses, country: "CZ", note: "x" });
  let d = null;
  const run = (services, lost = []) => { const before = d; d = addRun(before, { at: "t", services, lost }); return newTroubles(before, d); };
  const lost = [{ place: "Brno", kind: "parkování", note: "n" }];
  assert.deepEqual(run([svc("a", "down"), svc("b", "ok"), svc("c", "ok", [])], lost), []);
  assert.deepEqual(run([svc("a", "slow"), svc("b", "down"), svc("c", "down", [])], lost), ["a: x", "Brno parkování: n"]);
  assert.deepEqual(run([svc("a", "down"), svc("b", "ok"), svc("c", "down", [])], lost), ["služba jen Databáze (je na stránce)"]);
  assert.deepEqual(run([svc("b", "down")]), []);
});

test("the street database's use stands beside the app's on one service", async () => {
  const rows = await databaseRows([{ country: "CZ", what: "sčítání", url: `${AGS}/7/query` }, { what: "s klíčem", service: "x" }], new Set(), async () => ({ state: "ok", note: "", requests: [req(`${AGS}/7/query`)] }));
  const [s] = servicesOf([row("brno", "parkování", [req(`${AGS}/1/query`)]), ...rows]);
  assert.deepEqual([s.uses.length, s.db, s.nocors], [1, ["sčítání"], undefined]);
  // asked by the app's check already: only named, not asked again
  const named = await databaseRows([{ country: "CZ", what: "sčítání", url: `${AGS}/7/query` }], new Set([serviceOf(AGS).key]), () => assert.fail("asked twice"));
  assert.deepEqual(servicesOf([row("brno", "parkování", [req(`${AGS}/1/query`)]), ...named])[0].db, ["sčítání"]);
  // read by a build, not by a browser: an answer without CORS is a good one
  const built = await databaseRows([{ country: "CZ", what: "plány", url: AGS, browser: false }], new Set(), async () => ({ state: "CHYBA", note: "Failed to fetch", requests: [req(AGS, "fail", "gis.x.cz nepovoluje čtení z prohlížeče (CORS)")] }));
  assert.deepEqual([built[0].state, servicesOf(built)[0].state, servicesOf(built)[0].nocors], ["ok", "ok", true]);
});

test("every orthophoto has a place to be asked at, and its address can be made", () => {
  for (const s of Object.values(SOURCES)) {
    assert.ok(ORTHO_AT[s.id], `${s.id}: no place in ORTHO_AT (tools/check_sources_more.mjs)`);
    try { assert.match(imageUrl(s, ORTHO_AT[s.id], { urlOf, tileUrlOf }), /^https:/); } catch (err) { if (!err.noKey) throw err; }
  }
});

test("the page writes foreign text as text, and neither it nor the database's list goes on the public site", () => {
  const js = fs.readFileSync(new URL("../status/status.js", import.meta.url), "utf8");
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(js));
  assert.ok(!/["'/]status["'/]/.test(fs.readFileSync(new URL("../tools/build_site.mjs", import.meta.url), "utf8")));
  assert.ok(!fs.existsSync(new URL("../status/database.json", import.meta.url)));
  assert.match(fs.readFileSync(new URL("../status/index.html", import.meta.url), "utf8"), /noindex/);
});
