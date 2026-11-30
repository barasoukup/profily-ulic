// The judges' images: the photo of each row (sample-*.json), a panorama cropped to the house. node crop.mjs <photos dir> <out dir> <sample.json>…
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [PH, OUT, ...files] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
for (const f of files) for (const s of JSON.parse(fs.readFileSync(f)).rows) {
  const ph = path.join(PH, `${s.id}.jpg`), [w, h] = execFileSync("magick", ["identify", "-format", "%w %h", ph]).toString().split(" ").map(Number), o = path.join(OUT, `${s.id}.jpg`);
  if (s.pano) execFileSync("magick", [ph, "-roll", `${((a) => (a >= 0 ? "+" : "") + a)(Math.round(w / 2 - w * (0.5 + s.off / 360)))}+0`, "-crop", `${Math.round(w * 0.25)}x${Math.round(h * 0.4)}+${Math.round(w / 2 - w * 0.125)}+${Math.round(h * 0.22)}`, "+repage", "-resize", "1000x", o]);
  else execFileSync("magick", [ph, "-resize", "1000x", o]);
}
