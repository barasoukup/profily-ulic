// One cut anywhere, in Node, over live answers kept in a cache (a new place to try a fix on before it is recorded in a
// sample): today's core of a cut (app/public/app/cut-core.js) with today's OSM of the web (R2), the parts printed.
//   node evaluation/live-cut.mjs <lat> <lon> [bearing] [--way=<OSM id>] [--switches='wien=0&off=x'] [--save=<file>]
// A cut made before is made again from its centre only with its bearing and --way, as a link has them: the centre of a street
// of two carriageways lies between them, and a plain click there takes either (docs/measuring.md).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { useAddress, useCanvas } from "./replay/node-browser.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname), PUBLIC = path.join(HERE, "..", "app", "public");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const switches = (process.argv.find((a) => a.startsWith("--switches=")) || "").slice("--switches=".length);
const [lat, lon, bearing] = args.map(Number), way = Number((process.argv.find((a) => a.startsWith("--way=")) || "").slice("--way=".length)) || null;
if (!Number.isFinite(lat) || !Number.isFinite(lon)) { console.error("node evaluation/live-cut.mjs <lat> <lon> [bearing] [--switches=…]"); process.exit(2); }
const MAIN = path.resolve(HERE, execSync("git rev-parse --git-common-dir", { cwd: HERE, encoding: "utf8" }).trim(), "..");
const CACHE = path.join(MAIN, "data", "live-cut-cache");
fs.mkdirSync(CACHE, { recursive: true });
const ORIGIN = "http://localhost:5190";
useAddress(`${ORIGIN}/?${/(^|&)osm=/.test(switches) ? "" : "osm=r2&"}lang=cs${switches ? "&" + switches : ""}`);
useCanvas(null);

