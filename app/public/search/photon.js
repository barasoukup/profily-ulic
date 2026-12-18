import { closedAt } from "../city.js";
import { looksViennese } from "./wien.js";
import { norm } from "./text.js";
// Address search in Austria outside Vienna's own data (Bára 16. 11. 2026), in Germany, Switzerland and Liechtenstein (17. 11. 2026): Photon of komoot (photon.komoot.io, built
// on OpenStreetMap, CORS, fair use: search.js asks with its debounce and cancelling, at most one query a pause in
// typing). Only the results of the asked states (countrycode AT, DE, CH, LI). The items look like RÚIAN's (text, type Ulice / AdresniMisto /
// Obec) so rank.js ranks them together; at carries the point and the street for the cut.
export const PHOTON = "https://photon.komoot.io/api/";
const MAX = 15;
// The states' boxes (the results are filtered by their country code as well).
// Switzerland and Liechtenstein (17. 11. 2026): their places in their own language (lang "default": Genève, Lugano,
// not Genf, Lauis).
const BOX = { SM: [12.40, 43.89, 12.52, 44.0], VA: [12.44, 41.9, 12.46, 41.91], AT: [9.53, 46.37, 17.16, 49.02], DE: [5.86, 47.27, 15.04, 55.06], CH: [5.95, 45.81, 10.5, 47.81], LI: [9.47, 47.04, 9.64, 47.28], BE: [2.5, 49.49, 6.41, 51.51], LU: [5.73, 49.44, 6.53, 50.19], PL: [14.1, 49.0, 24.2, 54.9], PT: [-31.3, 32.6, -6.18, 42.16], MC: [7.40, 43.72, 7.44, 43.76], CY: [32.2, 34.5, 34.65, 35.75], MT: [13.9, 35.5, 14.9, 36.35], IT: [6.6, 35.4, 18.6, 47.1], SI: [13.37, 45.42, 16.61, 46.88], FI: [19.08, 59.45, 31.59, 70.1], DK: [8.07, 54.55, 15.2, 57.76], LT: [20.93, 53.89, 26.84, 56.45], CZ: [12.09, 48.55, 18.86, 51.06], SK: [16.84, 47.73, 22.57, 49.61], US: [-122.62, 37.64, -70.65, 42.74], CA: [-79.95, 43.45, -78.95, 44.05], NZ: [166, -47.8, 178.9, -34.1], AU: [144.88, -37.87, 145.01, -37.76] };
// The USA and Canada (24. and 25. 11. 2026): only the metros of Washington, New York, Boston, San Francisco and Toronto
// (the box of one metro of the USA, METROS below; the places of the box outside the metro closed: closedAt),
// the names as they are (English).
// Belgium and Luxembourg (20. 11. 2026): their places in their own languages too (Bruxelles / Brussel, Liège).
const NATIVE = new Set(["CH", "LI", "BE", "LU", "PL", "PT", "MC", "CY", "MT", "IT", "SM", "VA", "SI", "FI", "DK", "LT", "US", "CA", "NZ", "AU"]);
// A state of metros (the USA, 26. 11. 2026): the query is asked in the box of one metro, not of the state. The USA's box from
// Washington to Boston held Philadelphia and Baltimore, whose results took the limit of 20 before the closed places were
// dropped (the hostile review: little or nothing found), and San Francisco only with the map's centre in it. Photon is fair
// use, one query a pause in typing (search.js), so not one query a metro; nor one without a box and a higher limit: the
// whole USA would answer a "Main Street" with places almost all outside the metros. So one query with the box of the metro
// the query names (its city or a borough), else of the one the map's centre is in, else of the nearest to it; the box's
// places outside the metro are dropped by closedAt (New Jersey in New York's). Boxes from the metros' rings
// (states-america.json, tools/build_boundaries.mjs METROS).
export const METROS = {
  US: {
    dc: { box: [-77.54, 38.54, -76.67, 39.35], names: ["washington", "d\\.? ?c\\.?", "arlington", "alexandria", "bethesda", "silver spring"] },
    nyc: { box: [-74.26, 40.48, -73.7, 40.92], names: ["new york", "nyc", "manhattan", "brooklyn", "queens", "bronx", "staten island"] },
    sf: { box: [-122.62, 37.64, -122.28, 37.93], names: ["san francisco", "sf"] },
    boston: { box: [-71.9, 41.99, -70.65, 42.74], names: ["boston", "cambridge", "somerville", "brookline", "quincy", "newton"] },
  },
};
// Where the query names the metro: its last place name that is not a street's (Washington Street in Boston, Boston Post
// Road in the Bronx), -1 where none.
const STREET_WORD = "street|st|avenue|ave|road|rd|boulevard|blvd|place|pl|square|sq|drive|dr|lane|ln|way|parkway|pkwy|terrace|ter|court|ct|circle|cir|post|heights|park|highway|hwy|turnpike|pike|bridge";
const namedAt = (m, q) => Math.max(-1, ...[...q.matchAll(new RegExp(`\\b(${m.names.join("|")})\\b(?!\\.?\\s+(${STREET_WORD})\\b)`, "gi"))].map((x) => x.index));
const inBox = (b, near) => !!near && near[1] >= b[0] && near[1] <= b[2] && near[0] >= b[1] && near[0] <= b[3];
const toBox = (b, near) => Math.hypot(Math.max(b[0] - near[1], 0, near[1] - b[2]) * Math.cos((near[0] * Math.PI) / 180), Math.max(b[1] - near[0], 0, near[0] - b[3]));
export function metroBox(country, near = null, q = "") {
  const list = Object.values(METROS[country] || {});
  if (!list.length) return BOX[country];
  const named = list.map((m) => [namedAt(m, q), m]).filter(([i]) => i >= 0).sort((a, b) => b[0] - a[0])[0]?.[1];
  return (named || list.find((m) => inBox(m.box, near))
    || (near ? list.reduce((a, m) => (toBox(m.box, near) < toBox(a.box, near) ? m : a)) : list[0])).box;
}
const boxOf = (countries, near = null, q = "") => {
  const b = countries.map((c) => metroBox(c, near, q));
  return [Math.min(...b.map((x) => x[0])), Math.min(...b.map((x) => x[1])), Math.max(...b.map((x) => x[2])), Math.max(...b.map((x) => x[3]))];
};
// A query that is likely German or Austrian (asked of Photon where the map shows neither and nothing else was found).
export const looksGerman = (text) => /ß|stra(ss|ß)e\b|str\.|platz\b|allee\b|gasse\b|\bberlin|münchen|hamburg|köln|frankfurt|leipzig|dresden|stuttgart|düsseldorf|nürnberg|hannover|bremen|zürich|basel|bern\b|luzern|winterthur|st\. ?gallen|vaduz/i.test(text);

