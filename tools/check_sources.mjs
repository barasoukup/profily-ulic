// Weekly check of the data sources (Bára 12. 11. 2026): in every city one cut at its example point (city.js example) and,
// for every map of surfaces, one on a street it has (check_sources_lib.mjs POINTS) ask the sources the way the published
// app does (STATIC = true, the same modules), plus one image of each base map. A surface is required only where a map is
// expected (towns/*.js SURFACE_MAPS). A failed source is asked once more; one that was only slow both times is a warning
// where the state's first-class checks passed. Prints a table (and writes it to the summary of the GitHub run) and ends with
// code 1 when a source failed or came back empty where it must have data, so the run fails and GitHub sends Bára its
// e-mail. About two hundred small requests a week, one city after another.
//   node tools/check_sources.mjs                 against the published site (its OSM tiles and data files)
//   SITE=http://localhost:5173/ node tools/check_sources.mjs   against the local server
//   node tools/check_sources.mjs praha brno wien    only these cities or maps; podklad: the base maps, more: the orthophotos,
//                                                   the cadastres and the address search (check_sources_more.mjs); database: the street database's own
//   --status=<file>   the status page's data (tools/sources_status.mjs), the runs already in the file kept; the run then fails only on
//                     what is down for the second time in a row
import { register } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { runChecks, settle, isBad, watched, check } from "./check_sources_lib.mjs";
import { moreChecks } from "./check_sources_more.mjs";
import { servicesOf, addRun, lostRows, newTroubles, databaseRows, keysOf, ownPacks } from "./sources_status.mjs";

// Intermediate certificates some towns' servers do not send (Frýdek-Místek sends an old one): browsers find
// them themselves, Node takes them from tools/ca at its start, so the script starts itself again with them.
if (!process.env.NODE_EXTRA_CA_CERTS) {
  const dir = new URL("ca/", import.meta.url);
  const pem = fs.readdirSync(dir).filter((f) => f.endsWith(".pem")).map((f) => fs.readFileSync(new URL(f, dir), "utf8")).join("\n");
  const file = new URL("../.ca-check.pem", dir);
  fs.writeFileSync(file, pem);
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_EXTRA_CA_CERTS: fileURLToPath(file) } });
  fs.rmSync(file, { force: true });
  process.exit(r.status ?? 1);
}

// The app's modules as published: config.js with STATIC = true (the deploy rewrites it the same way), whatever else it
// exports (LOG_URL, DK_DATAFORDELER_KEY…) as the repository has it: empty.
register("data:text/javascript," + encodeURIComponent(`import fs from "node:fs";
export async function load(url, ctx, next) {
  if (!url.endsWith("/app/public/config.js")) return next(url, ctx);
  const source = fs.readFileSync(new URL(url), "utf8").replace(/export const STATIC = [^;]*;/, "export const STATIC = true;");
  return { format: "module", shortCircuit: true, source };
}`));

// The app's relative requests (OSM tiles, data/zps.json…) go to the site, as in the browser.
const SITE = process.env.SITE || "https://streetspace.eu/profiles/";
const native = globalThis.fetch;
globalThis.fetch = watched(native, SITE);
console.warn = () => {}; // the sources' own notes on retries; the table says what came of them

await import("../app/public/america.js"); // North America's modules (late.js)
await import("../app/public/australia.js"); // Australia's
await import("../app/public/oceania.js"); // New Zealand's, without them its towns would be asked the Czech sources
const cityModule = await import("../app/public/city.js");
const sources = await import("../app/public/sources.js");
const { TOWNS } = await import("../app/public/towns/index.js");
// The boundaries, as app.js loads them (a source asks in which town or state its box lies).
const json = (f) => { const u = new URL(`../app/public/${f}`, import.meta.url); return fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, "utf8")) : null; };
cityModule.loadBounds(json("towns.json"));
cityModule.loadStates({ ...json("states.json"), ...json("states-america.json"), ...json("states-oceania.json"), ...json("states-australia.json") });
if (json("towns-sk.json")) cityModule.loadSkTowns(json("towns-sk.json"));
for (const f of fs.readdirSync(new URL("../app/public/", import.meta.url)).filter((f) => /^towns-[a-z]{2}\.json$/.test(f))) cityModule.loadTowns(json(f));

