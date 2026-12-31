// Street-level photos of a cut for the judges (Bára 14. 12. 2026: lanes, time-limited bus lanes and sidewalks under trees
// cannot be told from above). Mapillary (CC BY-SA; API v4, the token of Bára's account in MAPILLARY_TOKEN or
// evaluation/streetview/token.local, git-ignored, never printed), as evaluation/streetview/fetch-images.mjs: within 30 m of the
// cut, the best photo looking along the street each way (compass within 35° of the bearing or its opposite; flat photos before
// panoramas, then the newest, then the nearest), at 1024 px to keep the tokens down. Kept in data/street-photos/<key>.jpg|json,
// so a cut is asked once. In the pilot (evaluation/streetview/REPORT.md) 53 of 96 Prague cuts had photos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = path.join(ROOT, "data", "street-photos");
const tokenOf = () => process.env.MAPILLARY_TOKEN || (() => { try { return fs.readFileSync(path.join(ROOT, "evaluation", "streetview", "token.local"), "utf8").trim(); } catch { return ""; } })();
const UA = { "User-Agent": "street-profiles-eval" };
const angle = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const dist = (lat, lon, [x, y]) => Math.hypot((x - lon) * 111320 * Math.cos((lat * Math.PI) / 180), (y - lat) * 110574);

/**
 * The photos along the street at a cut: [{ way: "along" | "back", jpg: Buffer, year, pano, d }] (none where Mapillary has none).
 * @param {{ lat: number, lon: number, bearing: number }} cut
 */
export async function streetPhotos({ lat, lon, bearing }) {
  const token = tokenOf();
  if (!token) throw new Error("no Mapillary token (MAPILLARY_TOKEN or evaluation/streetview/token.local)");
  fs.mkdirSync(DIR, { recursive: true });
  const key = `${lat.toFixed(6)}_${lon.toFixed(6)}_${Math.round(bearing)}`, meta = path.join(DIR, `${key}.json`);
  if (!fs.existsSync(meta)) {
    const q = new URLSearchParams({ access_token: token, lat, lng: lon, radius: 30, limit: 100,
      fields: "id,captured_at,compass_angle,computed_compass_angle,is_pano,thumb_1024_url,computed_geometry,geometry" });
    const res = await fetch(`https://graph.mapillary.com/images?${q}`, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`Mapillary ${res.status}`);
    const imgs = ((await res.json()).data || []).map((d) => ({ id: d.id, at: d.captured_at, pano: !!d.is_pano, url: d.thumb_1024_url,
      compass: d.computed_compass_angle ?? d.compass_angle, d: dist(lat, lon, (d.computed_geometry || d.geometry).coordinates) }));
    const pick = (deg) => imgs.filter((i) => i.url && (i.pano || angle(i.compass, deg) <= 35)).sort((a, b) => a.pano - b.pano || b.at - a.at || a.d - b.d)[0] || null;
    const chosen = { along: pick(bearing), back: pick(bearing + 180) };
    if (chosen.along && chosen.back && chosen.along.id === chosen.back.id) chosen.back = null;
    for (const [way, im] of Object.entries(chosen)) {
      if (!im) continue;
      const r = await fetch(im.url, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`Mapillary photo ${r.status}`); // not kept as "no photo": asked again next time
      fs.writeFileSync(path.join(DIR, `${key}-${way}.jpg`), Buffer.from(await r.arrayBuffer()));
      await new Promise((ok) => setTimeout(ok, 200));
    }
    fs.writeFileSync(meta, JSON.stringify(Object.fromEntries(Object.entries(chosen).map(([k, v]) => [k, v && { id: v.id, year: new Date(v.at).getFullYear(), pano: v.pano, d: Math.round(v.d) }]))));
  }
  const m = JSON.parse(fs.readFileSync(meta, "utf8"));
  return ["along", "back"].filter((w) => m[w] && fs.existsSync(path.join(DIR, `${key}-${w}.jpg`)))
    .map((w) => ({ way: w, jpg: fs.readFileSync(path.join(DIR, `${key}-${w}.jpg`)), ...m[w] }));
}
