// The city's surfaces drawn over the orthophoto with the cut (ab.mjs), nine a sheet, to see by eye whether the map lies on
// the kerbs: node evaluation/new-surface-maps/sheet.mjs <town> <out.png> [ids]
// red roadway, yellow sidewalk, cyan cycle track, blue parking, magenta tram bed, white paving, green green.
import fs from "node:fs";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { OUT } from "../replay/paths.mjs";
import { orthoImage, HALF, PX } from "../ortho-judge/ortho-image.mjs";
import { FI_TOWNS } from "../../app/public/towns/finland-towns.js";
import { DE_TOWNS } from "../../app/public/towns/germany.js";
import { FR_TOWNS } from "../../app/public/towns/france.js";

const [town, file, only] = process.argv.slice(2), read = { ...FI_TOWNS, ...DE_TOWNS, ...FR_TOWNS }[town];
const dir = path.join(OUT, `maps-${town}-1`), COLOR = { 701: "red", 702: "yellow", 703: "cyan", 704: "#4080ff", 705: "magenta", 1003: "white", 9950: "white", 401: "#30ff30" };
const cuts = fs.readdirSync(dir).map((f) => ({ id: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) }))
  .filter((o) => { const s = o.cut?.sources || {}; return (only ? only.split(",").includes(o.id) : s.fiTown || s.deTown || s.frTown) && o.cut; }).sort((a, b) => a.id - b.id).slice(0, 9);
const COLS = 3, cv = createCanvas(COLS * PX, Math.ceil(cuts.length / COLS) * (PX + 44)), g = cv.getContext("2d");
g.fillStyle = "black"; g.fillRect(0, 0, cv.width, cv.height);
await Promise.all(cuts.map(async (o, i) => {
  const { lat, lon, bearing, span, reach } = o.cut, X = (i % COLS) * PX, Y = Math.floor(i / COLS) * (PX + 44);
  const my = 110574, mx = 111320 * Math.cos((lat * Math.PI) / 180), k = PX / (2 * HALF);
  const [png, map] = await Promise.all([orthoImage({ ...o.cut, source: o.cut.sources?.orthoCity }, []).catch(() => null),
    read([lon - HALF / mx, lat - HALF / my, lon + HALF / mx, lat + HALF / my].join(","))]);
  const img = png && await loadImage(png), s = span || reach || { left: 20, right: 20 }, b = (bearing * Math.PI) / 180;
  g.save(); g.beginPath(); g.rect(X, Y, PX, PX); g.clip();
  if (img) g.drawImage(img, X, Y);
  g.lineWidth = 2.5;
  for (const f of map.features) {
    g.strokeStyle = COLOR[f.attributes.code] || "orange"; g.beginPath();
    for (const r of f.geometry.rings) { r.forEach(([x, y], j) => { const p = [X + PX / 2 + (x - lon) * mx * k, Y + PX / 2 - (y - lat) * my * k]; if (j) g.lineTo(...p); else g.moveTo(...p); }); g.closePath(); }
    g.stroke();
  }
  g.strokeStyle = "orange"; g.lineWidth = 5; g.beginPath();
  g.moveTo(X + PX / 2 - Math.cos(b) * s.left * k, Y + PX / 2 - Math.sin(b) * s.left * k); g.lineTo(X + PX / 2 + Math.cos(b) * s.right * k, Y + PX / 2 + Math.sin(b) * s.right * k); g.stroke();
  g.restore();
  g.fillStyle = "white"; g.font = "15px sans-serif";
  const text = `${o.id} ${o.title || ""}: ${(o.existing?.segments || []).map((x) => `${x.type} ${+x.width.toFixed(1)}`).join(" · ")}`;
  g.fillText(text.slice(0, 88), X + 6, Y + PX + 17); g.fillText(text.slice(88, 176), X + 6, Y + PX + 36);
}));
fs.writeFileSync(file, cv.toBuffer("image/png"));
