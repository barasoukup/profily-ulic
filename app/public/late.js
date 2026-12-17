// What only a cut (or the map) on another continent needs, asked for when it is there (Bára 25. 11. 2026: almost nothing more for a
// visitor of Europe): North America (the borders and the messages of the USA and Canada, states-america.json; their cities'
// boundaries, towns-us.json, towns-ca.json; their modules, america.js) and, since 1. 12. 2026, Oceania (New Zealand:
// states-oceania.json, towns-nz.json, oceania.js). Each region's box lies far from every place of Europe the app has (the Azores
// end at 31.3° W; New Zealand's main islands lie east of 166° E); since 17. 12. 2026 Australia (Melbourne: states-australia.json,
// towns-au.json, australia.js), a region of its own, so that neither loads the other's borders.
import { staleImport } from "./stale.js";

// Each region: its box [lon0, lat0, lon1, lat1], its module (exporting takeRegion(states, ...towns)) and its files.
const REGIONS = [
  { id: "america", box: [-170, 14, -50, 84], load: () => import("./america.js"), files: ["states-america.json", "towns-us.json", "towns-ca.json"] },
  { id: "oceania", box: [165, -48, 179.5, -33], load: () => import("./oceania.js"), files: ["states-oceania.json", "towns-nz.json"] },
  { id: "australia", box: [112, -44, 154.5, -10], load: () => import("./australia.js"), files: ["states-australia.json", "towns-au.json"] },
];
// The states' rough boxes (countries/US.js, CA.js, NZ.js, AU.js bounds; validate.js, before they are loaded): the USA's spans all its
// metros (San Francisco to New York and Boston; a further metro widens it); New Zealand's the North and South Islands and
// Stewart Island (not the Chatham Islands across 180°); Australia's the City of Melbourne.
export const LATE_BOUNDS = { US: [-123.2, 37.6, -70.6, 42.8], CA: [-79.95, 43.45, -78.95, 44.05], NZ: [166, -47.8, 178.9, -34.1],
  AU: [144.88, -37.87, 145.01, -37.76] };
const inBox = ([x0, y0, x1, y1], lat, lon) => lon >= x0 && lon <= x1 && lat >= y0 && lat <= y1;
const regionAt = (lat, lon) => REGIONS.find((r) => inBox(r.box, lat, lon));
export const isLate = (lat, lon) => !!regionAt(lat, lon);
// The late region of a place ("america", "oceania"), null in Europe.
export const lateRegion = (lat, lon) => regionAt(lat, lon)?.id ?? null;
const jobs = {}, done = new Set();
const after = [];
// Is the place's state known (at once for Europe)?
export const lateReady = (lat, lon) => { const r = regionAt(lat, lon); return !r || done.has(r.id); };
// f(towns, states) once a region is loaded (its towns' and its states' rings).
export const onLate = (f) => { after.push(f); };
// Everything of the place's continent loaded; rejects when a part did not come (asked again next time).
export function ensurePlace(lat, lon) {
  const r = regionAt(lat, lon);
  if (!r || done.has(r.id)) return Promise.resolve();
  return (jobs[r.id] ??= Promise.all([r.load().catch(staleImport), ...r.files.map((f) => fetch(f).then((res) => { if (!res.ok) throw new Error(`${f} ${res.status}`); return res.json(); }))])
    .then(([m, states, ...towns]) => { m.takeRegion(states, ...towns); done.add(r.id); for (const f of after) f(Object.assign({}, ...towns), states); })
    .catch((err) => { delete jobs[r.id]; throw err; }));
}
