// Which cuts of two Node replay runs (evaluation/replay/node.mjs) differ in their profile, and how (Bára 29. 11. 2026:
// the parking branch with hatching, ?aimodel=street-hatch, against the old one): per cut the parts of both profiles in
// short, whether the parking from the model (ai: true) came or went, and the city.
//   node evaluation/ai-segmentation/hatch-diff.mjs <run A> <run B> [out.json]
import fs from "node:fs";
import path from "node:path";
import { OUT as RUNS } from "../replay/paths.mjs";

const [a, b, out] = process.argv.slice(2);
const short = (s) => s.segments.map((x) => `${x.type}${x.ai ? "*" : ""} ${x.width}`).join(" | ");
const aiPark = (s) => s.segments.filter((x) => x.type === "parkovani" && x.ai).reduce((w, x) => w + x.width, 0);
const rows = [];
for (const f of fs.readdirSync(path.join(RUNS, a)).filter((x) => /^\d+\.json$/.test(x))) {
  const A = JSON.parse(fs.readFileSync(path.join(RUNS, a, f), "utf8")), B = JSON.parse(fs.readFileSync(path.join(RUNS, b, f), "utf8"));
  if (!A.stav || !B.stav || JSON.stringify(A.stav.segments) === JSON.stringify(B.stav.segments)) continue;
  rows.push({ id: A.id, city: A.cut?.city, name: A.cut?.name, cut: A.cut && { lat: A.cut.lat, lon: A.cut.lon, bearing: A.cut.bearing, wayId: A.cut.wayId },
    aiParkA: aiPark(A.stav), aiParkB: aiPark(B.stav), a: short(A.stav), b: short(B.stav) });
}
const by = {};
for (const r of rows) { const k = r.aiParkA > r.aiParkB ? "less" : r.aiParkA < r.aiParkB ? "more" : "same"; by[k] = (by[k] || 0) + 1; }
console.log(rows.length, "changed; model parking (width) less / more / same:", JSON.stringify(by));
if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 1));
