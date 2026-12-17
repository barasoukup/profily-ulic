// A roadway of two lanes with room to spare: lanes of 3.75 m and shoulders, not lanes of 4-4.5 m (a visitor's correction of
// Marszałkowska in Warsaw, 17. 12. 2026; derive/lanes.js roomyCap). No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, deriveProfile } from "../app/public/derive.js";

const frame = localFrame(50.08, 14.42), dir = [0, 1];
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const poly = (code, x0, x1) => ({ code, label: "x", rings: [[[x0, -30], [x1, -30], [x1, 30], [x0, 30], [x0, -30]]], bbox: [x0, -30, x1, 30] });
function lanes(wide, highway, count = 2) {
  const way = { type: "way", id: 1, tags: { highway, lanes: String(count), "parking:both": "no" }, geometry: [ll(0, -50), ll(0, 50)] };
  const h = wide / 2, polys = [poly(702, -h - 3, -h), poly(701, -h, h), poly(702, h, h + 3)];
  const { segments } = deriveProfile({ center: [0, 0], dir, half: 25, polys, osm: { elements: [way] }, frame, way, noParkGuess: true });
  return segments.filter((s) => s.type === "lane").map((s) => s.width);
}
test("room to spare goes to the shoulders, the lanes are 3.75 m", () => {
  assert.deepEqual(lanes(10.2, "secondary"), [3.75, 3.75]);
  assert.deepEqual(lanes(11, "residential"), [3.75, 3.75]);
});
test("8 m stay two lanes of 4 m (Bára), 9 m of a local street two of 4.5 m", () => {
  assert.deepEqual(lanes(8, "secondary"), [4, 4]);
  assert.deepEqual(lanes(9, "residential"), [4.5, 4.5]);
});
