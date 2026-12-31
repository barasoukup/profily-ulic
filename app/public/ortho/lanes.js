import { median } from "./image.js";
import { EDGE_MIN, LANE_MAX, LANE_MIN, OUTER_MAX, brightMap, laneLines } from "./lines.js";
import { HATCH, hatchBands } from "./hatch.js";
import { P } from "./settings.js";
import { BAY_MIN, BAY_MAX, STOP_NEAR } from "../derive/bus-bay.js";
import { keepBothWays } from "../derive/directions.js";
import { lostKerbLane } from "./kerb-lane.js";

// ---------- parking on its own surface ----------
// Parking bays paved differently from the roadway (paving stones beside asphalt: Konopná, Plzeň; Bára): a band at
// a kerb, BAND_MIN–BAND_MAX wide, whose columns differ from the middle of the carriageway in brightness and are far
// more uneven (the stones, the cars on them), while the middle is smooth asphalt. Returns its width or 0.
const BAND_MIN = 1.6, BAND_MAX = 2.8, LANE_LEFT = 2.75;
// The image's column at t (along the street): its median brightness and how uneven it is, null where under half is seen.
function columnAt({ nt, nu, res, t0, L }, t) {
  const i = Math.round((t - t0) / res - 0.5), v = [];
  if (i < 0 || i >= nt) return null;
  for (let j = 0; j < nu; j++) { const x = L[j * nt + i]; if (!Number.isNaN(x)) v.push(x); }
  v.sort((a, b) => a - b);
  return v.length < nu / 2 ? null : { med: v[v.length >> 1], iqr: v[(3 * v.length) >> 2] - v[v.length >> 2] };
}
function surfaceBand(st, s, e, side) {
  const { res } = st;
  const cols = [];
  for (let t = s + res / 2; t < e; t += res) cols.push({ t, ...columnAt(st, t) });
  if (cols.some((c) => c.med === undefined)) return 0;
  const core = cols.filter((c) => c.t > s + (e - s) / 3 && c.t < e - (e - s) / 3);
  const coreMed = median(core.map((c) => c.med)), coreIqr = median(core.map((c) => c.iqr));
  if (!(coreIqr < 20)) return 0; // shade or cars over the middle: no smooth roadway to compare with
  const odd = (c) => Math.abs(c.med - coreMed) >= 0.08 * coreMed && c.iqr >= 3 * coreIqr + 8;
  const seq = side === "s" ? cols : [...cols].reverse(), from = (c) => Math.abs(c.t - (side === "s" ? s : e));
  let end = 0, miss = 0, hits = 0;
  for (const c of seq) {
    if (from(c) < 0.2) continue; // the kerb itself
    if (from(c) > BAND_MAX + 0.5) break;
    if (odd(c)) { hits++; miss = 0; end = from(c) + res / 2; } else if (++miss >= Math.round(0.3 / res)) break;
  }
  return end >= BAND_MIN && end <= BAND_MAX && hits >= 0.8 * (end - 0.2) / res && (e - s) - end >= LANE_LEFT ? end : 0;
}
// Splits a lane of the profile at a carriageway's kerb into parking on its own surface and the rest. Returns the
// number of bands found.
function parkingBands(result, st, carriages) {
  let found = 0;
  for (const c of carriages) {
    if (c.s <= st.t0 || c.e >= st.t0 + st.nt * st.res) continue;
    for (const side of ["s", "e"]) {
      const w = surfaceBand(st, c.s, c.e, side);
      if (!w) continue;
      // The profile's part at that kerb (laid from extent[0] up, as below).
      let t = result.extent[0], at = null;
      for (const seg of [...result.segments].reverse()) {
        const ps = t, pe = t + seg.width;
        t = pe;
        const edge = side === "s" ? c.s + 0.1 : c.e - 0.1;
        if (edge >= ps && edge <= pe) { at = seg; break; }
      }
      if (!at || at.type !== "lane" || at.width < w + LANE_LEFT) continue;
      const i = result.segments.indexOf(at), park = { type: "parking", width: +w.toFixed(2), source: "orthophoto", orient: "parallel" };
      at.width = +(at.width - park.width).toFixed(2);
      // Screen order runs from extent[1] down: the low kerb (s) comes after the lane, the high one (e) before.
      result.segments.splice(side === "s" ? i + 1 : i, 0, park);
      found++;
    }
  }
  return found;
}
// ---------- the profile ----------
// Why a carriageway was left as the rules drew it (evaluation only: globalThis.__lanesWhy, an array, collects
// { s, e, why }; nothing happens in the app).
let lastWhy = "";
const why = (c, text) => globalThis.__lanesWhy?.push({ s: c.s, e: c.e, why: text });
const fail = (text) => { lastWhy = text; return null; };
const CARRIAGE = (c) => c === 700 || c === 701 || c === 704 || (c >= 9700 && c < 9800);
const RAISED = new Set(["sidewalk", "sidewalk_bikes", "shared_path", "front_garden", "green", "tree_row", "platform", "cycle_track", "tramway", "railway", "median", "paved_area", "outdoor_seating", "water", "wall", "unknown"]);
const BLOCK = new Set(["lane", "shoulder"]);
const SNAP = 0.6;
// ?off=<switch>,<switch>: a rule of this file off for the comparison (the same parameter as app.js ORTHO_P.off).
const ONE_LANE_MAX = 4.25; // a lane wider than this (m) is two where the rules had two
const SHOULDER_MAX = 3.6; // a boundary of other parts (parking, bike lane…) moves to a line this near
// ---------- a city's own road markings, a second layer ----------
// A map's lines on the roadway (towns/germany.js: Berlin's Fahrbahnmarkierung_Linie of 2014) where the cut crosses them,
// as { t, solid } across the cut (frame XY, t along the normal as the runs). Only lines along the street (at most
// MARK_SLANT off its direction: no stop lines, no crossings' guides); lines within MARK_SAME of each other are one.
const MARK_SLANT = Math.cos((50 * Math.PI) / 180), MARK_SAME = 0.5;
export function marksAcross(marks, frame, dir, half) {
  const normal = [-dir[1], dir[0]], out = [];
  for (const m of marks || []) {
    for (const line of m.lines || []) {
      const pts = line.map(([lon, lat]) => frame.toXY(lon, lat));
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], d = [q[0] - p[0], q[1] - p[1]], len = Math.hypot(d[0], d[1]);
        const along = d[0] * dir[0] + d[1] * dir[1];
        if (!len || Math.abs(along) / len < MARK_SLANT) continue;
        const u = -(p[0] * dir[0] + p[1] * dir[1]) / along;
        if (u < 0 || u > 1) continue;
        const t = (p[0] + u * d[0]) * normal[0] + (p[1] + u * d[1]) * normal[1];
        if (Math.abs(t) <= half) out.push({ t, solid: m.solid, kind: m.kind });
      }
    }
  }
  out.sort((x, y) => x.t - y.t);
  // Lines side by side (a cycle lane's line beside a lane's edge line, Kreuzbergstraße: 0.36 m apart) are one boundary.
  const one = [];
  for (const x of out) {
    const last = one.at(-1);
    if (last && x.t - last.hi <= MARK_SAME) { last.hi = x.t; last.n++; last.sum += x.t; last.solid ||= x.solid; } else one.push({ hi: x.t, n: 1, sum: x.t, solid: x.solid, kind: x.kind });
  }
  return one.map((x) => ({ t: x.sum / x.n, solid: x.solid, kind: x.kind }));
}
// The lines of a carriageway c: the orthophoto's (read), the map's (marks) where they agree with them. With lines read, the
// map's take their place only when each line read has one of the map within MARK_AGREE (the map's are drawn exactly, the
// image's are within its pixels; the map may have more, the image misses lines under cars and shade: Kreuzbergstraße, 2
// read of 3, but only one per boundary of the profile's parts there); else the image's alone. With none read (shade, cars, a worn
// image), the map's go on as lines read, and the rules' checks of what they give (measured: lanes and shoulders, their
// widths, the lanes the rules had) keep them or drop them. ?off=demarks: the image's alone.
const MARK_AGREE = 0.5, MARK_KERB = 0.4;
export function withMapMarks(read, marks, c, boundaries = Infinity) {
  if (!marks?.length || P.off?.has("demarks")) return read;
  const mine = marks.filter((m) => m.t > c.s + MARK_KERB && m.t < c.e - MARK_KERB);
  if (!mine.length) return read;
  if (read.length && read.some((r) => !mine.some((m) => Math.abs(m.t - r) <= MARK_AGREE))) return read;
  // More lines than read: only as many as the profile's roadway has boundaries between its parts (OSM's and the rules'
  // composition; Stuttgarter Platz: the map's two bus lanes of 2014 where the image has parked cars today).
  if (read.length && mine.length > read.length && mine.length !== boundaries) return read;
  const out = mine.map((m) => m.t);
  out.solid = mine.map((m) => m.solid);
  out.fromMap = true;
  if (!read.length) out.onlyMap = true;
  return out;
}

