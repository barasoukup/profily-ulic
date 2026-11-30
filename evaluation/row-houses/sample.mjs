// Row houses abroad of which OSM knows nothing (Bára 30. 11. 2026, Doberlug-Kirchhain): houses with no floors, height, year,
// roof, type, that are not a small house alone (smallHouse), at random places of the states' towns and the villages round
// them (fixed seed), each with a Mapillary photo. Records what the rule can use (footprint, block, own shape, around, the
// distance to the nearest big town of the list). Photos only in the scratch directory.
//   TOKEN=<token.local> SEED=n node sample.mjs <scratch dir> DE,AT,… [wanted per state=14] [most draws=900]
import fs from "node:fs";
import path from "node:path";
import { D, C, HERE, elements, infoOf, setPlace } from "../archive/village-houses/lib.mjs";
import { smallHouse } from "../../app/public/house-looks.js";
const [OUT, isos, WANT = "14", MOST = "900"] = process.argv.slice(2);
globalThis.PROFILY_CA = {};
const src = fs.readFileSync(path.join(HERE, "../../universal/sample.mjs"), "utf8");
const TOWNS = new Function(`return ${src.slice(src.indexOf("{", src.indexOf("export const TOWNS")), src.indexOf("\n};") + 2)}`)();
const token = fs.readFileSync(process.env.TOKEN, "utf8").trim().replace(/^.*=/, "").replace(/["']/g, "");
const mly = async (q) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(`https://graph.mapillary.com/${q}`, { headers: { Authorization: `OAuth ${token}` } }); if (r.ok) return await r.json(); } catch {} await new Promise((s) => setTimeout(s, 1500)); } return { data: [] }; };
const ROADS = /^(residential|tertiary|secondary|primary|unclassified|living_street)$/;
const RUN = process.env.RUN || "";
for (const iso of isos.split(",")) {
  let seed = [...iso].reduce((a, c) => a * 131 + c.charCodeAt(0), Number(process.env.SEED || 20261130)) >>> 0;
  const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const rows = [], drawn1 = [], stat = { draws: 0, houses: 0, unknown: 0, small: 0, noPhoto: 0 };
  const towns = Object.entries(TOWNS[iso]);
  for (let guard = 0; guard < 60000 && rows.length < +WANT && stat.draws < +MOST; guard++) {
    const [town, [lat0, lon0]] = towns[guard % towns.length];
    const far = rnd() < 0.55, R = far ? 14000 : 3000;
    const r = R * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI, lat = lat0 + (r * Math.sin(a)) / 110574, lon = lon0 + (r * Math.cos(a)) / (111320 * Math.cos((lat0 * Math.PI) / 180));
    let els; try { els = await elements(iso, lat, lon, 220); } catch { continue; }
    const frame = D.localFrame(lat, lon);
    const ways = els.filter((e) => e.type === "way" && ROADS.test(e.tags?.highway || "") && !e.tags.tunnel && !e.tags.bridge && e.geometry?.length > 1);
    if (!ways.length) continue;
    const w = ways[Math.floor(rnd() * ways.length)], k = Math.floor(rnd() * (w.geometry.length - 1)), f = rnd(), side = rnd() < 0.5 ? 1 : -1;
    const A = frame.toXY(w.geometry[k].lon, w.geometry[k].lat), B = frame.toXY(w.geometry[k + 1].lon, w.geometry[k + 1].lat), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 5 || Math.hypot(...A) > 180) continue;
    const c = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f], n = [(-(B[1] - A[1]) / L) * side, ((B[0] - A[0]) / L) * side];
    const houses = els.filter((e) => e.type === "area" && e.tags?.building && e.tags.building !== "roof").map((e) => e.geometry.map((g) => frame.toXY(g.lon, g.lat)));
    const ins = (g, p) => { let s = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > p[1] !== g[j][1] > p[1] && p[0] < ((g[j][0] - g[i][0]) * (p[1] - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) s = !s; return s; };
    let d = 4, hit = null;
    for (; d <= 25 && !hit; d += 0.25) hit = houses.find((g) => ins(g, [c[0] + n[0] * d, c[1] + n[1] * d]));
    if (!hit) continue;
    const p = [c[0] + n[0] * (d + 4), c[1] + n[1] * (d + 4)], point = frame.toLonLat(...p), face = frame.toLonLat(c[0] + n[0] * d, c[1] + n[1] * d);
    if (drawn1.some((q) => Math.hypot((q[0] - point[0]) * 70000, (q[1] - point[1]) * 110574) < 40)) continue;
    const code = await setPlace(lat, lon);
    if (code !== iso) continue;
    stat.draws++; drawn1.push(point);
    const o = infoOf(els, frame, p, point);
    if (!o.found) continue;
    const i = o.info;
    stat.houses++;
    if (i.levels || i.height || i.start || i.roofShape || i.type || i.panel) continue;
    stat.unknown++;
    if (smallHouse(i)) { stat.small++; continue; }
    // the distance to the nearest town of the list (the big ones), km
    const kmBig = Math.min(...towns.map(([, [la, lo]]) => Math.hypot((point[0] - lo) * 111.32 * Math.cos((la * Math.PI) / 180), (point[1] - la) * 110.57)));
    const kx = 111320 * Math.cos((lat * Math.PI) / 180), cc = frame.toLonLat(...c);
    const bb = [cc[0] - 22 / kx, cc[1] - 22 / 110574, cc[0] + 22 / kx, cc[1] + 22 / 110574].map((v) => v.toFixed(6)).join(",");
    const im = (await mly(`images?fields=id,computed_geometry,geometry,computed_compass_angle,compass_angle,is_pano,captured_at,thumb_2048_url&bbox=${bb}&limit=60`)).data || [];
    const best = im.map((x) => {
      const [lo, la] = (x.computed_geometry || x.geometry).coordinates, dx = (face[0] - lo) * kx, dy = (face[1] - la) * 110574, dist = Math.hypot(dx, dy);
      const off = (((Math.atan2(dx, dy) * 180) / Math.PI - (x.computed_compass_angle ?? x.compass_angle) + 540) % 360) - 180;
      return { x, dist, off, ok: dist > 5 && dist < 26 && (x.is_pano || Math.abs(off) < 33), s: (x.is_pano ? 0 : 5 + Math.abs(off) / 4) + Math.abs(dist - 14) / 4 + (2026 - new Date(x.captured_at).getFullYear()) / 2 };
    }).filter((z) => z.ok).sort((y, z) => y.s - z.s)[0];
    if (!best) { stat.noPhoto++; continue; }
    const id = `${iso}${RUN}${String(rows.length + 1).padStart(2, "0")}`;
    fs.writeFileSync(path.join(OUT, `${id}.jpg`), Buffer.from(await (await fetch(best.x.thumb_2048_url)).arrayBuffer()));
    rows.push({ id, iso, town, far, kmBig: +kmBig.toFixed(1), point: point.map((v) => +v.toFixed(7)), pano: !!best.x.is_pano, off: +best.off.toFixed(1), footprint: Math.round(i.footprint), block: i.block, own: i.own, around: i.around, material: i.material });
  }
  fs.writeFileSync(path.join(HERE, "../../row-houses", `sample${RUN}-${iso}.json`), JSON.stringify({ stat, rows }, null, 1));
  console.log(iso, JSON.stringify(stat));
}
