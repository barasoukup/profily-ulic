// The typical cut of a street round a point, in Node over live answers kept in a cache (as evaluation/live-cut.mjs):
// each cut along the section with its width and parts, the typical and the narrowest marked, the requests counted.
//   node evaluation/typical-cut.mjs <lat> <lon> [bearing]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { useAddress, useCanvas } from "./replay/node-browser.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname), PUBLIC = path.join(HERE, "..", "app", "public");
const [lat, lon, bearing] = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
const MAIN = path.resolve(execSync("git rev-parse --git-common-dir", { cwd: HERE, encoding: "utf8" }).trim(), "..");
const CACHE = path.join(MAIN, "data", "live-cut-cache");
fs.mkdirSync(CACHE, { recursive: true });
const ORIGIN = "http://localhost:5190";
useAddress(`${ORIGIN}/?osm=r2&lang=cs`);
useCanvas(null);
const realFetch = globalThis.fetch;
const asked = new Map();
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
  if (!/streetspace\.eu/.test(u.host)) { asked.set(u.host, (asked.get(u.host) || 0) + 1); if (process.env.URLS) process.stderr.write(u.host + u.pathname + "\n"); }
  const key = crypto.createHash("sha1").update(`${init.method || "GET"} ${u.href} ${init.body || ""}${new Headers(init.headers || {}).get("Range") || ""}`).digest("hex"), file = path.join(CACHE, key);
  if (fs.existsSync(file)) { const m = JSON.parse(fs.readFileSync(file + ".json", "utf8")); return new Response(m.status === 204 ? null : fs.readFileSync(file), m); }
  const r = await realFetch(u, { ...init, signal: AbortSignal.timeout(30000) });
  const body = Buffer.from(await r.arrayBuffer());
  const meta = { status: r.status, headers: { "content-type": r.headers.get("content-type") || "" } };
  if (r.ok || r.status === 404) { fs.writeFileSync(file, body); fs.writeFileSync(file + ".json", JSON.stringify(meta)); }
  return new Response(r.status === 204 ? null : body, meta);
};
for (const k of ["error", "warn", "log"]) console[k] = () => {};
const say = (s) => process.stdout.write(s + "\n");
const { computeCut } = await import("../app/public/app/cut-core.js");
const { typicalAround, streetWidth, roadWidth } = await import("../app/public/app/typical-core.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms).unref());
const t0 = Date.now();
const done = await computeCut({ lat, lon, bearing: Number.isFinite(bearing) ? bearing : null, shown: () => null, proposalEdited: () => false }, { wait });
const n0 = [...asked.values()].reduce((a, b) => a + b, 0), t1 = Date.now();
const out = await typicalAround(done, { wait });
const n1 = [...asked.values()].reduce((a, b) => a + b, 0) - n0;
say(`${done.cut?.name} · point ${((t1 - t0) / 1000).toFixed(1)} s, ${n0} requests; section ${out ? `−${out.section.back}/+${out.section.ahead} m, ${out.cuts.length - 1} cuts` : "none"} ${((Date.now() - t1) / 1000).toFixed(1)} s, ${n1} requests (${[...asked].map(([h, n]) => `${h} ${n}`).join(", ")})`);
if (out?.pick) {
  const { parkingVote, withParkingVote } = await import("../app/public/derive/park-vote.js");
  const vote = parkingVote(out.pick.kept.filter((i) => Math.abs(out.cuts[i].m) <= 100).map((i) => ({ segments: out.cuts[i].segments, bearing: out.cuts[i].done.cut.bearing })));
  const w = withParkingVote(out.cuts[0].segments, vote);
  say(`parking vote ${JSON.stringify(vote)}${w.changed.length ? ` → ${w.segments.map((s) => `${s.type} ${(+s.width).toFixed(2)}`).join(" | ")}` : ""}`);
}
for (const [i, c] of (out?.cuts || []).entries()) {
  const mark = [out.pick?.typical === i && "TYPICAL", out.pick?.narrowest === i && "narrowest", out.pick && !out.pick.kept.includes(i) && "dropped"].filter(Boolean).join(" ");
  say(`${String(c.m).padStart(5)} m ${roadWidth(c.segments).toFixed(2).padStart(6)} ${streetWidth(c.segments).toFixed(2).padStart(6)} ${mark.padEnd(18)} ${c.done.cut.lat.toFixed(6)},${c.done.cut.lon.toFixed(6)} ${c.segments.map((s) => `${s.type}${s.type === "parking" ? "/" + s.source : ""} ${(+s.width).toFixed(2)}`).join(" | ")}`);
}
process.exit(0);