// result: deriveProfile's { segments, runs, extent }; img: laneImage(). Returns the number of carriageways changed
// (the segments are changed in place).
export function applyLanes(result, img, { stops = [], marks = [], axes = [] } = {}) {
  if (!img || !result?.segments?.length || !result.runs?.length || !result.extent) return 0;
  const H = brightMap(img.st);
  const mapped = [];
  for (const r of result.runs) {
    if (!CARRIAGE(r.code)) continue;
    const last = mapped.at(-1);
    if (last && Math.abs(last.e - r.s) < 0.05) last.e = r.e; else mapped.push({ s: r.s, e: r.e });
  }
  const bands = parkingBands(result, img.st, mapped);
  // The profile's parts with their positions, and its roadways (runs of parts at road level). The segments are in
  // screen order, from extent[1] down to extent[0] (derive.js), the runs along the cut: the parts are laid from
  // extent[0] up.
  let t = result.extent[0];
  const parts = [...result.segments].reverse().map((s) => { const o = { seg: s, s: t, e: t + s.width }; t += s.width; return o; });
  const ways = [];
  for (const p of parts) {
    if (RAISED.has(p.seg.type)) continue;
    const last = ways.at(-1);
    if (last && Math.abs(last.e - p.s) < 0.01) { last.e = p.e; last.parts.push(p); } else ways.push({ s: p.s, e: p.e, parts: [p] });
  }
  const carriages = [];
  for (const r of result.runs) {
    if (!CARRIAGE(r.code)) continue;
    const last = carriages.at(-1);
    if (last && Math.abs(last.e - r.s) < 0.05) last.e = r.e; else carriages.push({ s: r.s, e: r.e });
  }
  let changed = 0;
  const out = [];
  for (const w of ways) {
    // The carriageway of the map the roadway overlaps most; the profile's positions stretched onto it.
    const over = (c) => Math.max(0, Math.min(c.e, w.e) - Math.max(c.s, w.s));
    const c = carriages.reduce((b, x) => (over(x) > (b ? over(b) : 0) ? x : b), null);
    if (!c || over(c) < 0.5 * (w.e - w.s) || c.s <= img.st.t0 || c.e >= img.st.t0 + img.st.nt * img.st.res) { why(c || w, "bez vozovky / mimo snímek"); continue; }
    // A hatched strip between solid lines splits the carriageway in two (V 13; ?off=srafy).
    const band = !HATCH.off && w.parts.every((p) => BLOCK.has(p.seg.type)) ? hatchBands(img.st, c.s + 0.4, c.e - 0.4, H).sort((x, y) => y.share * (y.e - y.s) - x.share * (x.e - x.s))[0] : null;
    if (band) {
      const segs = hatched(w, c, band, img.st, H);
      if (segs) { out.push({ w, segs }); changed++; why(c, `změněno, šrafy ${band.s.toFixed(1)}–${band.e.toFixed(1)}, vozovka profilu ${w.s.toFixed(1)}–${w.e.toFixed(1)}: ${w.parts.map((p) => p.seg.type + p.seg.width).join(' ')}`); continue; }
    }
    const read = laneLines(img.st, H, c.s, c.e);
    const found = withMapMarks(read, marks, c, w.parts.length - 1);
    if (!found.length) { why(c, "žádné čáry"); continue; }
    // Only lanes and shoulders: the lanes as measured on the map's carriageway, what the profile has more or less
    // (its roadway is wider or narrower than the map's) goes to a shoulder. Else the lines are stretched onto the
    // profile and only move its boundaries.
    const k = (w.e - w.s) / (c.e - c.s), toProfile = (g) => w.s + (g - c.s) * k;
    // A bus stop of OSM at a kerb of this carriageway (stops: their t across the cut): a bay may lie there (splitBusBays).
    // A near stop: true, a far one (beyond STOP_NEAR along the street): "far".
    const atKerb = (inK) => { const by = stops.filter(inK); return by.some((x) => x.d <= STOP_NEAR) || (by.length ? "far" : false); };
    const bays = { s: atKerb(({ t }) => t < c.s + STOP_IN && t > c.s - STOP_OUT), e: atKerb(({ t }) => t > c.e - STOP_IN && t < c.e + STOP_OUT) };
    const blocks = w.parts.every((p) => BLOCK.has(p.seg.type));
    const segs = (blocks && withBaySurface(img.st, H, { w, c, bays: { s: bays.s === true, e: bays.e === true }, parts })) || (blocks ? measured(w, c, found, { solid: found.solid, fine: img.st.fine, bays }) : redraw(w, found.map(toProfile), img.st.fine));
    if (segs && laneless(w.parts, segs)) { why(c, "samé krajnice, pravidla mají pruh"); continue; }
    if (segs && shoulderToLane(w.parts, segs)) { why(c, "krajnice širší než pruh, pravidla mají víc pruhů"); continue; }
    if (segs && lostKerbLane(w.parts, segs, c, axes)) { why(c, "krajnice u obou obrub, OSM počítá víc pruhů"); continue; }
    if (segs && !blocks && tooManyLanes(w.parts, segs, c, axes)) { why(c, "víc pruhů, než počítá OSM"); continue; }
    if (segs) { keepBothWays(segs.filter((x) => x.type === "lane"), w.parts.filter((p) => p.seg.type === "lane").map((p) => p.seg.dir)); farBays(segs, bays); out.push({ w, segs }); changed++; why(c, `změněno${found.fromMap ? (found.onlyMap ? " (mapa sama)" : " (mapa souhlasí)") : ""}, čáry ${found.map((l, i) => `${l.toFixed(2)}${found.solid?.[i] ? "=" : "-"}`).join(" ")}, pravidla ${w.parts.map((p) => p.seg.type + p.seg.width).join(" ")}`); } else why(c, `${found.fromMap ? `mapa ${found.onlyMap ? "sama" : "souhlasí"}, ` : marks.length ? `mapa nesouhlasí (${marks.filter((m) => m.t > c.s && m.t < c.e).map((m) => m.t.toFixed(2) + (m.solid ? "=" : "-")).join(" ")}), ` : ""}${lastWhy || "zamítnuto"} [${found.map((l) => l.toFixed(2)).join(" ")}]`);
    lastWhy = "";
  }
  // Put the new parts in place of the roadways' old ones (back in screen order).
  for (const { w, segs } of out) {
    const i = result.segments.indexOf(w.parts.at(-1).seg);
    result.segments.splice(i, w.parts.length, ...segs.reverse());
  }
  return changed + bands;
}
// Beside a cycle or a bus lane the lines give more lanes than OSM counts on the roadway's ways, all of them counted, and the
// rules drew that count: the piece more is a hatched strip or a bay (Ocelkova and Za Viaduktem in Prague; the street database,
// 31. 12. 2026). The rules' lanes stay. ?off=photolanes: the lines'.
function tooManyLanes(parts, segs, c, axes) {
  if (P.off?.has("photolanes")) return false;
  const here = axes.filter((a) => !a.bike && a.t > c.s && a.t < c.e), count = (xs) => xs.filter((x) => /lane$|^bus/.test(x.type) && !/cycle_lane$/.test(x.type)).length;
  const had = count(parts.map((p) => p.seg));
  return here.length > 0 && here.every((a) => a.lanes) && had >= here.reduce((n, a) => n + a.lanes, 0) && count(segs) > had;
}
// The lines cut a roadway with lanes into shoulders only (Karvasmäentie in Espoo: one line in the middle of a carriageway of
// 4.2 m gave shoulders of 1.97 and 2.23 m, and the divided road ran one way): the rules' lanes stay. lanesFromShoulders
// (derive/adjust.js) mends that only where no other roadway of the cut has a lane. ?off=laneless: as before.
const laneless = (parts, segs) => !P.off?.has("laneless") && parts.some((p) => p.seg.type === "lane") && segs.every((x) => x.type === "shoulder" && !x.hatched);
// The lines left one lane of a two-way roadway's several and beside it a "shoulder" a lane wide: that is the other lane, the
// line between them the centre line (the street database, 22. 12. 2026). The widest such shoulder becomes a lane of its measured
// width (its direction: keepBothWays). One wider than a lane is room the lines did not explain (Longanesi in Milan, with the
// parked cars in it): the rules' lanes stay. Returns whether they do.
// ?off=shoulderlane: as before.
function shoulderToLane(parts, segs) {
  if (P.off?.has("shoulderlane")) return false;
  const dirs = new Set(parts.filter((p) => p.seg.type === "lane").map((p) => p.seg.dir)), lanes = segs.filter((x) => x.type === "lane");
  if (!dirs.has("forward") || !dirs.has("backward") || lanes.length !== 1) return false;
  const fits = (x) => x.type === "shoulder" && !x.hatched && x.width >= LANE_MIN;
  const at = segs.indexOf(lanes[0]), beside = [segs[at - 1], segs[at + 1]].filter((x) => x && fits(x)).sort((x, y) => y.width - x.width)[0];
  if (!beside) return false;
  if (beside.width > LANE_MAX) return true;
  const { turn, ...lane } = lanes[0];
  Object.assign(beside, { ...lane, width: beside.width, source: beside.source });
  return false;
}
// The roadway measured out to the end of a bay's own surface (grownToBaySurface), kept only if a bay comes of it at that
// kerb: its parts (the part beside gives the width), else null and nothing changed.
function withBaySurface(st, H, { w, c, bays, parts }) {
  const grown = grownToBaySurface(st, w, c, bays, parts);
  if (!grown) return null;
  const lines = laneLines(st, H, grown.c.s, grown.c.e);
  const segs = lines.length ? measured(grown.w, grown.c, lines, { solid: lines.solid, fine: st.fine, bays }) : null;
  // The parts are laid from the low kerb (s) up.
  if (!(grown.side === "s" ? segs?.[0] : segs?.at(-1))?.bay) { lastWhy = ""; return null; }
  const [beside, by] = grown.give;
  beside.seg.width = +(beside.seg.width - by).toFixed(2);
  return segs;
}
// A roadway with a hatched strip [band.s, band.e] (map's t): each side between a kerb and the strip is measured as a
// roadway of its own (the lines in it, the lanes and shoulders by measured()), the strip is a krajnice marked hatched.
// The profile's parts go to the side they lie on; a side that gets none takes a lane of the other, turned round.
function hatched(w, c, band, st, H) {
  const k = (w.e - w.s) / (c.e - c.s), toP = (g) => w.s + (g - c.s) * k, mid = toP((band.s + band.e) / 2);
  const sides = [[c.s, band.s], [band.e, c.e]].map(([s, e], q) => {
    const ws = { s: toP(s), e: toP(e) };
    ws.parts = w.parts.filter((p) => ((p.s + p.e) / 2 < mid) === (q === 0)).map((p) => ({ seg: p.seg, s: Math.max(p.s, ws.s), e: Math.min(p.e, ws.e) })).filter((p) => p.e - p.s > 0.05);
    return { s, e, ws };
  });
  const lane = (q) => sides[1 - q].ws.parts.find((p) => p.seg.type === "lane")?.seg;
  const done = sides.map(({ s, e, ws }, q) => {
    if (e - s < 2) return null;
    if (!ws.parts.length) { const o = lane(q); ws.parts = [{ seg: { type: "lane", ...(o?.dir ? { dir: o.dir === "forward" ? "backward" : "forward" } : {}) }, s: ws.s, e: ws.e }]; }
    const lines = laneLines(st, H, s, e);
    const segs = lines.length ? measured(ws, { s, e }, lines, { solid: lines.solid, fine: st.fine }) : null;
    return segs || sideByWidth(ws, e - s, q);
  });
  if (done.some((x) => !x)) return fail("šrafy: strana nevyšla");
  const hw = (w.e - w.s) - done.flat().reduce((x, g) => x + g.width, 0);
  if (hw < HATCH.wMin - 0.5) return fail("šrafy: pás nevyšel");
  return [...done[0], { type: "shoulder", width: +hw.toFixed(2), source: "orthophoto", hatched: true }, ...done[1]];
}
// A side with no usable lines: lanes of 3.5 m at most 4 m wide, a shoulder at the kerb for the rest from KRAJNICE (1 m).
function sideByWidth(ws, width, q) {
  const n = Math.max(1, Math.round(width / 3.5)), lw = Math.min(width / n, 4), rest = width - n * lw;
  const old = ws.parts.filter((p) => p.seg.type === "lane").map((p) => p.seg), lanes = Array.from({ length: n }, (_, i) => ({ ...(old[Math.min(old.length - 1, i)] || { type: "lane" }), type: "lane", width: +(lw + (rest < 1 ? rest / n : 0)).toFixed(2), source: "orthophoto" }));
  if (rest >= 1) { const sh = { type: "shoulder", width: +rest.toFixed(2), source: "estimate" }; return q === 0 ? [sh, ...lanes] : [...lanes, sh]; }
  return lanes;
}
// A roadway of only lanes and shoulders, laid on the map's carriageway c: pieces between the kerbs and the lines.
function measured(w, c, lines, { solid = [], fine = true, bays = null } = {}) {
  const m = { w, c, lines, solid, fine, bays };
  classifyPieces(m);
  splitBusBays(m);
  splitDoublePieces(m);
  splitWideKerbPieces(m);
  const { pieces, kinds, had } = m;
  if (kinds.includes(null) || pieces.length < 2) return fail(`kus není pruh ani krajnice: ${pieces.map((p, q) => `${p.w.toFixed(2)}${kinds[q] === null ? "!" : ""}`).join(" ")} (pravidla ${had} pruhy)`);
  joinKerbPieces(m);
  const list = pieces.map((p, q) => ({ ...p, kind: kinds[q] })).filter((p) => p.kind !== "join");
  // Everything joined (two pieces, both joined to each other: Banská Bystrica, the A/B test of 16. 11. 2026): nothing to measure.
  if (!list.length) return fail("vše spojené");
  if (list.some((p) => p.kind === "lane" && p.w > (p.wide ? LANE_MAX + LANE_MIN : LANE_MAX))) return fail("pruh moc široký");
  shouldersAtKerbs(m, list);
  const unfit = fitToProfile(m, list) || checkLanes(m, list);
  if (unfit) return fail(unfit);
  return buildParts(m, list);
}

