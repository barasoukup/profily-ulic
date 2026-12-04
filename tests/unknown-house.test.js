// A house nothing is known of is drawn as a small two-storey family house (Bára 4. 12. 2026: "pokud o domu nic nevíme,
// tak kresleme nějaký drobný. nejčastější domy jdou dvoupatrové rodinné"). draw/buildings/style.js, ?off=unknownhouse.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildingStyle } from "../app/public/profile.js";
import { buildingForm } from "../app/public/draw/buildings/form.js";

test("dům, o kterém nic nevíme: drobný rodinný o dvou podlažích", () => {
  const info = { unknown: 1, km: 0.4 };
  const kind = buildingStyle(info);
  assert.ok(["villa_house", "cube_house", "new_house", "town_house", "village_house"].includes(kind), kind);
  assert.equal(buildingForm(info, kind).n, 2);
});

test("podlaží zadaná v editoru dům poznají", () => {
  assert.equal(buildingStyle({ unknown: 1, levels: 6, km: 0.4 }), "pitched");
});

test("vypínač unknownhouse: jako dřív", () => {
  globalThis.PROFILY_OPTS = { off: "unknownhouse" };
  try { assert.equal(buildingStyle({ unknown: 1, km: 0.4 }), buildingStyle({ km: 0.4 })); }
  finally { delete globalThis.PROFILY_OPTS; }
});

// The end without a building takes the nearest house within 25 m (not a shed): like the neighbours (Bára 4. 12. 2026).
test("konec bez domu: dům jako soused do 25 m, kůlna se nepočítá, dál nic", async () => {
  const { buildingNear } = await import("../app/public/derive/buildings.js");
  const frame = { toXY: (lon, lat) => [lon, lat] };
  const area = (x0, y0, x1, y1, tags) => ({ type: "area", tags, geometry: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([lon, lat]) => ({ lon, lat })) });
  const tenement = area(10, 0, 30, 15, { building: "apartments", "building:levels": "5" });
  const shed = area(2, 0, 5, 4, { building: "shed" });
  assert.equal(buildingNear({ elements: [tenement, shed] }, frame, [0, 0]).levels, 5);
  assert.equal(buildingNear({ elements: [area(40, 0, 60, 15, { building: "yes" })] }, frame, [0, 0]), null);
});
