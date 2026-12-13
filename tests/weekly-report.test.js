import test from "node:test";
import assert from "node:assert/strict";
import { buildReport, classifyChanges, cutLink, draggedCuts, editKey, judgedLines } from "../logging/weekly-report.js";

const sidewalk = { t: "sidewalk", w: 2 }, lane = { t: "lane", w: 3 };
const before = { l: "fence", r: "fence", s: [{ t: "green", w: 4 }, sidewalk, lane, sidewalk] };

test("a first strip made narrower is an end moved in", () => {
  const after = { ...before, s: [{ t: "green", w: 1 }, sidewalk, lane, sidewalk] };
  const [c] = classifyChanges(before, after);
  assert.equal(c.group, "end");
  assert.match(c.text, /end A moved in/);
});

test("a strip of another type in its place is a retype, a middle strip's width is a width", () => {
  const after = { ...before, s: [{ t: "garden", w: 4 }, sidewalk, { t: "lane", w: 4 }, sidewalk] };
  assert.deepEqual(classifyChanges(before, after).map((c) => c.group), ["retype", "width"]);
});

test("a strip gone is removed and a new one is added; tiny changes count for nothing", () => {
  const less = { ...before, s: [sidewalk, lane, sidewalk] };
  assert.deepEqual(classifyChanges(before, less).map((c) => c.group), ["removed", "end"]);
  assert.deepEqual(classifyChanges(less, before).map((c) => c.group), ["added", "end"]);
  assert.deepEqual(classifyChanges(before, { ...before, s: before.s.map((x) => ({ ...x, w: x.w + 0.1 })) }), []);
});

test("the link is the page's #cut= with the reach and the way", () => {
  assert.equal(cutLink({ lat: 50.1, lon: 14.4, bearing: 12.34, reach_left: 22, reach_right: 30.55, way_id: 7 }), "https://streetspace.eu/profiles/#cut=50.1,14.4,12.3,22.0,30.6,7");
});

test("a dragged end is the last move whose reach differs from the visit's first cut of the way", () => {
  const cut = (detail, left, right, extra = {}) => ({ session: "s", way_id: 5, detail, reach_left: left, reach_right: right, ...extra });
  const dragged = draggedCuts([cut("click", 22, 22), cut("move", 22, 40), cut("move", 22, 50), cut("move", 22, 22, { session: "other" })]);
  assert.equal(dragged.length, 1);
  assert.match(dragged[0].text, /B 22.0 → 50.0 m/);
});

test("the report counts per state and lists a correction under its kind of change", () => {
  const edit = { detail: "correction", session: "s", lat: 50, lon: 14, bearing: 1, country: "CZ", city: "prague", street: "Vilová", highway: "residential", profile: { before, after: { ...before, s: [{ t: "green", w: 1 }, sidewalk, lane, sidewalk] } } };
  const report = buildReport({ since: "2026-12-06", cuts: [{ country: "CZ", session: "s" }, { country: "CZ", session: "t" }], edits: [edit, edit] });
  assert.match(report, /\| CZ \| 2 \| 1 \| 50\.0 % \|/);
  assert.match(report, /## An end moved[^\n]*\(1\)\n\n- CZ \| prague, Vilová/);
});

test("judged corrections: the visitor's first, the backlog drafts after them, the unjudged left out", () => {
  const row = (session, street) => ({ session, lat: 50, lon: 14, bearing: 0, detail: "correction", country: "CZ", city: "prague", street, profile: { before, after: before } });
  const a = row("s1", "Vilová"), b = row("s2", "Hodžova"), c = row("s3", "Unjudged");
  const judged = new Map([
    [editKey(a), { verdict: "app", reason: "a verge", cause: "", backlog: "" }],
    [editKey(b), { verdict: "visitor", reason: "a platform", cause: "the platform is mapped as green", backlog: "Hodžova: nástupiště jako zeleň" }],
  ]);
  const lines = judgedLines([a, b, c], judged);
  assert.match(lines[1], /\(2 of 3\)/);
  const items = lines.filter((l) => l.startsWith("- **"));
  assert.match(items[0], /visitor is right.*Hodžova.*Cause: the platform/);
  assert.match(items[1], /app was right.*Vilová/);
  assert.ok(lines.some((l) => l.startsWith("- Hodžova: nástupiště jako zeleň (https://")));
  assert.ok(!lines.some((l) => l.includes("Unjudged")));
});
