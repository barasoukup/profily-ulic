// The data of the status page (status/index.html, not public; Bára 1. 1. 2027: "abychom tam viděli výpadky dat"): the
// rows of the sources' check (tools/check_sources.mjs --status=<file>) put together by service, with the results of the earlier
// runs. No key of any service in it.
//
// { updated, runs: [time…], services: [{ key, host, path, layers, country, uses: [{ place, kind }], db: [what the street database
//   takes from it], nocors (true: read outside a browser only), state, note, ms, url (a sample request, null where it has a key or is no GET), history: a letter a run }],
//   lost: [{ place, kind, note }] (troubles no single service is to blame for), packs: { files: [{ code, date, mb }], mb, limit } }
// A letter of the history is the state's first (STATES), "-" a run that did not ask the service.
export const STATES = { ok: "o", partial: "p", slow: "s", empty: "e", cors: "c", blocked: "b", down: "d", nokey: "k" };
const LETTERS = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v, k]));
export const MAX_RUNS = 80;
const OWN = new Set(["streetspace.eu", "data.streetspace.eu", "localhost"]);
const SECRET = /^(api_?key|key|token|access_token|api|auth|password|username)$/i;

// The service a request goes to: its host and path without the tile's numbers and the ArcGIS layer, and the layers asked.
export function serviceOf(url) {
  const u = new URL(url), q = new Map([...u.searchParams].map(([k, v]) => [k.toLowerCase(), v]));
  let path = decodeURIComponent(u.pathname), layer = q.get("layers") || q.get("typenames") || q.get("typename") || q.get("layer") || "";
  const ags = path.match(/^(.*\/(?:Map|Feature|Image)Server)(?:\/(\d+))?(?:\/|$)/i);
  if (ags && !/WMSServer/i.test(path)) { path = ags[1]; layer = ags[2] && !/\/tile\//.test(u.pathname) ? ags[2] : ""; }
  path = path.replace(/\/\d+\/\d+\/\d+(\.\w+)?$/, "").replace(/\/+$/, "") || "/";
  return { key: `${u.host}${path}`, host: u.host, path, layer };
}
const hasKey = (url) => [...new URL(url).searchParams.keys()].some((k) => SECRET.test(k));

// The state of a service from its requests of a run. A 401 or 403 is said apart: a server may refuse only the check's computer.
function judge(requests) {
  const bad = requests.filter((r) => r.kind && r.kind !== "chain");
  if (!bad.length) return { state: "ok", note: requests.find((r) => r.kind === "chain")?.text || "" };
  const note = [...new Set(bad.map((r) => r.text))].join("; ").slice(0, 200);
  if (bad.length < requests.length) return { state: "partial", note };
  if (bad.every((r) => /CORS/.test(r.text))) return { state: "cors", note };
  if (bad.every((r) => /HTTP 40[13]$/.test(r.text))) return { state: "blocked", note };
  return { state: bad.every((r) => r.kind === "slow") ? "slow" : "down", note };
}

// A row's place in words: "jihlava" → Jihlava, "germany: berlin" → Berlin, a whole state → nothing (the state stands by the service).
const PLACES = { prague: "Praha", plzen: "Plzeň", usti: "Ústí nad Labem", prerov: "Přerov", trebic: "Třebíč", karvina: "Karviná", "frydek-mistek": "Frýdek-Místek", "bratislava-pasport": "Bratislava", "bystrica-pasport": "Banská Bystrica",
  "kosice-pasport": "Košice", "zilina-pasport": "Žilina", wien: "Vídeň", aachen: "Cášky", paris: "Paříž", helsinki: "Helsinky", lombardia: "Lombardie", vl: "Vlámsko", dc: "Washington", nyc: "New York", sf: "San Francisco", tallinn: "Tallinn" };
const TOWNS = new Set(["brno", "jihlava", "most", "opava", "ostrava", "pardubice"]);
const placeOf = (label) => {
  const id = label.split(": ").pop();
  return PLACES[id] || (label.includes(": ") || TOWNS.has(id) ? id[0].toUpperCase() + id.slice(1) : "");
};
const KINDS = [["plochy", "mapa povrchů"], ["linie", "linie a body"], ["parkování", "parkování"], ["zóny", "parkování"], ["budovy", "budovy"], ["OSM", "k OSM"]];
const kindOf = (name) => KINDS.find(([k]) => name.startsWith(k))?.[1] || name;

/** The services of one run from the rows of the check. */
export function servicesOf(rows) {
  const out = new Map();
  for (const row of rows) {
    const place = ["ortofoto", "katastr (parcely)"].includes(row.name) || row.city === "podklad" ? "" : placeOf(row.city), kind = row.city === "podklad" ? `podklad: ${row.name}` : kindOf(row.name);
    const foreign = (row.requests || []).filter((r) => !OWN.has(new URL(r.url).hostname));
    const keys = new Set();
    for (const r of foreign) {
      const s = serviceOf(r.url);
      const e = out.get(s.key) || out.set(s.key, { key: s.key, host: s.host, path: s.path, layers: new Set(), country: row.country, uses: [], db: [], requests: [], empty: null }).get(s.key);
      if (s.layer) e.layers.add(s.layer);
      e.requests.push(r);
      if (keys.has(s.key)) continue;
      keys.add(s.key);
      if (row.database) { if (!e.db.includes(row.name)) e.db.push(row.name); } else if (!e.uses.some((u) => u.place === place && u.kind === kind)) e.uses.push({ place, kind });
    }
    if (row.database && !keys.size && out.has(row.key) && !out.get(row.key).db.includes(row.name)) out.get(row.key).db.push(row.name);
    if (!row.nocors) for (const k of [...keys, row.key]) if (out.has(k)) out.get(k).web = true;
    // An empty or an unreadable answer where there must be data, every request answered: the one service asked is to blame.
    if (row.state === "CHYBA" && keys.size === 1 && foreign.every((r) => !r.kind)) out.get([...keys][0]).empty = row.note;
  }
  return [...out.values()].map(({ requests, empty, layers, web, ...s }) => {
    const j = empty ? { state: "empty", note: empty } : judge(requests), ask = requests.find((r) => r.get && !r.kind) || requests.find((r) => r.get);
    const ms = requests.map((r) => r.ms).sort((a, b) => a - b);
    return { ...s, ...(web ? {} : { nocors: true }), layers: [...layers].sort(), ...j, ms: ms[ms.length >> 1] || 0, url: ask && !hasKey(ask.url) && ask.url.length < 1800 ? ask.url : null };
  });
}

// The rows in trouble whose services all answered: several were asked and together gave nothing, or the check had no key or place.
export function lostRows(rows, services, isBad) {
  const bad = new Set(services.filter((s) => s.state !== "ok").map((s) => s.key));
  return rows.filter((r) => (isBad(r) || /nemá klíč/.test(r.note || "")) && !(r.requests || []).some((q) => bad.has(serviceOf(q.url).key)))
    .map((r) => ({ place: placeOf(r.city) || r.city, kind: kindOf(r.name), note: r.note || r.state }));
}
// What is in trouble in two runs one after the other and was not before: only that fails the run and sends Bára an e-mail (a short
// outage is on the page alone). The output of the run is public (GitHub), so a service of the street database alone is not named.
const isDown = (c) => !!c && c !== "o" && c !== "-";
export function newTroubles(previous, now) {
  const id = (l) => `${l.place} ${l.kind}`, was = new Map((previous?.lost || []).map((l) => [id(l), l.times || 1]));
  return [...now.services.filter(({ history: h }) => isDown(h.at(-1)) && isDown(h.at(-2)) && !isDown(h.at(-3))).map((s) => (s.uses?.length ? `${s.key}: ${s.note}` : "služba jen Databáze (je na stránce)")),
    ...now.lost.filter((l) => was.get(id(l)) === 1).map((l) => `${id(l)}: ${l.note}`)];
}

// The street database's own services (private/status-database.json, in the workflow from the admin Worker, never in the repository; its project's list: [{ country, what, url, expect, browser, headers? }]). One the
// app's check has asked already (known: the keys) is not asked again, only named; one the database reads outside a browser needs no CORS.
const LOOKS = { image: /^image\/|octet-stream/, json: /json/, xml: /xml|gml/, text: /./ };
export async function databaseRows(list, known, check, options) {
  const rows = [], queue = list.filter((s) => s.url), ask = (s) => async () => {
    const r = await fetch(s.url, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "profily-ulic sources check (github.com/barasoukup/profily-ulic)", ...s.headers } }), type = r.headers.get("content-type") || "";
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    // (ArcGIS may send its JSON as text/plain, and an error with the status 200: the text itself is looked at.)
    const start = s.expect === "json" ? (await r.text()).slice(0, 200) : "";
    if (/^\s*\{"error"/.test(start)) throw new Error("chyba místo dat");
    if (!(LOOKS[s.expect] || LOOKS.text).test(type) && !/^\s*[{[]/.test(start)) throw new Error(`místo odpovědi ${type || "nic"}`);
    return { ok: true };
  };
  const next = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const row = { city: "databáze", name: s.what, country: s.country, database: true, nocors: !s.browser, key: serviceOf(s.url).key, state: "ok", note: "", hosts: [], requests: [], time: "" };
      if (!known.has(row.key)) {
        Object.assign(row, await check(ask(s), options));
        if (s.headers) for (const r of row.requests) r.get = false; // not to be tried by a plain address
        if (row.nocors) for (const r of row.requests) if (/CORS/.test(r.text)) Object.assign(r, { kind: null, text: "" });
        if (row.nocors && row.requests.length && row.requests.every((r) => !r.kind) && /CORS|Failed to fetch/.test(row.note)) Object.assign(row, { state: "ok", note: "" });
      }
      rows.push(row);
    }
  };
  await Promise.all([next(), next(), next()]);
  return rows;
}
export const keysOf = (rows) => new Set(rows.flatMap((r) => (r.requests || []).map((q) => serviceOf(q.url).key)));

