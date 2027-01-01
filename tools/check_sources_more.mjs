// The sources the weekly check did not ask until 1. 1. 2027 (Bára: "stránku, na které budeme moct monitorovat stav všech našich
// zdrojů"): an image of every orthophoto of the registry (app/public/ortho/registry.js), the parcels of every cadastre and the
// search of addresses. Each row has the shape of check_sources_lib.mjs check(). The requests are the app's own, one a source.
import { check } from "./check_sources_lib.mjs";

// A place each orthophoto has a photo of: lat, lon. An orthophoto without one fails the check's test.
const ITALY = [41.90072, 12.47703], PORTUGAL = [38.71093, -9.13847];
export const ORTHO_AT = {
  cuzk: [49.3961, 15.5912], brno: [49.1951, 16.6068], plzen: [49.7475, 13.3776], ipr: [50.0875, 14.4213],
  sk: [48.1486, 17.1077], at: [48.2048, 16.373], at19: [48.2048, 16.373], ch: [47.3748, 8.5361], nl: [52.36986, 4.89524], lu: [49.6116, 6.1296],
  "be-wal": [50.4669, 4.8675], "be-vl": [51.05497, 3.7262], pl: [52.2297, 21.0122], "pl-std": [52.2297, 21.0122], fr: [48.85682, 2.3545], cy: [35.1725, 33.3617],
  "it-agea2022": [38.1157, 13.3615], "it-agea2023": ITALY, "it-agea2024": [45.0703, 7.6869], "it-bo": [44.4949, 11.3426], "it-bo26": [44.4949, 11.3426], "it-mo": [44.6471, 10.9252],
  "it-to": [45.0703, 7.6869], "it-bz": [46.4983, 11.3548], ee: [59.4352, 24.75354], si: [46.0514, 14.506], "fi-tku": [60.45103, 22.25264], "fi-esp": [60.16099, 24.63404],
  "fi-hki": [60.16885, 24.94363], dk: [55.6761, 12.5683], mt: [35.8989, 14.5146], es: [40.4168, -3.7038], "pt-25": PORTUGAL, "pt-21": [41.1496, -8.611], "pt-18": PORTUGAL, "pt-sat": PORTUGAL,
  "de-BW": [48.7758, 9.1829], "de-BY": [48.1374, 11.5755], "de-BE": [52.51506, 13.39812], "de-BB": [52.3989, 13.0657], "de-HB": [53.0793, 8.8017], "de-HH": [53.5554, 9.99165],
  "de-HE": [50.1109, 8.6821], "de-MV": [53.6355, 11.4012], "de-NI": [52.3759, 9.732], "de-NW": [50.9375, 6.9603], "de-RP": [49.9929, 8.2473], "de-SH": [54.3233, 10.1228],
  "de-SL": [49.2402, 6.9969], "de-SN": [51.0504, 13.7373], "de-ST": [52.1205, 11.6276], "de-TH": [50.9787, 11.0328],
  "us-dc": [38.93277, -77.03686], "us-nyc": [40.72903, -74.00035], "us-ma": [42.35204, -71.08175], "ca-tor": [43.65889, -79.41646], nz: [-36.8485, 174.7633],
};
// The cadastres: the country, a street and the module's function of it.
export const PARCELS_AT = [
  { country: "CZ", name: "ruian", at: [49.3961, 15.5912] }, { country: "SK", name: "ugkk", at: [48.1486, 17.1077] }, { country: "DE", name: "alkis", at: [50.9375, 6.9603] },
  { country: "FR", name: "fr", at: [48.85682, 2.3545] }, { country: "ES", name: "es", at: [41.650391, -0.877306] }, { country: "NL", name: "nl", at: [52.36986, 4.89524] },
  { country: "US", name: "us", at: [40.72903, -74.00035] }, { country: "US", name: "us", at: [38.93277, -77.03686] },
];

const M = 20037508.34;
const merc = ([lat, lon]) => [(lon * M) / 180, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * M) / Math.PI];
const SIZE = 256, EMPTY = 2500; // px, bytes: an image of one colour is smaller
// The address of a small image of the source at its place.
export function imageUrl({ service: s, res = 0.2 }, at, { urlOf, tileUrlOf }) {
  const [x, y] = merc(at);
  if (s.type === "xyz") { const side = (2 * M) / 2 ** s.z; return tileUrlOf(s, Math.floor((x + M) / side), Math.floor((M - y) / side)); }
  const half = (SIZE * Math.max(res, 0.2)) / 2;
  return urlOf(s, [x - half, y - half, x + half, y + half].map((v) => +v.toFixed(2)), SIZE, SIZE);
}
const askImage = (url) => async () => {
  const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
  const type = r.headers.get("content-type") || "";
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const bytes = new Uint8Array(await r.arrayBuffer()), size = bytes.length;
  // (MassGIS sends its images as application/octet-stream: the first bytes say what it is, a JPEG or a PNG.)
  if (!type.startsWith("image/") && !(bytes[0] === 0xff && bytes[1] === 0xd8) && !(bytes[0] === 0x89 && bytes[1] === 0x50)) throw new Error(`místo snímku ${type || "nic"}`);
  if (size < EMPTY) throw new Error(`prázdný snímek (${size} B)`);
  return { ok: true };
};

const countryOf = (id) => ({ cuzk: "CZ", brno: "CZ", plzen: "CZ", ipr: "CZ", at19: "AT" })[id] || id.slice(0, 2).toUpperCase();
/** deps: { SOURCES, urlOf, tileUrlOf, parcels: { ruian, … } }. Returns the rows, one service after another. */
export async function moreChecks(deps, { pause } = {}) {
  const rows = [], add = async (city, name, country, run, need = false) => rows.push({ city, name, country, ...(await check(run, { need, pause })) });
  for (const s of Object.values(deps.SOURCES)) {
    const at = ORTHO_AT[s.id], name = "ortofoto";
    if (!at) { rows.push({ city: s.id, name, country: countryOf(s.id), state: "CHYBA", note: "chybí místo v ORTHO_AT (tools/check_sources_more.mjs)", hosts: [], requests: [], time: "" }); continue; }
    let url;
    try { url = imageUrl(s, at, deps); } catch (err) { url = null; rows.push({ city: s.id, name, country: countryOf(s.id), state: err.noKey ? "prázdné" : "CHYBA", note: err.noKey ? "kontrola nemá klíč" : err.message, hosts: [], requests: [], time: "" }); }
    if (url) await add(s.id, name, countryOf(s.id), askImage(url));
  }
  for (const p of PARCELS_AT) {
    const [lat, lon] = p.at, d = 0.0002;
    await add(p.country, "katastr (parcely)", p.country, async () => deps.parcels[p.name]([[lon - d, lat - d], [lon + d, lat + d]]), true);
  }
  await add("celý svět", "hledání adres", "", async () => { const r = await fetch("https://photon.komoot.io/api/?q=Praha&limit=1"); return r.json(); }, true);
  return rows;
}
