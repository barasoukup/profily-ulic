import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareCut } from "../app/public/derive/profile-prepare.js";
import { P } from "../app/public/ortho/settings.js";

// The loop of a service road in Braga: it crosses the cut 35 m off and, later along the way, under the cut's centre.
const frame = { toXY: (lon, lat) => [lon, lat] };
const loop = { type: "way", id: 1, tags: { highway: "service" }, geometry: [[-35, -10], [-35, 20], [0.5, 20], [0.5, -10]].map(([lon, lat]) => ({ lon, lat })) };
const square = [[-40, -40], [40, -40], [40, 40], [-40, 40], [-40, -40]];
const axis = () => {
  const ctx = { center: [0, 0], dir: [0, 1], normal: [1, 0], half: 40, osm: { elements: [loop] }, frame, way: loop, tracks: [], lines: [], parking: [],
    polys: [{ code: 701, rings: [square], bbox: [-40, -40, 40, 40] }] };
  prepareCut(ctx);
  return +ctx.axisT.toFixed(2);
};

test("a way that crosses the cut twice has its axis at the crossing nearest the centre", () => {
  assert.equal(axis(), 0.5);
  const was = P.off;
  P.off = new Set(["nearaxis"]);
  try { assert.equal(axis(), -35); } finally { P.off = was; }
});
