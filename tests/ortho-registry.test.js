// The registry of orthophotos (docs/code-health-plan.md step 15) did not change what the app asks: at about 70 places in every state with
// an orthophoto and on the edges (borders, Bolzano and Lombardy, Bornholm, DC and its neighbour, Toronto, Madeira without one, Melilla,
// Helsinki / Espoo) the code before it (main d3629230) and the registry give the same answer to "is there an orthophoto", the same URLs
// in the same order for laneImage and orthoPatch (404 everywhere, the first one answering, a PNG for Node's evaluation, a timeout given)
// and the same layers of the base map (order, URL, credit, bounds, the URL each layer asks for the tile of every place). The fixture
// is the old code's answers (tests/helpers/ortho-snapshot.js; every source at every place, ways of asking only where it has a photo here).
// The usual run asks a PNG and a timeout only at the first place of a source (FULL=1: everywhere, as the fixture was made; 12 s against
// 3 s, the review of 29. 11. 2026: the tests ran twice as long). How each source's image is worked on (balance, fine, share, blank,
// shift, fallback, hangs, key) does not show in a URL: those against tests/fixtures/ortho-flags.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { snapshotImages, snapshotMap, registryFlags, POINTS } from "./helpers/ortho-snapshot.js";

const PUB = fileURLToPath(new URL("../app/public", import.meta.url));
const fixture = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("./fixtures/ortho-points.json.gz", import.meta.url))));
// Numbers to 12 significant digits, in values and inside URLs: Linux's and macOS's Math differ in the last bit (CI 28. 11. 2026:
// a bbox 6465484.948097781 against …834), the fixture was made on a Mac; a real change of what is asked moves far more.
const round = (n) => Number(Number(n).toPrecision(12));
const steady = (v) => typeof v === "number" ? round(v)
  : typeof v === "string" ? v.replace(/-?\d+\.\d{7,}(e-?\d+)?/g, (m) => String(round(m)))
  : Array.isArray(v) ? v.map(steady)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, steady(x)])) : v;

test("ortofota: kde je a co se ptá, na 70 místech jako před registrem", async () => {
  const now = await snapshotImages(PUB, { quick: !process.env.FULL });
  assert.equal(Object.keys(now.here).length, POINTS.length);
  assert.deepEqual(steady(now.here), steady(fixture.images.here));
  for (const [place, row] of Object.entries(now.ask)) for (const [source, ways] of Object.entries(row)) for (const [how, got] of Object.entries(ways)) {
    assert.deepEqual(steady(got), steady(fixture.images.ask[place][source][how]), `${place}, zdroj ${source}, ${how}`);
  }
});

test("mapa: vrstvy ortofot (pořadí, adresy, kredity, hranice, dlaždice) jako před registrem", async () => {
  const now = await snapshotMap(PUB);
  assert.equal(now.length, fixture.map.length);
  now.forEach((layer, i) => assert.deepEqual(steady(layer), steady(fixture.map[i]), `vrstva ${i}: ${layer.attribution ?? layer.cityAttribution}`));
});

test("ortofota: každý zdroj a řetěz zpracovává snímek jako dřív (vyvážení, hrubší snímek, sdílený čas, prázdný snímek, posun, záloha, klíč)", async () => {
  const want = JSON.parse(fs.readFileSync(new URL("./fixtures/ortho-flags.json", import.meta.url), "utf8"));
  const now = await registryFlags(PUB);
  assert.deepEqual(Object.keys(now.sources), Object.keys(want.sources));
  for (const [id, flags] of Object.entries(want.sources)) assert.deepEqual(now.sources[id], flags, `zdroj ${id}`);
  assert.deepEqual(now.chains, want.chains);
});
