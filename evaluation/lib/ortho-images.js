// The orthophoto of a box for the pictures of an A/B (evaluation/slovakia/ab/images.mjs and its copies): the sources of the app's
// registry (app/public/ortho/registry.js), asked the way the app asks them, so the pictures follow the app when a source changes
// (review 29. 11. 2026: the scripts imported constants of lanes-ortho.js the registry had removed, none of them ran).
//   const png = await orthoPng("de", { lon, lat }, [x0, y0, x1, y1], w, h);   // a PNG Buffer of the Web Mercator box
// A branch is the id a state's or a city's laneOrtho names (de, pl, fr, si, fi, es, pt, be, dk, sk, at, ch, nl, ee …): its sources
// at the place in the app's order (a chain by its pick: the Land, Belgium's region, Finland's town, Portugal's newest flight); a
// blank answer (a small file, white beyond the coverage) falls to the next. Denmark needs the Datafordeler key (DK_DATAFORDELER_KEY or config.local.js).
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { sourcesAt, CHAINS, SOURCES } from "../../app/public/ortho/registry.js";
import { urlOf, tileUrlOf } from "../../app/public/ortho/service.js";

const R = 6378137, run = promisify(execFile), HEADERS = { "User-Agent": "profily-ulic evaluation" };
const PNG = "image/png";

// Is the branch one of the registry (a chain or a source of its own)?
export const isRegistryBranch = (branch) => !!(CHAINS[branch] || SOURCES[branch]);

// How each source of the branch at the place is asked: { id, box(b, w, h) } for an image of a box, { id, tiles: { z, px, url(x, y) } }
// for tiles of Web Mercator. Offline: nothing is asked here.
export async function orthoRequests(branch, lon, lat) {
  return (await sourcesAt(branch, lon, lat)).map((src) => (src.service.type === "xyz"
    ? { id: src.id, hangs: !!src.hangs, tiles: { z: src.service.z, px: src.service.px || 256, url: (x, y) => tileUrlOf(src.service, x, y) } }
    : { id: src.id, hangs: !!src.hangs, box: (b, w, h) => urlOf(src.service, b, w, h, PNG) }));
}

// Tiles of level z (px pixels a tile, url(x, y)) glued and cut to the box b, resized to w × h, as a PNG (ImageMagick).
export async function glueTiles([x0, y0, x1, y1], w, h, { z, px = 256, url }) {
  const size = (2 * Math.PI * R) / 2 ** z;
  const tx0 = Math.floor((x0 + Math.PI * R) / size), tx1 = Math.floor((x1 + Math.PI * R) / size);
  const ty0 = Math.floor((Math.PI * R - y1) / size), ty1 = Math.floor((Math.PI * R - y0) / size);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ortho-")), files = [];
  try {
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const f = path.join(dir, `${ty}-${tx}.img`);
      await fs.writeFile(f, Buffer.from(await (await fetch(url(tx, ty), { headers: HEADERS })).arrayBuffer()));
      files.push(f);
    }
    const cx = Math.round(((x0 + Math.PI * R) / size - tx0) * px), cy = Math.round(((Math.PI * R - y1) / size - ty0) * px);
    const cw = Math.round(((x1 - x0) / size) * px), ch = Math.round(((y1 - y0) / size) * px), png = path.join(dir, "out.png");
    await run("magick", ["montage", ...files, "-tile", `${tx1 - tx0 + 1}x`, "-geometry", `${px}x${px}+0+0`, path.join(dir, "all.png")]);
    await run("magick", [path.join(dir, "all.png"), "-crop", `${cw}x${ch}+${cx}+${cy}`, "+repage", "-resize", `${w}x${h}!`, "PNG24:" + png]);
    return await fs.readFile(png);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
}

// One image of a box, made a PNG on white (a JPEG, a transparent PNG); a server that hangs (`hangs`: Slovenia) is tried three times.
async function boxImage(url, hangs) {
  let r;
  for (let i = 0; i < (hangs ? 3 : 1) && !r?.ok; i++) r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(35000) }).catch(() => null);
  if (!r?.ok) throw new Error(`ortofoto neodpovědělo: ${url.split("?")[0]}`);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ortho-"));
  try {
    await fs.writeFile(path.join(dir, "in.img"), Buffer.from(await r.arrayBuffer()));
    await run("magick", [path.join(dir, "in.img"), "-background", "white", "-flatten", "PNG24:" + path.join(dir, "out.png")]);
    return await fs.readFile(path.join(dir, "out.png"));
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
}

// The PNG of the box b (Web Mercator, w × h px) from the branch's sources at the place, the first that is not blank.
export async function orthoPng(branch, { lon, lat }, b, w, h) {
  const asks = await orthoRequests(branch, lon, lat);
  if (!asks.length) throw new Error(`ortofoto ${branch}: v registru tu žádný zdroj není`);
  let png = null;
  for (const a of asks) {
    png = a.tiles ? await glueTiles(b, w, h, a.tiles) : await boxImage(a.box(b, w, h), a.hangs);
    if (png.length >= w * h * 0.02) break; // a white image beyond the coverage is a small file
  }
  return png;
}
