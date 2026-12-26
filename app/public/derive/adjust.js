// Adjustments of the finished parts: splitting two-way lanes, capping wide lanes, cycleways, tracks, shoulders.
import { country } from "../city.js";
import { P as ORTHO_P } from "../ortho-osm.js";
import { cycleOwnDir, isOnewayTags } from "./tags.js";
import { round } from "./geometry.js";
import { KRAJNICE_MIN, LANE_CAP, LANE_CAP_DEFAULT, sideTags } from "./lanes.js";

// A two-way street left with a single lane of 5 m or more (the orthophoto's lines found no centre line, or the
// estimate measured a wide roadway) has two lanes, one each way: the rule of 2 × 2.5 m from 5.0 m (Manuál C.2;
// 1000 Slovak cuts: 65 lanes over 4.6 m, most of them such). Not a zone (one paved roadway), a one-way street, a
// roundabout, a street with trams or of several roadways. The lanes keep the old one's source.
export const TWO_WAY_SPLIT = 5.0;
// Where the street's lanes are counted (OSM lanes ≥ 2, or a map's inventory a module adds to the way's tags) and parking
// stands beside the roadway, a two-way roadway of one lane is split from 4.0 m (Bára 24. 11. 2026, the USA pilot: DDOT
// counts two lanes of 8 ft on its local streets of 16 ft, and the roadway left beside the parking strips measured
// 4.25–4.55 m; all the judged cuts there had the strips). Without parking a roadway of 4.25 m is one lane (Odlehlá in
// Prague, evaluation/archive/unification/praha). ?off=pocetpruhu: 5.0 m.
export const TWO_WAY_SPLIT_COUNTED = 4.0;
export function splitTwoWayLane(segments, tags = {}) {
  // OSM lanes=1 on a two-way road is a single-lane road (passing places): kept.
  if (isOnewayTags(tags) || tags.junction === "roundabout" || tags.lanes === "1" || ["living_street", "pedestrian", "service", "track"].includes(tags.highway)) return 0;
  const lanes = segments.filter((s) => s.type === "lane");
  // A bus bay at the kerb is no lane of the roadway: the lane beside it is split as without it (Bubenečská in Prague, a stop
  // lane read with the lanes; ?off=baysplit: a bay keeps the lane whole).
  const bayOk = !ORTHO_P.off?.has("baysplit");
  if (lanes.length !== 1 || segments.some((s) => /^tram|^bus/.test(s.type) && !(bayOk && s.bay))) return 0;
  const lane = lanes[0];
  let i = segments.indexOf(lane), n = 1;
  // Where OSM counts two lanes or more, a shoulder of 1.5 m or more beside the single lane is the other lane: the
  // orthophoto took the centre line for an edge line (Hroboňova in Bratislava: lane 4.03 + shoulder 2.17 m, two-way
  // with trolley wires and no parked cars). Narrower shoulders from edge lines stay (Bára).
  // One shoulder only, the narrower one where both are that wide (Práznovská cesta: 2.27 | 3.9 | 3.43 m).
  if ((+tags.lanes || 0) >= 2) {
    const r = segments[i + 1]?.type === "shoulder" && segments[i + 1].width >= 1.5 ? segments[i + 1].width : Infinity;
    const l = segments[i - 1]?.type === "shoulder" && segments[i - 1].width >= 1.5 ? segments[i - 1].width : Infinity;
    if (r < Infinity && r <= l) n++;
    else if (l < Infinity) { i--; n++; }
  }
  const width = round(segments.slice(i, i + n).reduce((a, x) => a + x.width, 0));
  const beside = [segments[i - 1], segments[i + n]].some((x) => x?.type === "parking");
  const split = (+tags.lanes || 0) >= 2 && beside && !ORTHO_P.off?.has("lanecount") ? TWO_WAY_SPLIT_COUNTED : TWO_WAY_SPLIT;
  if (!(width >= split - 1e-6)) return 0;
  const half = round(width / 2);
  const { turn, ...rest } = lane;
  const [d0, d1] = country.leftHand ? ["forward", "backward"] : ["backward", "forward"];
  segments.splice(i, n, { ...rest, width: half, dir: d0 }, { ...rest, width: round(width - half), dir: d1 });
  // A bay beside runs the way the lane next to it runs.
  for (const [b, l] of [[i - 1, i], [i + 2, i + 1]]) if (segments[b]?.bay) segments[b].dir = segments[l].dir;
  return 1;
}

