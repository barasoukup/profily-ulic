// Cycle lane separators (Bára 7. 12. 2026): OSM cycleway:*:separation becomes an item at the lane's edge towards the
// traffic, of the kind and look the value names; ?off=separation draws none.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame } from "../app/public/derive.js";
import { separatorItem } from "../app/public/derive/lanes.js";
import { cleanProfile } from "../app/public/validate.js";
import { mtvuRect, deriveOn } from "./helpers/osm.js";
import { P as ORTHO_P } from "../app/public/ortho-osm.js";

const frame = localFrame(50.08, 14.42);
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
// A street running north (the cut runs west–east), sidewalks of 3 m and a roadway of w m.
function road(w, tags) {
  const polys = [mtvuRect(601, -w / 2 - 8, -w / 2 - 3), mtvuRect(702, -w / 2 - 3, -w / 2), mtvuRect(701, -w / 2, w / 2),
    mtvuRect(702, w / 2, w / 2 + 3), mtvuRect(601, w / 2 + 3, w / 2 + 8)];
  const way = { type: "way", id: 1, tags: { highway: "tertiary", ...tags }, geometry: [ll(0, -60), ll(0, 60)] };
  return deriveOn({ polys, elements: [way], frame, way, inZps: false });
}
const near = (p) => {
  const segs = p.segments, i = segs.findIndex((s) => s.type === "cycle_lane");
  return { lane: segs[i], before: segs[i - 1]?.type, after: segs[i + 1]?.type };
};

test("hodnoty oddělovače z OSM: sloupek, zebra, obrubník, truhlík, deska, beton; čáry a stání nic", () => {
  assert.deepEqual(separatorItem("flex_post"), { kind: "lane_divider" });
  assert.deepEqual(separatorItem("bump"), { kind: "lane_divider", style: "bump" });
  assert.deepEqual(separatorItem("flex_post;armadillo"), { kind: "lane_divider", style: "bump_post" });
  assert.deepEqual(separatorItem("kerb;flex_post"), { kind: "lane_divider", style: "kerb" });
  assert.deepEqual(separatorItem("planter"), { kind: "lane_divider", style: "planter" });
  assert.deepEqual(separatorItem("vertical_panel"), { kind: "lane_divider", style: "panel" });
  assert.deepEqual(separatorItem("Jersey_barrier"), { kind: "crash_barrier", concrete: true });
  assert.deepEqual(separatorItem("bollard"), { kind: "bollard" });
  for (const v of ["no", "solid_line", "dashed_line", "buffer", "parking_lane", undefined]) assert.equal(separatorItem(v), null, v);
});

test("oddělovač stojí na okraji cyklopruhu u jízdního pruhu; ?off=separation ho nekreslí", () => {
  const p = road(8, { "cycleway:right": "lane", "cycleway:right:separation": "flex_post" });
  const { lane, before, after } = near(p);
  const it = lane.items.find((x) => x.kind === "lane_divider");
  assert.ok(it, "sloupek v cyklopruhu");
  // The traffic lane lies on the side the post leans to.
  assert.equal(it.f > 0.5 ? after : before, "lane");
  const both = road(10, { "cycleway:both": "lane", "cycleway:both:separation": "bump" });
  const lanes = both.segments.filter((s) => s.type === "cycle_lane");
  assert.equal(lanes.length, 2);
  for (const l of lanes) assert.equal(l.items.find((x) => x.kind === "lane_divider")?.style, "bump");
  const was = ORTHO_P.off;
  ORTHO_P.off = new Set(["separation"]);
  try { assert.ok(!near(road(8, { "cycleway:right": "lane", "cycleway:right:separation": "flex_post" })).lane.items?.some((x) => x.kind === "lane_divider")); }
  finally { ORTHO_P.off = was; }
});

test("vzhled oddělovače projde kontrolou, cizí vzhled ne", () => {
  const seg = (style) => cleanProfile({ segments: [{ type: "cycle_lane", width: 1.5, items: [{ kind: "lane_divider", f: 0.9, style }] }] }).segments[0].items[0].style;
  for (const s of ["bump", "bump_post", "kerb", "planter", "panel"]) assert.equal(seg(s), s);
  assert.equal(seg("historic"), undefined);
});
