// Compares results.json (run.mjs): AGEA (?agea=1) and no orthophoto (?ortho=0) against the town's own orthophoto, per town.
//   node evaluation/italy/agea/compare.mjs [--list]
import fs from "node:fs";
const R = Object.values(JSON.parse(fs.readFileSync(new URL("results.json", import.meta.url), "utf8")));
const parts = (s) => (s || "").split(" | ").map((x) => x.split(" ")).filter((x) => x.length >= 2).map(([type, w]) => ({ type, w: +w }));
const ROAD = /lane|bus|tram|parking|shoulder|cycle_lane|sharrow|median/;
const kind = (t) => (ROAD.test(t) ? "R" : /sidewalk|paved|shared_path|cycle_track|platform/.test(t) ? "W" : "G");
const total = (p) => p.reduce((a, x) => a + x.w, 0), road = (p) => p.filter((x) => ROAD.test(x.type)).reduce((a, x) => a + x.w, 0);
const score = (ref, b) => {
  const same = ref.map((x) => x.type).join() === b.map((x) => x.type).join(), coarse = ref.map((x) => kind(x.type)).join() === b.map((x) => kind(x.type)).join();
  return { same, coarse, dTotal: Math.abs(total(ref) - total(b)), dRoad: Math.abs(road(ref) - road(b)), lanes: ref.filter((x) => /lane/.test(x.type)).length === b.filter((x) => /lane/.test(x.type)).length };
};
const rows = {}, list = process.argv.includes("--list");
for (const r of R) {
  if (!r.city?.profile || r.city.sources?.orthoCity == null || !r.agea?.sources?.orthoCity?.startsWith("it-agea")) { if (list) console.log("skip", r.id, r.city?.sources?.orthoCity, r.agea?.sources?.orthoCity ?? r.agea?.error); continue; }
  const ref = parts(r.city.profile);
  for (const [k, v] of [["agea", r.agea], ["none", r.none]]) {
    const s = score(ref, parts(v.profile)); (rows[`${r.town}|${k}`] ||= []).push(s); (rows[`ALL|${k}`] ||= []).push(s);
  }
  if (list && r.agea.profile !== r.city.profile) console.log(`${r.id}\n  město ${r.city.profile}\n  AGEA  ${r.agea.profile}\n  bez   ${r.none.profile}`);
}
const pct = (a, f) => `${Math.round((100 * a.filter(f).length) / a.length)} %`, mean = (a, f) => (a.reduce((s, x) => s + f(x), 0) / a.length).toFixed(2);
console.log("místo|varianta  řezů  stejné složení  stejné druhy  stejně pruhů  Δ šířka ulice  Δ šířka vozovky (m, průměr)");
for (const [k, a] of Object.entries(rows).sort()) console.log(k.padEnd(16), String(a.length).padStart(4), pct(a, (x) => x.same).padStart(8), pct(a, (x) => x.coarse).padStart(10), pct(a, (x) => x.lanes).padStart(10), mean(a, (x) => x.dTotal).padStart(10), mean(a, (x) => x.dRoad).padStart(10));
// Cut by cut: is AGEA closer to the town's photo than no photo (the street's and the roadway's width together; 0.3 m is a tie)?
const pairs = R.filter((r) => r.city?.sources?.orthoCity && r.agea?.sources?.orthoCity?.startsWith("it-agea")).map((r) => {
  const ref = parts(r.city.profile), a = score(ref, parts(r.agea.profile)), n = score(ref, parts(r.none.profile));
  const d = n.dTotal + n.dRoad - (a.dTotal + a.dRoad);
  return a.same !== n.same ? (a.same ? 1 : -1) : d > 0.3 ? 1 : d < -0.3 ? -1 : 0;
});
console.log(`AGEA blíž ortofotu města: ${pairs.filter((x) => x > 0).length}, dál: ${pairs.filter((x) => x < 0).length}, stejně: ${pairs.filter((x) => x === 0).length}`);