// The pieces between the kerbs and the lines of a carriageway and what each is (a lane, a shoulder, a paved median, one
// joined to its neighbour, or not known yet: null).
function classifyPieces(m) {
  const { w, c, lines, solid } = m;
  const cuts = [c.s, ...lines, c.e], pieces = cuts.slice(1).map((x, q) => ({ s: cuts[q], e: x, w: x - cuts[q] }));
  // At a kerb a piece under LANE_MIN is a shoulder, but behind a dashed line it belongs to the lane: a lane being
  // added widens there (Jedovnická; Bára).
  const kerbLine = (q) => (q === 0 ? solid[0] : solid[lines.length - 1]);
  const kinds = pieces.map((p, q) => ((q === 0 || q === pieces.length - 1) && (p.w < EDGE_MIN || (p.w < LANE_MIN && kerbLine(q) === false)) ? "join" : (q === 0 || q === pieces.length - 1) && p.w < LANE_MIN ? "shoulder" : p.w >= LANE_MIN && p.w <= LANE_MAX ? "lane" : null));
  // A lane-wide piece between two solid lines with lanes on both sides is a paved median, not a lane (Brněnská: a
  // crash barrier between edge lines; Bára).
  // Only one such piece, and only where it would be a lane more than the rules had: solid lines between all the
  // lanes (Barrandovský most, 4 lanes each way) are no median (report of 14. 11. 2026).
  const had = w.parts.filter((p) => p.seg.type === "lane").length;
  const median = [];
  for (let q = 1; q < pieces.length - 1; q++) {
    if (kinds[q] === "lane" && solid[q - 1] && solid[q] && kinds[q - 1] !== "shoulder" && kinds[q + 1] !== "shoulder") median.push(q);
  }
  if (median.length === 1 && kinds.filter((k) => k === "lane").length > had) kinds[median[0]] = "stred";
  Object.assign(m, { pieces, kinds, had });
}

