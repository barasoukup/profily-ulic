// Room in a design of a fixed width: a new part or a wider one never squeezes its neighbours to slivers
// (app/room.js; Bára 23. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { setCity } from "../app/public/city.js";
import { placeNew, widenBeside } from "../app/public/app/room.js";

setCity("prague");
const S = (type, width, more) => ({ type, width, source: "dtm", ...more });
const street = () => [S("sidewalk", 3), S("parking", 2.4, { orient: "parallel" }), S("lane", 3.6, { dir: "backward" }), S("lane", 3.6, { dir: "forward" }), S("parking", 2.4, { orient: "parallel" }), S("sidewalk", 3)];
const total = (segs) => +segs.reduce((a, s) => a + s.width, 0).toFixed(2);
const fresh = (type, width) => ({ type, width, source: "user" });

test("nový díl: místo dají parkování a široké pruhy, chodníky zůstanou, ulice drží šířku", () => {
  const segs = street(), at = placeNew(segs, 5, fresh("green", 1.5));
  assert.equal(segs[at].type, "green");
  assert.equal(at, 6, "vpravo od vybraného");
  assert.equal(total(segs), 18);
  assert.ok(segs.every((s) => s.width >= 1), "žádný proužek");
  assert.ok(segs.filter((s) => s.type === "sidewalk").every((s) => s.width >= 2));
});

test("bez výběru přijde díl tam, kam patří: cyklopruh k jízdnímu pruhu, ve směru své poloviny", () => {
  const segs = street(), at = placeNew(segs, null, fresh("cycle_lane", 1.5));
  assert.equal(segs[at - 1].type, "lane");
  assert.equal(segs[at].dir, "forward");
  const left = street(), k = placeNew(left, 1, fresh("cycle_lane", 1.5));
  assert.equal(left[k].dir, "backward");
});

test("cyklopruh vedle kolmého stání dostane 2 m, které tam být mají", () => {
  const segs = street();
  segs[4] = S("parking", 5, { orient: "perpendicular" });
  assert.equal(segs[placeNew(segs, 3, fresh("cycle_lane", 1.5))].width, 2);
});

test("druhá kolej nezúží první; parkování zmizí celé, jen když to návštěvník řekne", () => {
  const segs = street(), a = placeNew(segs, 2, fresh("tramway", 3.5));
  const kept = structuredClone(segs);
  assert.equal(placeNew(segs, a, fresh("tramway", 3.5)), -1);
  assert.deepEqual(segs, kept, "nic se nezmění, obě stání zůstanou");
  assert.equal(segs.filter((s) => s.type === "parking").length, 2);
  const b = placeNew(segs, a, fresh("tramway", 3.5), { dropParking: true });
  const tracks = segs.filter((s) => s.type === "tramway");
  assert.ok(b > a && tracks.length === 2 && tracks.every((s) => s.width >= 3), JSON.stringify(tracks.map((s) => s.width)));
  assert.equal(total(segs), 18);
});

test("volné místo se vyplní dřív, než kdokoli něco dá", () => {
  const segs = street();
  segs[1] = { type: "unknown", width: 2.4, source: "user" };
  const at = placeNew(segs, 1, fresh("cycle_lane", 1.5));
  assert.equal(at, 1);
  assert.deepEqual(segs.map((s) => s.width), [3, 1.5, 0.9, 3.6, 3.6, 2.4, 3]);
});

test("úzká ulice: není místo a nic se nezmění; koleje z dat se nehnou", () => {
  const narrow = [S("sidewalk", 1.5), S("lane", 3), S("sidewalk", 1.5)], before = structuredClone(narrow);
  assert.equal(placeNew(narrow, 0, fresh("tramway", 3.5)), -1);
  assert.deepEqual(narrow, before);
  const tram = [S("sidewalk", 2), S("tram_mixed", 3.3, { dir: "backward" }), S("tram_mixed", 3.3, { dir: "forward" }), S("lane", 6), S("sidewalk", 5)];
  assert.equal(placeNew(tram, 0, fresh("green", 1.5)), -1, "za kolejemi je místa dost, ale posunuly by se");
});

test("rozšíření dílu: bere si i zleva, takže jde rozšířit i poslední díl", () => {
  const segs = street();
  assert.equal(widenBeside(segs, segs[5], 0.5, null), 0.5);
  assert.equal(segs[5].width, 3.5);
  assert.equal(total(segs), 18);
  assert.ok(segs[4].width >= 2);
});

test("zrušené parkování vedle kolejí z dat: co zbude, zůstane na své straně kolejí", () => {
  const D = (type, width, more) => ({ type, width, source: "dtm", ...more });
  const segs = [D("sidewalk", 1.2), D("parking", 2.2, { orient: "parallel" }), D("lane", 2.8, { dir: "backward" }), D("tram_mixed", 3.2, { dir: "backward" }), D("tram_mixed", 3.2, { dir: "forward" }),
    D("lane", 3, { dir: "forward" }), D("parking", 5, { orient: "perpendicular" }), D("sidewalk", 3)];
  const before = structuredClone(segs);
  assert.ok(placeNew(segs, 5, { type: "tramway", width: 3.5, source: "user" }, { dropParking: true }) >= 0);
  assert.deepEqual(segs.slice(0, 5), before.slice(0, 5));
});
