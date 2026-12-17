// A judge of changed cuts on the orthophoto (Bára 13. 12. 2026: the checks of a measurement by the API instead of an agent
// at hand): for each cut whose profile differs between two replay runs (tools/measure_change.mjs), the orthophoto of the
// cut's own source (ortho/registry.js) with the old and the new extent of the profile drawn on it, and both profiles, go
// to Claude, which says whether the new one is better, worse, the same or unsure, and why.
//   node evaluation/ortho-judge/judge.mjs --old=<run> --new=<run> [--limit=20] [--only=1,7] [--out=file]
// The key: ANTHROPIC_API_KEY in .env at the root (git ignores it). Images and answers are kept in data/ortho-judge/<new run>/,
// so a second run asks only what is missing. Prints the verdicts and the tokens spent.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { OUT, DATA } from "../replay/paths.mjs";
import { loadEnv, stateOf, orthoImage, answerOf, HALF } from "./ortho-image.mjs";

const ROOT = new URL("../../", import.meta.url);
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OLD = opt("old"), NEW = opt("new"), LIMIT = +(opt("limit") || 20);
const ONLY = opt("only")?.split(",");
if (!OLD || !NEW) { console.error("Usage: node evaluation/ortho-judge/judge.mjs --old=<run> --new=<run> [--limit=20] [--only=ids] [--out=file]"); process.exit(2); }

loadEnv();
const MODEL = "claude-opus-5-5";
const client = new Anthropic();
const CACHE = path.join(DATA, "..", "ortho-judge", NEW);
fs.mkdirSync(CACHE, { recursive: true });

const read = (run, id) => JSON.parse(fs.readFileSync(path.join(OUT, run, `${id}.json`), "utf8"));
// A loose ground is part of what a strip is (looseground, 17. 12. 2026); nothing is said of ordinary paving.
const SURFACE = { unpaved: " (surface: fine gravel or compacted earth)", sand: " (surface: sand)", bark: " (surface: bark or woodchips)" };
const parts = (o) => (o.existing?.segments || []).map((s) => `${s.type} ${s.width} m${SURFACE[s.permeable] || ""}`).join(", ");
const edges = (o) => `end A: ${o.existing?.edges?.left}, end B: ${o.existing?.edges?.right}`;
const span = (cut) => cut.span || cut.reach || { left: 22, right: 22 };
// The cache of a cut is keyed by both profiles and spans too: measure_change names its run the same each time, and a changed
// derivation must not get the verdict of the profile before (review 14. 12. 2026).
const keyOf = (id, o, n) => `${id}-${createHash("sha256").update(JSON.stringify([o.existing, n.existing, span(o.cut), span(n.cut), n.cut.lat, n.cut.lon, n.cut.bearing])).digest("hex").slice(0, 12)}`;

// The old extent of the profile thick red, the new one thin cyan with its ends A and B.
async function image(id, o, n) {
  const file = path.join(CACHE, `${keyOf(id, o, n)}.png`);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const png = await orthoImage({ ...n.cut, source: n.cut.sources?.orthoCity }, [
    { ...span(o.cut), color: "rgba(255,40,40,0.9)", width: 7 },
    { ...span(n.cut), color: "rgba(0,230,255,1)", width: 3, letters: true },
  ]);
  if (png) fs.writeFileSync(file, png);
  return png;
}

const SYSTEM = `You judge street cross-sections against an aerial orthophoto. A cross-section (profile) lists the strips of a street from end A to end B, each a type and a width in metres, and says what ends it at each end (building, fence, garden, green, open, car_park, water). An automatic change altered the profile. On the image (north up, ${2 * HALF} m across, the cut's centre in the middle) the old profile's extent is the thick red line and the new one's the thin cyan line, with its ends A and B marked. Decide whether the NEW profile describes the street space better than the OLD one: the street space is everything public between the facades or fences: roadway, parking, sidewalks, cycle tracks, tree rows, public verges and squares; private front gardens, yards, courtyards, car parks of houses and firms are not. Widths are secondary to what is included. Answer "better", "worse", "same" (no difference that matters) or "unsure" (the photo does not tell), with one short sentence on what the changed part is on the photo.`;
const SCHEMA = { type: "object", properties: { verdict: { type: "string", enum: ["better", "worse", "same", "unsure"] }, reason: { type: "string" } }, required: ["verdict", "reason"], additionalProperties: false };

async function judge(id, o, n, country, png) {
  const file = path.join(CACHE, `${keyOf(id, o, n)}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const text = `Street: ${n.title || "unnamed"} (${country}, ${n.cut.kind || "?"}).\nOLD profile A→B: ${parts(o)}; ${edges(o)}.\nNEW profile A→B: ${parts(n)}; ${edges(n)}.`;
  const res = await client.beta.messages.create({
    model: MODEL, max_tokens: 8000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    system: SYSTEM,
    output_config: { format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } }, { type: "text", text }] }],
  });
  const usage = { input: res.usage.input_tokens, output: res.usage.output_tokens }, v = answerOf(res);
  if (!v) return { verdict: "unsure", reason: `no usable answer (${res.stop_reason}); asked again next run`, usage };
  const out = { ...v, usage };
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
  let png = null, why = "";
  try { png = await image(id, o, n); } catch (e) { why = ` (${e.message})`; }
  if (!png) { rows.push(`#${id} ${country} ${n.title}: no orthophoto${why}`); continue; }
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
