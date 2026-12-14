// The visitors' reports of badly built cuts (kind "report", the button "Nahlásit chybu"): newest first, each with
// what it is about, the visitor's text, a link to the cut and the profile the app built there.
// The rows of before 29. 11. 2026 (kind hlaseni, fields co, vypocet, stav, opraveno) read as the new names (events.js).
// Run from logging/ (wrangler signed in to Bára's account):  node reports.mjs [počet] [--judge[=minut]]
//   --judge  each report with its cut's orthophoto to Claude by the Batch API (weekly-judge.mjs): holds or not, the likely cause,
//            what to check, a line for the backlog; answers kept in data/ortho-judge/reports/, so a report is judged once.
import { queryD1, sqlNames } from "./d1.mjs";
import { eventNow } from "./events.js";

const limit = Math.max(1, Math.min(500, +process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 50));
const judgeArg = process.argv.find((a) => a === "--judge" || a.startsWith("--judge="));
const sql = `SELECT ts, city, street, lat, lon, bearing, reach_left, reach_right, way_id, profile FROM events WHERE kind IN (${sqlNames("logKind", "report")}) ORDER BY id DESC LIMIT ${limit}`;
const rows = queryD1(sql);
const parse = (r) => { try { return eventNow({ kind: "report", profile: JSON.parse(r.profile || "{}") }).profile; } catch { return { text: String(r.profile) }; } };
// A judge that fails (no key, the API down) costs its lines, not the list.
const judged = judgeArg ? await import("./weekly-judge.mjs").then((m) => m.judgeReports(rows.map((r) => ({ ...r, p: parse(r) })), { wait: +(judgeArg.split("=")[1] || 60) }))
  .catch((e) => { console.error(`judge failed: ${e.message}`); return new Map(); }) : new Map();
const VERDICT = { visitor: "návštěvník má pravdu", partly: "návštěvník má zčásti pravdu", app: "aplikace má pravdu", unsure: "z ortofota nejisté" };
const short = (p) => (p ? `${p.l || "?"} | ${p.s.map((x) => `${x.t} ${String(x.w).replace(".", ",")}`).join(" | ")} | ${p.r || "?"}` : "–");
for (const r of rows) {
  const p = parse(r);
  const reach = r.reach_left != null ? `,${(+r.reach_left).toFixed(1)},${(+r.reach_right).toFixed(1)}${r.way_id ? `,${r.way_id}` : ""}` : "";
  console.log(`\n${r.ts.slice(0, 16).replace("T", " ")}  ${r.street || "?"} (${r.city})  [${(p.topics || []).join(", ") || "bez kategorie"}]`);
  if (r.lat != null) console.log(`  https://streetspace.eu/profiles/#cut=${(+r.lat).toFixed(6)},${(+r.lon).toFixed(6)},${Math.round(r.bearing * 10) / 10}${reach}`);
  if (p.text) console.log(`  „${p.text}“`);
  // computed: as the app built it on that visit (missing for a restored or loaded profile); existing: as shown then.
  if (p.computed) console.log(`  aplikace: ${short(p.computed)}`);
  console.log(`  ${p.corrected ? "po opravě" : "na stránce"}: ${short(p.existing)}`);
  const v = judged.get(`${r.ts}|${r.lat}|${r.lon}`);
  if (v) {
    console.log(`  Claude (ortofoto): ${VERDICT[v.verdict] || v.verdict}. ${v.reason}${v.cause ? ` Příčina: ${v.cause}` : ""}${v.check ? ` Ověřit: ${v.check}` : ""}`);
    if (v.backlog) console.log(`  do backlogu: ${v.backlog}`);
  }
}
if (!rows.length) console.log("Zatím žádná hlášení.");
