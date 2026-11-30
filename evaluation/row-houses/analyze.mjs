// Join the sample (sample*-XX.json) with the judges' counts (j1*.json first judge, j2*.json second): node analyze.mjs <scratch dir>
import fs from "node:fs";
import path from "node:path";
const S = process.argv[2], HERE = path.dirname(new URL(import.meta.url).pathname);
const rows = fs.readdirSync(HERE).filter((f) => /^sample.*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(HERE, f))).rows);
const J = (a) => ({ ...JSON.parse(fs.readFileSync(path.join(S, `${a}a.json`))), ...JSON.parse(fs.readFileSync(path.join(S, `${a}b.json`))) });
const j1 = J("j1"), j2 = J("j2");
const total = (j) => (j && j.floors != null ? j.floors + (j.attic ? 0.5 : 0) : null);
const out = [];
for (const r of rows) {
  const a = j1[r.id], b = j2[r.id];
  if (a?.floors == null || b?.floors == null) continue;
  out.push({ ...r, f1: a.floors, f2: b.floors, truth: (a.floors + b.floors) / 2, attic: !!(a.attic || b.attic), kind: a.kind === b.kind ? a.kind : `${a.kind}/${b.kind}`, agree: Math.abs(a.floors - b.floors) <= 1 });
}
fs.writeFileSync(path.join(HERE, "labelled.json"), JSON.stringify(out, null, 1));
console.log("rows", rows.length, "labelled", out.length, "judges within 1:", out.filter((o) => o.agree).length);
console.log("judge diff mean abs", (out.reduce((s, o) => s + Math.abs(o.f1 - o.f2), 0) / out.length).toFixed(2));
