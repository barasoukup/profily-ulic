import { sameLevel } from "./osm-along.js";
import { ONEWAY, STREET, osmRoad, otherHalf, withRails } from "./road-tags.js";
import { kerbsOnImage } from "./kerbs.js";
import { P } from "./settings.js";

// The carriageways of the street beyond its two (a part of orthoOsmPolys, polys.js): a street of three or four one-way ones
// (Chorzowska in Katowice: a local road, then the two main carriageways; the street database 25. 12. 2026). partnerOf finds one
// other than the clicked, the next used to be a paved area. A one-way road of the street's name or number, along the cut's
// street, no slip road, beyond the outermost kerb and short of the house; its kerbs read as the others'.
// ?off=furtherroads: one other carriageway only, as before.
const BESIDE_COS = 0.985; // 10°: those along the street lie within 3°, a branch that turns off at 18–19° (Sølvgade in Copenhagen, Legnicka in Wrocław)
const APART = 4; // m: two axes nearer than this are one carriageway
const FAR = 40; // m from the clicked axis: as far as the side's other things are looked for (polys-ends.js)
export function addFurtherRoads(cx) {
  cx.further = [];
  if (P.off?.has("furtherroads") || !ONEWAY(cx.o.own.tags)) return;
  const { st, mapRuns, edgeT, mapWidth, o, k2, pair, outer } = cx, own = o.own;
  const known = [own, ...(k2 ? [pair] : [])];
  const along = (w) => Math.abs(w.d[1]) / Math.hypot(...w.d) > BESIDE_COS;
  const same = (w) => (own.tags.name && w.tags.name === own.tags.name) || otherHalf(own, w);
  const roads = o.ways.filter((w) => STREET.test(w.tags.highway || "") && !/_link$|^(service|pedestrian)$/.test(w.tags.highway) && !w.tags.railway
    && ONEWAY(w.tags) && sameLevel(w, o) && same(w) && along(w) && Math.abs(w.t - own.t) < FAR);
  for (const [side, sg] of [["A", -1], ["B", 1]]) {
    const f = o.facade[side];
    for (const w of roads.filter((x) => sg * (x.t - own.t) > 0).sort((a, b) => sg * (a.t - b.t))) {
      const last = outer[side];
      if (known.some((x) => Math.abs(x.t - w.t) < APART) || sg * (w.t - last.kerb) < 1 || (f !== null && sg * (f - w.t) < 1)) continue;
      const near = known.reduce((a, b) => (Math.abs(b.t - w.t) < Math.abs(a.t - w.t) ? b : a));
      const o3 = { ...o, own: w, ways: [...o.ways.filter((x) => x !== w), own], pairId: near.id, pairT: near.t };
      const road = withRails(mapWidth(osmRoad(w), w.t), o3), k = kerbsOnImage(st, o3, road, mapRuns, edgeT);
      if (!Number.isFinite(k.A) || !Number.isFinite(k.B) || k.B - k.A < 2) continue;
      const inner = sg < 0 ? k.B : k.A;
      if (sg * (inner - last.kerb) < 0) continue;
      cx.further.push({ A: k.A, B: k.B, gap: sg < 0 ? [inner, last.kerb] : [last.kerb, inner] });
      outer[side] = { kerb: k[side], t: w.t, road };
      known.push(w);
    }
  }
}
