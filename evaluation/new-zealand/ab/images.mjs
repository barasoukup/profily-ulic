// Pictures of the A/B test of Wellington's kerb lines (results/cuts.json from collect.js): for each cut whose profiles differ, an aerial
// photo 60 × 60 m round the cut (10 px = 1 m), the cut in yellow, the boundaries of the parts of A (without the kerb lines) as blue
// ticks 4 m before the cut, of B (with them) as red ticks 4 m beyond it; the roadway's edges long and thick, the others short.
// LINZ's imagery needs the app's key, which the evaluation did not have on 1. 12. 2026: the photo for judging only is Esri's World
// Imagery (one export a cut; not used by the app, not kept in the repository). Writes into OUT (default: the system temp folder nz-kerb-ab; Esri imagery is not kept in the repository).
//   OUT=/path node evaluation/new-zealand/ab/images.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = process.env.OUT || path.join((await import("node:os")).tmpdir(), "nz-kerb-ab");
const R = 6378137, HALF = 30, PX = 10, SIZE = 2 * HALF * PX;
const ROAD = /^(lane|sharrow_lane|bus|bus_bike|parking|cycle_lane|advisory_cycle_lane|shoulder|access_road|tram)/;
const merc = (lon, lat) => [(R * lon * Math.PI) / 180, R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export";
const rows = JSON.parse(await fs.readFile(path.join(ROOT, "results/cuts.json"), "utf8"));
const line = (x) => (x.segments || []).map((s) => `${s[0]} ${s[1]}`).join(" | ");
await fs.mkdir(OUT, { recursive: true });

// The boundaries of a profile as [distance from the end A, is it an edge of the roadway].
function bounds(p) {
  const out = [];
  let a = 0;
  const segs = p.segments || [];
  for (let i = 0; i <= segs.length; i++) {
    const before = segs[i - 1] && ROAD.test(segs[i - 1][0]), after = segs[i] && ROAD.test(segs[i][0]);
    out.push([a, before !== after]);
    if (segs[i]) a += segs[i][1];
  }
  return out;
}
for (const r of rows) {
  if (!r.A?.segments || line(r.A) === line(r.B)) continue;
  const c = r.A, k = Math.cos((c.lat * Math.PI) / 180), [cx, cy] = merc(c.lon, c.lat), h = HALF / k;
  const file = path.join(OUT, `${r.id}.jpg`);
  try { await fs.access(file); } catch {
    const url = `${ESRI}?${new URLSearchParams({ bbox: [cx - h, cy - h, cx + h, cy + h].join(","), bboxSR: 3857, imageSR: 3857, size: `${SIZE},${SIZE}`, format: "jpg", f: "image" })}`;
    const res = await fetch(url, { headers: { "User-Agent": "profily-ulic" } });
    await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
    await new Promise((d) => setTimeout(d, 1000));
  }
  const b = (c.bearing * Math.PI) / 180, along = [Math.sin(b), Math.cos(b)], normal = [-Math.cos(b), Math.sin(b)];
  const px = ([e, n]) => [SIZE / 2 + e * PX, SIZE / 2 - n * PX].map((v) => v.toFixed(1)).join(",");
  const at = (t, s) => [normal[0] * t + along[0] * s, normal[1] * t + along[1] * s];
  const draw = [];
  const span = (p) => { const total = (p.segments || []).reduce((x, s) => x + s[1], 0); return { left: p.span?.left ?? total / 2, total }; };
  const sa = span(r.A);
  draw.push("-stroke", "yellow", "-strokewidth", "2", "-draw", `line ${px(at(sa.left, 0))} ${px(at(sa.left - sa.total, 0))}`);
  for (const [p, colour, side] of [[r.A, "#3b82f6", 1], [r.B, "#ef4444", -1]]) {
    const s = span(p);
    for (const [a, edge] of bounds(p)) {
      const t = s.left - a, s0 = side * 1, s1 = side * (edge ? 9 : 4);
      draw.push("-stroke", colour, "-strokewidth", edge ? "4" : "2", "-draw", `line ${px(at(t, s0))} ${px(at(t, s1))}`);
    }
  }
  await run("magick", [file, ...draw, "-font", process.env.FONT || "/System/Library/Fonts/Supplemental/Arial.ttf", "-fill", "white", "-stroke", "none", "-pointsize", "18", "-annotate", "+8+22", `${r.id} ${c.name}`, path.join(OUT, `${r.id}-ab.png`)]);
  console.log(`${r.id} ${c.name}\n  A: ${line(r.A)}\n  B: ${line(r.B)}`);
}
