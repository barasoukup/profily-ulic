import { strongLines } from "./lines.js";
import { limits, tagged } from "./road-tags.js";
import { P } from "./settings.js";
import { columns, usable } from "./columns.js";
import { median } from "./osm-along.js";

// The weights and tolerances of the kerb search below, named (docs/code-health-plan.md step 14; they were P.tolL … until
// 28. 11. 2026). They are constants of the method (evaluation/ortho-osm/REPORT.md, M2); only the tuning scripts
// evaluation/ortho-osm/tune.mjs and regression.mjs (PSET=…) overwrite them, to sweep a value.
// tolL, tolS: how far a column's brightness (relative) and saturation may be from the roadway's and still look like it;
// greenMax: a column greener than this is no roadway; minEdge: the weakest edge a kerb may be; alpha, gamma, beta: the
// weights of the road-like share inside, of that share beyond (the metre after the kerb) and of the distance from where
// OSM expects the kerb (in sigmas: sigmaMin m at least, sigmaRel of the expected reach); lineOff: m a kerb lies beyond
// an edge line; mapBonus: how much better a line of a town's technical map is than an edge of the image alone.
export const KERB_SCORE = { tolL: 0.2, tolS: 18, greenMax: 0.3, minEdge: 1.6, alpha: 1.5, beta: 0.5, gamma: 0.8, sigmaMin: 1.0, sigmaRel: 0.3, lineOff: 0.4, mapBonus: 0.8 };

