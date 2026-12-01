// The hidden-lanes test of the lane-count rule (Bára 1. 12. 2026): on the roadways of the replay samples whose lanes OSM counts,
// the count by width (lanes.js countByWidth) without and with the hatching of the hatch model (?aihatch=1) subtracted,
// against the OSM count. The probe is lanes.js's, switched on by ?lanesbywidth=test (the app's lanes are not changed by it).
//   node evaluation/lane-hatch/hidden.mjs <sample> <out.json> [--switches='aihatch=1']
// then node evaluation/lane-hatch/report.mjs <out.json>...
import fs from "node:fs";
import path from "node:path";
import { DATA } from "../replay/paths.mjs";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [SAMPLE, OUTF] = args.filter((a) => !a.startsWith("--"));
const HERE = path.dirname(new URL(import.meta.url).pathname);
const SEARCH = `replay=play&run=lh-${SAMPLE}&sample=${SAMPLE}&lang=cs&osm=pack&lanesbywidth=test${opt("switches") ? "&" + opt("switches") : ""}`;
const all = JSON.parse(fs.readFileSync(path.join(HERE, "..", "replay", `${SAMPLE}.json`), "utf8"));
const { startPlayer } = await import("../replay/node-player.mjs");
const { play } = await startPlayer({ data: DATA, search: SEARCH });
let cur = [];
const rows = [];
globalThis.__lanesProbe = (r) => cur.push(r);
for (const p of all) {
  cur = [];
  await play(p, p.rec || `${SAMPLE}:${p.id}`);
  // the last derivation of each roadway (the estimate derives again, with the hatching)
  const last = new Map();
  for (const r of cur) last.set(`${r.s.toFixed(1)}:${r.e.toFixed(1)}`, r);
  for (const r of last.values()) rows.push({ id: p.id, town: p.town, ...r });
}
fs.writeFileSync(OUTF, JSON.stringify(rows));
console.log(SAMPLE, rows.length, "roadways");
process.exit(0);
