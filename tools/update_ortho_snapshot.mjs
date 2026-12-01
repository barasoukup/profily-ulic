// The fixture of the orthophoto registry (tests/ortho-registry.test.js, tests/fixtures/ortho-points.json.gz) after an intended change of
// a source (Bára 1. 12. 2026, Denmark's move to Datafordeler): lists which sources' requests and which map layers now differ from it,
// so a change of one state that moved another shows; --write writes the fixture again (every source at every place, as FULL=1).
// Keys are the tests' own (keys.js setDkOrthoKey, setNzLinzKey "test-key"), never the local config's.
//   node tools/update_ortho_snapshot.mjs           what differs
//   node tools/update_ortho_snapshot.mjs --write   and write it
import fs from "node:fs";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { snapshotImages, snapshotMap, steady } from "../tests/helpers/ortho-snapshot.js";

const PUB = fileURLToPath(new URL("../app/public", import.meta.url));
const FIXTURE = new URL("../tests/fixtures/ortho-points.json.gz", import.meta.url);
const fixture = JSON.parse(zlib.gunzipSync(fs.readFileSync(FIXTURE)));
const images = await snapshotImages(PUB, { full: true });
const map = await snapshotMap(PUB);

const same = (a, b) => JSON.stringify(steady(a)) === JSON.stringify(steady(b));
const sources = new Set();
for (const [place, bySource] of Object.entries({ ...fixture.images.here, ...images.here }))
  for (const source of new Set([...Object.keys(bySource), ...Object.keys(images.here[place] ?? {})]))
    if (!same(fixture.images.here[place]?.[source], images.here[place]?.[source])) sources.add(`${source} (here)`);
for (const place of new Set([...Object.keys(fixture.images.ask), ...Object.keys(images.ask)]))
  for (const source of new Set([...Object.keys(fixture.images.ask[place] ?? {}), ...Object.keys(images.ask[place] ?? {})]))
    if (!same(fixture.images.ask[place]?.[source], images.ask[place]?.[source])) sources.add(source);
const layers = [];
for (let i = 0; i < Math.max(map.length, fixture.map.length); i++)
  if (!same(map[i], fixture.map[i])) layers.push(`${i}: ${(map[i] ?? fixture.map[i]).attribution ?? (map[i] ?? fixture.map[i]).cityAttribution ?? ""}`.slice(0, 100));

console.log(`zdroje, které se ptají jinak: ${[...sources].sort().join(", ") || "žádné"}`);
console.log(`vrstvy mapy jinak (${fixture.map.length} → ${map.length}): ${layers.length ? `\n  ${layers.join("\n  ")}` : "žádné"}`);
if (process.argv.includes("--write")) {
  fs.writeFileSync(FIXTURE, zlib.gzipSync(JSON.stringify({ ...fixture, images, map })));
  console.log(`zapsáno: ${fileURLToPath(FIXTURE)}`);
} else if (sources.size || layers.length) console.log("Je to záměr? Pak: node tools/update_ortho_snapshot.mjs --write");