// A bus bay at a kerb where OSM has a bus stop (a user's report of 6. 12. 2026, Hodžova in Trenčín: the centre line was found,
// the piece beyond it of 4.93 m, a lane and the stop's bay, was "no lane" and the lines were dropped; on another device
// the model's kerb lay 0.2 m nearer and the same piece was a lane of 4.73 m). Three cases: a narrow piece behind a line at
// that kerb (the bay's own dashed line found) is the bay; a piece too wide for a lane, or a lane wider than the other lanes
// found here by BAY_LINE_MIN or more, is a lane as wide as the others and the bay the rest. Never a lane more than the
// rules had. Drawn as a bus lane (buildParts). ?off=busbay: as before.
const BAY_LINE_MIN = 1.2, STOP_IN = 1, STOP_OUT = 8, FAR_BAY = [2.5, 4]; // m: the least a bay behind a lane's width; a stop's point this far inside or outside the kerb
function splitBusBays({ pieces, kinds, had, bays }) {
  if (!bays || P.off?.has("busbay") || pieces.length < 2) return;
  for (const side of ["e", "s"]) {
    if (!bays[side]) continue;
    const q = side === "s" ? 0 : pieces.length - 1, p = pieces[q];
    if (bays[side] === "far") continue; // farBays below
    if ((kinds[q] === "join" || kinds[q] === "shoulder") && p.w >= BAY_MIN) { kinds[q] = "bay"; continue; }
    if (kinds[q] !== null && kinds[q] !== "lane") continue;
    const others = pieces.filter((x, i) => i !== q && kinds[i] === "lane").map((x) => x.w).sort((x, y) => x - y);
    if (!others.length || (kinds[q] === null && others.length + 1 > had)) continue;
    const usual = Math.min(4.25, Math.max(3, others[others.length >> 1])), rest = p.w - usual;
    if (rest < BAY_LINE_MIN || rest > BAY_MAX) continue;
    const lane = side === "s" ? { s: p.e - usual, e: p.e, w: usual } : { s: p.s, e: p.s + usual, w: usual };
    const bay = side === "s" ? { s: p.s, e: p.e - usual, w: rest } : { s: p.s + usual, e: p.e, w: rest };
    pieces.splice(q, 1, ...(side === "s" ? [bay, lane] : [lane, bay]));
    kinds.splice(q, 1, ...(side === "s" ? ["bay", "lane"] : ["lane", "bay"]));
  }
}

