// Walking areas OSM maps as polygons (Bára 2. 12. 2026, Wellington): a pedestrian area beside a street is a sidewalk part and
// bounds the carriageway (?off=osmpedarea: as before); a street-parking area with the street-side scheme's orientation tag.
// No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { orthoOsmPolys, P } from "../app/public/ortho-osm.js";
import { osmAlong, WALK_AREA } from "../app/public/ortho/osm-along.js";
import { osmParkingPolygons } from "../app/public/derive/polygons.js";
import { localFrame } from "../app/public/derive.js";

const frame = localFrame(-41.29, 174.78), dir = [0, 1]; // the street runs north; t across it = −x (west is +t)
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const box = (x0, x1, y0 = -30, y1 = 30) => [ll(x0, y0), ll(x1, y0), ll(x1, y1), ll(x0, y1), ll(x0, y0)];
const area = (id, tags, x0, x1) => ({ type: "area", id, tags, geometry: box(x0, x1) });
const street = { type: "way", id: 1, tags: { highway: "residential", width: "12" }, geometry: [ll(0, -60), ll(0, 60)] };
// Asphalt for |t| < 6 m, paving beyond (as tests/ortho-osm.test.js, without texture).
function image() {
  const t0 = -25, nt = 500, nu = 400, res = 0.1, L = new Float32Array(nt * nu), G = new Float32Array(nt * nu), S = new Float32Array(nt * nu).fill(8);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 24;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) L[j * nt + i] = (Math.abs(t0 + (i + 0.5) * res) < 6 ? 90 : 150) + rnd();
  return { nt, nu, res, t0, L, G, S, fine: true };
}
const house = area(9, { building: "yes" }, -16, -8);
// The plaza from 4 m to the house on the west (t 4 … 8).
const plaza = area(5, { highway: "pedestrian", surface: "paving_stones" }, -8, -4);
const run = (elements, off) => {
  P.off = off ? new Set([off]) : null;
  try { return orthoOsmPolys({ osm: { elements }, frame, dir, way: street, st: image() }); } finally { P.off = null; }
};

test("pěší plocha z OSM: je chodník od hrany k domu a vozovka k ní nesahá", () => {
  const polys = run([street, house, plaza]);
  assert.ok(polys.kerbs.B <= 4.01, `the kerb stops at the plaza's edge: ${polys.kerbs.B}`);
  const walk = polys.filter((p) => p.label === "pěší plocha (OSM)");
  assert.equal(walk.length, 1);
  assert.equal(walk[0].code, 702);
  assert.ok(Math.abs(walk[0].bbox[0] + 8) < 0.05 && walk[0].bbox[2] > -4.05 && walk[0].bbox[2] < -3.9, JSON.stringify(walk[0].bbox)); // x from the house (−8) to the kerb (−4)
});

test("pěší plocha z OSM: ?off=osmpedarea vrací starý odhad (obruba z obrazu, bez plochy)", () => {
  const polys = run([street, house, plaza], "osmpedarea");
  assert.ok(polys.kerbs.B > 5.5, String(polys.kerbs.B));
  assert.equal(polys.filter((p) => p.label === "pěší plocha (OSM)").length, 0);
});

test("pěší plocha z OSM: přechod, ostrůvek, nezpevněná cesta a plocha pod zemí to nejsou, dlážděné náměstí ano", () => {
  assert.ok(WALK_AREA({ highway: "pedestrian" }) && WALK_AREA({ highway: "footway", surface: "asphalt" }));
  assert.ok(WALK_AREA({ place: "square" }) && WALK_AREA({ "area:highway": "footway" }));
  for (const t of [{ highway: "footway", footway: "crossing" }, { highway: "footway", footway: "traffic_island" }, { highway: "footway", surface: "grass" },
    { highway: "pedestrian", tunnel: "yes" }, { highway: "pedestrian", layer: "-1" }, { highway: "residential" }, { place: "square", surface: "sand" }]) assert.ok(!WALK_AREA(t), JSON.stringify(t));
});

test("pěší plocha z OSM: plocha pod osou ulice (ulice vedená po náměstí) vozovku neomezí; plocha jiné úrovně se nečte", () => {
  const under = run([street, house, area(5, { highway: "pedestrian" }, -8, 8)]);
  assert.ok(under.kerbs.B > 5.5 && under.kerbs.A < -5.5, JSON.stringify(under.kerbs));
  const bridge = run([street, house, area(5, { highway: "pedestrian", bridge: "yes", layer: "1" }, -8, -4)]);
  assert.ok(bridge.kerbs.B > 5.5 && bridge.filter((p) => p.label === "pěší plocha (OSM)").length === 0);
});

test("pěší plocha z OSM: plocha s dírou se čte na čáře řezu, díra se vynechá na čáře řezu ", () => {
  const ring = box(-12, -4), hole = box(-9, -7, -5, 5);
  const el = { type: "area", id: 5, tags: { highway: "pedestrian" }, geometry: ring, holes: [hole] };
  const tu = (lon, lat) => { const [x, y] = frame.toXY(lon, lat); return [-x, y]; };
  const o = osmAlong([street, el], tu, 1);
  assert.deepEqual(o.walks.map((w) => [Math.round(w.s), Math.round(w.e)]), [[4, 7], [9, 12]]);
});

test("stání: plocha stání s parking:<strana>:orientation má řazení z toho štítku, bez něj podélné (parking=lane)", () => {
  const parking = (tags) => ({ type: "area", id: 8, tags: { amenity: "parking", parking: "lane", ...tags }, geometry: box(3, 6, -5, 25) });
  const orient = (tags) => osmParkingPolygons({ elements: [street, parking(tags)] }, frame, street)[0]?.orient;
  assert.equal(orient({ "parking:left:orientation": "perpendicular" }), "perpendicular");
  assert.equal(orient({ "parking:both:orientation": "diagonal" }), "angled");
  assert.equal(orient({ orientation: "perpendicular", "parking:left:orientation": "diagonal" }), "perpendicular");
  assert.equal(orient({}), "parallel");
});
