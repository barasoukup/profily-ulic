// The weekly report of the visitors' corrections as Markdown (weekly-report.js). Run from logging/ (wrangler signed in to Bára's account):
//   node weekly.mjs                       the last 7 days
//   node weekly.mjs --since=2026-12-01    from a day
//   node weekly.mjs --out=report.md       also into a file
//   node weekly.mjs --judge[=60]         the corrections judged on the orthophoto by the Batch API (weekly-judge.mjs; the key in
//                                         .env at the root; waits up to 60 min for the batch, the next run collects a late one)
//   node weekly.mjs --from=dump.json      no network: { cuts: [rows], edits: [rows] } of the same SELECTs, or the two answers of wrangler --json as an array
import fs from "node:fs";
import { queryD1, sqlNames } from "./d1.mjs";
import { eventNow } from "./events.js";
import { buildReport, dedupeEdits } from "./weekly-report.js";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const since = arg("since") || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) throw new Error("--since=YYYY-MM-DD");

function loadRows() {
  const from = arg("from");
  if (from) {
    const d = JSON.parse(fs.readFileSync(from, "utf8"));
    return Array.isArray(d) ? { cuts: d[0].results, edits: d[1].results } : d;
  }
  const cols = "id, ts, detail, city, country, street, highway, way_id, lat, lon, bearing, reach_left, reach_right, session";
  return {
    cuts: queryD1(`SELECT ${cols} FROM events WHERE kind IN (${sqlNames("logKind", "cut")}) AND ts >= '${since}' ORDER BY id`),
    edits: queryD1(`SELECT ${cols}, profile FROM events WHERE kind IN (${sqlNames("logKind", "edits")}) AND ts >= '${since}' ORDER BY id`),
  };
}

const { cuts, edits } = loadRows();
// The rows of edits carry no state, reach or way (the page logs them with the cut): taken from the matching cut of the same
// visit, the visit's last state only when no cut matches (the review of 14. 12. 2026: a visit through two states).
const stateOfVisit = new Map(cuts.filter((c) => c.session && c.country).map((c) => [c.session, c.country]));
const cutOfEdit = (r) => cuts.find((c) => c.session === r.session && Math.abs(c.lat - r.lat) < 2e-5 && Math.abs(c.lon - r.lon) < 2e-5 && c.reach_left != null);
const rows = edits.flatMap((r) => {
  try { const c = r.reach_left == null ? cutOfEdit(r) : null;
  return [{ ...r, ...(c && { reach_left: c.reach_left, reach_right: c.reach_right, way_id: c.way_id, highway: c.highway }), country: r.country || c?.country || cutOfEdit(r)?.country || stateOfVisit.get(r.session) || "", ...eventNow({ kind: "edits", detail: r.detail, city: r.city, profile: JSON.parse(r.profile) }) }]; } catch { return []; }
});
const editsOk = rows.filter((r) => r.profile?.before?.s && r.profile?.after?.s);
const judgeArg = process.argv.find((a) => a === "--judge" || a.startsWith("--judge="));
// The judge is loaded only when asked: it needs the SDK and the canvas, the report itself does not.
// A judge that fails (no key, the API down) costs its section, not the report.
const judged = judgeArg ? await import("./weekly-judge.mjs").then((m) => m.judgeCorrections(dedupeEdits(editsOk.filter((r) => r.detail === "correction")), { wait: +(arg("judge") || 60) }))
  .catch((e) => { console.error(`judge failed: ${e.message}`); return new Map(); }) : undefined;
const report = buildReport({ since, cuts: cuts.map((c) => ({ ...c, ...eventNow({ kind: "cut", detail: c.detail, city: c.city }) })), edits: editsOk, judged });
if (arg("out")) fs.writeFileSync(arg("out"), report);
process.stdout.write(report);
