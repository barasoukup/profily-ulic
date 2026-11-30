// Searches the simplest floor rule on labelled.json (analyze.mjs): error of the constant 5, 3, and rules by the footprint, the average part of the block and the density round. node rules.mjs
import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync(new URL("./labelled.json", import.meta.url))).map((r) => ({ ...r, T: r.truth + (r.attic ? 1 : 0), part: r.block.area / r.block.parts }));
const big = (r) => r.kmBig < 4 && r.around.built >= 0.25;
const stat = (rs, f) => { const e = rs.map((r) => Math.abs(f(r) - r.T)); return rs.length ? `${(e.reduce((a, b) => a + b, 0) / rs.length).toFixed(2)}/${Math.round((100 * e.filter((x) => x <= 1).length) / rs.length)}%` : "-"; };
const line = (name, f) => console.log(name.padEnd(34), "all", stat(rows, f), "| dense", stat(rows.filter(big), f), "| small", stat(rows.filter((r) => !big(r)), f), "| DE", stat(rows.filter((r) => r.iso === "DE"), f));
console.log("n", rows.length, "dense", rows.filter(big).length, "mean truth", (rows.reduce((a, r) => a + r.T, 0) / rows.length).toFixed(2));
line("const 5", () => 5); line("const 3", () => 3); line("const 4", () => 4);
for (const [fa, pa, bu] of [[250, 250, 0.25], [300, 300, 0.25], [200, 200, 0.2], [250, 400, 0.3], [300, 300, 0.3], [350, 350, 0.3]]) line(`low=3 if part<=${pa}&built<=${bu} else 5`, (r) => (r.part <= pa && r.around.built <= bu ? 3 : 5));
for (const [pa, bu] of [[250, 0.25], [300, 0.3], [250, 0.35], [400, 0.3]]) line(`low=3 if part<=${pa}|built<=${bu} else5`, (r) => (r.part <= pa || r.around.built <= bu ? 3 : 5));
for (const lim of [150, 200, 250, 300, 400]) line(`3 if footprint<=${lim} else 5`, (r) => (r.footprint <= lim ? 3 : 5));
for (const lim of [0.15, 0.2, 0.25, 0.3, 0.35]) line(`3 if built<=${lim} else 5`, (r) => (r.around.built <= lim ? 3 : 5));
console.log("--- by feature bins (mean truth, n)");
const bin = (name, key, cuts) => { for (let i = 0; i <= cuts.length; i++) { const rs = rows.filter((r) => key(r) >= (cuts[i - 1] ?? -1) && key(r) < (cuts[i] ?? 1e9)); console.log(name, cuts[i - 1] ?? "-", "..", cuts[i] ?? "+", "n", rs.length, "T", (rs.reduce((a, r) => a + r.T, 0) / (rs.length || 1)).toFixed(2)); } };
bin("built", (r) => r.around.built, [0.15, 0.2, 0.25, 0.3, 0.4]);
bin("part", (r) => r.part, [100, 150, 200, 300, 500]);
bin("footprint", (r) => r.footprint, [100, 150, 200, 300, 500]);
bin("parts", (r) => r.block.parts, [2, 4, 8, 16]);
console.log("--- two and three levels, whole sample and the two halves (odd / even position)");
const half = (k) => rows.filter((_, i) => i % 2 === k);
const rules = {
  "3 if built<=.25 else 4": (r) => (r.around.built <= 0.25 ? 3 : 4),
  "3 if built<=.2 else 4": (r) => (r.around.built <= 0.2 ? 3 : 4),
  "3 if built<=.3 else 4": (r) => (r.around.built <= 0.3 ? 3 : 4),
  "3 if built<=.25, 5 if built>.4, else 4": (r) => (r.around.built <= 0.25 ? 3 : r.around.built > 0.4 ? 5 : 4),
  "3 if built<=.25 else 4 (5 if parts>=16)": (r) => (r.around.built <= 0.25 ? 3 : r.block.parts >= 16 ? 5 : 4),
  "3 if built<=.25 (4 if part<=100 | parts<=1 ->3)": (r) => (r.around.built <= 0.25 ? 3 : 4),
};
for (const [n, f] of Object.entries(rules)) console.log(n.padEnd(42), "all", stat(rows, f), "| A", stat(half(0), f), "| B", stat(half(1), f), "| dense", stat(rows.filter(big), f), "| small", stat(rows.filter((r) => !big(r)), f));
for (const [n, f] of [["const 5", () => 5], ["const 4", () => 4], ["const 3", () => 3]]) console.log(n.padEnd(42), "all", stat(rows, f), "| A", stat(half(0), f), "| B", stat(half(1), f));
