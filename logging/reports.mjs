// The visitors' reports of badly built cuts (kind "report", the button "Nahlásit chybu"): newest first, each with
// what it is about, the visitor's text, a link to the cut and the profile the app built there.
// The rows of before 29. 11. 2026 (kind hlaseni, fields co, vypocet, stav, opraveno) read as the new names (events.js).
// Run from logging/ (wrangler signed in to Bára's account):  node reports.mjs [počet]
import { execFileSync } from "node:child_process";
import { eventNow } from "./events.js";
import { LEGACY } from "../app/public/legacy-ids.js";

const limit = Math.max(1, Math.min(500, +process.argv[2] || 50));
const sql = `SELECT ts, city, street, lat, lon, bearing, reach_left, reach_right, way_id, profile FROM events WHERE kind IN (${["report", ...Object.keys(LEGACY.logKind).filter((k) => LEGACY.logKind[k] === "report")].map((k) => `'${k}'`).join(", ")}) ORDER BY id DESC LIMIT ${limit}`;
const out = execFileSync("npx", ["wrangler", "d1", "execute", "profily-ulic-log", "--remote", "--json", "--command", sql], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const rows = JSON.parse(out)[0].results;
const short = (p) => (p ? `${p.l || "?"} | ${p.s.map((x) => `${x.t} ${String(x.w).replace(".", ",")}`).join(" | ")} | ${p.r || "?"}` : "–");
for (const r of rows) {
  let p;
  try { p = eventNow({ kind: "report", profile: JSON.parse(r.profile || "{}") }).profile; } catch { p = { text: String(r.profile) }; }
  const reach = r.reach_left != null ? `,${(+r.reach_left).toFixed(1)},${(+r.reach_right).toFixed(1)}${r.way_id ? `,${r.way_id}` : ""}` : "";
  console.log(`\n${r.ts.slice(0, 16).replace("T", " ")}  ${r.street || "?"} (${r.city})  [${(p.topics || []).join(", ") || "bez kategorie"}]`);
  if (r.lat != null) console.log(`  https://streetspace.eu/profiles/#cut=${(+r.lat).toFixed(6)},${(+r.lon).toFixed(6)},${Math.round(r.bearing * 10) / 10}${reach}`);
  if (p.text) console.log(`  „${p.text}“`);
  // computed: as the app built it on that visit (missing for a restored or loaded profile); existing: as shown then.
  if (p.computed) console.log(`  aplikace: ${short(p.computed)}`);
  console.log(`  ${p.corrected ? "po opravě" : "na stránce"}: ${short(p.existing)}`);
}
if (!rows.length) console.log("Zatím žádná hlášení.");