// The roadway at the axis (±1.5 m, not green): its brightness and saturation; does column i look like it?
export function roadRef(cols, axis) {
  const i0 = cols.ti(axis - 1.5), i1 = cols.ti(axis + 1.5), L = [], S = [];
  for (let i = Math.max(0, i0); i <= Math.min(cols.nt - 1, i1); i++) if (cols.green[i] < 0.3) { L.push(cols.medL[i]); S.push(cols.sat[i]); }
  return { L: median(L), S: median(S) };
}
export const roadLike = (cols, ref, i) => cols.green[i] < KERB_SCORE.greenMax && Math.abs(cols.medL[i] - ref.L) <= Math.max(14, KERB_SCORE.tolL * ref.L) && Math.abs(cols.sat[i] - ref.S) <= KERB_SCORE.tolS;
// ---------- the kerbs (M2) ----------
// Candidates: local maxima of the edge strength (≥ minEdge) between 1 m from the axis and the limits, and a kerb lineOff
// beyond each strong line near where OSM expects the kerb (the edge line, V 4). Score: the edge (saturating) + alpha ×
// the share of road-like columns between the axis and it − gamma × that share in the metre beyond it − beta ×
// ((distance − expected) / sigma)²; expected = OSM's reach on that side. Returns { A, B, why: { A, B } } or null.
// edges: where the lines of a town's technical map (an edge of a kerb, of a sidewalk; towns/slovakia.js) cross the
// cut: each is a candidate too, mapBonus better than an edge of the image alone.
export function kerbs(cols, axis, lim, road, lines = [], edges = []) {
  const ref = roadRef(cols, axis), out = {}, why = {};
  if (!Number.isFinite(ref.L)) return null;
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    const exp = road.reach[side], sigma = Math.max(KERB_SCORE.sigmaMin, KERB_SCORE.sigmaRel * exp);
    const lo = sg < 0 ? Math.max(lim.A, cols.t0 + 0.3) : axis + 1, hi = sg < 0 ? axis - 1 : Math.min(lim.B, cols.t0 + cols.nt * cols.res - 0.3);
    const cand = [], w = Math.round(0.3 / cols.res);
    for (let i = Math.max(1, cols.ti(lo)); i <= Math.min(cols.E.length - 2, cols.ti(hi)); i++) {
      if (cols.E[i] < KERB_SCORE.minEdge) continue;
      let top = true;
      for (let q = i - w; q <= i + w; q++) if (q !== i && cols.E[q] > cols.E[i]) { top = false; break; }
      if (top) cand.push({ i, from: "hrana" });
    }
    for (const l of lines) {
      const t = l + sg * KERB_SCORE.lineOff;
      if ((sg < 0 ? l < axis : l > axis) && t > lo && t < hi && Math.abs(Math.abs(t - axis) - exp) < 2.5 * sigma) cand.push({ i: cols.ti(t), from: "čára" });
    }
    for (const t of edges) if (t > lo && t < hi && Math.abs(Math.abs(t - axis) - exp) < 2.5 * sigma) cand.push({ i: cols.ti(t), from: "mapa" });
    // Not at the edge of what the image shows (within 0.6 m of a column not seen).
    const near = Math.round(0.6 / cols.res), atEdge = (i) => { for (let q = i - near; q <= i + near; q++) if (q < 0 || q >= cols.nt || cols.seen[q] < 0.5) return true; return false; };
    let best = null;
    for (const c of cand) {
      if (atEdge(c.i)) continue;
      const ia = cols.ti(axis), span = sg < 0 ? [c.i, ia] : [ia, c.i];
      let n = 0, ok = 0;
      for (let q = span[0]; q < span[1]; q++) { if (q < 0 || q >= cols.nt || cols.seen[q] < 0.5) continue; n++; if (roadLike(cols, ref, q)) ok++; }
      let nb = 0, okb = 0;
      for (let k = 1; k <= Math.round(1 / cols.res); k++) { const q = sg < 0 ? c.i - k : c.i + k - 1; if (q < 0 || q >= cols.nt || cols.seen[q] < 0.5) continue; nb++; if (roadLike(cols, ref, q)) okb++; }
      const dist = Math.abs(cols.tOf(c.i) - axis), e = Math.min(cols.E[c.i] ?? 0, 12);
      const score = e / (e + 3) + KERB_SCORE.alpha * (n ? ok / n : 0) - KERB_SCORE.gamma * (nb ? okb / nb : 0) - KERB_SCORE.beta * ((dist - exp) / sigma) ** 2 + (c.from === "mapa" ? KERB_SCORE.mapBonus : 0);
      if (!best || score > best.score) best = { score, t: cols.tOf(c.i), from: c.from };
    }
    // No candidate at all: OSM's expectation.
    out[side] = best ? best.t : sg < 0 ? Math.max(lim.A + 0.5, axis - exp) : Math.min(lim.B - 0.5, axis + exp);
    why[side] = best ? best.from : "osm";
  }
  out.why = why;
  return out;
}
// Kerbs on the image st (laneImage's), for the street o (osmAlong) and its road (osmRoad, withRails). Without a usable
// image, or when the roadway at the axis cannot be seen (treetops over it): where OSM expects them (why "osm", image
// false). mapRuns: the surface map's runs along the cut where it has some but none at the axis (derive.js runs): its
// sidewalks and buildings bound the kerbs, the estimate does not cover what the map measured.
const MAP_BOUND = (c) => c === 702 || c === 703 || c === 600 || c === 601 || c === 604;
export function kerbsOnImage(st, o, road, mapRuns = [], edges = []) {
  const axis = o.own.t, lim = limits(o, axis);
  for (const r of mapRuns) {
    if (!MAP_BOUND(r.code)) continue;
    if (r.e <= axis && r.e > lim.A) lim.A = r.e;
    if (r.s >= axis && r.s < lim.B) lim.B = r.s;
  }
  const byOsm = { A: Math.max(lim.A + 0.5, axis - road.reach.A), B: Math.min(lim.B - 0.5, axis + road.reach.B), why: { A: "osm", B: "osm" }, lim, cols: null, image: false };
  // Without the image a line of the map near where OSM expects the kerb (within 2 m) is the kerb.
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    const exp = road.reach[side], near = edges.filter((t) => sg * (t - axis) > 1 && (sg < 0 ? t > lim.A : t < lim.B) && Math.abs(Math.abs(t - axis) - exp) < 2)
      .sort((x, y) => Math.abs(Math.abs(x - axis) - exp) - Math.abs(Math.abs(y - axis) - exp));
    if (near.length) { byOsm[side] = near[0]; byOsm.why[side] = "mapa"; }
  }
  if (!usable(st)) return byOsm;
  const end = st.t0 + st.nt * st.res;
  const lo = Math.max(lim.A, st.t0 + 0.5), hi = Math.min(lim.B, end - 0.5);
  const lines = hi - lo > 4 ? strongLines(st, lo + 1.5, hi - 1.5) : [];
  const cols = columns(st);
  const k = kerbs(cols, axis, lim, road, lines, edges);
  if (!k) return { ...byOsm, cols };
  return { ...k, lim, cols, image: k.why.A !== "osm" || k.why.B !== "osm" };
}

