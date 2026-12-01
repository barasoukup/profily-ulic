// derive/walkways.js cycleTrack: the direction of a measured cycle track (MTVU 703) from the OSM cycleways in it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleTrack } from "../app/public/derive/walkways.js";

const along = [1, 0], back = [-1, 0];
const way = (t, d, tags) => ({ t, d, way: { tags: { highway: "cycleway", ...tags } } });

// Paris, rue de Rivoli (Bára 30. 11. 2026): the Plan de voirie's one cycle surface of 10.45 m with a one-way way each
// direction in it was one track of 10.45 m in one direction; now a track per way, the border halfway between them.
test("jedna plocha, dvě jednosměrné stezky proti sobě: dvě části", () => {
  const parts = cycleTrack({ s: -13.45, e: -3 }, [way(-6.85, back, { oneway: "yes" }), way(-10.9, along, { oneway: "yes" })], along);
  assert.deepEqual(parts.map((p) => [p.s, +p.e.toFixed(3), p.dir]), [[-13.45, -8.875, "forward"], [-8.875, -3, "backward"]]);
});

test("jedna jednosměrná stezka, dvě stezky stejným směrem i obousměrná: jako dřív", () => {
  assert.deepEqual(cycleTrack({ s: 0, e: 3 }, [way(1.5, along, { oneway: "yes" })], along).map((p) => p.dir), ["forward"]);
  assert.deepEqual(cycleTrack({ s: 0, e: 6 }, [way(1, along, { oneway: "yes" }), way(4, along, { oneway: "yes" })], along).map((p) => [p.s, p.e, p.dir]), [[0, 6, "forward"]]);
  assert.deepEqual(cycleTrack({ s: 0, e: 4 }, [way(2, along, {})], along).map((p) => [p.s, p.e]), [[0, 2], [2, 4]]);
  assert.deepEqual(cycleTrack({ s: 0, e: 3 }, [], along).map((p) => [p.s, p.e, p.dir]), [[0, 3, undefined]]);
});
