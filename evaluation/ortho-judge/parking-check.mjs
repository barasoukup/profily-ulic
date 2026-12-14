// Why cars do not stand where the app guessed they would (Bára 14. 12. 2026): every parking strip the app estimated (the law's
// guess, derive/lanes.js, or the car model, ai-kerbs.js parkFromAi) in the samples, and a control set of parking strips the data
// measured (a surface map, OSM, a city's inventory), asked blind: the judge sees the strips as numbered magenta pieces of the
// profile's line on the orthophoto with street photos, never that the app put parking there, and says what is in each piece,
// whether cars stand there and, where none do, why (from a fixed list, so the reasons can be counted). The control set tells how
// often the judge sees no parking where the data have it, the yardstick for the estimates' numbers.
//   node evaluation/ortho-judge/parking-check.mjs [--control=50] [--wait=90] [--out=evaluation/ortho-judge/parking-check.md]
// Answers kept in data/ortho-judge/parking-check/ (judgeBatch); a run collects a batch still running and asks what is left.
import fs from "node:fs";
import path from "node:path";
import { OUT, DATA } from "../replay/paths.mjs";
import { judgeBatch, stateOf } from "../../logging/weekly-judge.mjs";
import { HALF } from "./ortho-image.mjs";
import { streetPhotos } from "./street-photos.mjs";

const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const CONTROL = +(opt("control") ?? 50), WAIT = +(opt("wait") || 90), REPORT = opt("out") || "evaluation/ortho-judge/parking-check.md";
// The replay runs of today's code (the switch aikeeplanes was deleted, so its "old" runs are the code as it is).
const RUNS = ["sample", "sample-cz", "sample-states", "sample-more"].map((s) => `mc-off-aikeeplanes-${s}-old`);

const WHAT = ["parking_parallel", "parking_angled_or_perpendicular", "traffic_lane", "cycle_lane", "bus_lane", "shoulder_or_hatching", "sidewalk", "green_verge", "tree_row", "driveways_or_entrances", "tram", "other", "cannot_tell"];
const WHY = ["no_parking_sign", "kerb_or_road_marking", "no_kerb_level_surface", "roadway_too_narrow", "driveways_entrances", "bus_stop", "cycle_lane", "main_road_traffic", "piece_not_in_roadway", "construction", "none_visible"];
const SYSTEM = `You look at a street's cross-section on an aerial orthophoto (north up, ${2 * HALF} m across) and at street-level photos. The cyan line is the cross-section from end A to end B, white ticks across it the boundaries between its strips, the yellow dot the clicked point. Some pieces of the line are drawn thicker in magenta and numbered; for each numbered piece say what really occupies that band of the street along its length near the line (not only at the line itself): "what" from the list, "cars" whether vehicles stand parked in that band (on the orthophoto or the photos: "many", "few", "none", "cannot_tell"; moving traffic is not parking), and when no cars stand there, "why_none": every reason you can see from the list (no_parking_sign: a sign forbidding stopping or parking; kerb_or_road_marking: a yellow kerb line, zigzags, hatching or other markings; no_kerb_level_surface: a level paved surface without kerbs, as in old-town streets; roadway_too_narrow: the roadway leaves no room for parked cars beside the traffic; driveways_entrances: gates, garage entrances or driveways along it; bus_stop; cycle_lane; main_road_traffic: a busy main road where nobody stops; piece_not_in_roadway: the piece lies on a sidewalk, verge or elsewhere beyond the kerb; construction; none_visible: no reason to be seen). "roadway": whether the roadway (kerb to kerb) at the line is about as the strips imply ("ok"), clearly narrower ("narrower") or wider ("wider"), or "cannot_tell". "character": what kind of street it is. "confidence" of the answer for that piece, and a short "note" in Czech. The street photos may be older than the orthophoto or a few metres away; say so in the note when they disagree.`;
const SCHEMA = { type: "object", properties: {
  verdict: { type: "string", enum: ["answered", "unsure"] },
  character: { type: "string", enum: ["quiet_residential", "old_town_shared_surface", "main_road", "shopping_street", "industrial", "new_development", "rural", "other"] },
  pieces: { type: "array", items: { type: "object", properties: {
    n: { type: "integer" },
    what: { type: "string", enum: WHAT },
    cars: { type: "string", enum: ["many", "few", "none", "cannot_tell"] },
    why_none: { type: "array", items: { type: "string", enum: WHY } },
    roadway: { type: "string", enum: ["ok", "narrower", "wider", "cannot_tell"] },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    note: { type: "string" },
  }, required: ["n", "what", "cars", "why_none", "roadway", "confidence", "note"], additionalProperties: false } },
}, required: ["verdict", "character", "pieces"], additionalProperties: false };

