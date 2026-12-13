// A judge of changed cuts on the orthophoto (Bára 13. 12. 2026: the checks of a measurement by the API instead of an agent
// at hand): for each cut whose profile differs between two replay runs (tools/measure_change.mjs), the orthophoto of the
// cut's own source (ortho/registry.js) with the old and the new extent of the profile drawn on it, and both profiles, go
// to Claude, which says whether the new one is better, worse, the same or unsure, and why.
//   node evaluation/ortho-judge/judge.mjs --old=<run> --new=<run> [--limit=20] [--only=1,7] [--out=file]
// The key: ANTHROPIC_API_KEY in .env at the root (git ignores it). Images and answers are kept in data/ortho-judge/<new run>/,
// so a second run asks only what is missing. Prints the verdicts and the tokens spent.
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { OUT, DATA } from "../replay/paths.mjs";
import { sourcesAt } from "../../app/public/ortho/registry.js";
import { urlOf, tileUrlOf } from "../../app/public/ortho/service.js";
import { inside } from "../../app/public/derive/geometry.js";

const ROOT = new URL("../../", import.meta.url);
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OLD = opt("old"), NEW = opt("new"), LIMIT = +(opt("limit") || 20);
const ONLY = opt("only")?.split(",");
if (!OLD || !NEW) { console.error("Usage: node evaluation/ortho-judge/judge.mjs --old=<run> --new=<run> [--limit=20] [--only=ids] [--out=file]"); process.exit(2); }

