// The numbers of the statistics page (status/stats.html; Bára 1. 1. 2027) from the log's database, by SELECTs alone. The
// admin Worker asks the database itself (admin/worker.js); on this computer node logging/stats-file.mjs status/stats.json.
// { at, days: [{ d, cuts, visits }], periods: { 7, 30, all: { now, before: { kind: [events, visits] }, countries, towns, langs, highways:
//   [[id, cuts, visits]], missed: [[lat, lon, clicks, visits]] } }, reports: [...], messages: [...] }
// No session id and no e-mail address goes into it: of a message only whether it has an address to answer to.
import { LEGACY } from "../app/public/legacy-ids.js";
import { eventNow } from "./events.js";

// The rows of before 29. 11. 2026 under the names of now, in SQL (legacy-ids.js).
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const now = (col, table) => `CASE ${col} ${Object.entries(LEGACY[table]).map(([a, b]) => `WHEN ${q(a)} THEN ${q(b)}`).join(" ")} ELSE ${col} END`;
const KIND = now("kind", "logKind"), CITY = now("city", "city"), DAY = "date(ts, '+1 hour')";
const TOP = 400;

// A cut without a state (before 16. 11. 2026) has the state of its town.
function byCountry(rows, stateOf) {
  const out = new Map();
  for (const r of rows) {
    const c = stateOf(r.country, r.k), e = out.get(c) || out.set(c, [c, 0, 0]).get(c);
    e[1] += r.n; e[2] += r.s;
  }
  return [...out.values()].sort((a, b) => b[1] - a[1]);
}

/** @param {(sql: string) => object[] | Promise<object[]>} query runs one SELECT and gives its rows @param {string} at the time now, ISO */
export async function statsOf(query, at = new Date().toISOString()) {
  // The state of a town as the log itself says it in the later rows; a town in none of them is one of the first weeks, when the app was Czech alone.
  const states = new Map((await query(`SELECT ${CITY} k, max(country) c FROM events WHERE country <> '' GROUP BY 1`)).map((r) => [r.k, r.c]));
  const stateOf = (country, city) => country || (!city || city === "abroad" ? "" : states.get(city) || "CZ");
  const from = (days) => new Date(Date.parse(at) - days * 864e5).toISOString();
  const cuts = `${KIND} = 'cut'`;
  const kinds = async (where) => Object.fromEntries((await query(`SELECT ${KIND} k, count(*) n, count(DISTINCT session) s FROM events WHERE ${where} GROUP BY 1 UNION ALL SELECT 'all', count(*), count(DISTINCT session) FROM events WHERE ${where}`)).map((r) => [r.k, [r.n, r.s]]));
  const period = async (days) => {
    const since = days ? `ts >= ${q(from(days))}` : "1 = 1";
    const top = await query(["country", "lang", "highway"].map((g) => `SELECT * FROM (SELECT ${q(g)} g, ${g === "country" ? CITY : g} k, ${g === "country" ? "country" : "NULL"} country, count(*) n, count(DISTINCT session) s FROM events WHERE ${cuts} AND ${since} GROUP BY 2, 3 ORDER BY 4 DESC LIMIT ${TOP})`).join(" UNION ALL "));
    const of = (g) => top.filter((r) => r.g === g), towns = new Map();
    for (const r of of("country")) { const e = towns.get(r.k) || towns.set(r.k, [r.k, 0, 0]).get(r.k); e[1] += r.n; e[2] += r.s; }
    const missed = await query(`SELECT round(lat, 1) lat, round(lon, 1) lon, count(*) n, count(DISTINCT session) s FROM events WHERE ${KIND} = 'no_street' AND ${now("detail", "logDetail")} = 'no_data' AND ${since} GROUP BY 1, 2 ORDER BY 4 DESC, 3 DESC LIMIT 15`);
    return { now: await kinds(since), before: days ? await kinds(`ts >= ${q(from(2 * days))} AND ts < ${q(from(days))}`) : null, countries: byCountry(of("country"), stateOf), towns: [...towns.values()].sort((a, b) => b[1] - a[1]),
      langs: of("lang").filter((r) => r.k).map((r) => [r.k, r.n, r.s]), highways: of("highway").filter((r) => r.k).map((r) => [r.k, r.n, r.s]), missed: missed.map((r) => [r.lat, r.lon, r.n, r.s]) };
  };
  const days = await query(`SELECT ${DAY} d, count(*) cuts, count(DISTINCT session) visits FROM events WHERE ${cuts} GROUP BY 1 ORDER BY 1`);
  const reports = (await query(`SELECT id, ts, kind, city, country, street, lat, lon, bearing, reach_left, reach_right, profile FROM events WHERE ${KIND} = 'report' ORDER BY id DESC LIMIT 40`)).map((r) => {
    const e = eventNow({ kind: r.kind, city: r.city });
    let p = {};
    try { p = eventNow({ kind: r.kind, profile: JSON.parse(r.profile) }).profile || {}; } catch { /* an unreadable report keeps its place and time */ }
    return { ts: r.ts, country: stateOf(r.country, e.city), street: r.street, lat: r.lat, lon: r.lon, bearing: r.bearing, reach: [r.reach_left, r.reach_right], topics: p.topics || [], text: p.text || "" };
  });
  const messages = (await query("SELECT ts, message, cut, lang, country, email IS NOT NULL AND email <> '' answer FROM contacts ORDER BY id DESC LIMIT 40")).map((m) => ({ ...m, answer: !!m.answer }));
  return { at, days, periods: { 7: await period(7), 30: await period(30), all: await period(0) }, reports, messages };
}
