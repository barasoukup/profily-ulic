// Share of exact lane counts per group: by width (plain), with the hatching subtracted (cut), the roundabouts left out.
//   node evaluation/lane-hatch/report.mjs <hidden.json>...     (the lists of cuts.json: rows carry their group)
//   node evaluation/lane-hatch/report.mjs --losses <hidden.json>...   (losses.json: the hatching metres found and the counts)
// The rows of the replay samples (sample.json …) have no group: the probe does not know the state, so Czechia is sample-cz and Prague and Brno
// of sample, North America the US and CA cuts of sample-states.
import fs from "node:fs";
const args = process.argv.slice(2), LOSSES = args.includes("--losses"), files = args.filter((a) => !a.startsWith("--"));
const states = JSON.parse(fs.readFileSync(new URL("../replay/sample-states.json", import.meta.url), "utf8"));
const rows = files.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")).map((r) => ({ ...r,
  group: r.group || (/cz\.json$/.test(f) || (/eu\.json$/.test(f) && ["praha", "brno"].includes(r.town)) ? "CZ"
    : /st\.json$/.test(f) ? (["US", "CA"].includes(states.find((p) => p.id === r.id)?.country) ? "North America" : "rest of Europe") : "rest of Europe") })));
if (LOSSES) {
  for (const r of rows) console.log((r.loss || "?").padEnd(26), `width ${r.width.toFixed(1)} m, ${r.oneway ? "one-way" : "two-way"}${r.roundabout ? ", roundabout" : ""}: hatching ${r.hatch == null ? "no reading" : r.hatch.toFixed(1) + " m"}, count by width ${r.plain} -> with hatching ${r.cut}${r.truth != null ? ` (OSM ${r.truth})` : ""}`);
  process.exit(0);
}
const MAIN = new Set(["motorway", "trunk", "primary", "secondary"]);
function show(name, set) {
  const n = set.length;
  if (!n) { console.log(name.padEnd(34), "0"); return; }
  const ok = (k, rs) => rs.filter((r) => r[k] === r.truth).length;
  const nr = set.filter((r) => !r.roundabout);
  const pct = (a, b) => `${a}/${b} ${(100 * a / b).toFixed(0)} %`;
  console.log(name.padEnd(34), `n=${n}`, `plain ${pct(ok("plain", set), n)}`, `| no roundabouts (${nr.length}) plain ${pct(ok("plain", nr), nr.length)}, hatch ${pct(ok("cut", nr), nr.length)}`,
    `| changed by hatch ${set.filter((r) => r.cut !== r.plain).length} (better ${set.filter((r) => r.cut !== r.plain && r.cut === r.truth).length}, worse ${set.filter((r) => r.cut !== r.plain && r.plain === r.truth).length})`);
}
const counted = rows.filter((r) => r.truth != null);
for (const g of ["CZ", "rest of Europe", "North America", null]) {
  const gs = counted.filter((r) => !g || r.group === g);
  for (const [label, f] of [["all", () => true], ["main (primary and up)", (r) => MAIN.has(r.highway)], ["with hatch reading", (r) => r.hatch != null], ["hatch >= 1 m", (r) => r.hatch >= 1]]) show(`${g || "ALL"} ${label}`, gs.filter(f));
}
