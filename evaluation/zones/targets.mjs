// The cuts of the zones (evaluation/zones/REPORT.md, Bára 29. 11. 2026): offline, from Node runs of the recorded samples
// with the new code (node evaluation/replay/node.mjs <sample> <run>): a cut is a target where a part of its Stav has a zone
// (segment.zone) or is a shared space. Writes evaluation/replay/zones-targets.json (a sample of the replay, `rec` the
// recorded cut) and prints the targets by state and kind.
//   node evaluation/zones/targets.mjs zones-scan:zn-scan-new sample:<run> sample-states:<run> sample-cz:<run>
import fs from "node:fs";
import path from "node:path";
import { loadSample } from "../lib/sample.js";
import { readRun } from "../lib/collect.js";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const out = [], seen = new Set();
for (const arg of process.argv.slice(2)) {
  const [sample, run] = arg.split(":");
  const points = new Map(loadSample(sample).map((p) => [p.id, p]));
  for (const [id, o] of readRun(run)) {
    const segs = o.stav?.segments || [];
    const kinds = [...new Set(segs.filter((s) => s.zone || s.type === "shared_space").map((s) => (s.type === "shared_space" ? `${s.zone}+plocha` : s.zone)))];
    if (!kinds.length) continue;
    const p = points.get(id), rec = p.rec || `${sample}:${p.id}`;
    if (seen.has(rec)) continue;
    seen.add(rec);
    out.push({ ...p, id: out.length + 1, rec, country: o.city?.country ?? p.country ?? null, kinds, bearing: +(o.cut?.bearing ?? 0).toFixed(1), street: o.cut?.name || p.street,
      parts: segs.map((s) => `${s.type}${s.zone ? `[${s.zone}]` : ""} ${s.width}`).join(" · "), from: `${sample}:${id}` });
  }
}
fs.writeFileSync(path.join(HERE, "..", "replay", "zones-targets.json"), "[" + out.map((p) => JSON.stringify(p)).join(",\n") + "]\n");
const by = {};
for (const p of out) for (const k of p.kinds) by[`${p.country || "?"} ${k}`] = (by[`${p.country || "?"} ${k}`] || 0) + 1;
console.log(out.length, "cílů");
for (const [k, n] of Object.entries(by).sort()) console.log(k, n);