const TOWN = new Set(["city", "town", "village", "hamlet", "suburb", "municipality"]);
// closed: is a point where the app makes no profile (city.js closedAt: Oakville, Oshawa, Italy beyond its orthophotos).
export function parsePhoton(json, countries = ["AT"], closed = null) {
  const out = [];
  for (const f of json?.features || []) {
    const p = f.properties || {}, c = f.geometry?.coordinates;
    if (!countries.includes(p.countrycode) || !c || closed?.(c[1], c[0])) continue;
    const town = [p.postcode, p.city || p.town || p.village || p.district].filter(Boolean).join(" ");
    if (p.housenumber && p.street) out.push({ text: `${p.street} ${p.housenumber}, ${town}`, type: "AdresniMisto", at: { lon: c[0], lat: c[1], street: p.street } });
    else if (p.osm_key === "highway" && p.name) out.push({ text: `${p.name}, ${town}`, type: "Ulice", at: { lon: c[0], lat: c[1], street: p.name } });
    else if (p.osm_key === "place" && TOWN.has(p.osm_value) && p.name) out.push({ text: p.state ? `${p.name} (${p.state})` : p.name, type: "Obec", at: { lon: c[0], lat: c[1] } });
  }
  // One item a text (Photon gives a street once for each of its pieces).
  const seen = new Set();
  return out.filter((it) => !seen.has(it.text) && seen.add(it.text)).slice(0, MAX);
}

// near: [lat, lon] of the map's centre, so a common street name (Hauptstraße) comes from around it first (the review).
export async function findPhoton(text, getJSON, signal, countries = ["AT"], near = null, closed = closedAt) {
  const q = String(text || "").trim();
  if (q.length < 3 || !countries.length) return [];
  return parsePhoton(await getJSON(`${PHOTON}?${new URLSearchParams({ q, limit: "20", lang: countries.every((c) => NATIVE.has(c)) ? "default" : "de", bbox: boxOf(countries, near, q).join(","), ...(near && { lat: near[0].toFixed(4), lon: near[1].toFixed(4) }) })}`, signal), countries, closed);
}

// Any of the states the app knows (Czechia and Slovakia too: they have their own services, but may be asked about from
// elsewhere), asked without a box, near the map's centre: a query naming a place of another state than the map's.
const WORLD = Object.keys(BOX);
export async function findPhotonWorld(text, getJSON, signal, near = null, closed = closedAt) {
  const q = String(text || "").trim();
  if (q.length < 3) return [];
  return parsePhoton(await getJSON(`${PHOTON}?${new URLSearchParams({ q, limit: "20", lang: "default", ...(near && { lat: near[0].toFixed(4), lon: near[1].toFixed(4) }) })}`, signal), WORLD, closed);
}

