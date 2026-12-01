// The A/B sample of Wellington City Council's kerb lines (towns/newzealand.js, ?wcckerb; Bára 1. 12. 2026): 50 random points with a
// fixed seed within 2 km of Wellington's centre (Lambton Quay) and 4 in Auckland (a control: the switch must change nothing there).
//   node evaluation/new-zealand/ab/sample.mjs > evaluation/new-zealand/ab/sample.json
// Then in the app's page (http://localhost:<port>/?osm=pack) collect.js: each point cut with ?wcckerb=0 (A) and ?wcckerb=1 (B).
let seed = 20261201;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TOWNS = [["wellington", -41.2865, 174.7762, 50, 2000], ["auckland", -36.8485, 174.7633, 4, 1500]];
const out = [];
for (const [town, lat0, lon0, n, R] of TOWNS) {
  for (let i = 1; i <= n; i++) {
    const r = R * Math.sqrt(rnd()), a = 2 * Math.PI * rnd();
    out.push({ id: `${town.slice(0, 2)}${i}`, town, lat: +(lat0 + (r * Math.cos(a)) / 110574).toFixed(6), lon: +(lon0 + (r * Math.sin(a)) / (111320 * Math.cos((lat0 * Math.PI) / 180))).toFixed(6) });
  }
}
console.log(JSON.stringify(out, null, 1));