// A far stop's bay or stop lane (bays[side] "far": a stop of OSM beyond STOP_NEAR along the street): a shoulder the lines
// measured at that kerb, of a bay's width (FAR_BAY), is the bay; the lanes stay as read (Bubenečská in Prague, the street
// database 12. 12. 2026: a stop lane with its zigzag over 50 m, the stop's point 16 m from the cut, drawn as a shoulder of
// 3.87 m). segs: the roadway's parts from c.s to c.e. ?off=stopfar: none.
function farBays(segs, bays) {
  if (P.off?.has("busbay")) return;
  for (const [side, x] of [["s", segs[0]], ["e", segs.at(-1)]]) {
    if (bays[side] !== "far" || x?.type !== "shoulder" || x.source !== "orthophoto" || x.hatched || x.width < FAR_BAY[0] || x.width > FAR_BAY[1]) continue;
    const lane = side === "s" ? segs[1] : segs.at(-2);
    Object.assign(x, { type: "bus", bay: true, ...(lane?.dir && { dir: lane.dir }) });
  }
}

// A bay paved differently from the lanes (concrete or setts beside asphalt) goes on past the kerb the model drew inside it
// (Hodžova in Trenčín, 7. 12. 2026: the bay's concrete, a fifth brighter than the asphalt, runs 3.7 m from the lane to its
// kerb; the model ended the carriageway 1.8 m into it, so the bay came out 1.65 m). Columns across the cut by their median
// along the street: from that kerb inwards a band unlike the middle of the carriageway, at least BAY_SURFACE.inside wide
// (a bay's least width, BAY_LINE_MIN: with 0.5 m a concrete sidewalk behind a kerb drawn half a metre off became a bay,
// Istebnícka in Trenčín), outwards the columns like that band, until they change; the two together at most
// BAY_SURFACE.max (a surface that runs on is the sidewalk's paving or a square, no bay). Returns how far the surface goes
// beyond the kerb (m), or 0. The part beside keeps BAY_SURFACE.keep. ?off=baysurface: the model's kerb as it is.
const BAY_SURFACE = { differ: 0.08, inside: 1.2, beyond: 0.5, max: 4, gap: 0.3, keep: 0.7 };
const BAY_GROUND = new Set(["sidewalk", "paved_area", "green", "tree_row", "platform"]);
function baySurfaceBeyond(st, c, side) {
  const { res } = st, { differ, inside, beyond, max, gap } = BAY_SURFACE;
  const kerb = side === "s" ? c.s : c.e, out = side === "s" ? -1 : 1, third = (c.e - c.s) / 3, core = [];
  for (let t = c.s + third; t < c.e - third; t += res) core.push(columnAt(st, t)?.med ?? NaN);
  const road = median(core);
  if (Number.isNaN(road)) return 0;
  // The columns from the kerb one way while they are `like`; a break of `gap` ends them.
  const walk = (way, like, limit) => {
    const meds = [];
    let end = 0, miss = 0;
    for (let x = res / 2; x < limit; x += res) {
      const m = columnAt(st, kerb + way * x)?.med;
      if (m !== undefined && like(m)) { miss = 0; end = x + res / 2; meds.push(m); } else if (++miss * res >= gap) break;
    }
    return { end, med: median(meds) };
  };
  const unlikeRoad = (m) => Math.abs(m - road) >= differ * road;
  const inner = walk(-out, unlikeRoad, max);
  if (inner.end < inside) return 0;
  const outer = walk(out, (m) => unlikeRoad(m) && Math.abs(m - inner.med) <= differ * inner.med, max + gap);
  return outer.end >= beyond && inner.end + outer.end <= max ? outer.end : 0;
}
// The roadway w and the map's carriageway c moved out to the end of a bay's own surface at a kerb with a stop, where the
// part beside it (a sidewalk, a paved area, green) can give the width: { w, c, give: [part, metres] } or null.
function grownToBaySurface(st, w, c, bays, parts) {
  if (P.off?.has("baysurface") || P.off?.has("busbay")) return null;
  for (const side of ["s", "e"]) {
    if (!bays[side]) continue;
    const beside = parts.find((p) => Math.abs((side === "s" ? p.e - w.s : p.s - w.e)) < 0.01);
    if (!beside || !BAY_GROUND.has(beside.seg.type)) continue;
    const by = Math.min(baySurfaceBeyond(st, c, side), beside.seg.width - BAY_SURFACE.keep);
    if (by < BAY_SURFACE.beyond) continue;
    const move = (x) => (side === "s" ? { ...x, s: x.s - by } : { ...x, e: x.e + by });
    return { w: move(w), c: move(c), side, give: [beside, by] };
  }
  return null;
}

