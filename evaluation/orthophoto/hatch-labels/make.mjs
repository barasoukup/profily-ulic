// Hand labels of hatching, parking and parked cars on the cached orthophotos (Bára 27. 11. 2026: the model of cars takes
// narrow hatching at the kerb for cars, Ostrava Výškovická; the veto of hatch-park did not work, so the parking branch is
// to learn hatching as a class of its own). Only the cached cuts of the orthophoto experiments (evaluation/orthophoto/data,
// the cut records in evaluation/<city>/data/ab-city-*), nothing from live services.
//   node evaluation/orthophoto/hatch-labels/make.mjs select     → data/selection.json (the cuts to label)
//   node evaluation/orthophoto/hatch-labels/make.mjs images     → data/img/<id>.png, data/index.json
//   node evaluation/orthophoto/hatch-labels/make.mjs masks      → data/mask/<id>.png, data/overlay/<id>.jpg, data/labelled.json
//   node evaluation/orthophoto/hatch-labels/make.mjs review     → review.html (20 for Bára's check)
//   SITE=http://localhost:5173/ node …/make.mjs patches        → data/patches/ (the model's format, OSM from the app's tiles)
// The label image: the street runs top to bottom (±15 m along), across it left (A) to right (B), 20 px = 1 m, a white
// tick every metre at the top and the bottom (a long one every 5 m) and on the left (along). Labels (LABELLING.md here)
// are rectangles in its pixels; masks are drawn in the same frame, so the training can warp them like the photo.
// EVAL_DATA points to the evaluation folder that holds the data (a worktree has none of its own).
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { decodePng } from "../../../app/public/dmvs.js";
import { HATCH_PARAMS, hatchBands } from "../../../app/public/lanes-ortho.js";
import { frameOf, strip, encodePng } from "../run.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const EVAL = process.env.EVAL_DATA || path.join(HERE, "..", "..");
const OUT = path.join(HERE, "data");
// data city, city of the cut records, folder of the cut records, the finest orthophoto the cache has
const SETS = [["praha", "praha", "ab-city-stejne", "ipr10"], ["brno", "brno", "ab-city-stejne", "brno25"], ["plzen", "plzen", "ab-city-stejne", "plzen10"],
  ["hradec", "hradec", "ab-city-stejne", "cuzk12"], ["hradec2", "hradec", "ab-city-stejne-samples-vdz", "cuzk12"],
  ["hradec3", "hradec", "ab-city-stejne-samples-srafy", "cuzk12"], ["ostrava", "ostrava", "ab-city-stejne", "cuzk12"]];
const RES = { ipr10: 0.1, brno25: 0.1, plzen10: 0.1, cuzk12: 0.125 }, SHIFT = { brno25: [1.06, 3.09] };
const CREDIT = { ipr10: "© IPR Praha (ortofoto 2024), CC BY 4.0", brno25: "© Statutární město Brno (ortofoto 2025), CC BY 4.0",
  plzen10: "© Statutární město Plzeň (ortofoto 2024)", cuzk12: "© ČÚZK (Ortofoto ČR), CC BY 4.0" };
const PXM = 20, ALONG = 15, PAD = 3, TARGET = 130;
// The loose detector of hatch-park (?srafyvolne=1): too loose for the app, right for finding cuts worth labelling.
const LOOSE = { coh: 0.35, wMin: 0.4, rhy: 0.3, centreShare: 0.25, sign: 0.8, side: 0 };

async function readCut([dataCity, abCity, abDir, key], n) {
  const r = JSON.parse(await fs.readFile(path.join(EVAL, abCity, "data", abDir, `${n}.json`), "utf8"));
  if (!r.a?.extent) return null;
  const file = path.join(EVAL, "orthophoto", "data", dataCity, "img", key, `${n}.png`);
  let img, meta;
  try { img = await decodePng(await fs.readFile(file)); meta = JSON.parse(await fs.readFile(file + ".json", "utf8")); } catch { return null; }
  const k = Math.cos((r.cut.lat * Math.PI) / 180), [sx, sy] = (SHIFT[key] || [0, 0]).map((v) => v / k);
  const bbox = [meta.bbox[0] - sx, meta.bbox[1] - sy, meta.bbox[2] - sx, meta.bbox[3] - sy];
  return { r, img, bbox, key };
}

