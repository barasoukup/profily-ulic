// The kerbs of the carriageway read by a trained model (Bára 18. 11. 2026, a trial: ?ai=1; evaluation/ai-segmentation/).
// Only where the profile is the estimate from the orthophoto and OSM (ortho-osm.js) and only the carriageway's two
// kerbs: there the model did better than the rules (target area: kerbs within 0.5 m 43 % against 25 %, Brno 52 % against
// 43 %); sidewalks, green and parking stay the estimate's.
// The model: a U-Net with a MobileNetV3 encoder (timm, Apache 2.0) taught on the surface maps of Prague (MTVU, © IPR
// Praha), Vienna (FMZK, Stadt Wien – data.wien.gv.at, CC BY 4.0), Berlin and Hamburg, run in the browser by
// onnxruntime-web (MIT, app/public/ort/). Its input: a north-up square of 83.2 m around the cut, 416 px (20 cm),
// the orthophoto and eight channels of OSM drawn on it (evaluation/ai-segmentation/train.py osm_channels: streets,
// the street's width as OSM suggests it, paths, cycle ways, tram tracks, buildings, green, parking); its output five
// kinds per pixel (carriageway, sidewalk, green, building, other), and a second output, parking (a small branch of its
// own on the frozen encoder, learnt on the maps of Vienna, Berlin and Hamburg, which tell parking apart; parkFromAi). Across the cut every 20 cm, the majority of three
// lines 3 m apart; the carriageway is the run nearest the axis (gaps to 0.6 m bridged, within 4 m of it), as
// evaluation/ai-segmentation/compare.py measured it.
import { orthoPatch } from "./lanes-ortho.js";
import { flag } from "./flags.js";
import { staleImport } from "./stale.js";
import { dropLanes } from "./derive/directions.js";
import { P } from "./ortho/settings.js";

const HALF = 41.6, PX = 416, R = 6378137;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
const HINTS = ["road", "road-width", "foot", "cycle", "tram", "building", "green", "parking"];
const ROAD_M = { motorway: 7.5, trunk: 7, primary: 7, secondary: 6.5, tertiary: 6, unclassified: 5, residential: 5, living_street: 4, service: 3.5, busway: 3.5 };
const WIDTH = { road: 1.2, foot: 1.0, cycle: 1.0, tram: 1.5 };
const ROADS = new Set(["motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "service",
  "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link", "busway", "road"]);
const FOOT = new Set(["footway", "path", "pedestrian", "steps", "track", "bridleway", "corridor"]);
const GREEN = (t) => ["grass", "meadow", "village_green", "forest", "cemetery", "allotments", "recreation_ground", "flowerbed"].includes(t.landuse)
  || ["park", "garden", "playground", "pitch"].includes(t.leisure) || ["wood", "scrub", "grassland", "heath"].includes(t.natural);
const STEP = 0.2, LINES = [-3, 0, 3], CARRIAGE = 0;
// Parking (Bára 20. 11. 2026): the model's second output, its probability averaged over 40 m along the street.
const HLINES = [-6, -4, -2, 0, 2, 4, 6];
const PLINES = Array.from({ length: 21 }, (_, k) => -20 + 2 * k);

const merc = (lon, lat) => [(R * lon * Math.PI) / 180, R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];

// Which hint an OSM element gives (evaluation/ai-segmentation/osm.mjs kind: the same, the model learnt from it).
export function kind(e) {
  const t = e.tags || {};
  if (t.tunnel && t.tunnel !== "no") return null;
  if (Number(t.layer) < 0 || Number(t.level) < 0) return null;
  if (e.type === "way") {
    if (t.railway === "tram") return "tram";
    if (t.highway === "cycleway") return "cycle";
    if (FOOT.has(t.highway)) return "foot";
    if (ROADS.has(t.highway)) return "road";
  }
  if (e.type === "area") {
    if (t.building) return "building";
    if (t.amenity === "parking") return "parking";
    if (t.highway === "pedestrian" || t["area:highway"]) return "foot";
    if (GREEN(t)) return "green";
  }
  return null;
}

