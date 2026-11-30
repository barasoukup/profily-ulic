// Draws the link preview image (Open Graph, 1200 × 630) from the app's own drawing code: a sample
// street profile beside the app's name, for the whole Czech Republic (the default, "czechia", drawn with Prague's
// illustrations) or for one city. Writes an SVG; the PNG the
// pages link (app/public/og/<lang>.png, --all below; app/public/og.png is the Czech card of before 30. 11. 2026) is made from it with any SVG renderer. On a Mac, Quick Look
// renders squares only, so: set the SVG to viewBox="0 -285 1200 1200" and height="1200", then
// qlmanage -t -s 1200 -o . og.svg && sips --cropToHeightWidth 630 1200 og.svg.png --out og.png
//   node tools/build_og.mjs [out.svg] [cesko|praha|brno|jihlava|…]   (default og.svg in the current folder, the country's card)
// The card in each language of the app (Bára 30. 11. 2026: the preview of /profiles/<lang>/ in its language), its texts
// og.* of locales/<lang>.json, the profile's labels in that language; the PNGs into app/public/og/<lang>.png (on a Mac):
//   node tools/build_og.mjs --all
//   PROFILY_LANG=de node tools/build_og.mjs og-de.svg
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "public");
// Every language: this script once per language (the language is fixed when i18n.js loads), each SVG rendered to a PNG.
if (process.argv[2] === "--all") {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
  fs.mkdirSync(path.join(ROOT, "og"), { recursive: true });
  for (const lang of fs.readdirSync(path.join(ROOT, "locales")).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2))) {
    const svg = path.join(tmp, `${lang}.svg`);
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), svg], { env: { ...process.env, PROFILY_LANG: lang }, stdio: "inherit" });
    // Quick Look renders squares only: the card in a square, then cut to 1200 × 630.
    fs.writeFileSync(svg, fs.readFileSync(svg, "utf8").replace('height="630" viewBox="0 0 1200 630"', 'height="1200" viewBox="0 -285 1200 1200"'));
    execFileSync("qlmanage", ["-t", "-s", "1200", "-o", tmp, svg], { stdio: "ignore" });
    execFileSync("sips", ["--cropToHeightWidth", "630", "1200", `${svg}.png`, "--out", path.join(ROOT, "og", `${lang}.png`)], { stdio: "ignore" });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${ROOT}/og/<jazyk>.png`);
  process.exit(0);
}
if (process.env.PROFILY_LANG) globalThis.PROFILY_LANG = process.env.PROFILY_LANG;
const out = process.argv[2] || "og.svg";
const { NAMES, SITES } = await import("./cities.mjs");
const cityId = SITES[process.argv[3]] || process.argv[3] === "prague" ? process.argv[3] : "czechia";
// The country's card is drawn with Prague's illustrations (T3, Prague's furniture; Bára: not Streetmix's green trams).
const artCity = cityId === "czechia" ? "prague" : cityId;
if (artCity !== "prague") globalThis.PROFILY_CITY = artCity;
// Words of the card per city: name suffix, "…ulic", data line, credit.
const T = cityId === "czechia"
  ? { name: "", adj: "českých", data: "z technických map a OSM.", credit: "kraje a města, ČÚZK, IPR Praha, OSM" }
  : cityId === "prague"
  ? { name: "", adj: "pražských", data: "z dat IPR a OSM.", credit: "IPR Praha, OSM" }
  : { name: ` · ${NAMES[cityId]}`, adj: SITES[cityId].adjPl, data: SITES[cityId].ogData || "z dat města a OSM.", credit: SITES[cityId].ogCredit || `Statutární město ${NAMES[cityId]}, OSM` };

// A tiny DOM, enough for profile.js to build an SVG (elements, attributes, text, children).
class Node {
  constructor(name) { this.name = name; this.attrs = {}; this.children = []; this.text = ""; this.style = {}; this.dataset = {}; this.classList = { add() {}, toggle() {}, contains: () => false }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  addEventListener() {}
  set textContent(t) { this.text = String(t); }
  get textContent() { return this.text; }
  get firstChild() { return this.children[0]; }
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const serialize = (n) => `<${n.name}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${esc(n.text)}${n.children.map(serialize).join("")}</${n.name}>`;
globalThis.document = { createElementNS: (_, name) => new Node(name) };
globalThis.fetch = async (p) => {
  const file = path.join(ROOT, String(p));
  return { ok: fs.existsSync(file), status: 200, text: async () => fs.readFileSync(file, "utf8") };
};

const { loadSprites, buildSvg } = await import("../app/public/profile.js");
const { t } = await import("../app/public/i18n.js");
await loadSprites();
// A town with trolleybuses and no trams (its illustrations): a bus lane under the trolley wires instead.
const { city } = await import("../app/public/city.js");
const trolleyOnly = city.artMap?.["trolleybus-inbound"] && !city.artMap["streetcar-inbound"];
const profile = trolleyOnly ? {
  segments: [
    { type: "sidewalk", width: 3.5 }, { type: "tree_row", width: 2 }, { type: "lane", width: 3.25, dir: "backward" },
    { type: "bus", width: 3.5, dir: "forward", trolley: true }, { type: "parking", width: 2, orient: "parallel" },
    { type: "sidewalk", width: 3.5, items: [{ kind: "lamp", f: 0.15 }] },
  ],
  edges: { left: "building", leftInfo: { levels: 4, cornice: 4, roofType: 1, km: 0.5 }, right: "building", rightInfo: { levels: 3, cornice: 3, roofType: 1, km: 0.6 } },
} : {
  segments: [
    { type: "sidewalk", width: 3.5, items: [{ kind: "bench", f: 0.5 }] }, { type: "green", width: 2 }, { type: "cycle_lane", width: 1.75, dir: "backward" },
    { type: "tram_mixed", width: 3.25, dir: "backward" }, { type: "tram_mixed", width: 3.25, dir: "forward" },
    { type: "parking", width: 2, orient: "parallel" }, { type: "sidewalk", width: 3.5, items: [{ kind: "lamp", f: 0.15 }] },
  ],
  edges: { left: "building", leftInfo: { levels: 5, cornice: 5, roofType: 1, km: 2 }, right: "building", rightInfo: { levels: 6, cornice: 5, roof: 1, roofType: 3, km: 3, period: 1950, block: { length: 120, width: 80, fill: 0.45, parts: 12 } } },
};
const svg = buildSvg(profile, { signs: false });
const [vx, vy, vw, vh] = svg.attrs.viewBox.split(" ").map(Number);
// The profile fills the right part of the card; the name and a line of text on the left.
const W = 1200, H = 630, CX = 460, CY = 24, CW = 716, CH = 582, scale = Math.min((CW - 12) / vw, (CH - 12) / vh);
const inner = serialize(svg).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
// The country's card in the page's language: the name, og.tagline, og.features, og.credit, wrapped to the left column.
function langText() {
  const wrap = (text, max) => text.split(" ").reduce((lines, w) => {
    const last = lines[lines.length - 1];
    if (last && (last + " " + w).length <= max) lines[lines.length - 1] = last + " " + w; else lines.push(w);
    return lines;
  }, []);
  const name = t("common.streetProfile");
  const size = name.length > 18 ? 40 : name.length > 14 ? 46 : 52;
  const lines = (list, x, y, step) => list.map((l, i) => `<tspan x="${x}" y="${y + i * step}">${esc(l)}</tspan>`).join("");
  const tag = wrap(t("og.tagline"), 28), feat = wrap(t("og.features"), 32), credit = wrap(t("og.credit"), 48);
  const featY = 262 + tag.length * 36 + 34;
  return `<text x="56" y="210" font-size="${size}" font-weight="700" fill="#1d1d1b" letter-spacing="-1">${esc(name)}</text>
