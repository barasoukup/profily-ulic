// The core of a cut runs in Node (code-health plan, step 13b, 28. 11. 2026): two recorded cuts of the Czech sample (an
// estimate from the orthophoto and the kerb model in Hradec Králové, the city's own map in Jihlava) played by the replay
// in Node over their recorded answers (tests/fixtures/cut-core, made by evaluation/replay/fixture.mjs) give the profile,
// the cut, the credits and the status line they gave when the fixture was made, the same as the page's replay.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { startPlayer, FIELDS } from "../evaluation/replay/node-player.mjs";

const DIR = new URL("./fixtures/cut-core/", import.meta.url).pathname;
const expected = JSON.parse(fs.readFileSync(`${DIR}expected.json`, "utf8"));
const { play } = await startPlayer({ data: DIR, search: "lang=cs&osm=pack", canvases: false });
const fields = (o) => Object.fromEntries(FIELDS.filter((k) => k in o).map((k) => [k, o[k]]));

for (const { point, name, out } of expected) {
  test(`recorded cut ${name} (${point.town}) gives its profile again`, async () => {
    const got = await play(point, name);
    assert.deepEqual(fields(JSON.parse(JSON.stringify(got))), fields(out));
  });
}

// Review 29. 11. 2026: the core read whether the design was edited at the start of the cut, so an edit of the Návrh while the
// cut loaded was dropped without the note. It is asked at the end now: an edit made while the data come is told.
test("úprava Návrhu během načítání řezu se nezahodí bez hlášky", async () => {
  const { point, name } = expected[1];
  let edited = false, askedEarly = null;
  const input = {
    proposalEdited: () => edited,
    shown: () => { askedEarly ??= edited; return null; },
  };
  // The design is edited as soon as the page says it is loading (the first status line).
  const got = await play(point, name, { input, deps: { onStatus: () => { edited = true; } } });
  assert.equal(askedEarly, true, "the cut shown is asked after the data have come");
  assert.match(got.status, /Nový řez: návrh začíná znovu/);
  const none = await play(point, name, { input: { proposalEdited: () => false } });
  assert.doesNotMatch(none.status, /Nový řez: návrh začíná znovu/);
});
