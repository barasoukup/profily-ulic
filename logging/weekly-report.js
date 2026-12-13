// The weekly report of what visitors corrected (Bára 13. 12. 2026: three bugs, a front yard taken into the street and
// strips changed by hand, were found only by reading the log): the cuts and the corrections per state and the
// corrections grouped by the kind of change, each with a link to the cut. Pure functions on the rows of the log
// (weekly.mjs reads them from D1 or a dump), so the grouping is tested without a network (tests/weekly-report.test.js).

const END_MOVED = 0.5, STRIP_WIDTH = 0.5; // metres: below it a change is a rounding of the hand's drag
const DEFAULT_REACH = 22; // m: the reach a click gives (a dragged end differs from it)
export const GROUPS = ["end", "retype", "added", "removed", "width", "edge"];
const GROUP_TITLE = {
  end: "An end moved in or out (the first or last strip's width, or a strip lost or gained at an end)",
  retype: "A strip retyped (e.g. green → garden)",
  added: "A strip added",
  removed: "A strip removed",
  width: "A strip's width changed",
  edge: "The kind of an edge changed",
};
const metres = (w) => `${(+w).toFixed(2)} m`;
const strip = (x) => x.t + (x.o ? ` ${x.o}` : "") + (x.e ? ` (${x.e})` : "");

// The changes from a short profile {l, r, s:[{t, w, …}]} to another, as { group, text } (a part of the edit may be in several groups).
export function classifyChanges(a, b) {
  const out = [];
  if (a.l !== b.l) out.push({ group: "edge", text: `edge A ${a.l ?? "–"} → ${b.l ?? "–"}` });
  if (a.r !== b.r) out.push({ group: "edge", text: `edge B ${a.r ?? "–"} → ${b.r ?? "–"}` });
  const as = a.s || [], bs = b.s || [];
  // Strips of the same count: the ones whose type changed are retyped, the others compared by width.
  if (as.length === bs.length) {
    as.forEach((x, i) => {
      const y = bs[i], last = i === as.length - 1;
      if (x.t !== y.t) { out.push({ group: "retype", text: `${strip(x)} → ${strip(y)}` }); return; }
      const d = y.w - x.w;
      if (Math.abs(d) < (i === 0 || last ? END_MOVED : STRIP_WIDTH)) return;
      const text = `${x.t} ${metres(x.w)} → ${metres(y.w)}`;
      if (i === 0 || last) out.push({ group: "end", text: `end ${i === 0 ? "A" : "B"} moved ${d < 0 ? "in" : "out"}: ${text}` });
      else out.push({ group: "width", text });
    });
    return out;
  }
  // Different counts: strips matched by name from the outside in; what is left over came or went.
  const left = [...bs];
  as.forEach((x, i) => {
    const j = left.findIndex((y) => strip(y) === strip(x));
    if (j < 0) { out.push({ group: "removed", text: `− ${strip(x)} ${metres(x.w)}${i === 0 ? " (at A)" : i === as.length - 1 ? " (at B)" : ""}` }); return; }
    const [y] = left.splice(j, 1);
    if (Math.abs(y.w - x.w) >= STRIP_WIDTH) out.push({ group: "width", text: `${strip(x)} ${metres(x.w)} → ${metres(y.w)}` });
  });
  for (const y of left) out.push({ group: "added", text: `+ ${strip(y)} ${metres(y.w)}` });
  const edgeGone = as[0] && bs[0] && as[0].t !== bs[0].t, edgeGoneB = as.at(-1) && bs.at(-1) && as.at(-1).t !== bs.at(-1).t;
  if (edgeGone || edgeGoneB) out.push({ group: "end", text: `an end changed its strip (${edgeGone ? "A" : "B"}): ${as.length} → ${bs.length} strips` });
  return out;
}

// The link of a cut as the page writes it (app/public/share.js cutHash).
export function cutLink(r) {
  const n = (v) => (Math.abs(v) < 1e-6 ? "0" : String(v));
  const reach = r.reach_left != null ? `,${(+r.reach_left).toFixed(1)},${(+r.reach_right).toFixed(1)}${r.way_id ? `,${r.way_id}` : ""}` : "";
  return `https://streetspace.eu/profiles/#cut=${n(r.lat)},${n(r.lon)},${n(Math.round(r.bearing * 10) / 10)}${reach}`;
}

// The same edit is sent at "Done", at the next cut and at closing the page: one per visit and place, the last one.
export const editKey = (r) => `${r.session}|${r.lat}|${r.lon}|${r.detail}`;
export function dedupeEdits(rows) {
  const last = new Map();
  for (const r of rows) last.set(editKey(r), r);
  return [...last.values()];
}

