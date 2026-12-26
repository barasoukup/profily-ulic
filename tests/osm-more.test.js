// The additions of the OSM tiles shared with the street database (tools/build_osm_more.mjs, Bára 26. 12. 2026): kinds of
// their own in the same pack, what the profiles read stays as it was.
import { test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { Pack } from "../app/public/osmpack.js";
import { MORE, decodeTile, mergePieces } from "../app/public/osmtile.js";
import { packTiles } from "../tools/pack_osm_tiles.mjs";

const ROAD = { t: "w", i: 7, k: { highway: "residential", name: "Ulice" }, o: 0, g: [14000100, 50000100, 100, 200] };
const OLD = [ROAD, { t: "n", i: 8, k: { natural: "tree" }, g: [14000200, 50000200] }, { t: "a", i: 9, k: { building: "yes" }, q: 5, g: [1400010, 5000010, 10, 0, 0, 10, -10, -10] }];
const NEW = [
  { ...ROAD, m: { alt_name: "Jiná", routes: "0+,1" } }, ...OLD.slice(1),
  { t: "xn", i: 1, k: { highway: "crossing" }, g: [14000300, 50000300] },
  { t: "xw", i: 2, k: { highway: "track", bicycle: "yes" }, o: 0, g: [14000100, 50000400, 100, 0] },
  { t: "xa", i: 3, k: { landuse: "residential" }, q: 5, g: [1400000, 5000000, 20, 0, 0, 20, -20, -20] },
  { t: "r", i: 4, k: { restriction: "no_left_turn" }, g: [14000300, 50000300], m: { from: "w7", via: "n1", to: "w5" } },
];
const text = (els) => els.map((e) => JSON.stringify(e)).join("\n") + "\n";
const more = { date: "2026-12-16", routes: { fields: ["id", "route"], rows: [[11, "bicycle"], [12, "bus"]] } };
const packed = (els, opts) => packTiles(["2800_10000"], () => text(els), opts).file;
const open = (file) => new Pack(async (s, e) => ({ bytes: new Uint8Array(file.subarray(s, e + 1)) }));

test("a pack with the additions holds the same streets, areas and points; the additions are kinds of their own", async () => {
  const [was] = await open(packed(OLD)).tiles(["2800_10000"]), [now] = await open(packed(NEW, { more })).tiles(["2800_10000"]);
  const plain = now.filter((e) => !MORE.has(e.type)).map(({ more: _, ...e }) => e);
  assert.deepEqual(plain, was);
  assert.deepEqual(now.filter((e) => MORE.has(e.type)).map((e) => e.type), ["morenode", "moreway", "morearea", "restriction"]);
  assert.deepEqual(now, decodeTile(text(NEW)), "the pack and the plain tile read alike");
  assert.deepEqual(now[0].more, { alt_name: "Jiná", routes: "0+,1" });
  assert.deepEqual(now.at(-1).more, { from: "w7", via: "n1", to: "w5" });
  assert.deepEqual(mergePieces([now]).find((e) => e.id === 7).more, now[0].more, "joined pieces keep them");
});

test("the head tells the date of the data and where the table of routes lies", async () => {
  const file = packed(NEW, { more }), head = await open(file).head();
  assert.equal(head.date, "2026-12-16");
  const [at, length] = head.routes;
  assert.deepEqual(JSON.parse(zlib.gunzipSync(file.subarray(head.base + at, head.base + at + length))), more.routes);
  assert.equal("routes" in (await open(packed(OLD)).head()), false);
});
