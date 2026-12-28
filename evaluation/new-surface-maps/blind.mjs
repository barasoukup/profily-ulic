// The blind A/B of a town's surface map before it goes on the web (Bára 28. 12. 2026): random streets for cars with a fixed seed,
// each cut made live with the map and without it at the very same place; the two profiles are drawn on the orthophoto side by
// side in a random order for judges who are not told which is which.
//   node evaluation/new-surface-maps/blind.mjs cuts <town> [n=32] [jobs=2]    the cuts (replay folder blind-<town>-0, -1)
//   node evaluation/new-surface-maps/blind.mjs sheets <town> <dir>            <dir>/<town>/<id>.png, items.json; the key in <dir>/key-<town>.json
//   node evaluation/new-surface-maps/blind.mjs tally <town> <dir>             <dir>/<town>/verdicts.json [{ id, verdict: first|second|same|unsure, reason }]
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { OUT } from "../replay/paths.mjs";
import { orthoImage, HALF, PX } from "../ortho-judge/ortho-image.mjs";
import { blindPairs } from "../lib/ab.js";
import { PackSet } from "../../app/public/osmpack.js";

const TILE = 0.005, SEED = 20261228;
const CARS = new Set(["residential", "living_street", "unclassified", "tertiary", "secondary", "primary"]);
const TOWNS = { // [lat, lon, m]: the centre, then other parts
  espoo: [[60.2050, 24.6560, 1500], [60.1755, 24.8050, 1000], [60.2190, 24.8130, 1000], [60.1610, 24.7390, 1000], [60.1580, 24.6330, 1000]],
  turku: [[60.4515, 22.2670, 1500], [60.4660, 22.2360, 800], [60.4270, 22.3100, 800], [60.4790, 22.3130, 800], [60.4070, 22.3690, 800]],
  bordeaux: [[44.8400, -0.5780, 1500], [44.8060, -0.6320, 800], [44.8420, -0.6450, 800], [44.8650, -0.5450, 800], [44.8080, -0.5560, 800]],
};
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const file = (town, v, id) => path.join(OUT, `blind-${town}-${v}`, `${id}.json`);
const read = (town, v, id) => { try { return JSON.parse(fs.readFileSync(file(town, v, id), "utf8")); } catch { return null; } };
const usedMap = (o) => !!(o?.cut?.sources?.fiTown || o?.cut?.sources?.frTown);

// A point on each of the town's streets for cars (a name once), the parts of the town taking turns.
async function streets(town) {
  const packs = new PackSet("https://data.streetspace.eu/osm", { timeout: 30000 }), rnd = random(SEED), seen = new Set(), parts = [];
  for (const [lat0, lon0, r] of TOWNS[town]) {
    const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), names = [], found = [];
    for (let ix = Math.floor((lon0 - r / kx) / TILE); ix <= Math.floor((lon0 + r / kx) / TILE); ix++) for (let iy = Math.floor((lat0 - r / 110574) / TILE); iy <= Math.floor((lat0 + r / 110574) / TILE); iy++) names.push(`${ix}_${iy}`);
    for (const e of (await packs.tiles(names)).flat()) {
      if (e.type !== "way" || !CARS.has(e.tags?.highway) || !e.tags.name || (e.geometry?.length ?? 0) < 2) continue;
      const i = Math.floor(rnd() * (e.geometry.length - 1)), [p, q] = [e.geometry[i], e.geometry[i + 1]], f = 0.3 + 0.4 * rnd();
      const lat = p.lat + (q.lat - p.lat) * f, lon = p.lon + (q.lon - p.lon) * f;
      if (Math.hypot((lat - lat0) * 110574, (lon - lon0) * kx) <= r) found.push({ lat: +lat.toFixed(6), lon: +lon.toFixed(6), name: e.tags.name, way: e.id, at: rnd() });
    }
    parts.push(found.sort((a, b) => a.at - b.at).filter((x) => !seen.has(x.name) && seen.add(x.name)));
  }
  const out = [];
  for (let k = 0; parts.some((p) => p[k]); k++) for (const p of parts) if (p[k]) out.push(p[k]);
  return out;
}
const cut = (args) => new Promise((done) => { const p = spawn(process.execPath, ["evaluation/live-cut.mjs", ...args], { stdio: "ignore" }); p.on("close", done); });

async function cuts(town, n, jobs) {
  for (const v of [0, 1]) { fs.rmSync(path.join(OUT, `blind-${town}-${v}`), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, `blind-${town}-${v}`), { recursive: true }); }
  const all = await streets(town);
  let next = 0, made = 0;
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (made < n && next < Math.min(all.length, n * 3)) {
      const id = ++next, s = all[id - 1];
      await cut([String(s.lat), String(s.lon), `--way=${s.way}`, `--save=${file(town, 1, id)}`, `--switches=${town}=1`]);
      const o = read(town, 1, id);
      if (!usedMap(o) || !o.existing?.segments?.length) continue;
      await cut([String(o.cut.lat), String(o.cut.lon), String(o.cut.bearing), `--way=${o.cut.wayId ?? s.way}`, `--save=${file(town, 0, id)}`, `--switches=${town}=0`]);
      if (read(town, 0, id)?.existing?.segments?.length) made++;
    }
  }));
  console.log(`${town}: ${all.length} streets, ${next} tried, ${made} with the map and an estimate to compare`);
}