// A lane wider than the cap of its street by a shoulder or more (the orthophoto's lines measured a one-way street
// of 5.6–6.1 m as one lane; 1000 Slovak cuts): the cap's rule after them too (Bára: lane 4 m, local 4.5 m, the rest a
// shoulder, drawn from 1 m, an estimate). The shoulder goes to the lane's kerb side (both halves where both sides
// are kerbs and the rest is two shoulders); a lane between lanes stays. Not in a zone.
const DRIVE = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed", "tram_lane", "access_road", "shoulder", "cycle_lane", "advisory_cycle_lane", "tramway"]);

// A pedestrian zone is a sidewalk (Bára 17. 11. 2026: "pěší zóna je vlastně chodník, měla by se kreslit s lidmi, ne
// s auty"; a living street or a shared zone keeps its lane): the lanes and shoulders of a highway=pedestrian become
// sidewalk, joined with the sidewalks beside them. Trams, bicycles and parking stay. A roadway the technical map
// really draws there stays a lane (measured; Bára: "pokud je v datech fakt pruh, tak nakreslit, ale spíš se tomu
// vyhýbat"): only the estimate's lanes go. Returns the parts changed (?off=pesizona).
const ZONE_ROAD = new Set(["lane", "sharrow_lane", "shoulder", "access_road"]);
export function pedestrianZone(segments, tags = {}, { measured = false } = {}) {
  if (tags.highway !== "pedestrian" || measured || ORTHO_P.off?.has("pedzone")) return 0;
  let n = 0;
  for (const s of segments) if (ZONE_ROAD.has(s.type)) { s.type = "sidewalk"; delete s.dir; delete s.lanes; n++; }
  // What the estimate left unknown in a pedestrian zone (wider paving than it dares to call anything) is the zone's
  // own walking surface too.
  for (const s of segments) if (s.type === "unknown" && s.source !== "user") { s.type = "sidewalk"; n++; }
  if (!n) return 0;
  for (let i = segments.length - 1; i > 0; i--) {
    const [a, b] = [segments[i - 1], segments[i]];
    if (a.type === "sidewalk" && b.type === "sidewalk" && !a.items?.length && !b.items?.length) { a.width = +(a.width + b.width).toFixed(2); if (a.e !== undefined && b.e !== undefined) a.e = Math.max(a.e, b.e); segments.splice(i, 1); }
  }
  return n;
}

export function capWideLanes(segments, tags = {}) {
  if (["living_street", "pedestrian"].includes(tags.highway)) return 0;
  const cap = LANE_CAP[tags.highway] ?? LANE_CAP_DEFAULT;
  let n = 0;
  for (let i = segments.length - 1; i >= 0; i--) {
    const lane = segments[i];
    if (lane.type !== "lane" || !(lane.width - cap >= KRAJNICE_MIN - 1e-6)) continue;
    const nL = segments[i - 1], nR = segments[i + 1], isK = (x) => x?.type === "shoulder";
    const kerbL = !DRIVE.has(nL?.type) || isK(nL), kerbR = !DRIVE.has(nR?.type) || isK(nR);
    if (!kerbL && !kerbR) continue;
    const excess = round(lane.width - cap);
    // A shoulder already beside the lane takes the rest (no two shoulders side by side: Chorvátska, Viedenská).
    const into = isK(nR) ? nR : isK(nL) ? nL : null;
    if (into) {
      into.width = round(into.width + excess); into.source = "estimate";
      lane.width = cap; n++; continue;
    }
    const both = kerbL && kerbR && excess >= 2 * KRAJNICE_MIN - 1e-6;
    const sh = (w) => ({ type: "shoulder", width: round(w), source: "estimate" });
    const parts = both ? [sh(excess / 2), { ...lane, width: cap }, sh(excess - round(excess / 2))]
      : kerbR ? [{ ...lane, width: cap }, sh(excess)] : [sh(excess), { ...lane, width: cap }];
    segments.splice(i, 1, ...parts);
    n++;
  }
  return n;
}

