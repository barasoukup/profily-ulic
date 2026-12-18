// AGEA's orthophoto (?agea=1) against the towns' own (Bologna, Modena, Turin, Bolzano: 10–20 cm) and against none (?agea=none),
// 12 random points within 1.5 km of each centre (fixed seed). The town's own orthophoto is the reference: does AGEA's 45 cm get
// as close to it as the fine one, or no closer than the profile without an orthophoto?   node evaluation/italy/agea/run.mjs
import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile), OUT = new URL("results.json", import.meta.url);
const TOWNS = { bologna: [44.4938, 11.3426], modena: [44.6471, 10.9252], torino: [45.0703, 7.6869], bolzano: [46.4983, 11.3548] };
let seed = 20261218;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const points = Object.entries(TOWNS).flatMap(([town, [lat0, lon0]]) => Array.from({ length: 12 }, (_, i) => {
  const r = 1500 * Math.sqrt(rnd()), a = 2 * Math.PI * rnd();
  return { id: `${town === "bolzano" ? "bz" : town.slice(0, 2)}${i + 1}`, town, lat: +(lat0 + (r * Math.cos(a)) / 110574).toFixed(6), lon: +(lon0 + (r * Math.sin(a)) / (111320 * Math.cos((lat0 * Math.PI) / 180))).toFixed(6) };
}));
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const cut = async (p, sw) => {
  try {
    const { stdout } = await run("node", ["evaluation/live-cut.mjs", String(p.lat), String(p.lon), "--items", ...(sw ? [`--switches=${sw}`] : [])], { timeout: 120000, maxBuffer: 8 << 20 });
    const lines = stdout.trim().split("\n"), json = lines.find((l) => l.startsWith("{"));
    return { profile: lines[1], sources: json ? JSON.parse(json).sources : null };
  } catch (e) { return { error: String(e.message).slice(0, 200) }; }
};
for (const p of points) {
  if (done[p.id]?.town === p.town && done[p.id].noneV2) continue;
  const old = done[p.id]?.town === p.town ? done[p.id] : null;
  const r = { ...p, city: old?.city ?? await cut(p, ""), agea: old?.agea ?? await cut(p, "agea=1"), none: await cut(p, "agea=none"), noneV2: true };
  done[p.id] = r;
  fs.writeFileSync(OUT, JSON.stringify(done, null, 1));
  console.log(p.id, r.agea.sources?.orthoCity ?? r.agea.error ?? "-", "|", r.city.profile?.slice(0, 80));
  await new Promise((ok) => setTimeout(ok, 1000));
}