async function cutsOf(set) {
  try { return (await fs.readdir(path.join(EVAL, set[1], "data", set[2]))).filter((f) => /^\d+\.json$/.test(f)).map((f) => +f.slice(0, -5)).sort((a, b) => a - b); } catch { return []; }
}

// Cuts the old hand labels (evaluation/orthophoto/labels/oznac-<set>-*.json) say have hatching or parking.
async function oldLabels() {
  const dir = path.join(HERE, "..", "labels"), out = {};
  for (const f of await fs.readdir(dir)) {
    const m = /^oznac-([a-z0-9]+)-/.exec(f);
    if (!m) continue;
    for (const [name, v] of Object.entries(JSON.parse(await fs.readFile(path.join(dir, f), "utf8")))) {
      const id = `${m[1]}-${name.split("-")[0]}`, o = (out[id] ??= { hatch: false, parking: false });
      o.hatch ||= (v.hatch || []).length > 0; o.parking ||= (v.parking || []).length > 0;
    }
  }
  return out;
}

async function select() {
  const old = await oldLabels(), saved = { ...HATCH_PARAMS }, rows = [];
  Object.assign(HATCH_PARAMS, LOOSE);
  for (const set of SETS) for (const n of await cutsOf(set)) {
    const c = await readCut(set, n);
    if (!c) continue;
    const ext = c.r.a.extent, st = strip(c.img, c.bbox, c.r.cut, ext[0] - PAD, ext[1] + PAD, RES[c.key]);
    const bands = hatchBands(st, ext[0], ext[1]), id = `${set[0]}-${n}`;
    const parked = (c.r.a.segments || []).some((s) => s.type === "parkovani");
    rows.push({ id, set: set[0], n, street: c.r.cut.name, highway: c.r.cut.highway, bands: bands.length, parked, oldHatch: !!old[id]?.hatch, oldPark: !!old[id]?.parking });
  }
  Object.assign(HATCH_PARAMS, saved);
  // Hatching first (old labels, then the loose detector), then parking as the cars' counterpart, then plain cuts as
  // controls (no hatch, no parking: the model must learn to say nothing there too), each city in turn.
  const rank = (x) => (x.street === "Výškovická" ? 0 : x.oldHatch ? 1 : x.bands ? 2 : x.oldPark || x.parked ? 3 : 4);
  const quota = { 1: 999, 2: 45, 3: 35, 4: 18 }, used = { 1: 0, 2: 0, 3: 0, 4: 0 }, pick = [];
  const byRank = [0, 1, 2, 3, 4].map((k) => rows.filter((x) => rank(x) === k));
  for (const [k, list] of byRank.entries()) {
    const rr = roundRobin(list);
    for (const x of rr) if (pick.length < TARGET && (k === 0 || used[k] < quota[k])) { pick.push({ ...x, why: ["Výškovická", "staré šrafy", "detektor šraf", "stání", "kontrola"][k] }); if (k) used[k]++; }
  }
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, "selection.json"), JSON.stringify(pick, null, 1));
  const by = {};
  for (const x of pick) { const b = (by[x.set] ??= {}); b[x.why] = (b[x.why] || 0) + 1; }
  console.log(rows.length, "cuts,", pick.length, "picked", JSON.stringify(by, null, 1));
}

// One of each city in turn (the sets are of different sizes; no city should fill the sample alone).
function roundRobin(list) {
  const by = new Map();
  for (const x of list) { if (!by.has(x.set)) by.set(x.set, []); by.get(x.set).push(x); }
  const out = [], q = [...by.values()];
  for (let i = 0; out.length < list.length; i++) for (const l of q) if (l[i]) out.push(l[i]);
  return out;
}