// A cycle track OSM maps on its own across a part the profile only estimated (paved area, shoulder, unknown, green;
// a town's passport filler; 11 of 35 missing cycle tracks on 995 Slovak streets after fix 5: Pod Párovcami's 4.15 m
// shoulder, Wolkerova's paved area): a strip of its width (OSM width, else 2 m one-way, 2.5 m) cut out of the part about
// its line; scraps under 0.3 m go to it. Not where a bicycle part lies within 2 m. cross: [{ at (m from A), tags }].
const CARVE_BIKE = new Set(["paved_area", "shoulder", "unknown", "green"]);
const BIKE_PARTS = new Set(["cycle_track", "cycle_lane", "advisory_cycle_lane", "sidewalk_bikes", "shared_path", "bus_bike"]);
const isCycleWay = (t) => t.highway === "cycleway" || (["path", "footway"].includes(t.highway) && t.bicycle === "designated");
// A separate cycle track of OSM across an estimated lane at the roadway's outer edge (a sidewalk or another raised part beyond
// it): a protected cycle lane the estimate gave to the cars (Berlin, Müllerstraße: the left carriageway's two lanes of 4 m
// over its track, the right one's read by the orthophoto had it; the street database, 10. 12. 2026). The track goes to the
// edge, the roadway's estimated shoulders give way first, then its lanes down to LANE_KEEPS. Not over lanes the orthophoto
// or a map measured, nor where the roadway has no room. ?off=lanetrack: as before.
const LANE_EST = new Set(["osm", "estimate"]);
const PARK_TRACK = 4; // m: a map's parking strip at most this wide with an OSM cycle track in it is the track
function laneTrack(segments, i, x, c) {
  if (ORTHO_P.off?.has("lanetrack") || !LANE_EST.has(segments[i].source)) return false;
  // The roadway around the lane and the side of it that is the outer edge.
  let lo = i, hi = i;
  while (segments[lo - 1] && DRIVE.has(segments[lo - 1].type)) lo--;
  while (segments[hi + 1] && DRIVE.has(segments[hi + 1].type)) hi++;
  const block = segments.slice(lo, hi + 1);
  if (!block.every((s) => (s.type === "lane" || s.type === "shoulder") && LANE_EST.has(s.source))) return false;
  // The lane is the outermost one (only shoulders between it and the edge).
  const shouldersTo = (a, b) => segments.slice(a, b).every((x) => x.type === "shoulder");
  const edge = segments[lo - 1] && shouldersTo(lo, i) ? -1 : segments[hi + 1] && shouldersTo(i + 1, hi + 1) ? 1 : 0;
  if (!edge) return false;
  const w = parseFloat(String(c.tags.width || "").replace(",", ".")) || (c.tags.oneway === "yes" ? 2 : 2.5);
  const lanes = block.filter((s) => s.type === "lane");
  const total = block.reduce((a, s) => a + s.width, 0);
  if (total - w < lanes.length * LANE_KEEPS) return false;
  // The track's line must lie in the outer part of the roadway, within its width and a metre of the edge.
  const x0 = x - segments.slice(lo, i).reduce((a, s) => a + s.width, 0), from = edge < 0 ? c.at - x0 : x0 + total - c.at;
  if (from > w + 1) return false;
  let need = w;
  for (const s of block.filter((b) => b.type === "shoulder")) { const g = Math.min(s.width, need); s.width = round(s.width - g); need -= g; }
  const spare = lanes.reduce((a, s) => a + s.width - LANE_KEEPS, 0);
  let left = need;
  lanes.forEach((s, k) => {
    const give = k === lanes.length - 1 ? round(left) : round((need * (s.width - LANE_KEEPS)) / spare);
    s.width = round(s.width - give); left -= give;
  });
  // A shoulder too narrow to draw goes to the lanes beside it.
  for (const s of block.filter((b) => b.type === "shoulder" && b.width < KRAJNICE_MIN)) {
    const to = block[block.indexOf(s) + 1]?.type === "lane" ? block[block.indexOf(s) + 1] : block[block.indexOf(s) - 1];
    if (to?.type === "lane") to.width = round(to.width + s.width);
    s.width = 0;
  }
  const kept = block.filter((s) => s.width > 0);
  const track = { type: "cycle_track", width: round(w), source: "osm" };
  segments.splice(lo, hi - lo + 1, ...(edge < 0 ? [track, ...kept] : [...kept, track]));
  return true;
}
// ...and across the outer lane or bus lane no more than KERB_OFF inside the kerb, where a paved strip wide enough for it lies
// just beyond the kerb: the track is that strip, OSM's line or the kerb is drawn a little off (Ronda del Guinardó in Barcelona,
// Tyynenmerenkatu in Helsinki; the street database 22. 12. 2026). ?off=kerbtrack: no track.
const KERB_OFF = 1.5; // m
const WALK_KEEPS = 1.5; // m left to walk beside a track cut out of the sidewalk
function kerbTrack(segments, i, x, c) {
  if (ORTHO_P.off?.has("kerbtrack") || !["lane", "bus"].includes(segments[i].type)) return false;
  for (const [step, off] of [[-1, c.at - x], [1, x + segments[i].width - c.at]]) {
    const strip = segments[i + step];
    const want = parseFloat(String(c.tags.width || "").replace(",", ".")) || (c.tags.oneway === "yes" ? 2 : 2.5);
    // An estimated sidewalk with room for both: the track is its strip at the kerb (Avenida Fontes Pereira de Melo in Lisbon;
    // the street database 26. 12. 2026). ?off=kerbwalk: only paving.
    const walk = strip?.type === "sidewalk" && strip.source === "estimate" && c.tags.highway === "cycleway" && strip.width - want >= WALK_KEEPS && !ORTHO_P.off?.has("kerbwalk");
    if (off > KERB_OFF || !(strip?.type === "paved_area" || walk) || strip.width < TRACK_LEAST || BIKE_PARTS.has(segments[i + 2 * step]?.type)) continue;
    const width = strip.width - want < 0.3 ? strip.width : round(want), track = { type: "cycle_track", width, source: "osm" };
    const rest = width < strip.width ? [{ ...strip, width: round(strip.width - width) }] : [];
    segments.splice(i + step, 1, ...(step < 0 ? [...rest, track] : [track, ...rest]));
    return true;
  }
  return false;
}
// ...and in the parking at the kerb, or no more than KERB_OFF beyond it: a track between the parked cars and the sidewalk, OSM's
// line or the kerb is drawn a little off (Molesworth Street in Wellington; the street database 25. 12. 2026). Its width comes out of the sidewalk or paving the
// estimate has there, with WALK_KEEPS left to walk. Not where a map measured that strip. ?off=parkedtrack: no track.
function parkedTrack(segments, i, x, c) {
  if (ORTHO_P.off?.has("parkedtrack") || c.tags.highway !== "cycleway") return false;
  for (const step of [-1, 1]) {
    // The parking the line lies in, or the one beside the strip it lies in.
    const inside = segments[i].type === "parking", q = inside ? i : i - step, stall = segments[q], strip = segments[q + step];
    if (stall?.type !== "parking" || !["sidewalk", "paved_area"].includes(strip?.type) || strip.source !== "estimate") continue;
    const edge = step < 0 ? (inside ? x : x + segments[i].width) : (inside ? x + stall.width : x), out = step * (c.at - edge);
    if (out < -stall.width || out > KERB_OFF || BIKE_PARTS.has(segments[q + 2 * step]?.type)) continue;
    const told = parseFloat(String(c.tags.width || "").replace(",", ".")), width = round(told >= TRACK_LEAST ? told : c.tags.oneway === "yes" ? 2 : 2.5);
    if (strip.width - width < WALK_KEEPS) continue;
    strip.width = round(strip.width - width);
    segments.splice(step < 0 ? q : q + 1, 0, { type: "cycle_track", width, source: "osm" });
    return true;
  }
  return false;
}
export function carveCycleways(segments, cross = []) {
  let n = 0;
  for (const c of cross.filter((x) => isCycleWay(x.tags || {}))) {
    let x = 0, i = -1;
    for (let q = 0; q < segments.length; q++) { if (c.at > x && c.at < x + segments[q].width) { i = q; break; } x += segments[q].width; }
    if (i < 0) continue;
    const part = segments[i];
    if (part.type === "lane" && laneTrack(segments, i, x, c)) { n++; continue; }
    if (kerbTrack(segments, i, x, c)) { n++; continue; }
    if (parkedTrack(segments, i, x, c)) { n++; continue; }
    // A strip a map calls parking at the kerb, with a separate cycle track of OSM running in it, is that track with its
    // buffer (a visitor's report of 14. 12. 2026, L Street in Washington: the planimetrics' 3 m of parking at the north kerb
    // are the protected cycle lane with its posts; OSM's highway=cycleway lies in it, the street tags cycleway:left=separate).
    // Only up to PARK_TRACK wide (a wider one holds the parking too), only for a highway=cycleway (not a path or footway
    // open to bicycles), and not where a bicycle part lies within 2 m already (a track the map has, the OSM line a metre off
    // it: Fable's review of 14. 12. 2026). ?off=parktrack: the parking, as before.
    let y = 0;
    const near = segments.some((s) => { const s0 = y; y += s.width; return BIKE_PARTS.has(s.type) && s0 - 2 < c.at && c.at < y + 2; });
    if (part.type === "parking" && part.width <= PARK_TRACK && part.source !== "osm" && c.tags?.highway === "cycleway" && !near && !ORTHO_P.off?.has("parktrack")) {
      segments.splice(i, 1, { type: "cycle_track", width: part.width, source: "osm" });
      n++; continue;
    }
    // Green a map measured stays green (Ostrava, Na Jízdárně: the technical map's 2.15 m strip); a measured paved area
    // may hold the cycle track (Wolkerova: the passport's "other" area).
    const inMedian = part.type === "median" && part.source === "estimate" && !ORTHO_P.off?.has("mediantrack");
    if (!(CARVE_BIKE.has(part.type) || inMedian) || (part.type === "green" && ["dtm", "passport"].includes(part.source))) continue;
    if (near) continue;
    const w = Math.min(part.width, parseFloat(String(c.tags.width || "").replace(",", ".")) || (c.tags.oneway === "yes" ? 2 : 2.5));
    let a = Math.max(x, Math.min(c.at - w / 2, x + part.width - w)), b = a + w;
    if (a - x < 0.3) a = x;
    if (x + part.width - b < 0.3) b = x + part.width;
    const pieces = [];
    if (a - x > 0) pieces.push({ ...part, width: round(a - x) });
    pieces.push({ type: "cycle_track", width: round(b - a), source: "osm" });
    if (x + part.width - b > 0) pieces.push({ ...part, width: round(x + part.width - b) });
    segments.splice(i, 1, ...pieces);
    n++;
  }
  return n;
}
// A cycle track along the road that OSM maps only as a tag of the road (cycleway[:left|:right|:both]=track), not as a
// way of its own (the review of 24. 11. 2026: none of 76 cuts in Copenhagen had a cycle track, though 24 % of its streets
// tag one): on that side, just beyond the roadway's outer lane or parking, a cycle track of the OSM width (else
// country.trackWidth, else 2 m) cut out of the estimated parts there (a shoulder, sidewalk, paved area, unknown, green);
// never out of a map's own surfaces (source dtm, pasport), not where a bicycle part lies already at that edge. Its
// direction: the side's traffic, against it for opposite_track or cycleway:<side>:oneway=-1, none for oneway=no.
// along: the profile looks along the way's geometry (the way's left is the profile's left).
// The side's own direction (cycleOwnDir), else on a one-way street the cars', against it for a contraflow side, and on a
// two-way street the side's traffic, against it for opposite_track.
function trackDir(tags, st, pSide, along) {
  const own = cycleOwnDir(tags, st.osmSide, along);
  if (own) return own;
  const oneway = isOnewayTags(tags) && !ORTHO_P.off?.has("contradir");
  const base = oneway ? (tags.oneway !== "-1") === !!along : (pSide === "R") !== !!country.leftHand;
  const against = oneway ? st.contra : tags[`cycleway:${st.osmSide}`] === "opposite_track" || st.trackOneway === "-1";
  return base !== against ? "forward" : "backward";
}
// A strip of the map for cyclists with no direction, narrower than a two-way one, on the contraflow side of a one-way
// street open to cyclists both ways (Budovatelů in Roudnice nad Labem): it is ridden against the cars. ?off=contradir.
const TWO_WAY_TRACK = 2.5;
export function contraStrips(segments, tags = {}, along = true) {
  if (!isOnewayTags(tags) || tags["oneway:bicycle"] !== "no" || ORTHO_P.off?.has("contradir")) return 0;
  const cars = segments.findIndex((s) => OUTER_ROAD.has(s.type) && s.type !== "parking");
  if (cars < 0) return 0;
  // The contraflow side is the cars' left: the profile's left (low index) when they drive forward.
  const forward = (tags.oneway !== "-1") === !!along, step = forward !== !!country.leftHand ? -1 : 1;
  let q = step < 0 ? cars : segments.findLastIndex((s) => OUTER_ROAD.has(s.type) && s.type !== "parking");
  q += step;
  const strip = segments[q];
  if (!strip || !["cycle_track", "cycle_lane"].includes(strip.type) || strip.dir || strip.width >= TWO_WAY_TRACK) return 0;
  strip.dir = forward ? "backward" : "forward";
  return 1;
}

