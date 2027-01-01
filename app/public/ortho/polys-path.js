// A cut of a path (a footway, a cycle way, steps): what lies around it, as around a street (parts of orthoOsmPolys, polys.js; Bára
// 1. 1. 2027: the cuts made of OSM alone ended right at the path, with no surroundings and no houses). The path is as wide as
// OSM says or as its kind usually is, no kerb is looked for on the photo; beyond it the things OSM maps there, the gaps green
// or paved by the photo, up to the house. ?off=pathsides: the path alone (derive/estimate.js estimatePath).
import { OSM_SHARED, num, osmRoad, pathWidth } from "./road-tags.js";
import { kerbsOnImage } from "./kerbs.js";
import { inside } from "../derive/geometry.js";
import { HOUSE } from "./measures.js";
import { P } from "./settings.js";

export const AROUND = 5; // m shown beyond the path, or beyond a street, on a side where OSM maps nothing and no house stands

// The edges of the path in the place of the carriageway's kerbs, never into a house.
export function pathKerbs(cx) {
  const { st, o } = cx, axis = o.own.t, w = pathWidth(o.own.tags), road = { ...osmRoad(o.own), w, reach: { A: w / 2, B: w / 2 }, from: num(o.own.tags.width) ? "width" : "výchozí" };
  const { lim, cols } = kerbsOnImage(st, o, road);
  const k = { A: Math.max(axis - w / 2, o.facade.A ?? -Infinity), B: Math.min(axis + w / 2, o.facade.B ?? Infinity), why: { A: "osm", B: "osm" }, lim, cols, image: false };
  const outer = { A: { kerb: k.A, t: axis, road, own: true }, B: { kerb: k.B, t: axis, road, own: true } };
  Object.assign(cx, { road, k, k2: null, road2: null, pSide: null, outer, further: [] });
  return k.B - k.A >= 0.5;
}

// The code and the label of the path's own surface.
export const pathSurface = (t) => (t.highway === "cycleway" && !OSM_SHARED(t) ? [703, "cyklostezka (OSM)"] : [702, "cesta pro chodce (OSM)"]);

// Where land that ends the street's space begins on a soft side (osm-along.js edgeLand: a wood, a field, water, a pitch; a lawn goes
// up to it, as on a surface map: derive/lawn-edge.js), at most EDGE_REACH from the axis; null: none, or it begins at the kerb.
const EDGE_REACH = 22, EDGE_MIN = 1, STEP = 0.25, FINE = 0.05; // m
function landFrom({ o, tu }, from, sg) {
  const lands = P.off?.has("lawnaround") ? [] : o.bounds.map((g) => [g.geometry, ...(g.holes || [])].map((r) => r.map((q) => tu(q.lon, q.lat))));
  const land = (t) => lands.some((w) => inside(w, t, 0));
  let t = from;
  while (lands.length && !land(t) && Math.abs(t - o.own.t) <= EDGE_REACH) t += sg * STEP;
  if (!lands.length || !land(t)) return null;
  while (sg * (t - from) > FINE && land(t - sg * FINE)) t -= sg * FINE;
  return Math.abs(t - from) >= EDGE_MIN ? t : null;
}

// From the last thing OSM maps on a side (polys-sides.js addNearThings, which leaves its outer edge in reached) to the house or the
// end of the side. Without a photo and a house nothing is known there: the side ends at that thing.
// A street's side without a house and without anything of OSM (a soft end) the same way: it used to end at the kerb (Serifou in Paphos).
export function addAround(cx) {
  const { path, o, k, ends, reached, rect, polys, rest } = cx;
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    if (!path && (!ends.soft?.[side] || P.off?.has("streetaround"))) continue;
    const f = o.facade[side], from = reached[side], land = f === null && ends.soft?.[side] && k.cols ? landFrom(cx, from, sg) : null;
    if (land !== null) ends[side] = land;
    const to = f ?? ends[side];
    const span = (x, y) => (sg < 0 ? [y, x] : [x, y]);
    if (to !== null && sg * (to - from) >= 0.3) {
      const n = polys.length;
      if (k.cols || f !== null) rest(...span(from, to));
      else if (path && ends.soft?.[side]) ends[side] = from;
      // Paving too wide for a lot of a street (polys-sides.js REST_MAX) is the square the path runs over (Lyon): up to the house too.
      if (path && f !== null && k.cols && polys.length === n) polys.push(rect(1003, "zpevněná plocha (odhad)", ...span(from, to)));
    }
    if (f !== null && o.facadeU[side] !== 0) polys.push({ ...rect(601, "budova (OSM, vedle řezu)", ...span(f, f + sg * HOUSE)), guess: false });
  }
}