// A piece of two lanes whose dashed line was not found (a car on it: Olomoucká) is two lanes, while that does not
// give more lanes than the rules had.
function splitDoublePieces({ pieces, kinds, had }) {
  for (let q = pieces.length - 1; q >= 0; q--) {
    const p = pieces[q];
    if (kinds[q] !== null || p.w < 2 * LANE_MIN || p.w > 2 * LANE_MAX) continue;
    const lanes = kinds.filter((k, i) => k === "lane" || (k === null && i !== q)).length + 2;
    if (lanes > had) continue;
    const mid = (p.s + p.e) / 2;
    pieces.splice(q, 1, { s: p.s, e: mid, w: mid - p.s }, { s: mid, e: p.e, w: p.e - mid });
    kinds.splice(q, 1, "lane", "lane");
  }
}

// A piece at a kerb wider than a lane, where the rules had a shoulder, is a lane and the shoulder behind an edge
// line the detector missed (Kukulova, Čuprova, Plzeňská, Kladská; 15 of 117 marked carriageways were left as the
// rules had them, 16. 11. 2026): the lane as wide as the others found here (else 3.5 m), the shoulder the rest, an
// estimate. A wide lane between two lines was tried too and gave fewer right lane counts.
function splitWideKerbPieces({ w, pieces, kinds, had }) {
  const lanesHere = pieces.filter((p, q) => kinds[q] === "lane").map((p) => p.w).sort((x, y) => x - y);
  const usual = Math.min(4.25, Math.max(3, lanesHere.length ? lanesHere[lanesHere.length >> 1] : 3.5));
  for (let q = pieces.length - 1; q >= 0; q--) {
    const p = pieces[q], kerb = q === 0 || q === pieces.length - 1;
    if (kinds[q] !== null) continue;
    const ruled = (q === 0 ? w.parts[0] : w.parts.at(-1)).seg.type === "shoulder";
    // ...and only while that gives no more lanes than the rules had (Brno: 4.85 m was a lane too many).
    const lanesThen = kinds.filter((k) => k === "lane").length + 1;
    if (kerb && ruled && lanesThen <= had && p.w > LANE_MAX && p.w - usual >= 0.5 && p.w - usual <= OUTER_MAX) {
      const lane = { s: q === 0 ? p.e - usual : p.s, e: q === 0 ? p.e : p.s + usual, w: usual };
      const shoulder = { s: q === 0 ? p.s : p.s + usual, e: q === 0 ? p.e - usual : p.e, w: p.w - usual, rules: true };
      pieces.splice(q, 1, ...(q === 0 ? [shoulder, lane] : [lane, shoulder]));
      kinds.splice(q, 1, ...(q === 0 ? ["shoulder", "lane"] : ["lane", "shoulder"]));
    }
  }
}

