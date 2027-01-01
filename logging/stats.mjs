// The numbers of the statistics page (status/stats.html; Bára 1. 1. 2027) from the log's database, by SELECTs alone:
//   node logging/stats.mjs status/stats.json
// { at, days: [{ d, cuts, visits }], periods: { 7, 30, all: { now, before: { kind: [events, visits] }, countries, towns, langs, highways:
//   [[id, cuts, visits]], missed: [[lat, lon, clicks, visits]] } }, reports: [...], messages: [...] }
// No session id and no e-mail address goes into it: of a message only whether it has an address to answer to.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { LEGACY } from "../app/public/legacy-ids.js";
import { eventNow } from "./events.js";
import { countryOfCity } from "../app/public/city.js";
import "../app/public/america.js"; // the towns of the states loaded late
import "../app/public/oceania.js";

const stateOf = (country, city) => country || (!city || city === "abroad" ? "" : countryOfCity(city)?.code || "");
// The rows of before 29. 11. 2026 under the names of now, in SQL (legacy-ids.js).
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const now = (col, table) => `CASE ${col} ${Object.entries(LEGACY[table]).map(([a, b]) => `WHEN ${q(a)} THEN ${q(b)}`).join(" ")} ELSE ${col} END`;
const KIND = now("kind", "logKind"), CITY = now("city", "city"), DAY = "date(ts, '+1 hour')";
const TOP = 400;

// A cut without a state (before 16. 11. 2026) has the state of its town.
function byCountry(rows) {
  const out = new Map();
  for (const r of rows) {
    const c = stateOf(r.country, r.k), e = out.get(c) || out.set(c, [c, 0, 0]).get(c);
    e[1] += r.n; e[2] += r.s;
  }
  return [...out.values()].sort((a, b) => b[1] - a[1]);
}

/** @param {(sql: string) => object[]} query runs one SELECT and gives its rows @param {string} at the time now, ISO */
export function statsOf(query, at = new Date().toISOString()) {
  const from = (days) => new Date(Date.parse(at) - days * 864e5).toISOString();
  const cuts = `${KIND} = 'cut'`;
  const kinds = (where) => Object.fromEntries(query(`SELECT ${KIND} k, count(*) n, count(DISTINCT session) s FROM events WHERE ${where} GROUP BY 1 UNION ALL SELECT 'all', count(*), count(DISTINCT session) FROM events WHERE ${where}`).map((r) => [r.k, [r.n, r.s]]));
  const period = (days) => {
    const since = days ? `ts >= ${q(from(days))}` : "1 = 1";
    const top = query(["country", "lang", "highway"].map((g) => `SELECT * FROM (SELECT ${q(g)} g, ${g === "country" ? CITY : g} k, ${g === "country" ? "country" : "NULL"} country, count(*) n, count(DISTINCT session) s FROM events WHERE ${cuts} AND ${since} GROUP BY 2, 3 ORDER BY 4 DESC LIMIT ${TOP})`).join(" UNION ALL "));
    const of = (g) => top.filter((r) => r.g === g), towns = new Map();
    for (const r of of("country")) { const e = towns.get(r.k) || towns.set(r.k, [r.k, 0, 0]).get(r.k); e[1] += r.n; e[2] += r.s; }
    const missed = query(`SELECT round(lat, 1) lat, round(lon, 1) lon, count(*) n, count(DISTINCT session) s FROM events WHERE ${KIND} = 'no_street' AND ${now("detail", "logDetail")} = 'no_data' AND ${since} GROUP BY 1, 2 ORDER BY 4 DESC, 3 DESC LIMIT 15`);
    return { now: kinds(since), before: days ? kinds(`ts >= ${q(from(2 * days))} AND ts < ${q(from(days))}`) : null, countries: byCountry(of("country")), towns: [...towns.values()].sort((a, b) => b[1] - a[1]),
      langs: of("lang").filter((r) => r.k).map((r) => [r.k, r.n, r.s]), highways: of("highway").filter((r) => r.k).map((r) => [r.k, r.n, r.s]), missed: missed.map((r) => [r.lat, r.lon, r.n, r.s]) };
  };
  const days = query(`SELECT ${DAY} d, count(*) cuts, count(DISTINCT session) visits FROM events WHERE ${cuts} GROUP BY 1 ORDER BY 1`);
  const reports = query(`SELECT id, ts, kind, city, country, street, lat, lon, bearing, reach_left, reach_right, profile FROM events WHERE ${KIND} = 'report' ORDER BY id DESC LIMIT 40`).map((r) => {
    const e = eventNow({ kind: r.kind, city: r.city });
    let p = {};
    try { p = eventNow({ kind: r.kind, profile: JSON.parse(r.profile) }).profile || {}; } catch { /* an unreadable report keeps its place and time */ }
    return { ts: r.ts, country: stateOf(r.country, e.city), street: r.street, lat: r.lat, lon: r.lon, bearing: r.bearing, reach: [r.reach_left, r.reach_right], topics: p.topics || [], text: p.text || "" };
  });
  const messages = query("SELECT ts, message, cut, lang, country, email IS NOT NULL AND email <> '' answer FROM contacts ORDER BY id DESC LIMIT 40").map((m) => ({ ...m, answer: !!m.answer }));
  return { at, days, periods: { 7: period(7), 30: period(30), all: period(0) }, reports, messages };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { queryD1 } = await import("./d1.mjs"), out = process.argv[2];
  if (!out) throw new Error("node logging/stats.mjs <file>");
  fs.writeFileSync(out, JSON.stringify(statsOf(queryD1)));
}
