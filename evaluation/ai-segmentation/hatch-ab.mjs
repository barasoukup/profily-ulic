// Pictures for the blind A/B of the parking branch with hatching (Bára 29. 11. 2026, ?aimodel=street-hatch): for each cut
// two Node replay runs changed (hatch-diff.mjs), the photo the model itself saw (the recorded 416 px readback of ai-kerbs.js
// orthoPatch, played again here; nothing asked of any service) laid along the cut, ±15 m along the street, 10 px = 1 m,
// and the two profiles as bars under it in a random order (evaluation/lib/ab.js blindPairs; the key apart).
//   node evaluation/ai-segmentation/hatch-ab.mjs <out dir> <seed> <sample>:<diff.json> [--max=30]   (one sample a run)
// → <out dir>/<n>.png, items.json (what the judges get: per picture the parts of bar 1 and 2), key.json (which is which).
import fs from "node:fs";
import path from "node:path";
import { DATA } from "../replay/paths.mjs";
import { blindPairs } from "../lib/ab.js";
import { randomSubset } from "../lib/sample.js";
// run.mjs (encodePng) imports app modules: only after the player has set the page's address (?osm=balik is read at import).

const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [outDir, seed, ...lists] = args.filter((a) => !a.startsWith("--"));
const MAX = Number(opt("max") || 30), PX = 416, RES = 0.2, PXM = 10, ALONG = 15, PAD = 3, BAR = 28;
const COL = { pruh: [90, 90, 98], krajnice: [235, 140, 40], chodnik: [190, 190, 190], zelen: [60, 160, 60], cyklostezka: [200, 80, 80], cyklopruh: [200, 80, 80],
  parkovani: [80, 110, 230], plocha: [170, 150, 120], bus: [160, 60, 60], tramvaj: [150, 110, 60] };
fs.mkdirSync(outDir, { recursive: true });

let pool = [];
for (const l of lists) { const [sample, file] = l.split(":"); pool.push(...JSON.parse(fs.readFileSync(file, "utf8")).map((r) => ({ ...r, sample }))); }
pool = randomSubset(pool, MAX, Number(seed));

const { startPlayer } = await import("../replay/node-player.mjs");
// The address of node.mjs (the recording answers only what was asked with it); one sample per run of this script.
const { play } = await startPlayer({ data: DATA, search: `replay=play&run=ab&sample=${pool[0]?.sample}&lang=cs&osm=balik` });
const { encodePng } = await import("../orthophoto/run.mjs");
let photo = null;
const read = globalThis.OffscreenCanvas.prototype.read;
globalThis.OffscreenCanvas.prototype.read = function (x, y, w, h) {
  const r = read.call(this, x, y, w, h);
  if (this.kind === "image" && w === PX && h === PX) photo = r.data;
  return r;
};
const samples = {};
const pairs = [];
for (const [k, r] of pool.entries()) {
  samples[r.sample] ??= JSON.parse(fs.readFileSync(new URL(`../replay/${r.sample}.json`, import.meta.url), "utf8"));
  const all = samples[r.sample], p = all.find((x) => x.id === r.id), before = all[all.indexOf(p) - 1];
  if (before) await play(before, `${r.sample}:${before.id}`);
  photo = null;
  const out = await play(p, `${r.sample}:${p.id}`);
  if (!photo || !out.cut) process.stdout.write(JSON.stringify({ id: r.id, status: out.status, failed: out.failed, notes: out.notes, misses: out.misses, photo: !!photo }) + "\n"); // why a cut has no picture
  if (!photo || !out.cut) continue;
  pairs.push({ id: `${k + 1}`, a: r.a, b: r.b, cut: `${r.sample}:${r.id}`, city: r.city, at: out.cut, photo });
}
const { items, key } = blindPairs(pairs.map((p) => ({ id: p.id, a: p.a, b: p.b })), Number(seed));
for (const i of items) fs.writeFileSync(path.join(outDir, `${i.id}.png`), picture(pairs.find((p) => p.id === i.id), [i.first, i.second]));
fs.writeFileSync(path.join(outDir, "items.json"), JSON.stringify(items.map((i) => ({ picture: `${i.id}.png`, id: i.id, bar1: i.first, bar2: i.second })), null, 1));
fs.writeFileSync(path.join(outDir, "key.json"), JSON.stringify({ key, cuts: Object.fromEntries(pairs.map((p) => [p.id, { cut: p.cut, city: p.city }])) }, null, 1));
console.log(pairs.length, "pictures in", outDir);
process.exit(0);

// The photo along the cut (t across, as the profile is laid: from -span.left), the two bars under it in the judge's order.
function picture({ at: cut, photo: rgba }, bars) {
  const b = (cut.bearing * Math.PI) / 180, dir = [Math.sin(b), Math.cos(b)], normal = [-dir[1], dir[0]];
  const t0 = -cut.span.left - PAD, t1 = cut.span.right + PAD, W = Math.round((t1 - t0) * PXM), H = 2 * ALONG * PXM;
  const img = new Uint8Array(W * (H + 2 * BAR + 4) * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = t0 + (x + 0.5) / PXM, u = ALONG - (y + 0.5) / PXM, E = normal[0] * t + dir[0] * u, N = normal[1] * t + dir[1] * u;
    const c = Math.floor(PX / 2 + E / RES), q = Math.floor(PX / 2 - N / RES), o = (y * W + x) * 4;
    img[o + 3] = 255;
    if (c < 0 || q < 0 || c >= PX || q >= PX) continue;
    const s = (q * PX + c) * 4;
    img[o] = rgba[s]; img[o + 1] = rgba[s + 1]; img[o + 2] = rgba[s + 2];
  }
  for (let m = 0; m * PXM < W; m++) for (let y = 0; y < (m % 5 ? 5 : 12); y++) { const o = (y * W + m * PXM) * 4; img[o] = img[o + 1] = img[o + 2] = 255; }
  bars.map(parse).forEach((segs, i) => bar(img, W, H + 2 + i * (BAR + 2), segs));
  return encodePng(img, W, H + 2 * BAR + 4);
}
function parse(s) { return s.split(" | ").map((x) => { const [type, w] = x.split(" "); return { type: type.replace("*", ""), width: +w }; }); }
// A profile from its start (-span.left), PAD metres from the picture's left edge; the parts in screen order from the left (checked on the photo: widths and kerbs line up).
function bar(img, W, y0, segs) {
  let t = PAD;
  for (const sg of segs) {
    const x0 = Math.round(t * PXM), x1 = Math.round((t + sg.width) * PXM), c = COL[sg.type] || [200, 200, 0];
    for (let y = y0; y < y0 + BAR; y++) for (let x = x0; x < x1 && x < W; x++) {
      const o = (y * W + x) * 4, edge = x === x0 || x === x1 - 1;
      const col = edge ? [255, 255, 255] : c;
      img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; img[o + 3] = 255;
    }
    t += sg.width;
  }
}
