// Pictures of the A/B test of the Slovak passports (results/rezy.json from collect.js): for each cut the ZBGIS
// orthophoto along the cut (A on the left, B on the right, ±10 m along the street, 10 px = 1 m) with the parts of both
// profiles drawn in: the upper half without the passports (A, today: the estimate, blue), the lower half with them
// (B, red). Thick lines are the edges of the carriageway, thin the other boundaries; yellow the centre of the cut.
// Only cuts whose profiles differ; the orthophoto is asked once and kept in data/ (git ignores it).
//   node evaluation/slovakia/ab/images.mjs
//   ORTHO=dk TITLE="čáry obrub Kodaně" LA="bez čar" LB="s čarami" IN=… OUT=… node evaluation/slovakia/ab/images.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { decodePng } from "../../../app/public/dmvs.js";
import { encodePng } from "../../orthophoto/run.mjs";
import { orthoPng, glueTiles } from "../../lib/ortho-images.js";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const RES = 0.1, ALONG = 10, R = 6378137;
const ROAD = new Set(["pruh", "pruh_piktokoridor", "bus", "krajnice", "parkovani", "tramvaj_v_pruhu", "tramvaj_pruh", "obsluzna", "cyklopruh"]);
const merc = (lon, lat) => [(R * lon * Math.PI) / 180, R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];
const run = promisify(execFile);
// IN, OUT: another results file and pictures folder (the technical map of Bratislava: results/rezy-tm.json, images-tm).
const IN = process.env.IN || "results/rezy.json", OUT = process.env.OUT || "images";
const rows = JSON.parse(await fs.readFile(path.join(ROOT, IN), "utf8"));
// The state of the orthophoto (ORTHO) and its credit, for the page's title and its footer (the review of 24. 11. 2026: the
// pages of Denmark and Flanders carried the Slovak title and GKÚ's credit over GeoDanmark's and Flanders' photos).
// TITLE names the test, LA and LB the two variants.
export const ORTHO_PAGE = {
  sk: { state: "Slovensko", credit: "Ortofoto © GKÚ Bratislava, NLC (ZBGIS, CC BY 4.0)." },
  de: { state: "Německo", credit: "Ortofota © zeměměřické úřady spolkových zemí (dl-de/by-2-0, dl-de/zero-2-0, CC BY 4.0; seznam v patičce aplikace)." },
  ch: { state: "Švýcarsko", credit: "Ortofoto SWISSIMAGE © swisstopo." },
  pl: { state: "Polsko", credit: "Ortofoto © GUGiK (Geoportal.gov.pl)." },
  fr: { state: "Francie", credit: "Ortofoto © IGN (Géoplateforme, Licence Ouverte 2.0)." },
  si: { state: "Slovinsko", credit: "Ortofoto DOF025 © Geodetska uprava RS (CC BY 4.0)." },
  fi: { state: "Finsko", credit: "Ortofoto © Helsingin kaupunki, kaupunkimittauspalvelut, Espoon kaupunki, Turun kaupunki (CC BY 4.0)." },
  es: { state: "Španělsko", credit: "Ortofoto PNOA © IGN (CC BY 4.0 scne.es)." },
  pt: { state: "Portugalsko", credit: "Ortofoto © DGT (Direção-Geral do Território)." },
  be: { state: "Belgie", credit: "Ortofoto © Digitaal Vlaanderen, SPW (Service public de Wallonie)." },
  nl: { state: "Nizozemsko", credit: "Luchtfoto © Beeldmateriaal Nederland (PDOK, CC BY 4.0)." },
  ee: { state: "Estonsko", credit: "Ortofoto © Maa- ja Ruumiamet." },
  dk: { state: "Dánsko", credit: "Indeholder data fra Styrelsen for Dataforsyning og Infrastruktur, Ortofoto forår, WMTS-tjeneste." },
  lt: { state: "Litva", credit: "Ortofoto 2024 © Vilniaus miesto savivaldybė / Vilniaus planas (jen k posouzení A/B, v aplikaci se nepoužívá)." },
  at: { state: "Rakousko", credit: "Ortofoto © basemap.at (CC BY 4.0)." },
};
export const pageHead = (ortho = "sk", { title = null, la = "bez pasportu", lb = "s pasportem" } = {}) => {
  const m = ORTHO_PAGE[ortho] || ORTHO_PAGE.sk, name = title || (ortho === "sk" ? "pasporty měst" : "A/B");
  return `<title>${m.state}: ${name}, A/B</title>
<style>body{font:14px system-ui;margin:16px;background:#fff;color:#222}figure{margin:0 0 24px}img{max-width:100%;display:block}figcaption{margin-top:4px}</style>
<h1>${m.state}, ${name}: ${la} (nahoře, modře) a ${lb} (dole, červeně)</h1>
<p>Řez zleva (A) doprava (B), ±10 m podél ulice, 10 px = 1 m. Silné čáry = okraje vozovky, tenké = ostatní hranice, žlutá = střed řezu, * = odhad. ${m.credit}</p>`;
};
export const parts = (p) => (p?.segments || []).map(([t, w]) => `${t}:${w}`).join(" ");
export const differs = (r) => parts(r.A) !== parts(r.B);

// The boundaries of a profile across the cut (t, A at +left), stretched to the span as the app lays them on the map.
function bounds(segments, span) {
  const segs = segments.map(([type, w]) => ({ type, w }));
  const total = segs.reduce((a, s) => a + s.w, 0) || 1, left = span ? span.left : total / 2, len = span ? span.left + span.right : total;
  const out = [];
  let a = 0;
  for (let i = 0; i <= segs.length; i++) {
    const road = (j) => j >= 0 && j < segs.length && ROAD.has(segs[j].type);
    out.push({ t: left - (a / total) * len, kerb: road(i - 1) !== road(i) });
    if (i < segs.length) a += segs[i].w;
  }
  return out;
}


