// The events of the log under the names of now (Bára 28. 11. 2026, app/public/legacy-ids.js): what a page of before
// 29. 11. 2026 still sends (worker.js keeps it under the new names) and the rows of before in D1 (edits.mjs, reports.mjs).
import { newId, profileNow } from "../app/public/legacy-ids.js";

const renamed = (o, table) => Object.fromEntries(Object.entries(o).map(([k, v]) => [newId(table, k), v]));
// A short profile (app/public/log.js shortProfile: l, r the edges, s the parts with t the type, o the orientation, e the
// bed, z the signs "k:v+plate") with the ids of now.
const shortNow = (p) => {
  if (!p || typeof p !== "object" || !Array.isArray(p.s)) return p;
  const full = profileNow({ edges: { left: p.l, right: p.r }, segments: p.s.map((x) => ({ type: x?.t, orient: x?.o, bed: x?.e })) });
  const sign = (z) => (typeof z === "string" ? z.replace(/^[^:+]+/, (k) => newId("sign", k)).replace(/\+(.+)$/, (m, pl) => `+${newId("plate", pl)}`) : z);
  return { ...p, l: full.edges.left ?? null, r: full.edges.right ?? null, s: p.s.map((x, i) => {
    if (!x || typeof x !== "object") return x;
    const y = full.segments[i], o = { ...x, t: y.type };
    if (x.o) o.o = y.orient;
    if (x.e) o.e = y.bed;
    if (Array.isArray(x.z)) o.z = x.z.map(sign);
    return o;
  }) };
};
// An event with the names of now, changed in place: the kind, the detail, the city, the fields of an edit ({pred, po} →
// {before, after}) and of a report ({co, vypocet, stav, opraveno} → {topics, computed, existing, corrected}), and the ids
// in their short profiles. An event of now comes out the same.
export function eventNow(e) {
  e.kind = newId("logKind", e.kind);
  if ("detail" in e) e.detail = newId("logDetail", e.detail);
  if ("city" in e) e.city = newId("city", e.city);
  const p = e.profile;
  if (!p || typeof p !== "object" || Array.isArray(p)) return e;
  if (e.kind === "edits") {
    const q = renamed(p, "logEdit");
    e.profile = { ...q, before: shortNow(q.before), after: shortNow(q.after) };
  } else if (e.kind === "report") {
    const q = renamed(p, "logReport");
    if (Array.isArray(q.topics)) q.topics = q.topics.map((c) => newId("logTopic", c));
    for (const k of ["existing", "computed"]) if (k in q) q[k] = shortNow(q[k]);
    e.profile = q;
  }
  return e;
}
