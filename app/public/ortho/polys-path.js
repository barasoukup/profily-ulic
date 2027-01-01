// A cut of a path (a footway, a cycle way, steps): what lies around it, as around a street (parts of orthoOsmPolys, polys.js; Bára
// 1. 1. 2027: the cuts made of OSM alone ended right at the path, with no surroundings and no houses). The path is as wide as
// OSM says or as its kind usually is, no kerb is looked for on the photo; beyond it the things OSM maps there, the gaps green
// or paved by the photo, up to the house. ?off=pathsides: the path alone (derive/estimate.js estimatePath).
import { OSM_SHARED, num, osmRoad, pathWidth } from "./road-tags.js";
import { kerbsOnImage } from "./kerbs.js";
import { inside } from "../derive/geometry.js";
import { greenValues, meanOf } from "./columns.js";
import { GREEN_AREA, HOUSE } from "./measures.js";
import { P } from "./settings.js";

const GREEN_SEEN = 5; // m: the photo beyond the end of a side looked at for greenery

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

// Where land that ends the street's space begins beyond the end of a side (osm-along.js edgeLand: a wood, a field, water, a pitch; a lawn goes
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

// What lies between the last thing of a side and what bounds it. Of a path: from that thing (polys-sides.js addNearThings leaves its
// outer edge in reached) to the house. Of any side without a house, a fence or a deck's edge: a lawn up to the land that ends the
// street's space (landFrom). Nothing bounds it: the side ends at its last thing, no width is made up, and where the photo is green
// beyond it the edge is drawn as greenery (ends.green, trimToEnds). ?off=streetaround: of a street none of it.
export function addAround(cx) {
  const { path, o, k, ends, hard, reached, rect, polys, rest } = cx;
  const isGreen = (a, b) => { const g = greenValues(k.cols, Math.min(a, b), Math.max(a, b)); return g.length > 0 && meanOf(g) >= GREEN_AREA; };
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    const f = o.facade[side], span = (x, y) => (sg < 0 ? [y, x] : [x, y]);
    if (!path && P.off?.has("streetaround")) continue;
    if (f === null) {
      if (ends[side] === null || hard[side] !== null || ends.deck?.[side] !== undefined || !k.cols) continue;
      const from = ends[side], land = landFrom(cx, from, sg);
      if (land !== null && (ends.soft?.[side] || isGreen(from, land))) { ends[side] = land; (ends.land ??= {})[side] = true; rest(...span(from, land)); }
      (ends.green ??= {})[side] = isGreen(ends[side], ends[side] + sg * GREEN_SEEN);
      // The lawn beyond it, not of the profile: only to look for a garden's edge in the cadastre (facade.js gardenEnds).
      const reach = o.own.t + sg * EDGE_REACH;
      if (ends.green[side] && ends.soft?.[side] && !ends.land?.[side] && sg * (reach - ends[side]) > 1) (polys.beyond ??= []).push(rect(401, "zeleň za ulicí (ortofoto)", ...span(ends[side], reach)));
      continue;
    }
    if (!path) continue;
    const from = reached[side], n = polys.length;
    if (sg * (f - from) >= 0.3) {
      rest(...span(from, f));
      // Paving too wide for a lot of a street (polys-sides.js REST_MAX) is the square the path runs over (Lyon): up to the house too.
      if (k.cols && polys.length === n) polys.push(rect(1003, "zpevněná plocha (odhad)", ...span(from, f)));
    }
    if (o.facadeU[side] !== 0) polys.push({ ...rect(601, "budova (OSM, vedle řezu)", ...span(f, f + sg * HOUSE)), guess: false });
  }
}