const kindOf = (s) => (s.source === "estimate" ? (s.ai ? "model" : "law") : "data");
const ROADISH = new Set(["lane", "shoulder", "parking", "bus_lane", "cycle_lane", "advisory_cycle_lane", "sharrow_lane", "tram", "tram_lane"]);
// A deterministic pick of the control cuts (the same on every run): every k-th cut with measured parking.
const cuts = [], control = [];
for (const run of RUNS) {
  const dir = path.join(OUT, run);
  for (const f of fs.readdirSync(dir).filter((x) => /^\d+\.json$/.test(x)).sort((a, b) => parseInt(a) - parseInt(b))) {
    const o = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), segs = o.existing?.segments;
    if (!segs?.length || !o.cut) continue;
    const c = { run, id: f.slice(0, -5), o };
    if (segs.some((s) => s.type === "parking" && s.source === "estimate")) cuts.push({ ...c, ask: "estimate" });
    else if (segs.some((s) => s.type === "parking")) control.push({ ...c, ask: "data" });
  }
}
const step = Math.max(1, Math.floor(control.length / (CONTROL || 1)));
const chosen = [...cuts, ...(CONTROL ? control.filter((_, i) => i % step === 0).slice(0, CONTROL) : [])];

const items = chosen.map(({ run, id, o, ask }) => {
  const segs = o.existing.segments, total = segs.reduce((a, s) => a + s.width, 0);
  const reach = o.cut.span || o.cut.reach || { left: 22, right: 22 }, k = total / (reach.left + reach.right || 1);
  const span = { left: reach.left * k, right: reach.right * k };
  let at = 0;
  const pieces = [];
  segs.forEach((s, i) => { if (s.type === "parking" && (ask === "data" ? s.source !== "estimate" : s.source === "estimate")) pieces.push({ i, s, d0: at, d1: at + s.width }); at += s.width; });
  pieces.forEach((p, q) => { p.n = q + 1; });
  const ticks = segs.slice(0, -1).reduce((a, s) => [...a, (a.at(-1) || 0) + s.width], []);
  const clip = (v) => Math.max(-(HALF - 1), Math.min(HALF - 1, v));
  const lines = [{ left: Math.min(span.left, HALF - 1), right: Math.min(span.right, HALF - 1), color: "rgba(0,230,255,1)", width: 3, letters: true, ticks: span.left <= HALF - 1 && span.right <= HALF - 1 ? ticks : [] },
    ...pieces.map((p) => ({ left: clip(span.left - p.d0), right: clip(p.d1 - span.left), color: "rgba(255,0,200,1)", width: 7, label: String(p.n) }))];
  // Blind: the strips are told by position, the pieces asked about by number only, with no type.
  const strips = segs.map((s, i) => { const p = pieces.find((x) => x.i === i); return p ? `[piece ${p.n}] ${s.width} m` : `${s.type}${s.dir ? ` ${s.dir}` : ""} ${s.width} m`; });
  const text = `Place: ${stateOf(o.cut)}, ${o.cut.city || "?"}, ${o.title || "unnamed"}.\nThe cross-section A→B: ${strips.join(", ")}; ${total.toFixed(2)} m in all.\nPieces to answer: ${pieces.map((p) => `${p.n} (${p.d0.toFixed(1)}–${p.d1.toFixed(1)} m from A)`).join(", ")}.`;
  const extra = async () => (await streetPhotos(o.cut)).map((ph) => ({ caption: `Street photo looking ${ph.way === "along" ? "along the street (end A on the left)" : "back (end A on the right)"}, ${ph.year}, ${ph.d} m from the cut:`, type: "image/jpeg", data: ph.jpg }));
  const roadway = segs.filter((s) => ROADISH.has(s.type)).reduce((a, s) => a + s.width, 0);
  return { key: `parkcheck|${run}|${id}|${JSON.stringify(segs)}`, run, id, o, ask, pieces, roadway, extra,
    cut: { lat: o.cut.lat, lon: o.cut.lon, bearing: o.cut.bearing, city: o.cut.city, source: o.cut.sources?.orthoCity }, lines, text };
});
console.error(`parking check: ${cuts.length} cuts with estimated parking, ${items.length - cuts.length} control cuts`);

// --dry=N: the first N images and texts into the scratch folder given by --dryout, no batch.
if (opt("dry")) {
  const { orthoImage } = await import("./ortho-image.mjs");
  for (const it of items.slice(0, +opt("dry"))) { fs.writeFileSync(path.join(opt("dryout"), `${it.id}-${it.run}.png`), await orthoImage(it.cut, it.lines)); console.log(it.text, "\n"); }
  process.exit(0);
}
let got = new Map();
for (let round = 0; round < 12; round++) {
  const before = got.size;
  got = await judgeBatch(items, { dir: path.join(DATA, "..", "ortho-judge", "parking-check"), system: SYSTEM, schema: SCHEMA, wait: WAIT, maxTokens: 4000 });
  console.error(`parking check: ${got.size} of ${items.length} answered`);
  if (got.size >= items.length || got.size === before) break;
}

