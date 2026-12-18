// The app's profiles of sample points live in Node (18. 12. 2026, Italy with AGEA): evaluation/live-cut.mjs for each point (today's
// OSM packs on R2, the services' answers cached), written as a collection data/app-<name>.json for select.mjs and score-states.mjs.
// For new points that no replay recording has (lib/collect.js needs one).
//   node evaluation/universal/collect-live.mjs <points.json> <name> [--switches=…]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile), ROOT = path.dirname(new URL(import.meta.url).pathname);
const [ptsFile, name] = process.argv.slice(2).filter((a) => !a.startsWith("--")), sw = process.argv.find((a) => a.startsWith("--switches="));
if (!ptsFile || !/^[a-z-]+$/.test(name || "")) { console.error("node evaluation/universal/collect-live.mjs <points.json> <name a-z> [--switches=…]"); process.exit(2); }
const out = path.join(ROOT, "data", `app-${name}.json`), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cl-"));
const rows = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : [], have = new Set(rows.map((r) => r.id));
for (const p of JSON.parse(fs.readFileSync(ptsFile, "utf8"))) {
  if (have.has(p.id)) continue;
  const file = path.join(tmp, `${p.id}.json`);
  try {
    await run(process.execPath, ["evaluation/live-cut.mjs", String(p.lat), String(p.lon), `--save=${file}`, ...(sw ? [sw] : [])], { cwd: path.join(ROOT, "..", ".."), timeout: 180000, maxBuffer: 8 << 20 });
    const { existing, cut } = JSON.parse(fs.readFileSync(file, "utf8"));
    rows.push({ id: p.id, country: p.country, town: p.town, lat: cut.lat, lon: cut.lon, bearing: cut.bearing, wayId: cut.wayId, name: cut.name, span: cut.span,
      sources: cut.sources, note: cut.note || "", parts: (existing?.segments || []).map((s) => [s.type, +s.width.toFixed(2)]) });
    console.log(p.id, rows.at(-1).sources?.orthoCity || "-", rows.at(-1).parts.map((q) => q.join(" ")).join(" | "));
  } catch (e) { console.error(p.id, String(e.message).slice(0, 120)); }
  fs.writeFileSync(out, JSON.stringify(rows));
  await new Promise((r) => setTimeout(r, 300));
}
console.log(`${rows.length} profiles → ${path.relative(process.cwd(), out)}`);
