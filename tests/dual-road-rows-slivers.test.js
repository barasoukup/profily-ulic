// Fable's check of 2. 12. 2026: two one-way carriageways drawn as one surface get a central reserve with a barrier (Panónska cesta,
// Bratislava), a car park's surface is rows of stalls and aisles (Christchurch, Leipzig), strips under 0.7 m join a neighbour
// (Karangahape Road, Auckland).
import test from "node:test";
import assert from "node:assert/strict";
import { dualCarriageways } from "../app/public/derive/dual-roadway.js";
import { parkingRows } from "../app/public/derive/parking-rows.js";
import { mergeSlivers } from "../app/public/derive/slivers.js";

test("dvě jednosměrné vozovky v jedné ploše: pruhy kolem os, mezi nimi střední pás, svodidlo jen na rychlé silnici", () => {
  const axes = [{ id: 1, t: -6.98, oneway: true, lanes: 3 }, { id: 2, t: 6.98, oneway: true, lanes: 3 }];
  const dual = dualCarriageways({ s: -13.2, e: 14, axes, dirAt: (t) => (t < 0 ? "forward" : "backward"), cap: 4, shoulderMin: 1, tags: { highway: "primary", maxspeed: "70" } });
  assert.equal(dual.mid.filter((x) => x.type === "lane").length, 6);
  const median = dual.mid.find((x) => x.type === "median");
  assert.ok(median.e - median.s >= 1);
  assert.equal(median.items[0].kind, "crash_barrier");
  // A town street at 50 km/h: the reserve without a barrier (Bára 2. 12. 2026); allBarriers (?off=dualbarrier) as before.
  const town = dualCarriageways({ s: -13.2, e: 14, axes, dirAt: (t) => (t < 0 ? "forward" : "backward"), cap: 4, shoulderMin: 1, tags: { highway: "secondary", maxspeed: "50" } });
  assert.ok(!town.mid.find((x) => x.type === "median").items);
  const all = dualCarriageways({ s: -13.2, e: 14, axes, dirAt: (t) => (t < 0 ? "forward" : "backward"), cap: 4, shoulderMin: 1, tags: { highway: "secondary" }, allBarriers: true });
  assert.equal(all.mid.find((x) => x.type === "median").items[0].kind, "crash_barrier");
  // One carriageway, or both the same way: no reserve.
  assert.equal(dualCarriageways({ s: -13.2, e: 14, axes, dirAt: () => "forward", cap: 4, shoulderMin: 1 }), null);
  assert.equal(dualCarriageways({ s: -13.2, e: 14, axes: [axes[0]], dirAt: () => "forward", cap: 4, shoulderMin: 1 }), null);
});

test("parkoviště: široká plocha se dělí na řady stání a uličky, kolem uliček z OSM stání po 5 m", () => {
  const parts = parkingRows({ s: 0, e: 24 }, [3], { accessRest: 1.5, roadWidth: 6 });
  assert.ok(parts.filter((x) => x.type === "parking").length >= 2);
  assert.ok(parts.every((x) => x.e - x.s <= 10.01 || x.type !== "parking"));
  assert.equal(parts[0].s, 0);
  assert.equal(parts.at(-1).e, 24);
  assert.ok(parts.some((x) => x.type === 'access_road' && x.s > 6), 'a second aisle behind the first row');
  // Two aisles 20 m apart: stalls of 5 m on both sides, paving between.
  const two = parkingRows({ s: 0, e: 30 }, [3, 27], { accessRest: 1.5, roadWidth: 6 }).filter((x) => x.s >= 6 && x.e <= 24);
  assert.deepEqual(two.map((x) => x.type), ["parking", "paved_area", "parking"]);
});

test("pás pod 0,7 m mezi cyklostezkou a vozovkou se připojí k sousedovi, měřený díl a vozovka zůstanou", () => {
  const make = () => [
    { type: "sidewalk", s: 0, e: 5.2, source: "estimate" }, { type: "cycle_track", s: 5.2, e: 6.45, source: "osm" },
    { type: "sidewalk", s: 6.45, e: 7.1, source: "estimate" }, { type: "tree_row", s: 7.1, e: 7.65, source: "estimate" },
    { type: "lane", s: 7.65, e: 11, source: "osm" },
  ];
  const out = mergeSlivers(make());
  assert.deepEqual(out.map((x) => x.type), ["sidewalk", "cycle_track", "sidewalk", "lane"]);
  assert.ok(Math.abs(out[2].e - out[2].s - 1.2) < 1e-9);
  // A measured strip is left.
  const measured = make().map((x) => (x.type === "tree_row" ? { ...x, source: "dtm" } : x));
  assert.equal(mergeSlivers(measured).filter((x) => x.type === "tree_row").length, 1);
});