/**
 * The page's data after a run: previous with the run added.
 * @param {object|null} previous the file of the run before
 * @param {{ at: string, services: object[], packs?: object }} run
 */
export function addRun(previous, { at, services, lost = [], packs = null }) {
  const runs = [...(previous?.runs || []), at].slice(-MAX_RUNS), n = runs.length - 1;
  const old = new Map((previous?.services || []).map((s) => [s.key, s])), now = new Map(services.map((s) => [s.key, s]));
  const line = (s) => (old.get(s.key)?.history || "").slice(-n || Infinity).padStart(n, "-").slice(n ? -n : 0, n ? undefined : 0);
  const all = services.map((s) => ({ ...s, history: line(s) + STATES[s.state] }));
  // A service not asked in this run stays while some run on the page asked it, in its last state.
  for (const s of old.values()) if (!now.has(s.key) && /[^-]/.test(line(s))) all.push({ ...s, history: `${line(s)}-` });
  all.sort((a, b) => a.country.localeCompare(b.country) || a.key.localeCompare(b.key));
  const times = new Map((previous?.lost || []).map((l) => [`${l.place} ${l.kind}`, l.times || 1]));
  return { updated: at, runs, services: all, lost: lost.map((l) => ({ ...l, times: (times.get(`${l.place} ${l.kind}`) || 0) + 1 })), packs: packs || previous?.packs || null };
}
// Since when a service is in trouble: the time of the first run of its last unbroken row of troubles, null where it is fine.
export function since(service, runs) {
  let first = null;
  for (let i = service.history.length - 1; i >= 0; i--) {
    const s = LETTERS[service.history[i]];
    if (!s) continue;
    if (s === "ok") break;
    first = runs[runs.length - service.history.length + i];
  }
  return first;
}

/** The OSM packs of the site's own storage: the date and the size of each (one HEAD a file). */
export async function ownPacks(base = "https://data.streetspace.eu/osm/", fetchImpl = fetch) {
  const { files } = await (await fetchImpl(`${base}index.json`, { signal: AbortSignal.timeout(20000) })).json(), list = Object.entries(files), out = [];
  const next = async () => {
    for (let e = list.shift(); e; e = list.shift()) {
      const r = await fetchImpl(base + e[1], { method: "HEAD", signal: AbortSignal.timeout(20000) }).catch(() => null);
      out.push({ code: e[0], date: e[1].match(/\d{4}-\d\d-\d\d/)?.[0] || null, mb: r?.ok ? +(Number(r.headers.get("content-length")) / 1e6).toFixed(1) : null });
    }
  };
  await Promise.all(Array.from({ length: 6 }, next));
  out.sort((a, b) => a.code.localeCompare(b.code));
  return { files: out, mb: Math.round(out.reduce((s, f) => s + (f.mb || 0), 0)), limit: 10000 };
}
