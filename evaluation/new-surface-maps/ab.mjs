// The A/B of the surface maps found on 27. 12. 2026 (Espoo, Turku, Tampere, Erfurt, Bordeaux): random points with a fixed
// seed around the centre and in suburbs, each cut made live twice, with the city's map and without it (?<town>=0, =1). The two
// runs lie in the replay's folder, so evaluation/ortho-judge/judge.mjs reads them:
//   node evaluation/new-surface-maps/ab.mjs [--jobs=5] [--n=16] [--only=espoo]
//   node evaluation/ortho-judge/judge.mjs --old=maps-<town>-0 --new=maps-<town>-1 --limit=40
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { OUT } from "../replay/paths.mjs";

const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const JOBS = +opt("jobs", 5), N = +opt("n", 16), ONLY = opt("only", null);
// The first place is the centre (half of the points, within 1.2 km), the others suburbs (within 500 m).
export const TOWNS = {
  espoo: [[60.2050, 24.6560], [60.1755, 24.8050], [60.2190, 24.8130], [60.1610, 24.7390], [60.1580, 24.6330]],
  turku: [[60.4515, 22.2670], [60.4660, 22.2360], [60.4270, 22.3100], [60.4790, 22.3130], [60.4070, 22.3690]],
  tampere: [[61.4980, 23.7610], [61.4470, 23.8530], [61.5030, 23.6630], [61.5060, 23.8330], [61.4770, 23.7440]],
  erfurt: [[50.9780, 11.0290], [50.9660, 11.0120], [50.9900, 11.0400], [51.0140, 11.0180], [50.9560, 11.0560]],
  bordeaux: [[44.8400, -0.5780], [44.8060, -0.6320], [44.8420, -0.6450], [44.8650, -0.5450], [44.8080, -0.5560]],
};
let seed = 20261227;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const cuts = [];
for (const [town, places] of Object.entries(TOWNS)) for (let i = 0; i < N; i++) {
  const k = i < N / 2 ? 0 : 1 + (i % (places.length - 1)), [lat0, lon0] = places[k], r = (k ? 500 : 1200) * Math.sqrt(rnd()), a = 2 * Math.PI * rnd();
  cuts.push({ id: String(i + 1), town, lat: +(lat0 + (r * Math.cos(a)) / 110574).toFixed(6), lon: +(lon0 + (r * Math.sin(a)) / (111320 * Math.cos((lat0 * Math.PI) / 180))).toFixed(6) });
}
const run = (args) => new Promise((done) => { const p = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] }); let out = ""; p.stdout.on("data", (d) => (out += d)); p.on("close", () => done(out)); });
const queue = cuts.filter((c) => !ONLY || c.town === ONLY);
await Promise.all(Array.from({ length: JOBS }, async () => {
  for (let c; (c = queue.shift());) for (const v of [0, 1]) {
    const dir = path.join(OUT, `maps-${c.town}-${v}`), file = path.join(dir, `${c.id}.json`);
    fs.mkdirSync(dir, { recursive: true });
    fs.rmSync(file, { force: true });
    await run(["evaluation/live-cut.mjs", String(c.lat), String(c.lon), `--save=${file}`, `--switches=${c.town}=${v}`]);
  }
}));
const line = (o) => (o?.existing?.segments || []).map((s) => `${s.type} ${+s.width.toFixed(1)}`).join(" · ") || "–";
const read = (c, v) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `maps-${c.town}-${v}`, `${c.id}.json`), "utf8")); } catch { return null; } };
for (const c of cuts.filter((x) => !ONLY || x.town === ONLY)) {
  const [o, n] = [read(c, 0), read(c, 1)], s = n?.cut?.sources || {}, used = s.fiTown || s.deTown || s.frTown;
  console.log(`${c.town} ${c.id} ${c.lat},${c.lon} ${n?.title || ""} ${used ? "MAP" : "no map"}\n   0: ${line(o)}\n   1: ${line(n)}`);
}