// A track beside the roadway's edge part, taken from what the lanes have over LANE_KEEPS; false where they have too little.
const LANE_KEEPS = 3, TRACK_LEAST = 1.5;
function trackFromLanes(segments, edge, step, want, dir) {
  const wide = segments.filter((s) => s.type === "lane" && s.width > LANE_KEEPS);
  const spare = wide.reduce((a, s) => a + s.width - LANE_KEEPS, 0);
  if (spare < TRACK_LEAST) return false;
  const width = round(Math.min(want, spare));
  let left = width;
  wide.forEach((s, i) => {
    const give = i === wide.length - 1 ? round(left) : round(width * (s.width - LANE_KEEPS) / spare);
    s.width = round(s.width - give); left -= give;
  });
  segments.splice(step > 0 ? edge + 1 : edge, 0, { type: "cycle_track", width, source: "estimate", dir });
  return true;
}

const TRACK_FROM = new Set(["shoulder", "sidewalk", "paved_area", "unknown", "green"]);
const OUTER_ROAD = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed", "tram_lane", "access_road", "parking"]);
export function trackAlongRoad(segments, tags = {}, along = true) {
  const first = segments.findIndex((s) => OUTER_ROAD.has(s.type)), last = segments.findLastIndex((s) => OUTER_ROAD.has(s.type));
  if (first < 0) return 0;
  let n = 0;
  // The right side first, so the left side's indices stay as found.
  for (const [pSide, edge, step] of [["R", last, 1], ["L", first, -1]]) {
    const st = sideTags(tags, pSide === "L" ? (along ? "left" : "right") : along ? "right" : "left");
    if (!st.track) continue;
    // A bicycle part already at that edge (a lane, a track from the map or a way of OSM carved before).
    const next = segments[edge + step];
    if (BIKE_PARTS.has(segments[edge]?.type) || BIKE_PARTS.has(next?.type) || BIKE_PARTS.has(segments[edge + 2 * step]?.type)) continue;
    const want = st.trackWidth > 0.5 && st.trackWidth < 6 ? st.trackWidth : country.trackWidth || 2;
    // The run of estimated parts beyond the edge that may give way.
    let q = edge + step, got = 0;
    const taken = [];
    while (got < want && segments[q] && TRACK_FROM.has(segments[q].type) && !["dtm", "passport"].includes(segments[q].source)) {
      taken.push(q); got += segments[q].width; q += step;
    }
    if (!taken.length || got < 0.5) continue;
    // The estimate's sidewalk there often holds the track too (the orthophoto shows no kerb between them: Børsgade,
    // Nordre Fasanvej): where no other sidewalk lies beyond, it keeps 1 m when the track still gets 0.8 m.
    const walkBeyond = segments.some((x, r) => (step > 0 ? r > taken.at(-1) : r < taken.at(-1)) && x.type === "sidewalk");
    const reserve = taken.some((r) => segments[r].type === "sidewalk") && !walkBeyond && got - 1 >= 0.8 ? 1 : 0;
    // The second track of a side-less tag (st.twin) would leave no sidewalk: it comes out of wide lanes instead (Bremerholm).
    if (st.twin && !reserve && taken.some((r) => segments[r].type === "sidewalk") && trackFromLanes(segments, edge, step, want, trackDir(tags, st, pSide, along))) { n++; continue; }
    const width = round(Math.min(want, got - reserve));
    const dir = st.trackOneway === "no" ? undefined : trackDir(tags, st, pSide, along);
    const track = { type: "cycle_track", width, source: st.trackWidth ? "osm" : "estimate", ...(dir && { dir }) };
    // What stays of the last part taken (scraps under 0.3 m go to the track).
    const lastQ = taken.at(-1), rest = round(got - width);
    const keep = rest >= 0.3 ? [{ ...segments[lastQ], width: rest }] : [];
    if (rest > 0 && rest < 0.3) track.width = round(got);
    const lo = Math.min(...taken), count = taken.length;
    segments.splice(lo, count, ...(step > 0 ? [track, ...keep] : [...keep, track]));
    n++;
  }
  return n;
}

