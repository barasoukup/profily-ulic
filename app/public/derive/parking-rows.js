import { orientFromDepth } from "./parking.js";

// A car park's surface as rows (Christchurch, Leipzig; Fable's check 2. 12. 2026: the photos show several rows of stalls and
// aisles, not one 19 m "parking"): an aisle ROW_AISLE wide about each OSM parking aisle (or the one road), stalls of up to ROW_STALL
// on both sides of it, between two aisles what is left paved; beyond the outermost aisle the rows alternate (stalls, aisle, two
// rows of stalls back to back) as far as the surface goes. ?off=parkrows: one parking part as before.
const ROW_STALL = 5, ROW_AISLE = 6, ROW_PAIR = 2 * ROW_STALL, ROW_MIN = 4; // ROW_MIN: the narrowest row of stalls worth an aisle of its own
export function parkingRows(r, centres, { accessRest, roadWidth }) {
  const stalls = (a, b) => ({ type: "parking", s: a, e: b, orient: orientFromDepth(b - a), source: "osm" });
  const road = (a, b) => ({ type: "access_road", s: a, e: b, source: "dtm" });
  const roads = [];
  for (const c of [...centres].sort((x, y) => x - y)) {
    const s = Math.max(r.s, Math.min(c - roadWidth / 2, r.e - roadWidth)), e = Math.min(r.e, s + roadWidth);
    if (roads.length && s < roads.at(-1).e) roads.at(-1).e = Math.max(roads.at(-1).e, e); else roads.push({ s, e });
  }
  // Between two aisles: stalls from both, the rest paved.
  const between = (a, b) => (b - a < accessRest ? [] : b - a <= ROW_PAIR + accessRest ? [stalls(a, b)]
    : [stalls(a, a + ROW_STALL), { type: "paved_area", s: a + ROW_STALL, e: b - ROW_STALL, source: "dtm" }, stalls(b - ROW_STALL, b)]);
  // Beyond the outermost aisle: from its edge `from` to the edge of the surface `to`, either way round.
  const beyond = (from, to) => {
    const k = Math.sign(to - from), len = Math.abs(to - from), out = [];
    if (len < accessRest) return out;
    const put = (a, b, part) => out.push(k > 0 ? { ...part, s: from + a, e: from + b } : { ...part, s: from - b, e: from - a });
    // Up to two rows back to back (and a little more): one part of stalls, as before.
    if (len <= ROW_PAIR + accessRest) { put(0, len, stalls(0, len)); return out; }
    let x = ROW_STALL;
    // No room for an aisle and a row behind the first row: the stalls take up to two rows back to back, the rest is paved.
    if (len - x < ROW_AISLE + ROW_MIN) x = Math.min(len, ROW_PAIR);
    put(0, x, stalls(0, x));
    while (len - x >= ROW_AISLE + ROW_MIN) {
      put(x, x + ROW_AISLE, road(0, 0)); x += ROW_AISLE;
      const w = len - x - ROW_PAIR < ROW_MIN ? len - x : ROW_PAIR;
      put(x, x + w, stalls(0, w)); x += w;
    }
    if (len - x >= accessRest) put(x, len, { type: "paved_area", source: "dtm" });
    return out;
  };
  const parts = [...beyond(roads[0].s, r.s), road(roads[0].s, roads[0].e)];
  roads.slice(1).forEach((x, i) => parts.push(...between(roads[i].e, x.s), road(x.s, x.e)));
  parts.push(...beyond(roads.at(-1).e, r.e));
  return parts.sort((a, b) => a.s - b.s);
}
