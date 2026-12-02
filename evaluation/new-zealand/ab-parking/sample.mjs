// The A/B sample of Christchurch's on-street parking (towns/newzealand-parking.js, ?chchpark; Bára 2. 12. 2026): 26 random
// stretches of the council's parking lines (ParkingOnStreetCasual, active, no clearway; 12 within 1.5 km of Cathedral Square, 14 within 8 km)
// and 8 random points of the city within 6 km as controls (most of them without a line near). Fixed seed.
//   node evaluation/new-zealand/ab-parking/sample.mjs > evaluation/new-zealand/ab-parking/sample.json
// Then in the app's page collect.js of ../ab: collectNz(POINTS, "chchpark"), and images.mjs with RESULTS.
const LAT0 = -43.5309, LON0 = 172.6366, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110574;
const URL_ = "https://gis.ccc.govt.nz/server/rest/services/OpenData/Road/FeatureServer/10/query?" + new URLSearchParams({
  where: "ServiceStatus='Active' AND Clearway='No' AND ParkingSpaces>=3", outFields: "ParkingSpaces", outSR: "4326", resultRecordCount: "2000", f: "geojson" });
const json = await (await fetch(URL_)).json();
let seed = 20261202;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mid = (f) => { const c = f.geometry.type === "LineString" ? f.geometry.coordinates : f.geometry.coordinates[0]; return c[Math.floor(c.length / 2)]; };
const km = (c) => Math.hypot((c[0] - LON0) * KX, (c[1] - LAT0) * KY) / 1000;
const pick = (list, n) => { const out = []; while (out.length < n && list.length) out.push(list.splice(Math.floor(rnd() * list.length), 1)[0]); return out; };
const feats = json.features.filter((f) => f.geometry?.coordinates?.length);
const near = pick(feats.filter((f) => km(mid(f)) <= 1.5), 12), far = pick(feats.filter((f) => km(mid(f)) > 1.5 && km(mid(f)) <= 8), 14);
const out = [...near, ...far].map((f, i) => ({ id: `ch${i + 1}`, town: "christchurch", kind: "line", lat: +mid(f)[1].toFixed(6), lon: +mid(f)[0].toFixed(6) }));
for (let i = 1; i <= 8; i++) {
  const r = 6000 * Math.sqrt(rnd()), a = 2 * Math.PI * rnd();
  out.push({ id: `cc${i}`, town: "christchurch", kind: "control", lat: +(LAT0 + (r * Math.cos(a)) / KY).toFixed(6), lon: +(LON0 + (r * Math.sin(a)) / KX).toFixed(6) });
}
console.log(JSON.stringify(out, null, 1));