// On ČÚZK's 12.5 cm a line near one kerb only is as often the kerb itself (the map's carriageway a metre off) or
// worn asphalt as an edge line: a shoulder only where both kerbs have one (Hradec; Bára).
// The lane it joins must still look like one (else the rules stay: 324, worn asphalt taken for the centre line).
function joinKerbPieces({ pieces, kinds, fine }) {
  let strict = -1;
  const lineShoulder = (q) => kinds[q] === "shoulder" && !pieces[q].rules; // not one estimated behind a missed line
  if (!fine && lineShoulder(0) !== lineShoulder(kinds.length - 1) && kinds.filter((k) => k === "shoulder").length < 2) {
    const q = lineShoulder(0) ? 0 : kinds.length - 1;
    if (pieces.length > 2) { kinds[q] = "join"; strict = q; }
  }
  if (kinds[0] === "join") { pieces[1].s = pieces[0].s; pieces[1].w = pieces[1].e - pieces[1].s; pieces[1].wide = strict !== 0; }
  if (kinds.at(-1) === "join") { const o = pieces.at(-2); o.e = pieces.at(-1).e; o.w = o.e - o.s; o.wide = strict !== kinds.length - 1; }
}

// A piece at a kerb where the rules had a shoulder, behind a solid line, is the shoulder behind an edge line
// (Rozvadovská spojka: 3 m behind the line; Brněnská; Brno, Hradecká: 3.6 m), behind a dashed line a lane
// (Poděbradská); when that is not known, a shoulder up to SHOULDER_MAX if it would be one lane more than the rules had.
function shouldersAtKerbs({ w, lines, solid, had }, list) {
  for (const side of ["s", "e"]) {
    const ruled = (side === "s" ? w.parts[0] : w.parts.at(-1)).seg.type === "shoulder", end = side === "s" ? list[0] : list.at(-1);
    const line = side === "s" ? lines.indexOf(end.e) : lines.indexOf(end.s);
    const more = list.filter((p) => p.kind === "lane").length > had;
    // Never the roadway's last lane: of two pieces behind solid lines the first becomes the shoulder and the other stays the lane
    // (Výškovická in Ostrava: a lane and a hatched strip, both made shoulders and the roadway left without a lane;
    // Bára 27. 11. 2026).
    const lastLane = list.filter((p) => p.kind === "lane").length <= 1;
    if (ruled && end.kind === "lane" && !lastLane && ((solid[line] === true && end.w <= LANE_MAX) || (solid[line] === undefined && more && end.w <= SHOULDER_MAX))) end.kind = "shoulder";
  }
}

// The profile's roadway against the map's: the difference to the shoulder the rules had on that side (or a new
// one, from 1 m), else to the outer lanes evenly. Returns why it does not fit, or null.
function fitToProfile({ w, c }, list) {
  let delta = (w.e - w.s) - (c.e - c.s);
  const ruleSide = (side) => (side === "s" ? w.parts[0] : w.parts.at(-1)).seg.type === "shoulder";
  const sides = ["s", "e"].filter(ruleSide);
  if (Math.abs(delta) > 0.05) {
    const share = delta / (sides.length || 2);
    for (const side of sides.length ? sides : ["s", "e"]) {
      const end = side === "s" ? list[0] : list.at(-1);
      if (end.kind === "shoulder" || !sides.length || share < 1) end.w += share;
      else if (side === "s") list.unshift({ w: share, kind: "shoulder", rules: true }); else list.push({ w: share, kind: "shoulder", rules: true });
    }
    if (list.some((p) => p.w < EDGE_MIN)) return "rozdíl šířky nevyjde";
  }
  return null;
}

// After that every lane must still look like one, or the rules' profile stays. Returns why not, or null.
function checkLanes({ w, had }, list) {
  if (list.some((p) => p.kind === "lane" && (p.w < LANE_MIN - 0.2 || p.w > (p.wide ? LANE_MAX + LANE_MIN : LANE_MAX + 0.25)))) return "závěrečná kontrola šířek";
  const lanes = list.filter((p) => p.kind === "lane");
  // One lane wider than a lane is where the rules had two (a two-way road): the centre line was not found, and the one found
  // (a worn trace, a patch) is no edge line (silnice 230 by Mariánské Lázně: 6.45 m, a line 1.3 m from the kerb made a lane of
  // 4.73 m and a shoulder of 1.7 m). The rules' lanes stay.
  if (had >= 2 && lanes.length < had && lanes.some((p) => p.w > ONE_LANE_MAX)) return "jeden široký pruh, pravidla mají víc";
  return null;
}

