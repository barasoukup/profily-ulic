// The quick edits of a design (app/quick.js; Bára 23. 12. 2026): one click, a street that still makes sense.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setCity } from "../app/public/city.js";
import { addTram, parkingToCycleLanes, parkingToTrees } from "../app/public/app/quick.js";

setCity("prague");
const S = (type, width, more) => ({ type, width, source: "dtm", ...more });
const P = (width = 2.1, orient = "parallel") => S("parking", width, { orient });
const back = { dir: "backward" }, ahead = { dir: "forward" };
const total = (segs) => +segs.reduce((a, s) => a + s.width, 0).toFixed(2);
const show = (segs) => segs.map((s) => `${s.type}${s.dir ? (s.dir === "forward" ? "+" : "-") : ""} ${s.width}`);
const twoWay = () => [S("sidewalk", 3), P(), S("lane", 3.2, back), S("lane", 3.2, ahead), P(), S("sidewalk", 3)];

test("parkování na cyklopruhy: na obou stranách ve směru jízdy, vlevo k sobě", () => {
  const segs = twoWay(), out = parkingToCycleLanes(segs, null);
  assert.deepEqual(show(out), ["sidewalk 3", "cycle_lane- 2.1", "lane- 3.2", "lane+ 3.2", "cycle_lane+ 2.1", "sidewalk 3"]);
  assert.deepEqual(segs, twoWay(), "původní díly se nemění");
  assert.deepEqual(show(parkingToCycleLanes(twoWay(), null, { leftHand: true })).filter((x) => x.startsWith("cycle")), ["cycle_lane+ 2.1", "cycle_lane- 2.1"]);
});

test("jen vybrané parkování; kolmá stání dají cyklopruh a stromy", () => {
  assert.deepEqual(show(parkingToCycleLanes(twoWay(), 4)).filter((x) => /cycle|parking/.test(x)), ["parking 2.1", "cycle_lane+ 2.1"]);
  const deep = parkingToCycleLanes([S("sidewalk", 3), S("lane", 3.2, ahead), P(5, "perpendicular"), S("sidewalk", 3)], null);
  assert.deepEqual(show(deep), ["sidewalk 3", "lane+ 3.2", "cycle_lane+ 2", "tree_row 3", "sidewalk 3"]);
});

test("strana, která cestu pro kola má, zůstane; bez parkování se úprava nenabízí", () => {
  assert.equal(parkingToCycleLanes([S("sidewalk", 3), S("cycle_track", 2), P(), S("lane", 4), S("sidewalk", 3)], null), null);
  assert.equal(parkingToCycleLanes([S("sidewalk", 3), S("lane", 4), S("sidewalk", 3)], null), null);
  assert.equal(parkingToTrees([S("sidewalk", 3), S("lane", 4), S("sidewalk", 3)], null), null);
});

test("parkování na stromy: hluboké stání přidá i chodníku", () => {
  assert.deepEqual(show(parkingToTrees(twoWay(), null)).filter((x) => x.startsWith("tree")), ["tree_row 2.1", "tree_row 2.1"]);
  assert.deepEqual(show(parkingToTrees([S("sidewalk", 3), P(5, "perpendicular"), S("lane", 4, ahead), S("sidewalk", 3)], null)), ["sidewalk 5.5", "tree_row 2.5", "lane+ 4", "sidewalk 3"]);
});

test("tramvaj: vlastní těleso, kde je místo, jinak v pruzích; chodníky se nemění", () => {
  const wide = [S("sidewalk", 4), S("lane", 3.5, back), S("lane", 3.5, back), S("lane", 3.5, ahead), S("lane", 3.5, ahead), S("sidewalk", 4)];
  const own = addTram(wide, null);
  assert.deepEqual(own.map((s) => s.type), ["sidewalk", "lane", "tramway", "tramway", "lane", "sidewalk"]);
  assert.deepEqual(own.filter((s) => s.type === "tramway").map((s) => s.dir), ["backward", "forward"]);
  const mixed = addTram(twoWay(), null);
  assert.deepEqual(mixed.map((s) => s.type), ["sidewalk", "parking", "tram_mixed", "tram_mixed", "parking", "sidewalk"]);
  for (const [a, b] of [[wide, own], [twoWay(), mixed]]) {
    assert.equal(total(a), total(b));
    assert.equal(b[0].width, a[0].width);
  }
  assert.equal(addTram([S("sidewalk", 2), S("lane", 3, ahead), S("sidewalk", 2)], null), null, "úzká jednosměrka");
  assert.equal(addTram(own, null), null, "koleje už tu jsou");
});

const placeOfTracks = (segs) => +segs.slice(0, segs.findIndex((s) => s.type === "tram_mixed")).reduce((a, s) => a + s.width, 0).toFixed(2);
test("zbytek šířky nepřeskočí koleje z dat: koleje se nehnou", () => {
  const segs = [S("sidewalk", 1.7), S("lane", 2.1, back), S("tram_mixed", 3.2, back), S("tram_mixed", 3.2, ahead), S("lane", 2.9, ahead), P(2.6), S("sidewalk", 3)];
  const out = parkingToCycleLanes(segs, null);
  assert.equal(placeOfTracks(out), placeOfTracks(segs));
  assert.equal(total(out), total(segs));
});

test("prázdné místo, které si nechal návštěvník, rychlá úprava neosází", () => {
  const hole = { type: "unknown", width: 3, source: "user" };
  const out = parkingToCycleLanes([S("sidewalk", 3), hole, S("green", 2), S("lane", 3, ahead), P(5, "perpendicular"), S("sidewalk", 3)], null);
  assert.deepEqual(show(out).slice(0, 3), ["sidewalk 3", "unknown 3", "green 2"]);
  assert.ok(show(out).includes("tree_row 3"), "vlastní zbytek vyplní");
});
