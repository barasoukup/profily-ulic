// Melbourne: what the city's trees, furniture, terraces and building census change (evaluation/australia/REPORT.md): the same points
// with and without them.   node evaluation/australia/ab/street.mjs   (after ab/run.mjs, whose cuts with the map it takes)
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const cuts = JSON.parse(fs.readFileSync(new URL("cuts.json", import.meta.url), "utf8")).filter((r) => r.map && r.map !== r.osm).map((r) => r.at);
const more = [[-37.81065, 144.95988], [-37.8141, 144.9631], [-37.815, 144.9667], [-37.799, 144.9675], [-37.7985, 144.969], [-37.795, 144.929], [-37.801, 144.953], [-37.8205, 144.949], [-37.8155, 144.9705], [-37.8085, 144.9665]];
const ask = (at, s) => JSON.parse(execFileSync("node", ["evaluation/live-cut.mjs", ...at.map(String), "--items", `--switches=osm=pack${s}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 90000 }).split("\n").find((l) => l.startsWith("{")));
const out = [];
for (const at of [...more, ...cuts]) {
  try {
    const row = { at, new: ask(at, ""), old: ask(at, "&melbournepoints=0&melbournecafe=0&melbournefloors=0") };
    out.push(row);
    const it = (c) => c.items.join(" ") || "-", h = (c) => c.houses.join(" / ");
    console.log(`${at} ${row.new.name}\n  bylo ${it(row.old)} | ${h(row.old)}\n  je   ${it(row.new)} | ${h(row.new)}`);
  } catch (e) { console.log(at, String(e.message).slice(0, 100)); }
}
fs.writeFileSync(new URL("street.json", import.meta.url), JSON.stringify(out, null, 1));
