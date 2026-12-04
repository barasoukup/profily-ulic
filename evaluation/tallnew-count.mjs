// How many end houses of the recorded samples change their look with ?off=tallnew (a house of 7+ floors, no known
// year, in the inner city: a newer house, not a tenement; Bára 4. 12. 2026). Reads a replay run (measure_change's
// "…-new") and draws nothing: the look of each end, with and without the switch.
//   node evaluation/tallnew-count.mjs <run folder name>…
import fs from "node:fs";
import path from "node:path";
import { OUT } from "./replay/paths.mjs";

globalThis.PROFILY_OPTS = {};
const { setCity } = await import("../app/public/city.js");
const { buildingStyle } = await import("../app/public/draw/buildings/style.js");
let ends = 0;
const changed = [];
for (const run of process.argv.slice(2)) {
  const dir = path.join(OUT, run);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    let out;
    try { out = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
    const e = out?.existing?.edges, city = out?.cut?.city;
    if (!e || !city) continue;
    setCity(city);
    for (const k of ["leftInfo", "rightInfo"]) {
      const info = e[k];
      if (!info) continue;
      ends++;
      globalThis.PROFILY_OPTS = {};
      const now = buildingStyle(info);
      globalThis.PROFILY_OPTS = { off: "tallnew" };
      const was = buildingStyle(info);
      if (now !== was) changed.push(`${run}/${f} ${city} ${k}: ${was} → ${now} (${info.levels || "?"} podl., výška ${info.height ?? "?"})`);
    }
  }
}
console.log(`${ends} konců s domem, změněno ${changed.length}`);
for (const c of changed) console.log("  " + c);
