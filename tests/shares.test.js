import { test } from "node:test";
import assert from "node:assert/strict";
import { shares, surfaces } from "../app/public/shares.js";

test("podíl prostoru sečte šířky podle skupin a dá 100 %", () => {
  const s = shares({ segments: [
    { type: "sidewalk", width: 3 }, { type: "parking", width: 2 }, { type: "lane", width: 3 },
    { type: "tram_mixed", width: 3 }, { type: "cycle_lane", width: 1.5 }, { type: "tree_row", width: 2.5 }, { type: "wall", width: 1 },
  ] });
  const by = Object.fromEntries(s.map((g) => [g.key, g.m]));
  assert.deepEqual(by, { pesi: 3, cyclists: 1.5, mhd: 1.5, auta: 4.5, parking: 2, green: 2.5, ostatni: 1 });
  assert.ok(Math.abs(s.reduce((a, g) => a + g.pct, 0) - 100) < 1e-9);
});

test("sdílené části se dělí napůl", () => {
  const by = Object.fromEntries(shares({ segments: [{ type: "shared_path", width: 4 }, { type: "bus_bike", width: 4 }, { type: "sidewalk_bikes", width: 2 }] }).map((g) => [g.key, g.m]));
  assert.equal(by.pesi, 4);
  assert.equal(by.cyclists, 4);
  assert.equal(by.mhd, 2);
});

test("povrch ulice: propustné, částečně propustné, nepropustné (Magdalena)", () => {
  const p = { segments: [
    { type: "sidewalk", width: 3 }, { type: "sidewalk", width: 2, permeable: true }, { type: "cycle_track", width: 2, permeable: "unpaved" },
    { type: "green", width: 2 }, { type: "tramway", width: 3, bed: "grass" }, { type: "tramway", width: 3, bed: "panels" },
    { type: "lane", width: 3 }, { type: "water", width: 2 },
  ] };
  const m = Object.fromEntries(surfaces(p).map((g) => [g.key, g.m]));
  assert.deepEqual(m, { propustne: 7, castecne: 2, nepropustne: 9, water: 2, jine: 0 });
});

test("povrch ulice: štěrkové těleso, těleso bez povrchu, rýha, nádrž, zeď a díra", () => {
  const p = { segments: [{ type: "tramway", width: 3, bed: "gravel" }, { type: "tramway", width: 3 }, { type: "infiltration_trench", width: 1 }, { type: "retention_basin", width: 2 },
    { type: "wall", width: 0.5 }, { type: "unknown", width: 1.5 }, { type: "shoulder", width: 1, permeable: "unpaved" }] };
  const m = Object.fromEntries(surfaces(p).map((g) => [g.key, g.m]));
  assert.deepEqual(m, { propustne: 5, castecne: 0, nepropustne: 3, water: 2, jine: 2 });
});

test("co návrh dává a bere: jen skupiny, které se změnily, přírůstky první", async () => {
  const { balance } = await import("../app/public/shares.js");
  const S = (type, width) => ({ type, width });
  const before = { segments: [S("sidewalk", 3), S("parking", 2.2), S("lane", 6), S("sidewalk", 3)] };
  const after = { segments: [S("sidewalk", 3), S("tree_row", 2.5), S("lane", 5.2), S("unknown", 0.5), S("sidewalk", 3)] };
  assert.deepEqual(balance(before, after).map((g) => [g.key, g.d]), [["green", 2.5], ["auta", -0.8], ["parking", -2.2]]);
  assert.deepEqual(balance(before, before), []);
});

test("the lawn beyond the street's last part is not shared out, green the user drew there is, the balance counts it all", async () => {
  const { balance } = await import("../app/public/shares.js");
  const lawn = { type: "green", width: 17, source: "measured" }, street = [{ type: "sidewalk", width: 2 }, { type: "lane", width: 6 }];
  const green = (p) => shares(p).find((g) => g.key === "green").m;
  assert.equal(green({ segments: [lawn, ...street] }), 0);
  assert.equal(surfaces({ segments: [lawn, ...street] }).find((g) => g.key === "propustne").m, 0);
  assert.equal(green({ segments: [...street, { ...lawn, width: 2, source: "user" }] }), 2);
  assert.equal(green({ segments: [lawn, { type: "tree_row", width: 2 }, { ...lawn, width: 1 }, ...street] }), 3);
  assert.equal(green({ segments: [lawn] }), 17);
  assert.deepEqual(balance({ segments: [lawn, ...street] }, { segments: [{ ...lawn, width: 18 }, { type: "sidewalk", width: 2 }, { type: "lane", width: 5 }] }).map((g) => [g.key, g.d]), [["green", 1], ["auta", -1]]);
});
