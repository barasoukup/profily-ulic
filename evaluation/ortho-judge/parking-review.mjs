// A page for Bára to look at by eye (14. 12. 2026): the cuts with a surface map where a trial dropping estimated parking
// (lawwalk, aimain, aitertiary) was judged worse, though the blind parking check had seen no cars there. Each with the
// orthophoto (the estimated parking strips of the old profile in magenta), the street photos, both profiles and a link; a
// verdict per cut (parking there / not there / can't tell) kept in the browser and exported as JSON.
//   node evaluation/ortho-judge/parking-review.mjs <list: "switch sample id" a line> [--out=evaluation/ortho-judge/parking-review.html]
import fs from "node:fs";
import path from "node:path";
import { OUT } from "../replay/paths.mjs";
import { orthoImage, HALF } from "./ortho-image.mjs";
import { streetPhotos } from "./street-photos.mjs";

const list = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => l.split(" "));
const outFile = process.argv.find((a) => a.startsWith("--out="))?.slice(6) || "evaluation/ortho-judge/parking-review.html";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const strips = (segs, mark) => segs.map((s) => `<span class="s${mark(s) ? " m" : ""}">${esc(s.type)} ${s.width}</span>`).join(" ");
const cards = [];
for (const [sw, smp, id] of list) {
  const old = JSON.parse(fs.readFileSync(path.join(OUT, `mc-off-${sw}-${smp}-old`, `${id}.json`), "utf8"));
  const neu = JSON.parse(fs.readFileSync(path.join(OUT, `mc-off-${sw}-${smp}-new`, `${id}.json`), "utf8"));
  const segs = old.existing.segments, total = segs.reduce((a, s) => a + s.width, 0);
  const reach = old.cut.span || old.cut.reach || { left: 22, right: 22 }, k = total / (reach.left + reach.right || 1), span = { left: reach.left * k, right: reach.right * k };
  const clip = (v) => Math.max(-(HALF - 1), Math.min(HALF - 1, v));
  const lines = [{ left: Math.min(span.left, HALF - 1), right: Math.min(span.right, HALF - 1), color: "rgba(0,230,255,1)", width: 3, letters: true, ticks: segs.slice(0, -1).reduce((a, s) => [...a, (a.at(-1) || 0) + s.width], []) }];
  let at = 0;
  for (const s of segs) { if (s.type === "parking" && s.source === "estimate") lines.push({ left: clip(span.left - at), right: clip(at + s.width - span.left), color: "rgba(255,0,200,1)", width: 7 }); at += s.width; }
  const png = await orthoImage({ lat: old.cut.lat, lon: old.cut.lon, bearing: old.cut.bearing, city: old.cut.city, source: old.cut.sources?.orthoCity }, lines).catch(() => null);
  const photos = await streetPhotos(old.cut).catch(() => []);
  const link = `https://streetspace.eu/profiles/#cut=${old.cut.lat.toFixed(6)},${old.cut.lon.toFixed(6)},${Math.round(old.cut.bearing * 10) / 10}`;
  const key = `${sw}|${smp}|${id}`;
  cards.push(`<section data-key="${esc(key)}"><h2>${esc(old.title || "?")} <small>${esc(old.cut.city)} · pokus ${esc(sw)} · <a href="${link}" target="_blank">otevřít v aplikaci</a></small></h2>
<div class="imgs">${png ? `<figure><img src="data:image/png;base64,${png.toString("base64")}"><figcaption>Ortofoto, 80 m. Purpurově odhadnuté stání (A vlevo od směru ulice).</figcaption></figure>` : "<p>Ortofoto chybí.</p>"}
${photos.map((p) => `<figure><img src="data:image/jpeg;base64,${p.jpg.toString("base64")}"><figcaption>Fotka ${p.way === "along" ? "ve směru ulice (A vlevo)" : "proti směru (A vpravo)"}, ${p.year}, ${Math.round(p.d)} m od řezu</figcaption></figure>`).join("")}</div>
<p><b>Se stáním (dnes):</b> ${strips(segs, (s) => s.type === "parking" && s.source === "estimate")}</p>
<p><b>Bez stání (pokus):</b> ${strips(neu.existing.segments, () => false)}</p>
<div class="v">Stojí se v purpurovém pásu? <button data-v="ano">Ano</button><button data-v="ne">Ne</button><button data-v="kus vedle">Ano, ale pás leží jinde</button><button data-v="nevím">Nevím</button> <input placeholder="poznámka"></div></section>`);
  console.error(`${key} ok`);
}
const html = `<!DOCTYPE html><html lang="cs"><meta charset="utf-8"><title>Odhadnuté stání: kontrola okem</title>
<style>body{font:15px/1.45 system-ui,sans-serif;max-width:1400px;margin:2em auto;padding:0 1em;color:#222}section{border-top:1px solid #ccc;padding:1em 0}
.imgs{display:flex;gap:10px;flex-wrap:wrap}figure{margin:0}figure img{height:400px}figcaption{font-size:12px;color:#666;max-width:640px}
.s{display:inline-block;padding:1px 5px;margin:1px;background:#eee;border-radius:3px;font-size:13px}.s.m{background:#f3c;color:#fff}
.v button{margin-left:6px;padding:4px 10px}.v button.on{background:#2a6;color:#fff}.v input{margin-left:8px;width:300px}small{font-weight:normal;color:#666}</style>
<h1>Odhadnuté stání v řezech s mapou povrchů: kontrola okem</h1>
<p>Řezy, kde soudce z ortofota naslepo auta v pásu neviděl, ale při měření pokusu (stání smazat) hodnotil smazání jako horší. U každého řezu klikni, jestli se v purpurovém pásu stojí. Odpovědi zůstávají v prohlížeči; na konci <button id="exp">zkopíruj výsledek</button> a vlož mi ho do chatu.</p>
${cards.join("\n")}
<script>
const K="parking-review-2026-12-14",st=JSON.parse(localStorage.getItem(K)||"{}");
for(const s of document.querySelectorAll("section")){const k=s.dataset.key,inp=s.querySelector("input");st[k]||={};
 const paint=()=>s.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===st[k].v));paint();inp.value=st[k].note||"";
 s.querySelectorAll("button").forEach(b=>b.onclick=()=>{st[k].v=b.dataset.v;localStorage.setItem(K,JSON.stringify(st));paint();});
 inp.oninput=()=>{st[k].note=inp.value;localStorage.setItem(K,JSON.stringify(st));};}
document.getElementById("exp").onclick=()=>{navigator.clipboard.writeText(JSON.stringify(st,null,1));document.getElementById("exp").textContent="zkopírováno";};
</script></html>`;
fs.writeFileSync(outFile, html);
console.error(`${outFile}: ${cards.length} řezů`);
