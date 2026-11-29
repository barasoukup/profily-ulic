// What visitors corrected and designed, from the log of edits (kind "edits", app/public/app.js logEdits):
// each record as a short list of changes, then the most common changes per kind (correction = the detection was
// wrong, proposal = what people want of their streets; the rows of before 29. 11. 2026 have upravy, oprava and navrh, read
// as the new names, events.js). Run from logging/ (wrangler signed in to Bára's account):
//   node edits.mjs            all records
//   node edits.mjs correction  only corrections of the data
import { execFileSync } from "node:child_process";
import { eventNow } from "./events.js";
import { LEGACY, newId } from "../app/public/legacy-ids.js";

// The new name and the old one of a kind or a detail, as SQL (the rows keep the names they were written with).
const both = (table, now) => [now, ...Object.keys(LEGACY[table]).filter((k) => LEGACY[table][k] === now)].map((x) => `'${x.replace(/\W/g, "")}'`).join(", ");
const only = process.argv[2] && newId("logDetail", process.argv[2]);
const sql = `SELECT ts, detail, city, street, lat, lon, bearing, reach_left, reach_right, way_id, profile FROM events WHERE kind IN (${both("logKind", "edits")})${only ? ` AND detail IN (${both("logDetail", only)})` : ""} ORDER BY id`;
const out = execFileSync("npx", ["wrangler", "d1", "execute", "profily-ulic-log", "--remote", "--json", "--command", sql], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const rows = JSON.parse(out)[0].results.map((r) => ({ ...r, ...eventNow({ kind: "edits", detail: r.detail, city: r.city, profile: JSON.parse(r.profile) }) }));

const m = (w) => `${(+w).toFixed(2).replace(".", ",")} m`;
const name = (x) => x.t + (x.o ? ` ${x.o}` : "") + (x.e ? ` (${x.e})` : "");
const signs = (x) => (x.z || []).join(" ");
// The changes from one short profile to another: part by part when the parts are the same kinds in the
// same order, otherwise the kinds that came and went (with their widths).
function changes(a, b) {
  const list = [];
  if (a.l !== b.l) list.push(`kraj A: ${a.l} → ${b.l}`);
  if (a.r !== b.r) list.push(`kraj B: ${a.r} → ${b.r}`);
  if (a.s.length === b.s.length && a.s.every((x, i) => x.t === b.s[i].t)) {
    a.s.forEach((x, i) => {
      const y = b.s[i];
      if (Math.abs(x.w - y.w) >= 0.01) list.push(`${x.t}: ${m(x.w)} → ${m(y.w)}`);
      for (const k of ["d", "b", "o", "p", "e", "n"]) if ((x[k] || "") !== (y[k] || "")) list.push(`${x.t} ${k}: ${x[k] || "–"} → ${y[k] || "–"}`);
      if (signs(x) !== signs(y)) list.push(`${x.t} značky: ${signs(x) || "–"} → ${signs(y) || "–"}`);
    });
    return list;
  }
  const left = [...b.s];
  for (const x of a.s) {
    const i = left.findIndex((y) => name(y) === name(x));
    if (i < 0) { list.push(`− ${name(x)} ${m(x.w)}`); continue; }
    const [y] = left.splice(i, 1);
    if (Math.abs(x.w - y.w) >= 0.01) list.push(`${name(x)}: ${m(x.w)} → ${m(y.w)}`);
  }
  for (const y of left) list.push(`+ ${name(y)} ${m(y.w)}`);
  return list;
}

const tally = {};
for (const r of rows) {
  const { before: pred, after: po } = r.profile;
  const list = changes(pred, po);
  console.log(`\n${r.ts.slice(0, 16).replace("T", " ")}  ${r.detail.toUpperCase()}  ${r.street || "?"} (${r.city})  #cut=${(+r.lat).toFixed(6)},${(+r.lon).toFixed(6)},${Math.round(r.bearing * 10) / 10}${r.reach_left != null ? `,${(+r.reach_left).toFixed(1)},${(+r.reach_right).toFixed(1)}${r.way_id ? `,${r.way_id}` : ""}` : ""}`);
  for (const c of list) console.log("   " + c);
  // For the summary: a change without its widths ("pruh: … → …", "+ cyklopruh").
  for (const c of new Set(list.map((c) => c.replace(/\s*[\d,]+ m/g, "").replace(/: →$/, ": šířka")))) {
    const t = (tally[r.detail] ??= {});
    t[c] = (t[c] || 0) + 1;
  }
}
for (const [kind, t] of Object.entries(tally)) {
  console.log(`\nNejčastější změny – ${kind} (${rows.filter((r) => r.detail === kind).length} záznamů):`);
  for (const [c, n] of Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${String(n).padStart(4)}  ${c}`);
}
if (!rows.length) console.log("Zatím žádné záznamy úprav.");