// The key from .env, never printed.
for (const line of fs.readFileSync(new URL(".env", ROOT), "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(\S+)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const MODEL = "claude-opus-5-5";
const client = new Anthropic();
const CACHE = path.join(DATA, "..", "ortho-judge", NEW);
fs.mkdirSync(CACHE, { recursive: true });

// The orthophoto of a state where the cut kept none of its own (a map's profile): the state's usual source.
// The state of a cut by its point (states.json), and for the US and Canada the city id the cut keeps.
const BY_STATE = { czechia: "cuzk", slovakia: "sk", austria: "at", germany: "de", switzerland: "ch", liechtenstein: "ch", netherlands: "nl", luxembourg: "lu", belgium: "be", poland: "pl", france: "fr", cyprus: "cy", italy: "it", estonia: "ee", slovenia: "si", finland: "fi", denmark: "dk", malta: "mt", spain: "es", portugal: "pt" };
const STATES = JSON.parse(fs.readFileSync(new URL("app/public/states.json", ROOT), "utf8"));
const stateOf = (cut) => Object.keys(BY_STATE).find((k) => inside(STATES[k] || [], cut.lon, cut.lat)) || cut.city;
const read = (run, id) => JSON.parse(fs.readFileSync(path.join(OUT, run, `${id}.json`), "utf8"));
const parts = (o) => (o.existing?.segments || []).map((s) => `${s.type} ${s.width} m`).join(", ");
const edges = (o) => `end A: ${o.existing?.edges?.left}, end B: ${o.existing?.edges?.right}`;

const R = 6378137, HALF = 40, PX = 640; // m of the image's half side, pixels
const merc = (lon, lat) => [R * lon * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
// The ends of a profile on the image: A to the left of the street's bearing (app/app/reach.js cutEnds), each as far as the span.
function ends(cut, scale) {
  const b = cut.bearing * Math.PI / 180, k = 1 / Math.cos(cut.lat * Math.PI / 180); // Mercator metres a ground metre
  const span = cut.span || cut.reach || { left: 22, right: 22 };
  const toPx = (dx, dy) => [PX / 2 + dx * k * scale, PX / 2 - dy * k * scale];
  return { A: toPx(-Math.cos(b) * span.left, Math.sin(b) * span.left), B: toPx(Math.cos(b) * span.right, -Math.sin(b) * span.right) };
}
async function image(id, o, n, country) {
  const file = path.join(CACHE, `${id}.png`);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const { lat, lon } = n.cut;
  const sources = await sourcesAt(n.cut.sources?.orthoCity || BY_STATE[country], lon, lat);
  const s = sources[0];
  if (!s) return null;
  const [x, y] = merc(lon, lat), m = HALF / Math.cos(lat * Math.PI / 180);
  const cv = createCanvas(PX, PX), g = cv.getContext("2d");
  const get = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok || !/^image\//.test(res.headers.get("content-type") || "")) throw new Error(`no image ${res.status}`);
    return loadImage(Buffer.from(await res.arrayBuffer()));
  };
  if (s.service.type === "xyz") {
    // Tiles of Web Mercator stitched over the box: a tile's side in metres at the source's zoom, then each tile's place on the image.
    const W = Math.PI * R, side = 2 * W / 2 ** s.service.z, k = PX / (2 * m);
    for (let tx = Math.floor((x - m + W) / side); tx <= Math.floor((x + m + W) / side); tx++)
      for (let ty = Math.floor((W - y - m) / side); ty <= Math.floor((W - y + m) / side); ty++) {
        const tile = await get(tileUrlOf(s.service, tx, ty));
        g.drawImage(tile, (tx * side - W - (x - m)) * k, (y + m - (W - ty * side)) * k, side * k, side * k);
      }
  } else g.drawImage(await get(urlOf(s.service, [x - m, y - m, x + m, y + m], PX, PX)), 0, 0, PX, PX);
  const scale = PX / (2 * m);
  const line = (cut, color, w) => {
    const e = ends(cut, scale);
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(...e.A); g.lineTo(...e.B); g.stroke();
    return e;
  };
  line(o.cut, "rgba(255,40,40,0.9)", 7);
  const e = line(n.cut, "rgba(0,230,255,1)", 3);
  g.font = "bold 22px sans-serif"; g.fillStyle = "yellow"; g.strokeStyle = "black"; g.lineWidth = 3;
  for (const [t, p] of [["A", e.A], ["B", e.B]]) { g.strokeText(t, p[0] + 6, p[1] - 6); g.fillText(t, p[0] + 6, p[1] - 6); }
  const png = cv.toBuffer("image/png");
  fs.writeFileSync(file, png);
  return png;
}

const SYSTEM = `You judge street cross-sections against an aerial orthophoto. A cross-section (profile) lists the strips of a street from end A to end B, each a type and a width in metres, and says what ends it at each end (building, fence, garden, green, open, car_park, water). An automatic change altered the profile. On the image (north up, ${2 * HALF} m across, the cut's centre in the middle) the old profile's extent is the thick red line and the new one's the thin cyan line, with its ends A and B marked. Decide whether the NEW profile describes the street space better than the OLD one: the street space is everything public between the facades or fences: roadway, parking, sidewalks, cycle tracks, tree rows, public verges and squares; private front gardens, yards, courtyards, car parks of houses and firms are not. Widths are secondary to what is included. Answer "better", "worse", "same" (no difference that matters) or "unsure" (the photo does not tell), with one short sentence on what the changed part is on the photo.`;
const SCHEMA = { type: "object", properties: { verdict: { type: "string", enum: ["better", "worse", "same", "unsure"] }, reason: { type: "string" } }, required: ["verdict", "reason"], additionalProperties: false };

async function judge(id, o, n, country, png) {
  const file = path.join(CACHE, `${id}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const text = `Street: ${n.title || "unnamed"} (${country}, ${n.cut.kind || "?"}).\nOLD profile A→B: ${parts(o)}; ${edges(o)}.\nNEW profile A→B: ${parts(n)}; ${edges(n)}.`;
  const res = await client.beta.messages.create({
    model: MODEL, max_tokens: 2000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    system: SYSTEM,
    output_config: { format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } }, { type: "text", text }] }],
  });
  if (res.stop_reason === "refusal") return { verdict: "unsure", reason: "refused", usage: res.usage };
  const out = { ...JSON.parse(res.content.find((b) => b.type === "text")?.text || "{}"), usage: { input: res.usage.input_tokens, output: res.usage.output_tokens } };
  fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

const changed = fs.readdirSync(path.join(OUT, NEW)).filter((f) => /^\d+\.json$/.test(f)).map((f) => f.slice(0, -5))
  .filter((id) => (!ONLY || ONLY.includes(id)) && fs.existsSync(path.join(OUT, OLD, `${id}.json`)))
  .filter((id) => JSON.stringify(read(OLD, id).existing) !== JSON.stringify(read(NEW, id).existing))
  .sort((a, b) => a - b).slice(0, LIMIT);
const rows = [], tokens = { input: 0, output: 0 };
for (const id of changed) {
  const o = read(OLD, id), n = read(NEW, id), country = stateOf(n.cut);
  const png = await image(id, o, n, country).catch(() => null);
  if (!png) { rows.push(`#${id} ${country} ${n.title}: no orthophoto`); continue; }
  const v = await judge(id, o, n, country, png);
  tokens.input += v.usage?.input || 0; tokens.output += v.usage?.output || 0;
  rows.push(`#${id} ${country} ${n.cut.city} ${n.title || "-"}: ${v.verdict.toUpperCase()} – ${v.reason}`);
  console.error(rows.at(-1));
}
const count = (w) => rows.filter((r) => r.includes(`: ${w.toUpperCase()} `)).length;
const report = [...rows, "", `${changed.length} cuts: better ${count("better")}, worse ${count("worse")}, same ${count("same")}, unsure ${count("unsure")}`,
  `tokens: input ${tokens.input}, output ${tokens.output} (${MODEL}; answers kept in ${path.relative(ROOT.pathname, CACHE)})`].join("\n");
console.log(report);
if (opt("out")) fs.writeFileSync(opt("out"), report + "\n");
