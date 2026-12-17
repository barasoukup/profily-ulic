// Melbourne: random cuts with the city's map and register of bays, and without (evaluation/australia/REPORT.md). One cut after another,
// the services' answers from data/live-cut-cache.   node evaluation/australia/ab/run.mjs [count]
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const rings = JSON.parse(fs.readFileSync(new URL("../../../app/public/towns-au.json", import.meta.url), "utf8")).melbourne;
const inside = (x, y) => rings.reduce((c, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, false);
let seed = 20261217;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const VARIANTS = { map: "", osm: "&melbourne=0", nobays: "&melbournepark=0", nolanes: "&off=baylanes" };
const out = [];
for (let n = +(process.argv[2] || 40); n > 0;) {
  const x = 144.895 + rnd() * 0.1, y = -37.85 + rnd() * 0.08;
  if (!inside(x, y)) continue;
  n--;
  const row = { at: [+y.toFixed(5), +x.toFixed(5)] };
  for (const [k, s] of Object.entries(VARIANTS)) {
    try {
      const lines = execFileSync("node", ["evaluation/live-cut.mjs", y.toFixed(5), x.toFixed(5), `--switches=osm=pack${s}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60000 }).split("\n");
      row.street = lines[0].split(" · ")[0]; row[`${k}Note`] = lines[0].split(" · ")[1] || ""; row[k] = lines[1];
    } catch (e) { row[k] = null; row.error = String(e.message).slice(0, 80); }
  }
  out.push(row);
}
fs.writeFileSync(new URL("cuts.json", import.meta.url), JSON.stringify(out, null, 1));
for (const r of out) {
  console.log(`${r.at} ${r.street || "-"} | ${(r.mapNote || "").slice(0, 60)}\n  map ${r.map}`);
  for (const k of ["osm", "nobays", "nolanes"]) if (r[k] !== r.map) console.log(`  ${k} ${r[k]}`);
}
