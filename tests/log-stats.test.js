// The numbers of the statistics page (logging/stats.mjs) over a database of the log's own schema.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { statsOf } from "../logging/stats.mjs";

const sqlite = await import("node:sqlite").catch(() => null);
test("the statistics: old and new names together, periods, towns by state, no session and no e-mail", { skip: !sqlite }, async () => {
  const db = new sqlite.DatabaseSync(":memory:");
  db.exec(fs.readFileSync(new URL("../logging/schema.sql", import.meta.url), "utf8"));
  const add = (o) => db.prepare(`INSERT INTO events (${Object.keys(o).join(", ")}) VALUES (${Object.keys(o).map(() => "?").join(", ")})`).run(...Object.values(o));
  add({ ts: "2026-11-15T10:00:00.000Z", kind: "rez", detail: "klik", city: "praha", session: "secret1" });
  add({ ts: "2026-12-30T10:00:00.000Z", kind: "cut", detail: "click", city: "prague", country: "CZ", session: "secret2", lang: "cs", highway: "residential" });
  add({ ts: "2026-12-30T23:30:00.000Z", kind: "cut", detail: "move", city: "netherlands", country: "NL", session: "secret2", lang: "cs", highway: "residential" });
  add({ ts: "2026-12-31T10:00:00.000Z", kind: "no_street", detail: "no_data", lat: 51.52, lon: -0.13, session: "secret3" });
  add({ ts: "2026-12-31T10:00:00.000Z", kind: "report", city: "netherlands", lat: 52, lon: 5, bearing: 10, session: "secret3", profile: JSON.stringify({ topics: ["lanes"], text: "x" }) });
  db.prepare("INSERT INTO contacts (message, email) VALUES ('ahoj', 'nekdo@example.com')").run();
  const s = await statsOf((sql) => { assert.match(sql, /^SELECT/); return db.prepare(sql).all(); }, "2027-01-01T12:00:00.000Z");
  assert.deepEqual(s.days.map((d) => [d.d, d.cuts, d.visits]), [["2026-11-15", 1, 1], ["2026-12-30", 1, 1], ["2026-12-31", 1, 1]]);
  assert.deepEqual([s.periods.all.now.cut, s.periods[7].now.cut, s.periods[30].before.cut], [[3, 2], [2, 1], [1, 1]]);
  assert.deepEqual(s.periods.all.countries.map((c) => c.slice(0, 2)), [["CZ", 2], ["NL", 1]]);
  assert.deepEqual(s.periods.all.towns[0].slice(0, 2), ["prague", 2]);
  assert.deepEqual(s.periods[7].missed, [[51.5, -0.1, 1, 1]]);
  assert.deepEqual([s.reports[0].country, s.reports[0].topics, s.messages[0].answer], ["NL", ["lanes"], true]);
  assert.doesNotMatch(JSON.stringify(s), /secret|example\.com/);
});