async function image(c, tMax) {
  const file = path.join(ROOT, "data", `${c.id}.png`);
  const b = (c.bearing * Math.PI) / 180, dir = [Math.sin(b), Math.cos(b)], normal = [-Math.cos(b), Math.sin(b)];
  const kx = 111320 * Math.cos((c.lat * Math.PI) / 180), ky = 110574;
  const ll = (t, u) => [c.lon + (normal[0] * t + dir[0] * u) / kx, c.lat + (normal[1] * t + dir[1] * u) / ky];
  const corners = [];
  for (const t of [-tMax, tMax]) for (const u of [-ALONG, ALONG]) corners.push(merc(...ll(t, u)));
  const x0 = Math.min(...corners.map((p) => p[0])), x1 = Math.max(...corners.map((p) => p[0]));
  const y0 = Math.min(...corners.map((p) => p[1])), y1 = Math.max(...corners.map((p) => p[1]));
  const k = Math.cos((c.lat * Math.PI) / 180), w = Math.round(((x1 - x0) * k) / RES), h = Math.round(((y1 - y0) * k) / RES);
  let buf;
  try { buf = await fs.readFile(file); } catch {
    // ORTHO: the state's branch of the app's registry of orthophotos (evaluation/lib/ortho-images.js: de, ch, pl, fr, si, fi, es,
    // pt, be, nl, ee, dk, at; without it Slovakia's ZBGIS); lt: Vilnius's own orthophoto 2024 (gis.vplanas.lt ORTO_2024_WGS,
    // {z}/{y}/{x}), only to judge the A/B (not in the app; the national NŽT orthophoto is not used at all).
    const branch = process.env.ORTHO || "sk";
    buf = branch === "lt"
      ? await glueTiles([x0, y0, x1, y1], w, h, { z: 19, url: (x, y) => `https://gis.vplanas.lt/arcgis/rest/services/Baziniai_zemelapiai/ORTO_2024_WGS/MapServer/tile/19/${y}/${x}` })
      : await orthoPng(branch, c, [x0, y0, x1, y1], w, h);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, buf);
    await new Promise((r) => setTimeout(r, 300)); // politely, one image at a time
  }
  const img = await decodePng(buf);
  const W = Math.round((2 * tMax) / RES), H = Math.round((2 * ALONG) / RES), out = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [mx, my] = merc(...ll(tMax - (i + 0.5) * RES, ALONG - (j + 0.5) * RES));
    const px = Math.floor(((mx - x0) / (x1 - x0)) * img.width), py = Math.floor(((y1 - my) / (y1 - y0)) * img.height), o = (j * W + i) * 4;
    out[o + 3] = 255;
    if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
    const s = (py * img.width + px) * 4;
    out[o] = img.rgba[s]; out[o + 1] = img.rgba[s + 1]; out[o + 2] = img.rgba[s + 2];
  }
  return { out, W, H, tx: (t) => Math.round((tMax - t) / RES) };
}
const line = (im, x, y0, y1, rgb, width) => {
  for (let dx = -Math.floor(width / 2); dx < Math.ceil(width / 2); dx++) {
    const xx = x + dx;
    if (xx < 0 || xx >= im.W) continue;
    for (let y = y0; y < y1; y++) { const o = (y * im.W + xx) * 4; [im.out[o], im.out[o + 1], im.out[o + 2]] = rgb; }
  }
};

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const items = [];
  for (const r of rows.filter(differs)) {
    const c = { id: r.id, town: r.town, ...r.B };
    if (!c.lat) continue;
    const ext = [r.A?.span, r.B?.span].filter(Boolean).flatMap((s) => [s.left, s.right]);
    const tMax = Math.min(30, Math.max(8, ...ext) + 3);
    const im = await image(c, tMax);
    const half = im.H >> 1;
    for (const [p, rgb, y0, y1] of [[r.A, [40, 120, 255], 0, half], [r.B, [255, 40, 40], half, im.H]]) {
      for (const b of bounds(p.segments, p.span)) line(im, im.tx(b.t), y0, y1, rgb, b.kerb ? 5 : 2);
    }
    line(im, im.tx(0), half - 6, half + 6, [255, 255, 0], 3);
    for (let x = 0; x < im.W; x++) for (const y of [half - 1, half]) { const o = (y * im.W + x) * 4; im.out[o] = im.out[o + 1] = im.out[o + 2] = 255; }
    const png = path.join(ROOT, "data", `${path.basename(OUT)}-${r.id}-kresba.png`), jpg = path.join(ROOT, OUT, `${r.id}.jpg`);
    await fs.mkdir(path.dirname(jpg), { recursive: true });
    await fs.writeFile(png, encodePng(im.out, im.W, im.H));
    await run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "70", png, "--out", jpg]);
    const fmt = (p) => p.segments.map(([t, w, s]) => `${t} ${w}${s === "odhad" ? "*" : ""}`).join(" · ");
    items.push(`<figure><img src="${r.id}.jpg" alt=""><figcaption>${r.id} · ${c.name || "(bez názvu)"} (${r.town})<br><b style="color:#2878ff">${process.env.LA || "bez pasportu"}:</b> ${fmt(r.A)}<br><b style="color:#e22">${process.env.LB || "s pasportem"}:</b> ${fmt(r.B)}</figcaption></figure>`);
    console.log(r.id, c.name);
  }
  await fs.writeFile(path.join(ROOT, OUT, "index.html"), `<!doctype html><meta charset="utf-8">${pageHead(process.env.ORTHO || "sk", { title: process.env.TITLE, la: process.env.LA, lb: process.env.LB })}
${items.join("\n")}`);
  console.log("hotovo:", items.length);
}