<text font-size="26" fill="#4f4e49">${lines(tag, 56, 262, 36)}</text>
<text font-size="22" fill="#6b6a65">${lines(feat, 56, featY, 31)}</text>
<text font-size="15" fill="#8a877e">${lines(credit, 56, 606 - credit.length * 20, 20)}</text>`;
}
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Helvetica, Arial, sans-serif">
<rect width="${W}" height="${H}" fill="#f4f1ea"/>
<defs><clipPath id="card"><rect x="${CX}" y="${CY}" width="${CW}" height="${CH}" rx="18"/></clipPath></defs>
<rect x="${CX}" y="${CY}" width="${CW}" height="${CH}" rx="18" fill="#fbfaf6" stroke="#e2ded4"/>
<g clip-path="url(#card)"><g transform="translate(${CX + (CW - vw * scale) / 2} ${CY + (CH - vh * scale) / 2}) scale(${scale}) translate(${-vx} ${-vy})">${inner}</g></g>
<rect x="56" y="64" width="72" height="72" rx="16" fill="#d8413f"/>
<path d="M69.5 120V91l9-6.8v36M105.5 120V84.3l9 6.7V120M69.5 120h45" stroke="#fff" stroke-width="5.4" fill="none" stroke-linejoin="round"/>
<path d="M83 120v-9h18v9" fill="#fff"/>
${cityId === "czechia" ? langText() : `<text x="56" y="210" font-size="${T.name ? (T.name.length > 10 ? 36 : 44) : 52}" font-weight="700" fill="#1d1d1b" letter-spacing="-1">Profily ulic${T.name}</text>
<text font-size="26" fill="#4f4e49"><tspan x="56" y="262">Příčné profily</tspan><tspan x="56" y="298">${T.adj} ulic</tspan><tspan x="56" y="334">od fasády k fasádě</tspan><tspan x="56" y="370">${T.data}</tspan></text>
<text font-size="22" fill="#6b6a65"><tspan x="56" y="440">Stav, návrh, porovnání</tspan><tspan x="56" y="471">a podíl prostoru ulice.</tspan></text>
<text font-size="15" fill="#8a877e"><tspan x="56" y="566">Ilustrace © Streetmix (CC BY-SA 4.0)</tspan><tspan x="56" y="586">a Bára Soukupová · data © ${T.credit}</tspan></text>`}
</svg>`;
fs.writeFileSync(out, card);
console.log(`${out}: ${(card.length / 1024).toFixed(0)} kB`);