// The photo in the label frame (bilinear from the north-up crop), with the rulers.
function labelImage(c) {
  const ext = c.r.a.extent, s = ext[0] - PAD, e = ext[1] + PAD, f = frameOf(c.r.cut), [x0, y0, x1, y1] = c.bbox, R = 6378137;
  const W = Math.round((e - s) * PXM), H = 2 * ALONG * PXM, rgba = new Uint8Array(W * H * 4), { width: iw, height: ih } = c.img;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [lon, lat] = f.lonlat(s + (x + 0.5) / PXM, ALONG - (y + 0.5) / PXM);
    const mx = (R * lon * Math.PI) / 180, my = R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
    const fx = ((mx - x0) / (x1 - x0)) * iw - 0.5, fy = ((y1 - my) / (y1 - y0)) * ih - 0.5, o = (y * W + x) * 4;
    rgba[o + 3] = 255;
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    if (ix < 0 || iy < 0 || ix + 1 >= iw || iy + 1 >= ih) continue;
    for (let ch = 0; ch < 3; ch++) {
      const p = (yy, xx) => c.img.rgba[(yy * iw + xx) * 4 + ch];
      rgba[o + ch] = Math.round((p(iy, ix) * (1 - ax) + p(iy, ix + 1) * ax) * (1 - ay) + (p(iy + 1, ix) * (1 - ax) + p(iy + 1, ix + 1) * ax) * ay);
    }
  }
  const white = (x, y) => { const o = (y * W + x) * 4; rgba[o] = rgba[o + 1] = rgba[o + 2] = 255; };
  for (let m = 0; m * PXM < W; m++) for (let y = 0; y < (m % 5 ? 6 : 14); y++) { white(m * PXM, y); white(m * PXM, H - 1 - y); }
  for (let m = 0; m * PXM < H; m++) for (let x = 0; x < (m % 5 ? 6 : 14); x++) white(x, m * PXM);
  return { rgba, W, H, from: +s.toFixed(3) };
}

async function images() {
  const pick = JSON.parse(await fs.readFile(path.join(OUT, "selection.json"), "utf8")), index = [];
  await fs.mkdir(path.join(OUT, "img"), { recursive: true });
  for (const x of pick) {
    const set = SETS.find((s) => s[0] === x.set), c = await readCut(set, x.n), im = labelImage(c);
    await fs.writeFile(path.join(OUT, "img", `${x.id}.png`), encodePng(im.rgba, im.W, im.H));
    index.push({ id: x.id, set: x.set, n: x.n, street: x.street, highway: x.highway, why: x.why, source: c.key, credit: CREDIT[c.key],
      cut: { lat: c.r.cut.lat, lon: c.r.cut.lon, bearing: c.r.cut.bearing, wayId: c.r.cut.wayId }, from: im.from, along: ALONG, pxPerM: PXM, width: im.W, height: im.H });
  }
  await fs.writeFile(path.join(OUT, "index.json"), JSON.stringify(index, null, 1));
  console.log(index.length, "images in", path.join(OUT, "img"));
}

// Mask values: 0 nothing, 1 parking (the strip cars park in, with its cars), 2 hatching, 3 a parked car (inside parking),
// 4 a bus stop's zigzag (V 12c; Bára 29. 11. 2026: a stop, not the usual hatching; nobody parks there either);
// 255 where the photo is missing (black). Overlays for the review: parking blue, hatching yellow, stops magenta, cars red outline.
const CLASS = { stalls: 1, hatch: 2, stops: 4, cars: 3 };
async function readLabels() {
  const dir = path.join(HERE, "data", "labels"), all = {};
  for (const f of (await fs.readdir(dir)).filter((x) => x.endsWith(".json"))) Object.assign(all, JSON.parse(await fs.readFile(path.join(dir, f), "utf8")));
  return all;
}

function drawMask(lab, W, H, photo) {
  const mask = new Uint8Array(W * H);
  for (const kind of ["stalls", "hatch", "stops", "cars"]) for (const [a, b, c, d] of lab[kind] || []) {
    const xs = Math.max(0, Math.round(Math.min(a, b))), xe = Math.min(W, Math.round(Math.max(a, b))), ys = Math.max(0, Math.round(Math.min(c, d))), ye = Math.min(H, Math.round(Math.max(c, d)));
    for (let y = ys; y < ye; y++) for (let x = xs; x < xe; x++) mask[y * W + x] = CLASS[kind];
  }
  for (let i = 0; i < W * H; i++) if (!photo[i * 4] && !photo[i * 4 + 1] && !photo[i * 4 + 2]) mask[i] = 255;
  return mask;
}

