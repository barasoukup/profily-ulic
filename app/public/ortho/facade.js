import { P } from "./settings.js";

// The soft sides (nothing of OSM there) that the profile itself ends at something real: a garden or another plot of the cadastre,
// a car park, a fence (land of OSM found nearer, ends.land, goes first). What lies up to it is shown, as up to a house; paving at most PAVED_MAX wide. ?off=streetaround: none.
const PAVED_MAX = 12; // m
function boundSides({ extent, edges }, ends) {
  const real = (edge, side, gap) => !P.off?.has("streetaround") && !!ends.soft?.[side] && !ends.land?.[side] && !!edge && edge !== "open" && edge !== "green" && gap > 0 && (ends.green?.[side] || gap <= PAVED_MAX);
  return { A: real(edges?.right, "A", ends.A - extent[0]), B: real(edges?.left, "B", extent[1] - ends.B) };
}
// The parts up to it that no surface was read for: greenery or paving by the photo.
function filled(result, ends, bound) {
  if (!bound.A && !bound.B) return result;
  let t = result.extent[1];
  const segments = result.segments.map((s) => {
    const mid = t - s.width / 2, side = bound.A && mid < ends.A ? "A" : bound.B && mid > ends.B ? "B" : null;
    t -= s.width;
    return side && s.type === "unknown" ? { ...s, type: ends.green?.[side] ? "green" : "paved_area" } : s;
  });
  return { ...result, segments };
}

// The outermost piece of a side (out[before…], pushed from the street out) when it is paving no wider than FACADE_STRIP,
// reaches the end `to` and has a sidewalk on its street side (the map's at(t) or the side's piece before it): it becomes
// sidewalk (deriveProfile then joins it to its neighbour).
const FACADE_STRIP = 1.5;
export function facadeStrip(out, before, to, sg, at) {
  const k = out.length - 1, p = out[k];
  if (p.code !== 1003 || !p.span) return;
  const [inner, outer] = sg < 0 ? [p.span[1], p.span[0]] : p.span;
  if (Math.abs(outer - to) > 0.15 || Math.abs(outer - inner) > FACADE_STRIP + 0.01) return;
  const prev = k > before ? out[k - 1] : null;
  const walk = [702, 703].includes(at(inner - sg * 0.15)) || (prev?.code === 702 && prev.span && Math.abs(prev.span[sg < 0 ? 0 : 1] - inner) < 0.15);
  if (!walk) return;
  out[k] = { ...p, code: 702, label: "chodník u fasády (odhad)" };
  if (P.dbg) P.dbg.facade = (P.dbg.facade || 0) + 1;
}
// The garden beyond a lawn on a soft side: its edge is the parcels' (derive/parcel-edge.js), which look for it only through greenery drawn
// up to it. So the profile is made once more with that lawn (polys.beyond) and only the garden's place is taken from it, into ends.garden:
// drawn in the profile itself, the lawn changed lanes and parking inside the street. Returns whether it found any.
export function gardenEnds(ends, probe) {
  let found = false;
  for (const [side, edge, t, sg] of [["A", probe.edges?.right, probe.extent?.[0], -1], ["B", probe.edges?.left, probe.extent?.[1], 1]]) {
    if (!ends.soft?.[side] || !ends.green?.[side] || ends.land?.[side] || edge !== "garden" || sg * (t - ends[side]) < GARDEN_MIN) continue;
    (ends.garden ??= {})[side] = t;
    found = true;
  }
  return found;
}
const GARDEN_MIN = 0.5; // m of lawn before it
// The profile cut to the ends orthoOsmPolys found (polys.ends; t from the cut's centre, A below it, B above): parts
// beyond them dropped, the part across an end shortened; that end then "open". result: deriveProfile's.
export function trimToEnds(whole, ends) {
  if (!ends || !whole?.extent || !whole.segments?.length) return whole;
  const bound = boundSides(whole, ends), result = filled(whole, ends, bound);
  let lo = bound.A ? -Infinity : ends.A ?? -Infinity, hi = bound.B ? Infinity : ends.B ?? Infinity;
  // A soft end (nothing of OSM there) goes out to the outer edge of the last part that is the street's own (not green,
  // unknown, paving or water beyond it).
  const OPEN = new Set(["green", "unknown", "paved_area", "water", "front_garden"]);
  if (ends.soft) {
    let t = result.extent[1];
    for (const s of result.segments) {
      const e = t, b = t - s.width;
      t = b;
      if (OPEN.has(s.type)) continue;
      if (ends.soft.A && b < lo) lo = b;
      if (ends.soft.B && e > hi) hi = e;
    }
  }
  // Never past the edge of a bridge's deck (orthoOsmPolys ends.cap).
  if (ends.cap?.A !== undefined) lo = Math.max(lo, ends.cap.A);
  if (ends.cap?.B !== undefined) hi = Math.min(hi, ends.cap.B);
  if (lo <= result.extent[0] + 0.05 && hi >= result.extent[1] - 0.05) return result;
  // segments run from extent[1] (B, the profile's left) down to extent[0].
  let t = result.extent[1];
  const kept = [];
  for (const s of result.segments) {
    const e = t, b = t - s.width;
    t = b;
    const ee = Math.min(e, hi), bb = Math.max(b, lo);
    if (ee - bb < 0.05) continue;
    kept.push(ee - bb < s.width - 0.01 ? { ...s, width: +(ee - bb).toFixed(2) } : s);
  }
  const ext = [Math.max(result.extent[0], lo), Math.min(result.extent[1], hi)];
  const edges = { ...(result.edges || {}) };
  // (Greenery beyond the end by the photo: the edge is drawn so, as with a surface map; ortho/polys-path.js addAround.)
  const openEnd = (side) => (ends.green?.[side] ? "green" : "open");
  if (hi < result.extent[1] - 0.05) edges.left = openEnd("B");
  if (lo > result.extent[0] + 0.05) edges.right = openEnd("A");
  // The lawn up to a garden found apart (gardenEnds).
  for (const [side, k, edge, sg] of [["B", 1, "left", 1], ["A", 0, "right", -1]]) {
    const t = ends.garden?.[side], width = t === undefined ? 0 : +(sg * (t - ext[k])).toFixed(2);
    if (bound[side] || width < GARDEN_MIN || !kept.length) continue;
    kept[sg > 0 ? "unshift" : "push"]({ type: "green", width, source: "estimate" });
    ext[k] = t;
    edges[edge] = "garden";
  }
  return { ...result, segments: kept, extent: ext, edges };
}