// The report: per group (law, model, data) how many pieces hold cars; the reasons where none do, by group and by state and kind
// of street; the roadway judged; the pieces without cars listed with their links.
// The ways' OSM tags (fetched once into ways.json by one call of the OSM API's /ways; the replay keeps no highway).
const WAYS = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, "..", "ortho-judge", "parking-check", "ways.json"), "utf8")); } catch { return {}; } })();
const rows = [];
for (const it of items) {
  const v = got.get(it.key);
  if (!v?.pieces) continue;
  for (const p of it.pieces) {
    const a = v.pieces.find((x) => x.n === p.n);
    if (!a) continue;
    const sg = it.o.existing.segments, nb = [sg[p.i - 1], sg[p.i + 1]];
    const beside = !nb[0] || !nb[1] ? "at_end" : nb.some((x) => ["sidewalk", "sidewalk_bikes", "shared_path"].includes(x.type)) ? "by_sidewalk" : nb.some((x) => ["green", "tree_row", "paved_area"].includes(x.type)) ? "by_green_or_paved" : "in_roadway";
    rows.push({ beside, src: it.o.cut.sources?.estimate ? "ortho_estimate" : "surface_map", group: kindOf(p.s), state: stateOf(it.o.cut), highway: WAYS[it.o.cut.wayId]?.highway || "?", surface: WAYS[it.o.cut.wayId]?.surface || "?", character: v.character, oneway: !segs2way(it.o.existing.segments), roadway: it.roadway, width: p.s.width, a, it });
  }
}
function segs2way(segs) { const d = new Set(segs.filter((s) => s.type === "lane").map((s) => s.dir)); return d.has("forward") && d.has("backward") || d.has(undefined); }
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)} %` : "–");
const link = (o) => `https://streetspace.eu/profiles/#cut=${o.cut.lat.toFixed(6)},${o.cut.lon.toFixed(6)},${Math.round(o.cut.bearing * 10) / 10}`;
const out = ["# Odhadnuté stání: stojí tam auta? (" + new Date().toISOString().slice(0, 10) + ")", "",
  "Soudce (Claude claude-opus-5-5, Batch API) viděl ortofoto a fotky z ulice; pásy stání jen jako očíslované úseky, bez typu (naslepo).",
  "„data“ je kontrolní skupina: stání změřené v datech (mapa povrchů, OSM, pasport). Její podíl „bez aut“ je měřítko pro odhady.", "",
  "| skupina | úseků | auta stojí | bez aut | nejde poznat |", "|---|---|---|---|---|"];
for (const g of ["law", "model", "data"]) {
  const r = rows.filter((x) => x.group === g), cars = r.filter((x) => x.a.cars === "many" || x.a.cars === "few").length, none = r.filter((x) => x.a.cars === "none").length;
  out.push(`| ${g} | ${r.length} | ${cars} (${pct(cars, r.length)}) | ${none} (${pct(none, r.length)}) | ${r.length - cars - none} |`);
}
const tally = (r, f) => { const m = new Map(); for (const x of r) for (const k of [].concat(f(x))) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", "); };
for (const g of ["law", "model", "data"]) {
  const none = rows.filter((x) => x.group === g && x.a.cars === "none");
  if (!none.length) continue;
  out.push("", `## ${g}: kde auta nestojí (${none.length})`, "",
    `- důvody: ${tally(none, (x) => x.a.why_none.length ? x.a.why_none : ["(žádný)"])}`,
    `- co tam je: ${tally(none, (x) => x.a.what)}`,
    `- vozovka: ${tally(none, (x) => x.a.roadway)}`,
    `- ulice: ${tally(none, (x) => x.character)}`,
    `- OSM highway: ${tally(none, (x) => x.highway)}`,
    `- OSM surface: ${tally(none, (x) => x.surface)}`,
    `- vedle úseku: ${tally(none, (x) => x.beside)}; zdroj profilu: ${tally(none, (x) => x.src)}`,
    `- stát: ${tally(none, (x) => x.state)}`,
    `- jistota: ${tally(none, (x) => x.a.confidence)}`);
  // The same counts where cars stand, to tell a reason that marks the misses from one that is everywhere.
  const cars = rows.filter((x) => x.group === g && (x.a.cars === "many" || x.a.cars === "few"));
  out.push(`- pro srovnání, kde auta stojí (${cars.length}): ulice ${tally(cars, (x) => x.character)}; vozovka ${tally(cars, (x) => x.a.roadway)}; OSM highway ${tally(cars, (x) => x.highway)}; surface ${tally(cars, (x) => x.surface)}; vedle úseku ${tally(cars, (x) => x.beside)}; zdroj profilu ${tally(cars, (x) => x.src)}`);
}
out.push("", "## Úseky bez aut (odhady)", "");
for (const x of rows.filter((r) => r.group !== "data" && r.a.cars === "none")) out.push(`- ${x.group} | ${x.state}, ${x.it.o.title || "?"} (${x.highway}, ${x.character}) | ${x.a.what}; ${x.a.why_none.join(", ") || "–"}; vozovka ${x.a.roadway} | ${x.a.note} | ${link(x.it.o)}`);
fs.writeFileSync(REPORT, out.join("\n") + "\n");
console.log(out.slice(0, 12).join("\n"));
console.error(`report: ${REPORT}`);
