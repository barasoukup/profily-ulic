// Cuts of a list of points in Node over live answers kept in a cache (data/live-cut-cache, so a second run asks nothing),
// one after another, each written as a replay run's cut: the judge (evaluation/ortho-judge/judge.mjs) reads them. For a
// change the recorded samples do not reach (16. 12. 2026: no wide Dutch erf in them).
//   node evaluation/netherlands/front-gardens/collect.mjs --points=points.json --run=<name> [--switches='off=plotgarden']
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { useAddress, useCanvas } from "../../replay/node-browser.mjs";
import { OUT } from "../../replay/paths.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname), PUBLIC = path.join(HERE, "..", "..", "..", "app", "public");
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const switches = opt("switches") || "", RUN = opt("run"), POINTS = opt("points");
if (!RUN || !POINTS) { console.error("Usage: node evaluation/netherlands/front-gardens/collect.mjs --points=<json> --run=<name> [--switches='off=x']"); process.exit(2); }
const MAIN = path.resolve(HERE, execSync("git rev-parse --git-common-dir", { cwd: HERE, encoding: "utf8" }).trim(), "..");
const CACHE = path.join(MAIN, "data", "live-cut-cache");
fs.mkdirSync(CACHE, { recursive: true });
const ORIGIN = "http://localhost:5190";
useAddress(`${ORIGIN}/?osm=r2&lang=cs${switches ? "&" + switches : ""}`);
useCanvas(null);

const asked = new Set();
const realFetch = globalThis.fetch;
const own = (file) => (fs.existsSync(file) && fs.statSync(file).isFile() ? new Response(fs.readFileSync(file), { status: 200 }) : new Response("not found", { status: 404 }));
globalThis.fetch = async (input, init = {}) => {
  let u = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url, location.href);
  if (u.protocol === "file:") return own(decodeURIComponent(u.pathname));
  if (u.origin === ORIGIN && u.pathname.startsWith("/r2osm/")) u = new URL("https://data.streetspace.eu/osm/" + u.pathname.slice("/r2osm/".length));
  else if (u.origin === ORIGIN && u.pathname.startsWith("/data/")) {
    const file = path.join(MAIN, "app", "data", decodeURIComponent(u.pathname.slice("/data/".length)));
    if (fs.existsSync(file)) return own(file);
    u = new URL("https://streetspace.eu/profiles/data/" + u.pathname.slice("/data/".length));
  } else if (u.origin === ORIGIN) return own(path.join(PUBLIC, decodeURIComponent(u.pathname)));
  const key = crypto.createHash("sha1").update(`${init.method || "GET"} ${u.href} ${init.body || ""}${new Headers(init.headers || {}).get("Range") || ""}`).digest("hex"), file = path.join(CACHE, key);
  // The list of the OSM packs is asked anew a run (an old one names packs that are gone); a 404 is not kept.
  const list = u.href.startsWith("https://data.streetspace.eu/osm/") && u.pathname.endsWith(".json");
  if (list && !asked.has(key)) { asked.add(key); fs.rmSync(file, { force: true }); }
  if (fs.existsSync(file)) { const m = JSON.parse(fs.readFileSync(file + ".json", "utf8")); return new Response(m.status === 204 ? null : fs.readFileSync(file), m); }
  const r = await realFetch(u, { ...init, signal: AbortSignal.timeout(30000) });
  const body = Buffer.from(await r.arrayBuffer());
  const meta = { status: r.status, headers: { "content-type": r.headers.get("content-type") || "" } };
  if (r.ok) { fs.writeFileSync(file, body); fs.writeFileSync(file + ".json", JSON.stringify(meta)); }
  return new Response(r.status === 204 ? null : body, meta);
};
for (const k of ["error", "warn"]) console[k] = () => {};
const { computeCut } = await import("../../../app/public/app/cut-core.js");
const dir = path.join(OUT, RUN);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
let failed = 0;
for (const p of JSON.parse(fs.readFileSync(POINTS, "utf8"))) {
  try {
    const d = await computeCut({ lat: p.lat, lon: p.lon, bearing: p.bearing ?? null, shown: () => null, proposalEdited: () => false }, { wait: (ms) => new Promise((r) => setTimeout(r, ms).unref()) });
    if (!d.existing?.segments?.length) throw new Error("no profile");
    fs.writeFileSync(path.join(dir, `${p.id}.json`), JSON.stringify({ title: d.cut.name, cut: d.cut, existing: d.existing, status: d.status }));
  } catch (e) { failed++; if (failed < 4) console.log(`${p.id}: ${e.message}`); }
}
fs.writeFileSync(path.join(dir, "_done.json"), JSON.stringify({ ok: true, failed }));
console.log(`${RUN}: ${fs.readdirSync(dir).length - 1} cuts, ${failed} failed`);
process.exit(0);
