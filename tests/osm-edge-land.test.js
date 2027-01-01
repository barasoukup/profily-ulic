// Land that ends a street's space (app/public/ortho/osm-along.js edgeLand) is in the OSM tiles: tools/build_osm_tiles.mjs keeps every
// kind the app reads, cut to the tiles a road runs through, with its kind alone.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { edgeLand } from "../app/public/ortho-osm.js";

const ROOT = new URL("../", import.meta.url).pathname;
const KINDS = [["landuse", "farmland"], ["landuse", "vineyard"], ["landuse", "plant_nursery"], ["landuse", "greenhouse_horticulture"], ["landuse", "railway"], ["landuse", "quarry"],
  ["leisure", "pitch"], ["leisure", "playground"], ["leisure", "golf_course"], ["natural", "wetland"], ["natural", "beach"], ["natural", "sand"], ["natural", "bare_rock"]];

test("the tiles keep the land that ends a street's space, near a road only, without its name", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgeland-")), file = path.join(dir, "x_edgeland.geojsonl"), ways = path.join(dir, "x_ways.geojsonl");
  const box = (x, y) => [[x, y], [x + 0.001, y], [x + 0.001, y + 0.001], [x, y + 0.001], [x, y]];
  const line = (properties, geometry) => JSON.stringify({ type: "Feature", properties, geometry });
  fs.writeFileSync(ways, line({ osm_id: "1", highway: "residential" }, { type: "LineString", coordinates: [[14.4001, 50.0001], [14.4011, 50.0011]] }));
  const rows = [];
  KINDS.forEach(([k, v], i) => rows.push(line({ osm_way_id: String(10 + i), [k]: v, name: "X" }, { type: "Polygon", coordinates: [box(14.4002, 50.0002)] })));
  rows.push(line({ osm_way_id: "99", landuse: "farmland" }, { type: "Polygon", coordinates: [box(15.4, 50.5)] }), line({ osm_way_id: "98", landuse: "residential" }, { type: "Polygon", coordinates: [box(14.4002, 50.0002)] }));
  fs.writeFileSync(file, rows.join("\n"));
  try {
    execFileSync(process.execPath, ["tools/build_osm_tiles.mjs", path.join(dir, "out"), ways, file], { cwd: ROOT, stdio: "ignore" });
    const text = fs.readdirSync(path.join(dir, "out"), { recursive: true }).map((f) => path.join(dir, "out", f)).filter((f) => fs.statSync(f).isFile()).map((f) => fs.readFileSync(f, "utf8")).join("\n");
    for (const [k, v] of KINDS) {
      assert.ok(edgeLand({ [k]: v }), `${k}=${v} ends a street`);
      assert.ok(text.includes(`{"${k}":"${v}"}`), `${k}=${v} is in the tiles`);
    }
    assert.ok(!text.includes('"i":99'));
  } finally { fs.rmSync(dir, { recursive: true }); }
});
