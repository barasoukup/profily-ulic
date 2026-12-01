// Share of exact lane counts per group: by width (plain), with the hatching subtracted (cut), the roundabouts left out.
//   node evaluation/lane-hatch/report.mjs <hidden.json>...
import fs from "node:fs";
// The probe does not know the state: Czechia is sample-cz and Prague and Brno of sample, North America the US and CA cuts of sample-states.
const states = JSON.parse(fs.readFileSync(new URL("../replay/sample-states.json", import.meta.url), "utf8"));
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")).map((r) => ({ ...r,
  country: /cz\.json$/.test(f) || (/eu\.json$/.test(f) && ["praha", "brno"].includes(r.town)) ? "CZ" : /st\.json$/.test(f) ? states.find((p) => p.id === r.id)?.country : "EU" })));
const NA = new Set(["US", "CA"]);
const group = (r) => (r.country === "CZ" ? "CZ" : NA.has(r.country) ? "North America" : "rest of Europe");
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
for (const g of ["CZ", "rest of Europe", "North America", null]) {
  const gs = rows.filter((r) => !g || group(r) === g);
  for (const [label, f] of [["all", () => true], ["main (primary and up)", (r) => MAIN.has(r.highway)], ["with hatch info", (r) => r.hatch != null], ["hatch >= 1 m", (r) => r.hatch >= 1]]) show(`${g || "ALL"} ${label}`, gs.filter(f));
}
