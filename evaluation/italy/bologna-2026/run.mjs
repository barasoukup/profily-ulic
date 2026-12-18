// Bologna's orthophoto 2026 (the Comune's tiles, level 20) against 2023 (Emilia-Romagna's WMS, ?bo2026=0): 30 random points within
// 2 km of the centre (fixed seed), both cuts live one after the other, kept as replay runs bo26-old and bo26-new, so that the
// judge (evaluation/ortho-judge/judge.mjs --old=bo26-old --new=bo26-new) looks at the changed ones on the 2026 photo.
//   node evaluation/italy/bologna-2026/run.mjs [new run name, e.g. bo26-r15 after a change]
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { OUT } from "../../replay/paths.mjs";
const run = promisify(execFile);
let seed = 20261219;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const [lat0, lon0] = [44.4938, 11.3426];
const points = Array.from({ length: 30 }, (_, i) => {
  const r = 2000 * Math.sqrt(rnd()), a = 2 * Math.PI * rnd();
  return { id: i + 1, lat: +(lat0 + (r * Math.cos(a)) / 110574).toFixed(6), lon: +(lon0 + (r * Math.sin(a)) / (111320 * Math.cos((lat0 * Math.PI) / 180))).toFixed(6) };
});
const rows = [];
for (const p of points) {
  const NEW = process.argv[2] || "bo26-new";
  for (const [run_, sw] of [["bo26-old", "bo2026=0"], [NEW, "bo2026=1"]]) {
    const file = path.join(OUT, run_, `${p.id}.json`);
    if (fs.existsSync(file)) continue;
    try {
      await run("node", ["evaluation/live-cut.mjs", String(p.lat), String(p.lon), `--save=${file}`, ...(sw ? [`--switches=${sw}`] : [])], { timeout: 120000, maxBuffer: 8 << 20 });
    } catch (e) { console.error(p.id, String(e.message).slice(0, 120)); }
    await new Promise((r) => setTimeout(r, 500));
  }
  const read = (r) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, r, `${p.id}.json`), "utf8")); } catch { return null; } };
  const o = read("bo26-old"), n = read(process.argv[2] || "bo26-new");
  const str = (x) => (x?.existing?.segments || []).map((s) => `${s.type} ${s.width}`).join(" | ");
  const width = (x) => (x?.existing?.segments || []).reduce((s, g) => s + g.width, 0);
  rows.push({ id: p.id, src: n?.cut?.sources?.orthoCity, changed: str(o) !== str(n), same: (o?.existing?.segments || []).map((s) => s.type).join() === (n?.existing?.segments || []).map((s) => s.type).join(), dw: +(width(n) - width(o)).toFixed(2), old: str(o), new: str(n) });
  console.log(JSON.stringify(rows.at(-1)));
}
fs.writeFileSync(new URL(`results${process.argv[2] ? "-" + process.argv[2] : ""}.json`, import.meta.url), JSON.stringify(rows, null, 1));
const ch = rows.filter((r) => r.changed);
console.log(`${rows.length} cuts, ${rows.filter((r) => r.src === "it-bo26").length} read 2026; changed ${ch.length} (composition ${ch.filter((r) => !r.same).length}), mean |Δ width| ${(ch.reduce((s, r) => s + Math.abs(r.dw), 0) / (ch.length || 1)).toFixed(2)} m`);