const realFetch = globalThis.fetch;
// --fail=<regexp>: the requests whose address matches fail, as a server that is down (the cut made from its backup).
const failing = (process.argv.find((a) => a.startsWith("--fail=")) || "").slice("--fail=".length), FAIL = failing ? new RegExp(failing) : null;
// A part of a file on the disk, as the local server gives it (the OSM packs of app/data/osm-pack with --switches=osm=pack).
const part = (file, range) => {
  const [a, b] = /bytes=(\d+)-(\d+)/.exec(range).slice(1).map(Number), size = fs.statSync(file).size, end = Math.min(b, size - 1);
  const fd = fs.openSync(file, "r"), buf = Buffer.alloc(end - a + 1);
  fs.readSync(fd, buf, 0, buf.length, a); fs.closeSync(fd);
  return new Response(buf, { status: 206, headers: { "Content-Range": `bytes ${a}-${end}/${size}`, ETag: `"${size}"` } });
};
const own = (file) => (fs.existsSync(file) && fs.statSync(file).isFile() ? new Response(fs.readFileSync(file), { status: 200 }) : new Response("not found", { status: 404 }));
globalThis.fetch = async (input, init = {}) => {
  let u = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url, location.href);
  if (u.protocol === "file:") return own(decodeURIComponent(u.pathname));
  if (u.origin === ORIGIN && u.pathname.startsWith("/r2osm/")) u = new URL("https://data.streetspace.eu/osm/" + u.pathname.slice("/r2osm/".length));
  else if (u.origin === ORIGIN && u.pathname.startsWith("/data/")) {
    const file = path.join(MAIN, "app", "data", decodeURIComponent(u.pathname.slice("/data/".length)));
    const range = new Headers(init.headers || {}).get("Range");
    if (fs.existsSync(file)) return range ? part(file, range) : own(file);
    u = new URL("https://streetspace.eu/profiles/data/" + u.pathname.slice("/data/".length));
  } else if (u.origin === ORIGIN) return own(path.join(PUBLIC, decodeURIComponent(u.pathname)));
  if (FAIL?.test(u.href)) throw new TypeError("fetch failed (--fail)");
  const key = crypto.createHash("sha1").update(`${init.method || "GET"} ${u.href} ${init.body || ""}${new Headers(init.headers || {}).get("Range") || ""}`).digest("hex"), file = path.join(CACHE, key);
  // The index of the OSM packs names the packs of today: kept for a day, or it would ask for packs R2 no longer has (404).
  const fresh = !/\/index\.json$/.test(u.pathname) || (fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs < 86400e3);
  if (fresh && fs.existsSync(file)) { const m = JSON.parse(fs.readFileSync(file + ".json", "utf8")); return new Response(m.status === 204 ? null : fs.readFileSync(file), m); }
  const r = await realFetch(u, { ...init, signal: AbortSignal.timeout(30000) });
  const body = Buffer.from(await r.arrayBuffer());
  const meta = { status: r.status, headers: { "content-type": r.headers.get("content-type") || "" } };
  if (r.ok || r.status === 404) { fs.writeFileSync(file, body); fs.writeFileSync(file + ".json", JSON.stringify(meta)); }
  return new Response(r.status === 204 ? null : body, meta);
};
for (const k of ["error", "warn", "log"]) console[k] = () => {};
const core = await import("../app/public/app/cut-core.js");
const done = await core.computeCut({ lat, lon, bearing: Number.isFinite(bearing) ? bearing : null, wantWay: way, shown: () => null, proposalEdited: () => false }, { wait: (ms) => new Promise((r) => setTimeout(r, ms).unref()) });
// --save=<file>: the cut as a replay run keeps it ({ existing, cut, title }), for evaluation/ortho-judge/judge.mjs.
const save = (process.argv.find((a) => a.startsWith("--save=")) || "").slice("--save=".length);
if (save) { fs.mkdirSync(path.dirname(save), { recursive: true }); fs.writeFileSync(save, JSON.stringify({ existing: done.existing, cut: done.cut, title: done.cut?.name })); }
const segs = done.existing?.segments || [], DIRS = process.argv.includes("--dirs"); // --dirs: the directions too, "?" an estimate
process.stdout.write(`${done.cut?.name || "?"} ${Math.round(done.cut?.bearing ?? 0)}° ${done.cut ? `${done.cut.lat.toFixed(6)},${done.cut.lon.toFixed(6)}` : ""} · ${done.status?.text || ""}\n${segs.map((s) => `${s.type} ${(+s.width).toFixed(2)}${DIRS && s.dir ? ` ${s.dir}` : ""}${DIRS && s.source === "estimate" ? "?" : ""}`).join(" | ")}\nedges: ${JSON.stringify({ left: done.existing?.edges?.left, right: done.existing?.edges?.right })}\n`);
// --items: also one line of JSON with what stands in the profile and what is known of the houses at its ends.
if (process.argv.includes("--items")) {
  const e = done.existing?.edges || {}, items = [...segs.flatMap((s) => s.items || []), ...(done.existing?.items || [])];
  process.stdout.write(`${JSON.stringify({ name: done.cut?.name, sources: done.cut?.sources, items: items.map((i) => (typeof i === "string" ? i : i.kind || i.type)).sort(),
    houses: ["left", "right"].map((k) => { const h = e[`${k}Info`] || {}; return `${h.levels ?? "?"} NP ${h.built ?? ""} ${h.type ?? ""}`.trim(); }) })}\n`);
}
// --kerbs: where the estimate has the kerbs (m from the centre) and what each comes from.
if (process.argv.includes("--kerbs")) process.stdout.write(`${JSON.stringify(done.eval?.kerbs)}\n`);
// --ways: the OSM ways the cut crosses within 30 m, from the left: metres from its centre, the angle to the street, the tags.
if (process.argv.includes("--ways") && done.cut) {
  const { lat: y0, lon: x0, bearing: b } = done.cut, kx = 111320 * Math.cos((y0 * Math.PI) / 180), rad = (b * Math.PI) / 180, found = [];
  const local = (g) => { const x = (g.lon - x0) * kx, y = (g.lat - y0) * 111320; return { along: x * Math.sin(rad) + y * Math.cos(rad), side: x * Math.cos(rad) - y * Math.sin(rad) }; };
  for (const e of core.osmCache?.osm?.elements || core.osmCache?.osm || []) {
    if (e.type !== "way" || !(e.tags?.highway || e.tags?.railway) || !e.geometry) continue;
    const pts = e.geometry.map(local);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      if (p.along > 0 === q.along > 0) continue;
      const side = p.side + ((q.side - p.side) * -p.along) / (q.along - p.along);
      if (Math.abs(side) <= 30) found.push([side, Math.round((Math.atan2(q.side - p.side, q.along - p.along) * 180) / Math.PI), e]);
    }
  }
  for (const [side, angle, e] of found.sort((p, q) => p[0] - q[0])) process.stdout.write(`${side.toFixed(1)} m ${angle}° w${e.id} ${Object.entries(e.tags).map(([k, v]) => `${k}=${v}`).join(" ")}\n`);
}
process.exit(0);