// Whether the model's roadway (A to B) is narrower than any while one surface goes on between the two edges the image shows (k):
// Flugplatzstrasse in Bern, 2.4 m up to a painted line, 4.8 m between the edges of the asphalt (the street database 1. 1. 2027).
// Only on that proof: in Brno the model is the better of the two elsewhere. The opposite (the model wider by what looks like
// grass) was tried and is no proof: treetops and shadows over the roadway look the same (docs/orthophoto.md).
// ?off=modelproof: the model's.
const PROOF = { narrow: 3, max: 8, one: 0.8 }; // m, m: the image's roadway at most; the share of its columns that look like the roadway
export function modelTooNarrow(k, A, B, axis) {
  const c = k.cols, width = k.B - k.A;
  if (P.off?.has("modelproof") || !c || k.why.A !== "hrana" || k.why.B !== "hrana") return false;
  if (B - A >= PROOF.narrow || width < PROOF.narrow || width > PROOF.max || k.A > A || k.B < B) return false;
  const ref = roadRef(c, axis);
  let n = 0, like = 0;
  for (let i = Math.max(0, c.ti(k.A)); i < Math.min(c.nt, c.ti(k.B)); i++) if (c.seen[i] >= 0.5) { n++; if (roadLike(c, ref, i)) like++; }
  return n > 0 && like / n >= PROOF.one;
}

// The roadway the tags need (Bára's check of 2. 12. 2026: Eisenhowerstraße in Wels, three lanes of 2.27 m between kerbs
// 8.8 m apart, the model's kerbs stopping at the shadow of a house; Kent Terrace in Wellington, a mapped walking area cut
// the model's kerb short): the lanes OSM tags (lanes=N) at LANE_FIT each plus the parking and cycle lanes it tags
// (road-tags.js tagged) do not fit between the kerbs read on the image or by the model. Where limits do not forbid it
// (the facade; a sidewalk's line; here without the walking areas, whose edges are drawn loosely), the kerbs move out as far
// as the shortfall asks, towards the farther of OSM's reach and the model's own kerb on that side, the side with more room
// moving more. Only with an explicit lanes tag and no width tag, never beside tram tracks or where a map bounds the kerbs.
// ?off=lanesfit: as before.
export const LANE_FIT = 2.75; // m: a driving lane the tags are taken to need (OSM's residential lane, road-tags.js laneWidth)
const HALF_KEEP = 0.5; // m
const FACADE_KEEP = 1.5; // m of sidewalk left between a widened kerb and the facade
// divided: a carriageway of a divided street, where two tagged lanes are a proof too (Hasle Ringvej in Aarhus: 4.2 m for the two
// lanes of one half, 7 m for the other's; the street database 25. 12. 2026). Towards the other half it keeps HALF_KEEP from the
// middle between them, or both would be one roadway (Rødovre Parkvej in Copenhagen). ?off=duallanes: as before.
export function fitLanes(k, { road, o, axis, aiRaw = null, mapBound = false, divided = false }) {
  if (P.off?.has("lanesfit") || road.from !== "lanes" || road.rails || road.embeddedOnly || mapBound) return false;
  if (k.why.A === "mapa" || k.why.B === "mapa") return false;
  const extra = tagged(o.own.tags);
  // Two tagged lanes alone are no proof (Wiltz, Diekirch, Differdange: a 4.4 m road tagged lanes=2 went to 5.5 m and a shoulder).
  if (road.lanes < (divided ? 2 : 3) && !extra) return false;
  const need = road.lanes * LANE_FIT + extra, short = need - (k.B - k.A);
  if (short <= 0.05) return false;
  const hard = limits(o, axis, { noAreas: true }), room = {};
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    const keep = o.facade[side] !== null && Math.abs(hard[side] - o.facade[side]) < 1e-6 ? FACADE_KEEP : 0;
    const far = Math.max(road.reach[side], need / 2, aiRaw ? Math.abs(aiRaw[side] - axis) : 0), toHalf = divided && o.pairT !== undefined && sg * (o.pairT - axis) > 0 ? Math.abs(o.pairT - axis) / 2 - HALF_KEEP : Infinity;
    const cap = Math.min(toHalf, Math.abs((sg < 0 ? hard.A + keep : hard.B - keep) - axis));
    room[side] = Math.max(0, Math.min(far, cap) - Math.abs(k[side] - axis));
  }
  const total = room.A + room.B;
  if (total < 0.05) return false;
  const give = Math.min(short, total);
  k.A -= give * (room.A / total);
  k.B += give * (room.B / total);
  return true;
}
