// OSM roof:levels are floors under the roof, not full floors under the eaves (report of 2. 12. 2026, Bertha von
// Suttnerlaan in Utrecht: building:levels=2 + roof:levels=1 was drawn as three full floors and a roof over them).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildingAt } from "../app/public/derive.js";
import { buildingStyle } from "../app/public/profile.js";
import { buildingForm } from "../app/public/draw/buildings/form.js";
import { setCity } from "../app/public/city.js";

const frame = { toXY: (x, y) => [x, y], toLonLat: (x, y) => [x, y] };
const house = (tags) => ({ elements: [{ type: "area", tags, geometry: [[-5, -5], [5, -5], [5, 5], [-5, 5], [-5, -5]].map(([lon, lat]) => ({ lon, lat })) }] });

test("dům z OSM s podlažími v podkroví: celkem 3, pod okapem 2, v podkroví 1", () => {
  const b = buildingAt(house({ building: "house", "building:levels": "2", "roof:levels": "1" }), frame, [0, 0]);
  assert.deepEqual([b.levels, b.cornice, b.roof], [3, 2, 1]);
});

test("bez roof:levels zůstávají všechna podlaží pod okapem", () => {
  const b = buildingAt(house({ building: "apartments", "building:levels": "4", "roof:levels": "0" }), frame, [0, 0]);
  assert.deepEqual([b.levels, b.cornice, b.roof], [4, undefined, undefined]);
});

test("podlaží v podkroví se kreslí ve střeše, ne jako plná podlaží pod ní", () => {
  setCity("netherlands");
  const info = { levels: 3, cornice: 2, roof: 1, type: "house", km: 99, point: [5.0949, 52.0812] };
  const kind = buildingStyle(info), form = buildingForm(info, kind), flat = buildingForm({ ...info, cornice: undefined, roof: undefined }, kind);
  assert.ok(form.body < flat.body, `${kind}: fasáda ${form.body} má být nižší než ${flat.body}`);
  setCity("prague");
});