let session = null;
// The download of the library and the model (once, about 7 MB packed; Bára 19. 11. 2026: the first estimated cut
// seemed stuck): its progress for the status line (onAiProgress), and whether it is ready (aiReady).
const SIZES = { wasm: 11210254, model: 5470211 }; // unpacked bytes (what the stream gives); only for the share shown
const got = { wasm: 0, model: 0, hat: 0 };
let progressFn = null, ready = false;
export const onAiProgress = (fn) => { progressFn = fn; };
export const aiReady = () => ready;
const report = () => progressFn?.(Math.min(0.99, (got.wasm + got.model) / (SIZES.wasm + SIZES.model)));
// The files are kept in the Cache API: the page says the download is "only the first time" (Fable 1. 12. 2026: it came
// after every load, GitHub Pages lets the browser revalidate after 10 minutes). The files are the app's own, a new model
// has a new name (?aimodel) or a new cache name here.
const CACHE_NAME = "kerb-model-1";
const cacheOf = () => (globalThis.caches ? caches.open(CACHE_NAME).catch(() => null) : Promise.resolve(null));
// Is the model in the cache already (then the first-time message is not true).
export async function aiCachedAlready() {
  const c = await cacheOf();
  return !!(c && (await c.match(new URL(`./ai/${modelName()}.onnx`, import.meta.url).href).catch(() => null)));
}
const modelName = () => flag("aimodel")?.replace(/[^a-z0-9-]/gi, "") || "street";
async function download(url, part) {
  const c = await cacheOf();
  let r = await c?.match(url).catch(() => null);
  const fromNet = !r;
  if (fromNet) r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${url} ${r.status}`);
  if (fromNet) c?.put(url, r.clone()).catch(() => {});
  const reader = r.body.getReader(), chunks = [];
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got[part] += value.length; report(); }
  const out = new Uint8Array(got[part]);
  let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}
async function model() {
  session ??= (async () => {
    const ort = await import("./ort/ort.wasm.min.mjs").catch(staleImport);
    ort.env.wasm.wasmPaths = new URL("./ort/", import.meta.url).href;
    ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    // ?aimodel=kerbs-int8: another file in ai/ (comparing a smaller model on the same cuts).
    const name = modelName();
    const [wasm, bytes] = await Promise.all([download(new URL("./ort/ort-wasm-simd-threaded.wasm", import.meta.url).href, "wasm"),
      download(new URL(`./ai/${name}.onnx`, import.meta.url).href, "model")]);
    ort.env.wasm.wasmBinary = wasm;
    const s = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
    // ?aihatch=1: the hatch model (ai/street-hatch.onnx) beside it, read for its hatching output only; the kinds and the parking stay the model's above.
    const hs = flag("aihatch") === "1" ? await ort.InferenceSession.create(await download(new URL("./ai/street-hatch.onnx", import.meta.url).href, "hat"), { executionProviders: ["wasm"] }) : null;
    ready = true; progressFn?.(1);
    return { ort, s, hs };
  })().catch((err) => { session = null; got.wasm = got.model = got.hat = 0; throw err; });
  return session;
}

// The OSM hints drawn on the patch (box: Web Mercator, not shifted: the photo is), 0 or 1 per pixel and channel.
function hints(elements, box, lat) {
  const k = Math.cos((lat * Math.PI) / 180), s = PX / (box[2] - box[0]), pxM = s / k;
  const [x0, y0, x1, y1] = [box[0], box[1], box[2], box[3]], mx = (x1 - x0) * 0.2, my = (y1 - y0) * 0.2;
  const canvas = new OffscreenCanvas(PX, PX), g = canvas.getContext("2d");
  const layers = HINTS.map(() => new Uint8Array(PX * PX));
  const byKind = Object.fromEntries(HINTS.map((h) => [h, []]));
  for (const e of elements || []) {
    const kd = kind(e);
    if (!kd || !e.geometry?.length) continue;
    const pts = e.geometry.map((p) => merc(p.lon, p.lat));
    if (!pts.some(([x, y]) => x > x0 - mx && x < x1 + mx && y > y0 - my && y < y1 + my) && pts.length < 50) continue;
    byKind[kd].push({ e, pts: pts.map(([x, y]) => [(x - x0) * s, (y1 - y) * s]) });
  }
  const draw = (fill) => {
    const d = g.getImageData(0, 0, PX, PX).data, out = new Uint8Array(PX * PX);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4] >= 128 ? 1 : 0;
    g.clearRect(0, 0, PX, PX);
    return out;
  };
  const line = (pts, w) => { g.lineWidth = Math.max(1, Math.round(w * pxM)); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = "butt"; g.lineJoin = "miter";
  for (const [c, h] of HINTS.entries()) {
    g.clearRect(0, 0, PX, PX);
    if (h === "road-width") {
      for (const { e, pts } of byKind.road) if (pts.length >= 2) line(pts, (Number(e.tags?.lanes) || 0) * 3 || 2 * (ROAD_M[e.tags?.highway] ?? 5));
    } else {
      for (const { e, pts } of byKind[h]) {
        if (pts.length < 2) continue;
        if (h === "building" || h === "green" || h === "parking" || (h === "foot" && e.type === "area")) {
          if (pts.length >= 3) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
        } else line(pts, WIDTH[h]);
      }
    }
    layers[c] = draw();
  }
  return layers;
}

// The kinds along the cut: { ts, cls } (cls -1 outside the patch), or null (no photo, no model). frame, dir: the cut's
// (app.js; t across along the normal, u along dir); source: the orthophoto key (city.laneOrtho, country.laneOrtho).
export async function aiCut({ osm, frame, dir, source }) {
  const [lon, lat] = frame.toLonLat(0, 0);
  const [{ ort, s, hs }, photo] = await Promise.all([model(), orthoPatch({ source, lon, lat, half: HALF, px: PX })]);
  if (!photo) return null;
  const k = Math.cos((lat * Math.PI) / 180), [cx, cy] = merc(lon, lat), h = HALF / k;
  const box = [cx - h, cy - h, cx + h, cy + h];
  const osmL = hints(osm?.elements, box, lat), n = PX * PX, x = new Float32Array((3 + HINTS.length) * n), d = photo.img.data;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (d[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  osmL.forEach((l, c) => { for (let i = 0; i < n; i++) x[(3 + c) * n + i] = l[i]; });
  const out = await s.run({ image: new ort.Tensor("float32", x, [1, 3 + HINTS.length, PX, PX]) });
  const logits = out.logits.data, kinds = out.logits.dims[1], parking = out.parking?.data, hatching = (hs ? (await hs.run({ image: new ort.Tensor("float32", x, [1, 3 + HINTS.length, PX, PX]) })) : out).hatch?.data;
  const at = (row, col) => { let best = 0; for (let q = 1; q < kinds; q++) if (logits[q * n + row * PX + col] > logits[best * n + row * PX + col]) best = q; return best; };
  const normal = [-dir[1], dir[0]], ts = [], cls = [], park = [], hat = [];
  for (let i = 0; i <= 400; i++) {
    const t = -40 + i * STEP, votes = new Array(kinds).fill(0);
    let seen = 0;
    for (const u of LINES) {
      const [mx, my] = merc(...frame.toLonLat(normal[0] * t + dir[0] * u, normal[1] * t + dir[1] * u));
      const col = Math.floor(((mx - box[0]) / (box[2] - box[0])) * PX), row = Math.floor(((box[3] - my) / (box[3] - box[1])) * PX);
      if (row < 0 || col < 0 || row >= PX || col >= PX) continue;
      votes[at(row, col)]++; seen++;
    }
    ts.push(t); cls.push(seen ? votes.indexOf(Math.max(...votes)) : -1);
    if (parking) {
      let sum = 0, m = 0;
      for (const u of PLINES) {
        const [mx, my] = merc(...frame.toLonLat(normal[0] * t + dir[0] * u, normal[1] * t + dir[1] * u));
        const col = Math.floor(((mx - box[0]) / (box[2] - box[0])) * PX), row = Math.floor(((box[3] - my) / (box[3] - box[1])) * PX);
        if (row < 0 || col < 0 || row >= PX || col >= PX) continue;
        sum += 1 / (1 + Math.exp(-parking[row * PX + col])); m++;
      }
      park.push(m ? sum / m : -1);
    }
    if (hatching) { // the hatching class of the retrained model (?aihatch=1): its probability across the roadway's 12 m along the street
      let sum = 0, m = 0;
      for (const u of HLINES) {
        const [mx, my] = merc(...frame.toLonLat(normal[0] * t + dir[0] * u, normal[1] * t + dir[1] * u));
        const col = Math.floor(((mx - box[0]) / (box[2] - box[0])) * PX), row = Math.floor(((box[3] - my) / (box[3] - box[1])) * PX);
        if (row < 0 || col < 0 || row >= PX || col >= PX) continue;
        sum += 1 / (1 + Math.exp(-hatching[row * PX + col])); m++;
      }
      hat.push(m ? sum / m : -1);
    }
  }
  const res = { ts, cls, source: photo.source, ...(parking && { park }), ...(hatching && { hat }) };
  globalThis.__aiLast = res; // for checking (evaluation/ai-segmentation)
  return res;
}

// The carriageway nearest the axis (t of the clicked way) on the model's cut: { A, B } or null.
export function aiKerbs(cut, axis) {
  if (!cut) return null;
  const { ts, cls } = cut, runs = [];
  let start = null;
  for (let i = 0; i <= cls.length; i++) {
    const v = i < cls.length && cls[i] === CARRIAGE;
    if (v && start === null) start = i;
    else if (!v && start !== null) { runs.push([start, i - 1]); start = null; }
  }
  const merged = [];
  for (const r of runs) {
    if (merged.length && (r[0] - merged.at(-1)[1] - 1) * STEP <= 0.6 + 1e-9) merged.at(-1)[1] = r[1];
    else merged.push([...r]);
  }
  const gap = (r) => (ts[r[0]] <= axis && axis <= ts[r[1]] ? 0 : Math.min(Math.abs(ts[r[0]] - axis), Math.abs(ts[r[1]] - axis)));
  const near = merged.filter((r) => gap(r) <= 4).sort((a, b) => gap(a) - gap(b));
  if (!near.length) return null;
  const [i0, i1] = near[0];
  return { A: ts[i0] - STEP / 2, B: ts[i1] + STEP / 2 };
}

// The model's kind at t across the cut (the five of the model → the profile's: sidewalk, green, building, other,
// carriageway), or null outside the patch (ortho-osm.js aiSurf, a trial: ?aiplochy=1).
const FIVE = ["vozovka", "chodník", "zeleň", "building", "jiné"];
export function aiSurface(cut) {
  if (!cut) return null;
  const { ts, cls } = cut, t0 = ts[0], step = ts[1] - ts[0];
  return (t) => { const i = Math.round((t - t0) / step); return i >= 0 && i < cls.length && cls[i] >= 0 ? FIVE[cls[i]] : null; };
}

// The model's parking probability at t across the cut, or null (outside the patch, a model without parking).
export function aiParking(cut) {
  if (!cut?.park) return null;
  const { ts, park } = cut, t0 = ts[0], step = ts[1] - ts[0];
  return (t) => { const i = Math.round((t - t0) / step); return i >= 0 && i < park.length && park[i] >= 0 ? park[i] : null; };
}

// The metres of the roadway between s and e (t across the cut) the hatch model marks as hatching (probability of 0.5 or more),
// 0 without the model's hatch output (lanes.js lanesByWidth: they are no lanes).
export function hatchMetres(cut, s, e) {
  if (!cut?.hat) return 0;
  const { ts, hat } = cut, t0 = ts[0], step = ts[1] - ts[0];
  let n = 0;
  for (let t = Math.min(s, e); t < Math.max(s, e); t += step) { const i = Math.round((t - t0) / step); if (hat[i] >= 0.5) n++; }
  return n * step;
}

// Parking at the outer kerbs of an estimated profile as the model sees it (Bára 20. 11. 2026: the parking branch learnt
// on the surface maps of Vienna, Berlin and Hamburg, which tell parking apart; hand-labelled sides of Brno: 20 of 37
// rows of cars found, 2 false of 83, against the estimate's 12 and 4). At each outer kerb the band where the probability
// stays at PARK_ON or more (gaps to 0.4 m), starting within 0.6 m of the kerb: inside the roadway it takes the strip at
// the kerb (a shoulder first, a lane only while LANE_LEFT stays); outside it, a sidewalk, paved area or green at the
// kerb gives its strip to cars standing on the kerb. A parallel strip the law estimated where the model sees no cars
// (below PARK_OFF in the 2.5 m at the kerb) goes back to the roadway. Parking the data put there stays.;
// skip.old (?off=parkshare): the strip back to the lane beside it only, and the law's strip kept where the model sees
// other cars (before 25. 11. 2026).
// laneCounted: the least lane beside the model's cars where OSM counts the lanes (lanes=2 and more): Avenue de la Corse in
// Marseille has 5.4 m between its rows of cars and lanes=2, the profile had one lane of 4 m and a shoulder (the street database
// 25. 12. 2026). ?off=countedlanes: laneLeft there too.
export const PARK = { on: 0.4, off: 0.2, minW: 1.6, laneLeft: 2.75, laneCounted: 2.5, road: 3 };
const STRADDLE = { beyond: 2, walk: 0.9 }; // m: the most of a row beyond a measured kerb, the least sidewalk left beside it
const ROADISH = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed", "tram_lane", "shoulder", "cycle_lane", "advisory_cycle_lane", "access_road", "parking"]);
const KERBSIDE = new Set(["sidewalk", "paved_area", "green"]);
const MEDIAN_GREEN = new Set(["green", "tree_row", "median"]);
const r2 = (x) => Math.round(x * 100) / 100;
function stallOf(w) {
  if (w < 3.2) return { orient: "parallel", width: Math.min(Math.max(w, 2), 2.5) };
  if (w < 4.4) return { orient: "angled", width: r2(w) };
  return { orient: "perpendicular", width: r2(Math.min(w, 5.5)) };
}
// Where parking data exist, they decide, not the model (Bára 20. 11. 2026): a cut in a paid parking zone or with the
// city's parking sections near it is left alone (`all`), and so is a side whose OSM way tags its parking, a no too
// (`hi`: the side at larger t, the profile's L; `lo`: the other). parkSkip gives them from the way's tags.
const PARK_KEYS = (side) => [`parking:${side}`, "parking:both", `parking:lane:${side}`, "parking:lane:both", `parking:${side}:restriction`, "parking:both:restriction",
  `parking:condition:${side}`, "parking:condition:both"];
// How many of the run's lanes (had) stay on what the cars leave (w): the lesser width counts only up to OSM's own number
// (Brostykkevej in Copenhagen drew three for lanes=2; the street database 25. 12. 2026).
const lanesBeside = (w, had, counted) => {
  const hold = (each) => Math.floor(w / each + 1e-9);
  return Math.max(1, Math.min(had, Math.max(hold(PARK.laneLeft), Math.min(counted || 0, hold(PARK.laneCounted)))));
};
export function parkSkip(tags = {}, alongWay = true, data = false) {
  const tagged = (side) => PARK_KEYS(side).some((k) => tags[k] !== undefined);
  return { all: !!data, hi: tagged(alongWay ? "left" : "right"), lo: tagged(alongWay ? "right" : "left"), counted: !P.off?.has("countedlanes") && +tags.lanes >= 2 ? +tags.lanes : 0 };
}
// In a surface map's roadway (skip.straddle): a row the model sees on both sides of the map's kerb stands half on the sidewalk,
// when it leaves a way to walk there (Van Halewijnlaan in The Hague, a visitor's correction of 15. 12. 2026; ?off=kerbrow).
const straddles = (skip, a, b, N) => !!skip.straddle && a >= 0.6 && b >= 0.6 && b <= STRADDLE.beyond && N?.type === "sidewalk" && N.width - b >= STRADDLE.walk;
export function parkFromAi(result, pAt, skip = {}) {
  if (!pAt || skip.all || !result?.segments?.length || !result.extent) return 0;
  const segs = result.segments;
  // Screen order runs from extent[1] down: segment k spans [hi - w, hi].
  const lay = () => { let t = result.extent[1]; return segs.map((s) => { const r = { s: t - s.width, e: t }; t -= s.width; return r; }); };
  // How far the run of PARK.on or more reaches from the kerb toward sg (+1: larger t), gaps to 0.4 m bridged; it must
  // touch the kerb (within 0.6 m on either side, `touch`).
  const reach = (kerb, sg) => {
    let w = 0, gap = 0, started = false;
    for (let d = 0.1; d < 7; d += STEP) {
      const p = pAt(kerb + sg * d);
      if (p === null) break;
      if (p >= PARK.on) { started = true; w = d + STEP / 2; gap = 0; }
      else if (!started) { if (d > 0.6) return 0; }
      else if ((gap += STEP) > 0.4 + 1e-9) break;
    }
    return w;
  };
  const maxIn = (kerb, sg, to = 2.5) => { let m = 0; for (let d = 0.1; d < to; d += STEP) { const p = pAt(kerb + sg * d); if (p !== null) m = Math.max(m, p); } return m; };
  let changed = 0;
  // A strip the law estimated (segment k, its kerb on side sg) goes back to the roadway: shared evenly by the run's
  // driving lanes (evaluation/archive/unification: two lanes of 3.05 and 5.05 m where O had 4.05 and 4.05), else to the shoulder
  // or lane beside it. Whether it went.
  const back = (k, sg) => {
    const X = segs[k], Y = segs[sg < 0 ? k + 1 : k - 1];
    if (!Y || (Y.type !== "lane" && Y.type !== "shoulder")) return false;
    let i0 = k, i1 = k;
    while (ROADISH.has(segs[i0 - 1]?.type)) i0--;
    while (ROADISH.has(segs[i1 + 1]?.type)) i1++;
    const lanes = segs.slice(i0, i1 + 1).filter((x) => x.type === "lane");
    if (Y.type === "lane" && lanes.length > 1 && !skip.old) {
      const each = r2(X.width / lanes.length);
      lanes.forEach((x, q) => { x.width = r2(x.width + (q === lanes.length - 1 ? X.width - each * (lanes.length - 1) : each)); });
    } else Y.width = r2(Y.width + X.width);
    segs.splice(k, 1);
    return true;
  };
  const ends = [];
  segs.forEach((s, k) => {
    if (!ROADISH.has(s.type)) return;
    if (!ROADISH.has(segs[k - 1]?.type)) ends.push({ X: s, sg: -1 }); // its high end (larger t) is a kerb; inward = lower t
    if (!ROADISH.has(segs[k + 1]?.type)) ends.push({ X: s, sg: 1 });
  });
  for (let { X, sg } of ends) {
    let k = segs.indexOf(X);
    if (k < 0) continue;
    if (sg < 0 ? skip.hi : skip.lo) continue;
    const out = k + sg, L = lay(), kerb = sg < 0 ? L[k].e : L[k].s, dirIn = sg < 0 ? -1 : 1;
    if (ROADISH.has(segs[out]?.type)) continue;
    // A kerb towards a median of green between two roadways: no cars stand there, in the roadway nor on the lawn (Bára
    // 27. 11. 2026, Avenue de l'Europe in Amiens: a 4.4 m row "half on the sidewalk" over the median, the model at 0.5
    // across lane and lawn; the orthophoto shows two lanes and grass; ortho-osm.js has no cars at a median kerb either).
    //.
    if (MEDIAN_GREEN.has(segs[out]?.type) && ROADISH.has(segs[out + sg]?.type)) continue;
    let a = reach(kerb, dirIn), b = reach(kerb, -dirIn);
    const N = segs[out];
    // Cars cannot stand in a row of trees or beyond the profile: what reaches there counts to the roadway (the kerb is
    // a little off; Charbulova in Brno).
    // skip.inside (a surface map's roadway, app.js mapFill): the map measured what lies beyond its kerb, only the cars in
    // the roadway count.
    if ((skip.inside && !straddles(skip, a, b, N)) || skip.noKerb) b = 0; // noKerb: a state that bans parking on the footpath (countries/<ISO>.js parkOnKerb)
    else if (!KERBSIDE.has(N?.type)) { a += b; b = 0; }
    if (a < 0.6 && b < 0.6) {
      // No cars at this kerb: a strip the law estimated goes back to the lane. In a surface map's roadway (inside) none
      // within 2.5 m past the strip either: the map's kerb need not sit on the orthophoto's (evaluation/archive/mapfill-cz:
      // Šatrova in Prague, MTVU's kerb 2.3 m beyond the one on the photo, the cars there read as none at the kerb).
      if (X.type === "parking" && X.source === "estimate" && !X.ai && maxIn(kerb, dirIn, skip.inside ? X.width + 2.5 : 2.5) < PARK.off && back(k, sg)) changed++;
      continue;
    }
    if (a + b < PARK.minW) continue;
    // A strip the law estimated where the model sees the cars stand otherwise (angled or perpendicular, or on the kerb):
    // the strip goes back to the roadway and the model's stall takes its place (evaluation/archive/unification, Slovakia: Trenčín
    // K výstavisku, Martin J. Mazúra, 5.4 m perpendicular rows drawn as 2 m parallel ones). Parallel cars in the roadway
    // keep the law's strip.
    if (X.type === "parking") {
      if (skip.old || X.source !== "estimate" || X.ai || (stallOf(a + b).orient === "parallel" && (b < 0.6 || skip.inside))) continue;
      const Y = segs[sg < 0 ? k + 1 : k - 1];
      if (!back(k, sg)) continue;
      X = Y;
      k = segs.indexOf(X);
    }
    if (a < 0.6) a = 0; // the cars stand beyond the kerb
    if (b < 0.6) b = 0; // in the roadway
    const st = stallOf(a + b), k2 = st.width / (a + b);
    a = r2(a * k2); b = r2(b * k2);
    if (b && N.width < b - 0.3) continue;
    // The roadway's part: a shoulder at the kerb first, then the run's driving lanes share what is left (at least
    // PARK.road; as many lanes as keep PARK.laneLeft, at least one).
    let lanes = [];
    if (a) {
      if (X.type !== "shoulder" && X.type !== "lane") continue;
      let i0 = k, i1 = k;
      while (ROADISH.has(segs[i0 - 1]?.type)) i0--;
      while (ROADISH.has(segs[i1 + 1]?.type)) i1++;
      lanes = segs.slice(i0, i1 + 1).filter((x) => x.type === "lane");
      const fromX = X.type === "shoulder" ? Math.min(X.width, a) : 0, need = r2(a - fromX), total = lanes.reduce((q, x) => q + x.width, 0);
      if (need > 0 && (!lanes.length || total - need < PARK.road - 1e-6)) continue;
      X.width = r2(X.width - fromX);
      if (need > 0) {
        const n = lanesBeside(total - need, lanes.length, skip.counted), each = r2((total - need) / n);
        // The one lane left of a two-way run goes both ways; of a one-way carriageway's lanes (all one direction) it keeps
        // its direction (Bára 27. 11. 2026, Avenue de l'Europe in Amiens: the lane read "↑↓" and the sign pointed the wrong
        // way).
        const oneDir = new Set(lanes.map((x) => x.dir ?? "forward")).size === 1;
        lanes.forEach((x, q) => { if (q < n) { x.width = q === n - 1 ? r2(total - need - each * (n - 1)) : each; if (n === 1 && lanes.length > 1 && !oneDir) delete x.dir; } });
        dropLanes(segs, lanes, n);
      }
    }
    const stall = { type: "parking", width: r2(a + b), orient: st.orient, source: "estimate", ai: true, ...(b && { position: a ? "half_on_kerb" : "on_kerb" }) };
    if (b) {
      if (N.width - b < 0.8) { stall.width = r2(a + N.width); segs.splice(segs.indexOf(N), 1); }
      else N.width = r2(N.width - b);
    }
    if (X.type === "shoulder" && X.width < 0.3) { stall.width = r2(stall.width + X.width); segs.splice(segs.indexOf(X), 1); }
    // At the kerb: at the run's high end before its first part, at the low end after its last.
    const run = [X, ...lanes].map((x) => segs.indexOf(x)).filter((q) => q >= 0);
    if (sg < 0) segs.splice(Math.min(...run), 0, stall); else segs.splice(Math.max(...run) + 1, 0, stall);
    changed++;
  }
  return changed;
}

// The law's strips and the model (Bára 25. 11. 2026, evaluation/archive/unification/slovakia-parking; ?off=lawlanes: as before). A
// strip the law estimated lying in the roadway before the lanes are measured hides the orthophoto's lines (lanes-ortho.js
// measured() wants only lanes and shoulders), and it was judged on the whole roadway, before the model's cars (a row
// across the kerb) took their part of it. Where the model reads the cut, the lanes are measured on the profile without
// the law's strips; layLaw lays a strip where the model sees a row of parallel cars there (sure), the model's other cars
// follow (parkFromAi), and then layLaw lays the strips of the kerbs the model is in doubt about, while the law's free
// width is left beside what is there by then.
// lawKerbs: the kerbs of the law's strips, [{ t, sg }] (sg -1: the roadway's high end, +1: its low end).
export function lawKerbs(result) {
  const out = [];
  if (!result?.segments?.length || !result.extent) return out;
  let t = result.extent[1];
  result.segments.forEach((s, k, segs) => {
    if (isLaw(s)) {
      if (!ROADISH.has(segs[k - 1]?.type)) out.push({ t, sg: -1 });
      else if (!ROADISH.has(segs[k + 1]?.type)) out.push({ t: t - s.width, sg: 1 });
    }
    t -= s.width;
  });
  return out;
}
const isLaw = (s) => s.type === "parking" && s.source === "estimate" && !s.ai;
const LAW_W = 2; // the law's parallel strip (derive.js GUESS_PARK_W)
// The run of roadway parts around segment k: [first, last].
function roadRun(segs, k) {
  let a = k, b = k;
  while (ROADISH.has(segs[a - 1]?.type)) a--;
  while (ROADISH.has(segs[b + 1]?.type)) b++;
  return segs.slice(a, b + 1);
}
// Each driving lane of the list gets an equal share of the change dw.
function shareLanes(lanes, dw) {
  const total = r2(lanes.reduce((q, x) => q + x.width, 0) + dw), each = r2(total / lanes.length);
  lanes.forEach((x, q) => { x.width = q === lanes.length - 1 ? r2(total - each * (lanes.length - 1)) : each; });
}
// A lane with a shared-lane marking is a driving lane like any other (Naglergasse in Graz, Rua António Cândido in Lisbon:
// the only lane of the street; evaluation/archive/unification/measure2).
const LAW_LANE = new Set(["lane", "sharrow_lane"]);
const free = (run) => run.filter((x) => LAW_LANE.has(x.type) || x.type === "shoulder").reduce((q, x) => q + x.width, 0);
const LAW_LANE_MIN = 2.5; // the narrowest lane beside the strip (derive.js MIN_LANE)
// Lays a law's strip back at the kerbs where the model is sure a row of parallel cars stands (sure), else where it is in
// doubt (neither sure of cars nor of none, PARK.off; a side OSM tags, skip, is not the model's to decide), while
// need(lanes) stays free beside it: the shoulder at the kerb gives first, then an estimated one, then the lanes evenly.
// A bike lane at the kerb stays inside the strip. Returns the number laid.
export function layLaw(result, kerbs, pAt, need, { sure = false, inside = false, skip = {}, rows = [] } = {}) {
  const segs = result.segments;
  let laid = 0;
  for (const { t, sg } of kerbs) {
    let at = result.extent[1], k = -1;
    segs.forEach((s, i) => {
      const hi = at, lo = at - s.width;
      at = lo;
      if (ROADISH.has(s.type) && !ROADISH.has(segs[sg < 0 ? i - 1 : i + 1]?.type) && Math.abs((sg < 0 ? hi : lo) - t) < 1) k = i;
    });
    const X = segs[k], d = sg < 0 ? -1 : 1;
    if (!X || !(LAW_LANE.has(X.type) || ["shoulder", "cycle_lane", "advisory_cycle_lane"].includes(X.type))) continue;
    const most = (from, to) => { let m = 0; for (let q = from; q < to; q += STEP) { const p = pAt(t + d * q); if (p !== null) m = Math.max(m, p); } return m; };
    const cars = most(0.1, inside ? LAW_W + 2.5 : 2.5), tagged = sg < 0 ? skip.hi : skip.lo;
    // Parallel cars in the roadway: the model sees them in the strip, not beyond it nor on the kerb.
    if (sure ? tagged || most(0.1, 2.5) < PARK.on || most(3.2, 4) >= PARK.on || most(-1, -0.6) >= PARK.on : cars < PARK.off && !tagged) continue;
    const run = roadRun(segs, k), lanes = run.filter((x) => LAW_LANE.has(x.type));
    if (!lanes.length || free(run) - LAW_W < need(lanes.length) - 1e-6) continue;
    const give = [X, ...run.filter((x) => x !== X && x.source === "estimate")].filter((x) => x.type === "shoulder");
    let left = LAW_W;
    const takes = give.map((x) => { const w = Math.min(x.width, left); left = r2(left - w); return w; });
    if ((lanes.reduce((q, x) => q + x.width, 0) - left) / lanes.length < LAW_LANE_MIN - 1e-6) continue;
    give.forEach((x, q) => { x.width = r2(x.width - takes[q]); });
    if (left > 1e-6) shareLanes(lanes, -left);
    // How wide the model sees the row, for widenLaw.
    let row = 0;
    if (sure) for (let q = 0.1; q < 3.2; q += STEP) if ((pAt(t + d * q) ?? 0) >= PARK.on) row = q + STEP / 2;
    // At the kerb, outside X (or in its place); a shoulder eaten up goes, its rest to the strip or the lane beside it.
    const strip = { type: "parking", width: LAW_W, orient: "parallel", source: "estimate" };
    segs.splice(sg < 0 ? k : k + 1, 0, strip);
    if (row) rows.push({ strip, row: Math.min(row, 2.5) });
    for (const x of give) if (x.width < 0.3) { const to = x === X ? strip : lanes[0]; to.width = r2(to.width + x.width); segs.splice(segs.indexOf(x), 1); }
    laid++;
  }
  return laid;
}
// Lines of the orthophoto that make more lanes of a one-way street than the rules had, measured without the law's strips
// (the edge of a row of cars, a seam of the asphalt: Kraszewskiego in Kraków, Jesenského in Banská Bystrica, Bartoňova in
// Bratislava, most of them weak), would leave the law's strip no room: the split is decided with the parking known. Whether
// the rules' lanes (before) take more of the law's strips than the measured ones (after). The caller asks only where OSM
// does not count two lanes or more.
const lanesOf = (r) => r.segments.filter((x) => LAW_LANE.has(x.type)).length;
export function lawUnsplits(before, after, kerbs, pAt, need, skip = {}, inside = false) {
  if (lanesOf(after) <= lanesOf(before)) return false;
  const lays = (r) => {
    const c = structuredClone({ segments: r.segments, extent: r.extent });
    return layLaw(c, kerbs, pAt, need, { sure: true, skip }) + layLaw(c, kerbs, pAt, need, { inside, skip });
  };
  return lays(before) > lays(after);
}
// Once the other cars are drawn, a strip the model saw a row in (rows, from layLaw) is widened to the row (2–2.5 m, as
// parkFromAi draws its own), from the shoulder beside it first, while the lanes keep PARK.laneLeft each.
export function widenLaw(result, rows) {
  const segs = result.segments;
  for (const { strip, row } of rows) {
    const k = segs.indexOf(strip);
    if (k < 0) continue;
    const run = roadRun(segs, k), lanes = run.filter((x) => LAW_LANE.has(x.type));
    let more = r2(row - strip.width);
    for (const x of [segs[k - 1], segs[k + 1]]) {
      if (x?.type !== "shoulder" || more <= 1e-6) continue;
      const w = Math.min(x.width, more);
      x.width = r2(x.width - w); strip.width = r2(strip.width + w); more = r2(more - w);
    }
    if (lanes.length && more > 1e-6) {
      const w = r2(Math.min(more, lanes.reduce((q, x) => q + x.width, 0) - PARK.laneLeft * lanes.length));
      if (w > 0.05) { shareLanes(lanes, -w); strip.width = r2(strip.width + w); }
    }
    for (const x of [segs[k - 1], segs[k + 1]]) if (x?.type === "shoulder" && x.width < 0.3) { strip.width = r2(strip.width + x.width); segs.splice(segs.indexOf(x), 1); }
  }
}
