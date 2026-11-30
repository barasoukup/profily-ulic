// A house abroad of which OSM knows nothing, in a row of a small town: not a five-floor tenement (Bára 30. 11. 2026,
// Goethestraße 22 in Doberlug-Kirchhain: red pitched roofs, two floors and an attic). house-looks.js unknownFloors, ?off=rowfloors.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildingStyle } from "../app/public/profile.js";
import { buildingForm } from "../app/public/draw/buildings/form.js";
import { setCity } from "../app/public/city.js";

const doberlug = { km: 99, footprint: 138, block: { length: 150, width: 24, fill: 0.45, parts: 15, area: 1437 }, own: { rect: 0.8, length: 20, width: 7 }, around: { built: 0.23, green: 0 } };
const floors = (info) => { const kind = buildingStyle(info); return { kind, n: buildingForm(info, kind).n }; };
const off = (v) => { globalThis.PROFILY_CA = v ? { off: v } : {}; };

test("řada domů v městečku v Německu bez dat: 2 podlaží pod okapem a střecha, ne 5", () => {
  setCity("germany"); off("");
  assert.deepEqual(floors(doberlug), { kind: "pitched", n: 2 });
});

test("hustá zástavba: 3 podlaží; vypínač rowfloors vrací 5", () => {
  setCity("germany"); off("");
  const dense = { ...doberlug, around: { built: 0.4, green: 0 } };
  assert.equal(floors(dense).n, 3);
  off("rowfloors");
  assert.equal(floors(doberlug).n, 5);
  off("");
});

test("známá podlaží, výška, rok nebo druh vždy vyhrají; malý dům o samotě se nemění", () => {
  setCity("germany"); off("");
  assert.equal(floors({ ...doberlug, levels: 5 }).n, 5);
  assert.equal(floors({ ...doberlug, levels: 2 }).n, 2);
  assert.equal(floors({ ...doberlug, type: "apartments" }).n !== 2, true);
  const alone = { km: 99, footprint: 120, block: { length: 12, width: 10, fill: 0.9, parts: 1, area: 120 }, around: { built: 0.1, green: 0.3 } };
  assert.equal(floors(alone).n === 2 && floors(alone).kind === "pitched", false, "malý dům je rodinný dům, ne činžák");
});

test("uložený řez bez okolí a Česko s centrem nemění nic", () => {
  setCity("germany"); off("");
  const { around: _a, ...saved } = doberlug;
  assert.equal(floors(saved).n, 5);
  setCity("prague");
  assert.notEqual(floors({ ...doberlug, km: 20 }).n, 2);
  setCity("germany");
});