const COLOR = { lane: "#ff3b30", shoulder: "#ff9f9a", parking: "#3478ff", sidewalk: "#ffe600", cycle_track: "#00e5ff", cycle_lane: "#00a0c0", shared_path: "#ffa500", sidewalk_bikes: "#ffa500", green: "#30e030", tree_row: "#109010", tramway: "#ff00ff", unknown: "#888888" };
const NAMES = (o) => (o.existing.segments || []).map((s, k) => `${k + 1} ${s.type.replaceAll("_", " ")} ${+s.width.toFixed(1)}`).join(" · ");
const ends = (o) => `A: ${o.existing.edges?.left ?? "?"}, B: ${o.existing.edges?.right ?? "?"}`;
// The strips of a profile along the cut, 25 m to each side of the centre at least, the photo untouched beside the thin bar.
function panel(g, img, o, X, S, half) {
  const { bearing, span, reach } = o.cut, s = span || reach, b = (bearing * Math.PI) / 180, k = S / (2 * half), crop = (PX * half) / HALF;
  g.save(); g.beginPath(); g.rect(X, 0, S, S); g.clip();
  g.drawImage(img, (PX - crop) / 2, (PX - crop) / 2, crop, crop, X, 0, S, S);
  const at = (t, off = 0) => [X + S / 2 + (Math.cos(b) * t + Math.sin(b) * off) * k, S / 2 + (Math.sin(b) * t - Math.cos(b) * off) * k];
  let t = -s.left;
  g.font = "bold 15px sans-serif"; g.textAlign = "center";
  o.existing.segments.forEach((x, i) => {
    g.strokeStyle = COLOR[x.type] || "#ffffff"; g.lineWidth = 6; g.beginPath(); g.moveTo(...at(t)); g.lineTo(...at(t + x.width)); g.stroke();
    g.strokeStyle = "white"; g.lineWidth = 1.5;
    for (const e of [t, t + x.width]) { g.beginPath(); g.moveTo(...at(e, -1.2)); g.lineTo(...at(e, 1.2)); g.stroke(); }
    const [px, py] = at(t + x.width / 2, 2.2 + (i % 2) * 1.4);
    g.lineWidth = 3; g.strokeStyle = "black"; g.strokeText(String(i + 1), px, py + 5); g.fillStyle = "white"; g.fillText(String(i + 1), px, py + 5);
    t += x.width;
  });
  g.restore();
}
async function sheets(town, dir) {
  const own = path.join(dir, town), S = 760, ids = fs.readdirSync(path.join(OUT, `blind-${town}-0`)).map((f) => f.slice(0, -5)).sort((a, b) => a - b);
  fs.mkdirSync(own, { recursive: true });
  const same = ids.filter((id) => NAMES(read(town, 0, id)) === NAMES(read(town, 1, id)));
  const { items, key } = blindPairs(ids.filter((id) => !same.includes(id)).map((id) => ({ id, a: "0", b: "1" })), SEED), out = [];
  const queue = [...items];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let it; (it = queue.shift());) {
      const pair = [read(town, it.first, it.id), read(town, it.second, it.id)], c = pair[0].cut;
      const png = await orthoImage({ ...c, source: pair.map((o) => o.cut.sources?.orthoCity).find(Boolean) }, []).catch(() => null);
      if (!png) continue;
      const far = Math.max(...pair.map((o) => { const s = o.cut.span || o.cut.reach; return Math.max(s.left, s.right); })), half = Math.min(HALF, Math.max(16, far + 4));
      const cv = createCanvas(2 * S + 10, S), g = cv.getContext("2d"), img = await loadImage(png);
      pair.forEach((o, i) => panel(g, img, o, i * (S + 10), S, half));
      fs.writeFileSync(path.join(own, `${it.id}.png`), cv.toBuffer("image/png"));
      out.push({ id: it.id, street: pair[0].title, kind: c.kind, image: path.join(own, `${it.id}.png`), first: `${NAMES(pair[0])} (${ends(pair[0])})`, second: `${NAMES(pair[1])} (${ends(pair[1])})` });
    }
  }));
  fs.writeFileSync(path.join(own, "items.json"), JSON.stringify(out.sort((a, b) => a.id - b.id), null, 1));
  fs.writeFileSync(path.join(dir, `key-${town}.json`), JSON.stringify(key));
  console.log(`${town}: ${out.length} pairs, ${same.length} the same without a judge, ${items.length - out.length} without a photo`);
}
function tally(town, dir) {
  const items = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(dir, town, "items.json"), "utf8")).map((x) => [String(x.id), x])), key = JSON.parse(fs.readFileSync(path.join(dir, `key-${town}.json`), "utf8"));
  const n = { map: 0, estimate: 0, same: 0, unsure: 0 };
  for (const v of JSON.parse(fs.readFileSync(path.join(dir, town, "verdicts.json"), "utf8"))) {
    const won = v.verdict === "first" || v.verdict === "second" ? ((key[v.id] === "ab") === (v.verdict === "second") ? "map" : "estimate") : v.verdict;
    n[won]++;
    console.log(`${town} ${v.id} ${items[v.id]?.street}: ${won} – ${v.reason}`);
  }
  console.log(town, JSON.stringify(n));
}
const [what, town, ...rest] = process.argv.slice(2);
if (what === "cuts") await cuts(town, +(rest[0] || 32), +(rest[1] || 2));
else if (what === "sheets") await sheets(town, rest[0]);
else if (what === "tally") tally(town, rest[0]);