// ---------- the services ----------
// The states whose Photon the state's own module lists ("photon-de" in countries/DE.js …), the first that fits wins.
const LISTED = [
  ["photon-de", ["DE"]], ["photon-ch", ["CH", "LI"]], ["photon-be", ["BE", "LU"]], ["photon-pt", ["PT"]], ["photon-mc", ["MC"]],
  ["photon-cy", ["CY"]], ["photon-mt", ["MT"]], ["photon-it", ["IT", "SM", "VA"]], ["photon-si", ["SI"]], ["photon-fi", ["FI"]],
  ["photon-dk", ["DK"]], ["photon-lt", ["LT"]], ["photon-us", ["US"]], ["photon-ca", ["CA"]], ["photon-nz", ["NZ"]], ["photon-au", ["AU"]],
];
// Which states the query asks about: those of the state the map shows; Austria (listed, or a query naming Vienna that
// Vienna's own points did not answer); else a German-looking query nothing else found asks the German-speaking ones.
function photonCountries(query, ctx) {
  const listed = LISTED.find(([id, , when = () => true]) => ctx.listed(id) && when());
  if (listed) return listed[1];
  if (ctx.listed("photon") || (!ctx.found("wien") && looksViennese(query))) return ["AT"];
  return !ctx.found("ruian", "zbgis") && looksGerman(query) ? ["DE", "AT", "CH", "LI"] : [];
}
const photonAt = (query, ctx, countries) => findPhoton(query, ctx.getJSON, ctx.signal, countries, ctx.near());

// Near the map's centre. Not where PDOK found something, nor where Vienna's own address points gave an address.
export const photonService = {
  id: "photon",
  label: "Photon",
  merge: 14,
  looksLike: (query, ctx) => photonCountries(query, ctx).length > 0 && !ctx.found("pdok") && !ctx.itemsOf("wien").some((it) => it.type === "AdresniMisto"),
  find: (query, ctx) => photonAt(query, ctx, photonCountries(query, ctx)),
};

// Photon of komoot in one state, after another service of that state found nothing: failing, it fails quietly.
export function photonFallback({ id, merge, countries, looksLike }) {
  return { id, merge, looksLike, find: (query, ctx) => photonAt(query, ctx, countries), recover: () => [] };
}

// The words that only say "street" (a service writes the street without them: "Długa", not "ulica Długa").
const STREET_WORDS = new Set(["ulica", "ul", "aleja", "al", "plac", "rue", "avenue", "ave", "street", "st", "road", "via", "calle", "strada",
  "strasse", "str", "platz", "gasse", "allee", "namesti", "straat", "laan", "gata", "vej", "the", "de", "der", "die", "das", "la", "le"]);
// Does an item answer the whole query: each of its words (not the numbers) is in the item's text.
const answers = (item, words) => { const text = ` ${norm(item.text)}`; return words.every((w) => text.includes(w)); };
// Where nothing the state's own services found answers the query (the map in Vienna, "Schönhauser Allee Berlin": only a
// French "Allée de Berlin" did; user testing 1. 12. 2026), Photon of komoot asks the supported states together, not only
// the map's. A last resort: one more request, only when the answers do not fit the query, failing quietly.
export const photonWorldService = {
  id: "photon-world",
  label: "Photon",
  merge: 17,
  looksLike: () => false,
  find: async (query, ctx) => {
    const found = await findPhotonWorld(query, ctx.getJSON, ctx.signal, ctx.near());
    return norm(query).includes(" ") ? found : found.filter((it) => it.type === "Obec");
  },
  recover: () => [],
  lastResort: {
    order: 3,
    when: (query, ctx) => {
      const all = norm(query).split(" ").filter((w) => w.length >= 2 && !/\d/.test(w));
      const words = all.filter((w) => !STREET_WORDS.has(w));
      // One word (user testing: "Berlin" from Vienna found only Berliner Hof): asked where no item has it as a whole
      // word, from 4 letters (a word being typed asks at most once a pause, search.js); only its towns are kept (find).
      if (!norm(query).includes(" ")) return words.length === 1 && words[0].length >= 4 && !ctx.allItems().some((it) => ` ${norm(it.text)} `.includes(` ${words[0]} `));
      return all.length >= 2 && words.length > 0 && !ctx.allItems().some((it) => answers(it, words));
    },
  },
};