const args = process.argv.slice(2), statusFile = args.find((a) => a.startsWith("--status="))?.slice(9), only = args.filter((a) => !a.startsWith("--"));
const pause = process.env.CHECK_PAUSE ? Number(process.env.CHECK_PAUSE) : 15000; // ms before a failed check is asked again
const databaseFile = new URL("../private/status-database.json", import.meta.url), databaseList = fs.existsSync(databaseFile) ? JSON.parse(fs.readFileSync(databaseFile, "utf8")) : [];
const parts = new Set(["podklad", "more", "database"]), towns = only.filter((x) => !parts.has(x));
const wanted = (part) => !only.length || only.includes(part);
// The towns and the orthophotos beside each other: other servers mostly, each list one request after another.
const moreOf = async () => {
  const [{ SOURCES }, { urlOf, tileUrlOf }, { ruianParcels }, { alkisParcels }, { skParcels }, { frParcels, esParcels, nlParcels }, { usaParcels }] = await Promise.all(["ortho/registry.js", "ortho/service.js", "gis.js",
    "towns/germany-alkis.js", "towns/slovakia-parcels.js", "towns/parcels.js", "towns/usa-parcels.js"].map((f) => import(`../app/public/${f}`)));
  return moreChecks({ SOURCES, urlOf, tileUrlOf, parcels: { ruian: ruianParcels, alkis: alkisParcels, ugkk: skParcels, fr: frParcels, es: esParcels, nl: nlParcels, us: usaParcels } }, { pause });
};
const rows = settle((await Promise.all([only.length && !towns.length ? [] : runChecks({ ...cityModule, sources, TOWNS }, { only: towns, pause }), wanted("more") ? moreOf() : []])).flat());

// One image of each base map around Prague's centre (Mapa IPR, Ortofoto ČÚZK, Technická mapa ČÚZK, OSM).
async function image(name, url) {
  const ask = async () => {
    const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "profily-ulic weekly check (github.com/barasoukup/profily-ulic)" } });
    const type = r.headers.get("content-type") || "";
    if (!r.ok || !type.startsWith("image/")) throw new Error(`HTTP ${r.status} ${type}`);
    return { ok: true };
  };
  rows.push({ city: "podklad", name, country: "CZ", ...(await check(ask, { pause })) });
}
if (wanted("podklad")) {
  // Staroměstské náměstí: a tile of z 18 (17 for OSM) and a box of 256 m in Web Mercator.
  const [lon, lat] = [14.4213, 50.0875];
  const tile = (z) => { const n = 2 ** z, r = (lat * Math.PI) / 180; return [Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)]; };
  const x = (lon * 20037508.34) / 180, y = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137;
  const box3857 = [x - 128, y - 128, x + 128, y + 128].map(Math.round).join(",");
  const wms = (url, layer) => `${url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:3857&BBOX=${box3857}&WIDTH=256&HEIGHT=256&FORMAT=image/png`;
  const [tx, ty] = tile(18), [ox, oy] = tile(17);
  await image("Mapa IPR", `https://tiles.arcgis.com/tiles/SBTXIEUGWbqzUecw/arcgis/rest/services/MTVU_WGS84/MapServer/tile/18/${ty}/${tx}`);
  await image("Ortofoto ČÚZK (WMS)", wms("https://ags.cuzk.gov.cz/arcgis1/services/ORTOFOTO/MapServer/WMSServer", "0"));
  await image("Technická mapa ČÚZK (DMVS)", wms("https://dmvs.cuzk.gov.cz/api/wms/dtm_zps_plochy_bar", "dtm_zps_plochy_bar"));
  await image("OpenStreetMap", `https://tile.openstreetmap.org/17/${ox}/${oy}.png`);
}

if (wanted("database")) rows.push(...(await databaseRows(databaseList, keysOf(rows), check, { pause })));
// The street database's own services are not named: the output of a run on GitHub is public.
const shown = rows.filter((r) => !r.database || !process.env.GITHUB_ACTIONS), bad = shown.filter(isBad), warned = shown.filter((r) => r.state === "varování");
const table = ["| město | zdroj | stav | poznámka | čas |", "|---|---|---|---|---|", ...shown.map((r) => `| ${[r.city, r.name, r.state, r.note, r.time].join(" | ")} |`)].join("\n");
const head = (bad.length ? `**Některé zdroje nefungují** (${bad.length} z ${shown.length}).` : `Všechny zdroje odpovídají (${shown.length}).`) + (warned.length ? ` Varování: ${warned.length}.` : "");
console.log(`${head}\n\n${table}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Kontrola zdrojů dat\n\n${head}\n\n${table}\n`);
if (statusFile) {
  const previous = fs.existsSync(statusFile) ? JSON.parse(fs.readFileSync(statusFile, "utf8")) : null;
  const packs = await ownPacks(new URL("osm/", "https://data.streetspace.eu/").href, native).catch((err) => { console.log(`balíky OSM: ${err.message}`); return null; });
  const services = servicesOf(rows), now = addRun(previous, { at: new Date().toISOString(), services, lost: lostRows(rows, services, isBad), packs }), fresh = newTroubles(previous, now);
  fs.writeFileSync(statusFile, JSON.stringify(now));
  console.log(fresh.length ? `\n**Nefunguje už podruhé za sebou:**\n${fresh.map((x) => `- ${x}`).join("\n")}` : "\nNic nového nefunguje dvakrát za sebou.");
  process.exit(fresh.length ? 1 : 0);
}
process.exit(bad.length ? 1 : 0);