// Dragged ends without a saved edit: per visit and way, the last cut of detail "move" whose reach differs from the
// first cut of that way in the visit (the click). Ordered by the log's id; a visit without a session cannot be followed.
export function draggedCuts(cuts) {
  const first = new Map(), last = new Map();
  for (const c of cuts) {
    if (!c.session || !c.way_id) continue;
    const key = `${c.session}|${c.way_id}`;
    if (!first.has(key)) first.set(key, c);
    if (c.detail === "move") last.set(key, c);
  }
  const out = [];
  for (const [key, m] of last) {
    const f = first.get(key);
    if (f === m || m.reach_left == null || f.reach_left == null) continue;
    const dl = m.reach_left - f.reach_left, dr = m.reach_right - f.reach_right;
    if (Math.abs(dl) < END_MOVED && Math.abs(dr) < END_MOVED) continue;
    const text = [Math.abs(dl) >= END_MOVED && `A ${(+f.reach_left).toFixed(1)} → ${(+m.reach_left).toFixed(1)} m`, Math.abs(dr) >= END_MOVED && `B ${(+f.reach_right).toFixed(1)} → ${(+m.reach_right).toFixed(1)} m`].filter(Boolean).join(", ");
    out.push({ ...m, text, defaultReach: Math.abs(f.reach_left - DEFAULT_REACH) < 0.05 && Math.abs(f.reach_right - DEFAULT_REACH) < 0.05 });
  }
  return out;
}

const place = (r) => `${r.city || "?"}, ${r.street || "?"}${r.highway ? ` (${r.highway})` : ""}`;
const byState = (a, b) => (a.country || "~").localeCompare(b.country || "~") || (a.city || "").localeCompare(b.city || "");

const VERDICT = { visitor: "the visitor is right", partly: "the visitor is partly right", app: "the app was right", unsure: "unsure" };
// The corrections judged on the orthophoto (weekly-judge.mjs): Map editKey → { verdict, reason, cause, backlog }, the visitor's
// first, then the lines for the backlog to copy.
export function judgedLines(corrections, judged) {
  const rows = corrections.filter((e) => judged.has(editKey(e))).map((e) => ({ e, v: judged.get(editKey(e)) }));
  const order = Object.keys(VERDICT);
  const lines = ["", `## Judged on the orthophoto (${rows.length} of ${corrections.length})`, "", "Claude by the API on the orthophoto of the cut: a hint where to look, not a verdict.", ""];
  if (!rows.length) lines.push("None.");
  for (const { e, v } of rows.sort((a, b) => order.indexOf(a.v.verdict) - order.indexOf(b.v.verdict) || byState(a.e, b.e)))
    lines.push(`- **${VERDICT[v.verdict] || v.verdict}** | ${e.country || "?"} | ${place(e)} | ${v.reason}${v.cause ? ` Cause: ${v.cause}` : ""} | ${cutLink(e)}`);
  const backlog = rows.filter(({ v }) => v.backlog).map(({ e, v }) => `- ${v.backlog} (${cutLink(e)})`);
  if (backlog.length) lines.push("", "Drafts for docs/backlog.md:", "", ...backlog);
  return lines;
}

// The Markdown report. cuts: the rows of kind cut of the period, edits: the rows of kind edits (profile parsed, names of now),
// judged: the corrections judged on the orthophoto (optional, see judgedLines).
export function buildReport({ since, cuts, edits, judged }) {
  const corrections = dedupeEdits(edits.filter((r) => r.detail === "correction"));
  const proposals = dedupeEdits(edits.filter((r) => r.detail === "proposal"));
  const state = (r) => r.country || "?";
  const stats = new Map();
  const row = (c) => (stats.has(c) ? stats : stats.set(c, { cuts: 0, corrected: 0 })).get(c);
  for (const c of cuts) row(state(c)).cuts++;
  const cutKeys = new Set();
  for (const e of corrections) row(state(e)).corrected++, cutKeys.add(`${e.session}|${e.lat}|${e.lon}`);
  const lines = [`# Weekly report of corrections since ${since}`, "", `${cuts.length} cuts, ${corrections.length} corrections, ${proposals.length} proposals (the same edit sent twice counted once).`, "", "## Per state", "", "| State | Cuts | Corrections | Share corrected |", "|---|---:|---:|---:|"];
  for (const [s, v] of [...stats].sort((a, b) => b[1].cuts - a[1].cuts)) lines.push(`| ${s} | ${v.cuts} | ${v.corrected} | ${v.cuts ? `${(100 * v.corrected / v.cuts).toFixed(1)} %` : "–"} |`);
  const grouped = Object.fromEntries(GROUPS.map((g) => [g, []]));
  for (const e of corrections) {
    const by = {};
    for (const c of classifyChanges(e.profile.before, e.profile.after)) (by[c.group] ??= []).push(c.text);
    for (const [g, texts] of Object.entries(by)) grouped[g].push({ ...e, texts });
  }
  for (const g of GROUPS) {
    lines.push("", `## ${GROUP_TITLE[g]} (${grouped[g].length})`, "");
    if (!grouped[g].length) lines.push("None.");
    for (const e of grouped[g].sort(byState)) lines.push(`- ${state(e)} | ${place(e)} | ${e.texts.join("; ")} | ${cutLink(e)}`);
  }
  const dragged = draggedCuts(cuts);
  lines.push("", `## Ends dragged without a saved edit (${dragged.length})`, "", "A cut of detail \"move\" whose reach differs from the first cut of the same way in the same visit (the click). Only visits with a session and a way can be followed.", "");
  if (!dragged.length) lines.push("None.");
  for (const m of dragged.sort(byState)) lines.push(`- ${state(m)} | ${place(m)} | reach ${m.text} | ${cutLink(m)}`);
  if (judged) lines.push(...judgedLines(corrections, judged));
  return `${lines.join("\n")}\n`;
}