function overlay(photo, mask, W, H) {
  const out = new Uint8Array(photo), COL = { 1: [60, 120, 255], 2: [255, 230, 0], 3: [255, 40, 40], 4: [230, 40, 230] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = mask[i], c = COL[v];
    if (!c) continue;
    const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || mask[i - 1] !== v || mask[i + 1] !== v || mask[i - W] !== v || mask[i + W] !== v;
    const a = edge ? 0.9 : v === 3 ? 0 : 0.35;
    for (let ch = 0; ch < 3; ch++) out[i * 4 + ch] = Math.round(photo[i * 4 + ch] * (1 - a) + c[ch] * a);
  }
  return out;
}

async function masks() {
  const index = JSON.parse(await fs.readFile(path.join(OUT, "index.json"), "utf8")), labels = await readLabels();
  for (const d of ["mask", "overlay"]) await fs.mkdir(path.join(OUT, d), { recursive: true });
  const tmp = path.join(OUT, "tmp.png"), done = [];
  for (const x of index) {
    const lab = labels[x.id];
    if (!lab) continue;
    const photo = (await decodePng(await fs.readFile(path.join(OUT, "img", `${x.id}.png`)))).rgba, mask = drawMask(lab, x.width, x.height, photo);
    const gray = new Uint8Array(x.width * x.height * 4);
    for (let i = 0; i < mask.length; i++) { gray[i * 4] = gray[i * 4 + 1] = gray[i * 4 + 2] = mask[i]; gray[i * 4 + 3] = 255; }
    await fs.writeFile(path.join(OUT, "mask", `${x.id}.png`), encodePng(gray, x.width, x.height));
    await fs.writeFile(tmp, encodePng(overlay(photo, mask, x.width, x.height), x.width, x.height));
    await promisify(execFile)("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "70", tmp, "--out", path.join(OUT, "overlay", `${x.id}.jpg`)]);
    done.push({ ...x, quality: lab.quality, note: lab.note, counts: { hatch: (lab.hatch || []).length, stalls: (lab.stalls || []).length, cars: (lab.cars || []).length, stops: (lab.stops || []).length } });
  }
  await fs.rm(tmp, { force: true });
  await fs.writeFile(path.join(OUT, "labelled.json"), JSON.stringify(done, null, 1));
  console.log(done.length, "masks of", index.length, "images");
}

// Bára checks a sample of 20 before any training (27. 11. 2026): hatching first (Výškovická always), then parking, then
// cuts with nothing labelled (whether something was missed), every city in turn. The page reads the pictures from data/
// (ignored by git), so it works only beside them.
async function review() {
  const done = JSON.parse(await fs.readFile(path.join(OUT, "labelled.json"), "utf8"));
  const kind = (x) => (x.street === "Výškovická" ? 0 : x.counts.hatch ? 1 : x.counts.stalls ? 2 : 3);
  const want = [1, 8, 6, 5], pick = [];
  for (const k of [0, 1, 2, 3]) pick.push(...roundRobin(done.filter((x) => kind(x) === k)).slice(0, want[k]));
  const rows = pick.map((x) => ({ id: x.id, street: x.street, highway: x.highway, credit: x.credit, quality: x.quality, note: x.note, counts: x.counts }));
  const tpl = await fs.readFile(path.join(HERE, "review.template.html"), "utf8");
  await fs.writeFile(path.join(HERE, "review.html"), tpl.replace("/*ROWS*/[]", JSON.stringify(rows)));
  console.log(rows.length, "cuts on review.html");
}

// The labelled crops in the model's own format (evaluation/ai-segmentation: a north-up square at 20 cm, jpg + json + OSM
// hints), for training its parking branch: data/patches/<id>.jpg, .json, .osm.json and .mask.png (the mask of masks()
// warped onto the square; 255 outside the labelled frame). PX 256 = 51.2 m: the cached photos are no wider.
const PPX = 256, PRES = 0.2;
const CITY_OF = { praha: "praha", brno: "brno", plzen: "plzen" };
async function patches() {
  globalThis.location ??= new URL(`${process.env.SITE || "http://localhost:5173/"}?osm=balik`); // the local server's packs (app/data/osm-pack)
  const { setCity, sources } = await import("../../ai-segmentation/labels-lib.mjs");
  const { hintsOf } = await import("../../ai-segmentation/osm.mjs");
  const index = JSON.parse(await fs.readFile(path.join(OUT, "labelled.json"), "utf8")), dir = path.join(OUT, "patches");
  await fs.mkdir(dir, { recursive: true });
  for (const x of index) {
    const set = SETS.find((s) => s[0] === x.set), c = await readCut(set, x.n);
    const mask = await decodePng(await fs.readFile(path.join(OUT, "mask", `${x.id}.png`)));
    const p = squareOf(x, c, mask);
    await fs.writeFile(path.join(dir, `${x.id}.mask.png`), encodePng(p.mask, PPX, PPX));
    await fs.writeFile(path.join(OUT, "tmp.png"), encodePng(p.rgb, PPX, PPX));
    await promisify(execFile)("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "92", path.join(OUT, "tmp.png"), "--out", path.join(dir, `${x.id}.jpg`)]);
    const meta = { id: x.set, n: x.id, lat: p.lat, lon: p.lon, box: p.box, half: (PPX * PRES) / 2, px: PPX, source: c.key };
    await fs.writeFile(path.join(dir, `${x.id}.json`), JSON.stringify(meta));
    setCity(CITY_OF[x.set] || "cesko");
    const j = await sources.osm(p.lat, p.lon, 60);
    await fs.writeFile(path.join(dir, `${x.id}.osm.json`), JSON.stringify(hintsOf(j.elements, p.box)));
  }
  await fs.rm(path.join(OUT, "tmp.png"), { force: true });
  console.log(index.length, "patches in", dir);
}

// The square around the middle of the labelled frame: each pixel's ground point → the photo (2 × 2 samples, as the
// browser's resampled WMS) and → the label frame (the mask, nearest).
function squareOf(x, c, labelMask) {
  const cut = c.r.cut, b = (cut.bearing * Math.PI) / 180, dir = [Math.sin(b), Math.cos(b)], normal = [-dir[1], dir[0]], R = 6378137;
  const kx = (R * Math.cos((cut.lat * Math.PI) / 180) * Math.PI) / 180, ky = (R * Math.PI) / 180;
  const tc = x.from + x.width / x.pxPerM / 2, E0 = normal[0] * tc, N0 = normal[1] * tc;
  const lon = cut.lon + E0 / kx, lat = cut.lat + N0 / ky, half = (PPX * PRES) / 2;
  const [bx0, by0, bx1, by1] = c.bbox, { width: iw, height: ih } = c.img;
  const rgb = new Uint8Array(PPX * PPX * 4), mask = new Uint8Array(PPX * PPX * 4);
  const photoAt = (E, N, ch) => {
    const lo = cut.lon + E / kx, la = cut.lat + N / ky, mx = (R * lo * Math.PI) / 180, my = R * Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360));
    const px = Math.floor(((mx - bx0) / (bx1 - bx0)) * iw), py = Math.floor(((by1 - my) / (by1 - by0)) * ih);
    return px < 0 || py < 0 || px >= iw || py >= ih ? -1 : c.img.rgba[(py * iw + px) * 4 + ch];
  };
  for (let r = 0; r < PPX; r++) for (let col = 0; col < PPX; col++) {
    const o = (r * PPX + col) * 4, E = E0 + (col + 0.5) * PRES - half, N = N0 + half - (r + 0.5) * PRES;
    rgb[o + 3] = mask[o + 3] = 255;
    for (let ch = 0; ch < 3; ch++) {
      let s = 0, n = 0;
      for (const [dx, dy] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) { const v = photoAt(E + dx, N + dy, ch); if (v >= 0) { s += v; n++; } }
      rgb[o + ch] = n ? Math.round(s / n) : 0;
    }
    const t = E * normal[0] + N * normal[1], u = E * dir[0] + N * dir[1];
    const lx = Math.floor((t - x.from) * x.pxPerM), ly = Math.floor((x.along - u) * x.pxPerM);
    const v = lx < 0 || ly < 0 || lx >= x.width || ly >= x.height ? 255 : labelMask.rgba[(ly * x.width + lx) * 4];
    mask[o] = mask[o + 1] = mask[o + 2] = v;
  }
  const box = [lon - half / kx, lat - half / ky, lon + half / kx, lat + half / ky];
  return { rgb, mask, lat, lon, box };
}

const cmd = process.argv[2];
if (cmd === "select") await select();
else if (cmd === "images") await images();
else if (cmd === "masks") await masks();
else if (cmd === "review") await review();
else if (cmd === "patches") await patches();
else console.log("make.mjs select | images | masks | review | patches");