// A roadway the orthophoto's lines cut into shoulders only, with no lane anywhere in the profile (995 Slovak streets:
// Pluhová 1.67 + 2.43 m, Topoľčianska 3.67 + 4.63 m): the shoulders side by side are the roadway, one lane under 5 m,
// a two-way street's two from 5 m, a one-way street's OSM lanes while each keeps 2.5 m.
export function lanesFromShoulders(segments, tags = {}) {
  if (segments.some((s) => DRIVE.has(s.type) && s.type !== "shoulder")) return 0;
  let i = segments.findIndex((s) => s.type === "shoulder");
  if (i < 0) return 0;
  let j = i;
  while (segments[j + 1]?.type === "shoulder") j++;
  const width = round(segments.slice(i, j + 1).reduce((a, s) => a + s.width, 0));
  if (width < 2.5) return 0;
  const oneway = isOnewayTags(tags);
  // One-way: OSM's lanes, else lanes of about 3.5 m; each at least 2.5 m.
  const n = oneway ? Math.max(1, Math.min(+tags.lanes || Math.round(width / 3.5), Math.floor(width / 2.5))) : width >= TWO_WAY_SPLIT ? 2 : 1;
  const src = segments[i].source;
  const lanes = Array.from({ length: n }, (_, q) => ({ type: "lane", width: round(q === n - 1 ? width - round(width / n) * (n - 1) : width / n), source: src,
    dir: oneway ? undefined : n === 2 ? ((q === 0) !== !!country.leftHand ? "backward" : "forward") : undefined }));
  segments.splice(i, j - i + 1, ...lanes);
  return 1;
}
