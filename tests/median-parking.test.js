// Cars along a median or a tram's bed where OSM tags them (derive/median-parking.js; Avenue de Jette in Brussels, 26. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, medianParking } from "../app/public/derive.js";
import { P } from "../app/public/ortho-osm.js";

const frame = localFrame(50.87, 4.33);
const road = (x, tags, down = false) => {
  const pts = [-60, 60].map((y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; });
  return { type: "way", id: x, tags: { highway: "secondary", oneway: "yes", ...tags }, geometry: down ? pts.reverse() : pts };
};
// Left to right: a sidewalk of 3 m, a lane of 3 m, the strip, two tracks, the sidewalk; the left carriageway runs down the cut.
const parts = (strip = {}, lane = 3) => [{ type: "sidewalk", width: 3, source: "estimate" }, { type: "lane", width: lane, source: "osm" },
  { type: "median", width: 2.6, source: "estimate", ...strip }, { type: "tramway", width: 6, source: "estimate" }, { type: "sidewalk", width: 3, source: "estimate" }];
const run = (tags, segments = parts(), down = true) => {
  const width = segments.reduce((q, s) => q + s.width, 0), way = road(-width / 2 + 4.5, tags, down);
  medianParking(segments, { osm: { elements: [way] }, frame, dir: [0, 1], extent: [-width / 2, width / 2], way });
  return segments.map((s) => `${s.type} ${s.width}`).slice(1, -1).join(", ");
};
const NONE = "lane 3, median 2.6, tramway 6";

test("cars OSM tags on the median's side stand in the estimated strip", () => {
  assert.equal(run({ "parking:both": "yes" }), "lane 3, parking 2, median 0.6, tramway 6");
  assert.equal(run({ "parking:left": "on_kerb" }), "lane 3, parking 2, median 0.6, tramway 6");
  assert.equal(run({ "parking:right": "lane" }, parts(), false), "lane 3, parking 2, median 0.6, tramway 6", "a way drawn up the cut: the median on its right");
});

test("no cars there without the tag, on the other side only, on a measured strip or beside no median", () => {
  assert.equal(run({}), NONE);
  assert.equal(run({ "parking:both": "no" }), NONE);
  assert.equal(run({ "parking:right": "lane" }), NONE, "the outer side");
  assert.equal(run({ "parking:both": "yes", oneway: "no" }), NONE);
  assert.equal(run({ "parking:both": "yes" }, parts({ source: "dtm" })), NONE);
  const last = parts().slice(0, 3);
  assert.equal(run({ "parking:both": "yes" }, [...last, { type: "building", width: 9, source: "estimate" }]), "lane 3, median 2.6", "no rails or roadway past the strip");
});

test("a narrow strip: the rest of the cars' width from the lane, while 2.75 m of it stay", () => {
  assert.equal(run({ "parking:both": "lane" }, parts({ width: 1.6 }, 4)), "lane 3.6, parking 2, tramway 6");
  assert.equal(run({ "parking:both": "lane" }, parts({ width: 1.6 }, 3)), "lane 3, median 1.6, tramway 6");
});

test("?off=medianpark: as before", () => {
  P.off = new Set(["medianpark"]);
  try { assert.equal(run({ "parking:both": "yes" }), NONE); } finally { P.off = null; }
});
