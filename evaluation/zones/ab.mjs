// The blind A/B of the drawing of zones (evaluation/zones/REPORT.md, Bára 29. 11. 2026): A = ?off=zones, B = the zones on,
// both from the browser's replay of evaluation/replay/zones-targets.json (the drawing is the page's, Node does not draw).
//   node evaluation/zones/ab.mjs prepare <run A> <run B> [n=30]   pictures and pairs for the judges (data/ab/, git ignores it)
//   node evaluation/zones/ab.mjs tally                             the judges' verdicts (data/ab/verdicts-<judge>.json) unblinded
// The photos are Mapillary's (evaluation/streetview/fetch-images.mjs over data/photos.json: z-<recorded cut>-f.jpg / -b.jpg).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { readRun } from "../lib/collect.js";
import { blindPairs, unblind, tally } from "../lib/ab.js";
import { spread } from "../lib/sample.js";

const HERE = path.dirname(new URL(import.meta.url).pathname), DATA = path.join(HERE, "data"), AB = path.join(DATA, "ab");
const PHOTOS = path.join(HERE, "..", "streetview", "data");
const SEED = 20261129;
const targets = JSON.parse(fs.readFileSync(path.join(HERE, "..", "replay", "zones-targets.json"), "utf8"));
const photoOf = (t) => ["f", "b"].map((k) => path.join(PHOTOS, `z-${t.rec.replace(":", "-")}-${k}.jpg`)).filter((f) => fs.existsSync(f));

// An SVG of the page drawn to a PNG (Skia of @napi-rs/canvas, the illustrations inside as data URIs).
async function toPng(svg, out, W = 1400) {
  const { createCanvas, loadImage } = createRequire(import.meta.url)("@napi-rs/canvas");
  const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const H = Math.round((W * vb[3]) / vb[2]);
  const img = await loadImage(Buffer.from(svg.replace("<svg ", `<svg width="${W}" height="${H}" `)));
  const c = createCanvas(W, H), g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, W, H);
  g.drawImage(img, 0, 0, W, H);
  fs.writeFileSync(out, c.toBuffer("image/png"));
}

async function prepare(runA, runB, n = 30) {
  const A = readRun(runA), B = readRun(runB);
  fs.mkdirSync(AB, { recursive: true });
  const ready = targets.filter((t) => A.get(t.id)?.svg && B.get(t.id)?.svg && photoOf(t).length);
  const pick = spread(ready, { groupBy: () => "all", spreadBy: (t) => `${t.country} ${t.kinds[0]}`, per: n, seed: SEED });
  const pairs = [];
  for (const t of pick) {
    const id = `z${t.id}`;
    await toPng(A.get(t.id).svg, path.join(AB, `${id}-a.png`));
    await toPng(B.get(t.id).svg, path.join(AB, `${id}-b.png`));
    pairs.push({ id, a: `${id}-a.png`, b: `${id}-b.png` });
  }
  const { items, key } = blindPairs(pairs, SEED);
  const info = Object.fromEntries(pick.map((t) => [`z${t.id}`, { rec: t.rec, country: t.country, kinds: t.kinds, street: t.street, photos: photoOf(t) }]));
  // What a judge gets: the two drawings in a random order (named by their place, not by the variant) and the photos; the key
  // stays here.
  const JUDGE = path.join(AB, "judge");
  fs.mkdirSync(JUDGE, { recursive: true });
  const shown = items.map((x) => {
    const [first, second] = [[x.first, 1], [x.second, 2]].map(([f, k]) => { const to = path.join(JUDGE, `${x.id}-${k}.png`); fs.renameSync(path.join(AB, f), to); return to; });
    return { id: x.id, first, second, photos: info[x.id].photos.map((p, k) => { const to = path.join(JUDGE, `${x.id}-photo${k + 1}.jpg`); fs.copyFileSync(p, to); return to; }), street: info[x.id].street || "" };
  });
  fs.writeFileSync(path.join(JUDGE, "items.json"), JSON.stringify(shown, null, 1));
  fs.writeFileSync(path.join(AB, "key.json"), JSON.stringify({ key, info }, null, 1));
  // The shared spaces made: every target with one, a drawing of B and its photos (yes / no on the photo).
  const surfaces = targets.filter((t) => t.kinds.some((k) => k.endsWith("+plocha")) && B.get(t.id)?.svg);
  const rows = [];
  for (const t of surfaces) {
    const f = path.join(JUDGE, `s${t.id}.png`);
    await toPng(B.get(t.id).svg, f);
    rows.push({ id: `s${t.id}`, rec: t.rec, country: t.country, street: t.street, drawing: f, photos: photoOf(t) });
  }
  fs.writeFileSync(path.join(JUDGE, "surfaces.json"), JSON.stringify(rows, null, 1));
  console.log(`${pairs.length} párů z ${ready.length} cílů s fotkou a kresbou; jednolitých ploch ${rows.length} (s fotkou ${rows.filter((r) => r.photos.length).length})`);
}

function count() {
  const { key, info } = JSON.parse(fs.readFileSync(path.join(AB, "key.json"), "utf8"));
  for (const f of fs.readdirSync(AB).filter((f) => /^verdicts-.*\.json$/.test(f))) {
    const v = JSON.parse(fs.readFileSync(path.join(AB, f), "utf8"));
    const u = unblind(Object.fromEntries(Object.entries(v).map(([id, x]) => [id, x.verdict ?? x])), key);
    const byKind = {};
    for (const [id, w] of Object.entries(u)) { const k = info[id].kinds[0].replace("+plocha", ""); (byKind[k] ??= {})[id] = w; }
    console.log(f, JSON.stringify(tally(u)), Object.entries(byKind).map(([k, x]) => `${k} ${JSON.stringify(tally(x))}`).join(" · "));
  }
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "prepare") await prepare(rest[0], rest[1], +(rest[2] || 30));
else if (cmd === "tally") count();
else console.log("node evaluation/zones/ab.mjs prepare <run A> <run B> [n] | tally");