// The roadway's parts from the pieces: each lane keeps what the rules' lane under it had (direction, kind).
function buildParts({ w, lines }, list) {
  // Lines of the city's map alone (none read on the image): the parts are the map's.
  const src = lines?.onlyMap ? "passport" : "orthophoto";
  const oldLanes = w.parts.filter((p) => p.seg.type === "lane"), lanes = list.filter((p) => p.kind === "lane");
  let li = 0;
  const segs = list.map((p) => {
    if (p.kind === "bay") return { type: "bus", bay: true, width: +p.w.toFixed(2), source: src };
    if (p.kind === "shoulder" || p.kind === "stred") return { type: "shoulder", width: +p.w.toFixed(2), source: p.rules ? "estimate" : src };
    const from = oldLanes.length === lanes.length ? oldLanes[li] : oldLanes[Math.min(oldLanes.length - 1, Math.floor((li * oldLanes.length) / lanes.length))];
    li++;
    const seg = { ...(from?.seg || { type: "lane" }), type: "lane", width: +p.w.toFixed(2), source: src };
    if (oldLanes.length !== lanes.length) delete seg.turn;
    return seg;
  });
  // A bay runs the way the lane beside it runs.
  list.forEach((p, q) => { const dir = p.kind === "bay" && segs[q === 0 ? 1 : q - 1]?.dir; if (dir) segs[q].dir = dir; });
  // Across a paved median the lanes run the way the rules' outer lanes on that side run (the rules may have made
  // the median a lane of its own direction).
  const mid = list.findIndex((p) => p.kind === "stred");
  if (mid >= 0 && oldLanes.length) list.forEach((p, q) => { if (p.kind === "lane" && segs[q].dir) segs[q].dir = (q < mid ? oldLanes[0] : oldLanes.at(-1)).seg.dir; });
  // The roadway keeps its width to the centimetre (rounding goes to the last part).
  const last = segs.at(-1);
  last.width = +(last.width + (w.e - w.s) - segs.reduce((x, q) => x + q.width, 0)).toFixed(2);
  return segs;
}
// One roadway redrawn by the lines (profile positions), or null when the lines do not fit.
function redraw(w, lines, fine = true) {
  const used = new Set();
  // Boundaries: between two parts of the roadway. One between a lane or shoulder and anything else (parking, bike
  // lane, bus lane…) only moves to a line within SNAP; the lanes and shoulders between them are split by the rest.
  const bounds = w.parts.slice(1).map((p, q) => ({ t: p.s, block: BLOCK.has(p.seg.type) && BLOCK.has(w.parts[q].seg.type) }));
  for (const b of bounds) {
    if (b.block) continue;
    const near = lines.filter((l) => !used.has(l)).reduce((x, l) => (Math.abs(l - b.t) < Math.abs(x - b.t) ? l : x), Infinity);
    if (Math.abs(near - b.t) <= SNAP) { b.t = near; used.add(near); }
  }
  // The blocks of lanes and shoulders, between the kept boundaries.
  const edges = [w.s, ...bounds.filter((b) => !b.block).map((b) => b.t), w.e];
  const groups = [];
  let gi = 0;
  for (let q = 0; q < w.parts.length; q++) {
    if (q > 0 && !bounds[q - 1].block) gi++;
    (groups[gi] ??= []).push(w.parts[q]);
  }
  const segs = [];
  let changed = false;
  for (const [g, list] of groups.entries()) {
    const s = edges[g], e = edges[g + 1];
    // A block of lanes whose outer boundary moved to a line keeps the rules' proportions, so the move is shared by
    // all of it (street database 11. 12. 2026: Czartoryskigasse in Vienna, the parked cars' edge 0.57 m from the rules' took it
    // all from the lane beside, 2.2 + 2.77 m). ?off=lanespread: only the outer parts change.
    const spread = list.length > 1 && list.every((p) => p.seg.type === "lane") && !P.off?.has("lanespread");
    const k = spread ? (e - s) / (list.at(-1).e - list[0].s) : 1;
    const keep = () => list.forEach((p, q) => segs.push({ ...p.seg, width: +(spread ? (p.e - p.s) * k : (q === list.length - 1 ? e : p.e) - (q === 0 ? s : p.s)).toFixed(2) }));
    if (!list.every((p) => BLOCK.has(p.seg.type))) { keep(); if (Math.abs(s - list[0].s) > 0.01 || Math.abs(e - list.at(-1).e) > 0.01) changed = true; continue; }
    const inside = lines.filter((l) => !used.has(l) && l > s + 0.3 && l < e - 0.3);
    if (!inside.length) { lastWhy ||= "jiné části, čáry jen na hranách"; keep(); continue; }
    const cuts = [s, ...inside, e], pieces = cuts.slice(1).map((x, q) => ({ s: cuts[q], e: x, w: x - cuts[q] }));
    // At a kerb (the roadway's own edge) a piece up to 2.5 m is a shoulder (a sliver under EDGE_MIN joins its neighbour);
    // anything else must be a lane (2.5–4.75 m), or the block stays as the rules drew it.
    const atKerb = (p) => Math.abs(p.s - w.s) < 0.01 || Math.abs(p.e - w.e) < 0.01;
    const kinds = pieces.map((p) => (atKerb(p) && p.w < EDGE_MIN ? "join" : atKerb(p) && p.w < LANE_MIN ? "shoulder" : p.w >= LANE_MIN && p.w <= LANE_MAX ? "lane" : null));
    if (kinds.includes(null) || pieces.length < 2) { lastWhy ||= "jiné části, kus není pruh"; keep(); continue; }
    // ČÚZK: a shoulder only where both kerbs of the roadway have one (as in measured()).
    if (!fine && pieces.length > 2) {
      const ends = [0, kinds.length - 1].filter((q) => kinds[q] === "shoulder" && atKerb(pieces[q]));
      const kerbs = [0, kinds.length - 1].filter((q) => atKerb(pieces[q]));
      if (ends.length === 1 && kerbs.length === 2) kinds[ends[0]] = "join";
    }
    // A sliver at a kerb (only the first or the last piece can be one) widens its neighbour.
    if (kinds[0] === "join") { pieces[1].s = pieces[0].s; pieces[1].w = pieces[1].e - pieces[1].s; }
    if (kinds.at(-1) === "join") { const o = pieces.at(-2); o.e = pieces.at(-1).e; o.w = o.e - o.s; }
    const keepPieces = pieces.filter((_, q) => kinds[q] !== "join"), keepKinds = kinds.filter((x) => x !== "join");
    if (keepPieces.some((p, q) => keepKinds[q] === "lane" && p.w > LANE_MAX)) { lastWhy ||= "jiné části, pruh moc široký"; keep(); continue; }
    // The lanes take what the rules' lanes had: in order when there are as many, else from the lane they overlap most.
    const oldLanes = list.filter((p) => p.seg.type === "lane"), newLanes = keepKinds.filter((x) => x === "lane").length;
    let li = 0;
    keepPieces.forEach((p, q) => {
      if (keepKinds[q] === "shoulder") { segs.push({ type: "shoulder", width: +p.w.toFixed(2), source: "orthophoto" }); return; }
      const from = oldLanes.length === newLanes ? oldLanes[li] : oldLanes.reduce((b, o) => (Math.min(o.e, p.e) - Math.max(o.s, p.s) > Math.min(b.e, p.e) - Math.max(b.s, p.s) ? o : b), oldLanes[0] || list[0]);
      li++;
      const seg = { ...(from?.seg || { type: "lane" }), type: "lane", width: +p.w.toFixed(2), source: "orthophoto" };
      if (oldLanes.length !== newLanes) delete seg.turn; // the arrows belonged to the lanes as the rules drew them
      segs.push(seg);
    });
    changed = true;
  }
  return changed ? segs : null;
}
