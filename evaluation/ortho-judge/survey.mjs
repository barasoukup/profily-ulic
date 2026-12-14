// The survey (Bára 14. 12. 2026, the API credit): every cut of a replay run judged on its orthophoto, not a change but the
// profile itself, to find the worst cuts and the commonest kinds of error by state, before visitors report them. Each cut's
// extent is drawn on its orthophoto (ortho-image.mjs) with the strips' boundaries as white ticks, and goes with the profile to
// Claude by the Batch API (logging/weekly-judge.mjs judgeBatch: half the price, answers kept in data/ortho-judge/survey-<run>/).
//   node evaluation/ortho-judge/survey.mjs --run=<replay run> [--limit=900] [--wait=90] [--out=report.md]
// A batch still running is collected by the next run of the same command.
import fs from "node:fs";
import path from "node:path";
import { OUT, DATA } from "../replay/paths.mjs";
import { judgeBatch, stateOf } from "../../logging/weekly-judge.mjs";
import { HALF } from "./ortho-image.mjs";
import { streetPhotos } from "./street-photos.mjs";

const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const RUN = opt("run"), LIMIT = +(opt("limit") || 900), WAIT = +(opt("wait") || 90);
// --photos: Mapillary's photos along the street go with the orthophoto (street-photos.mjs), answers kept apart.
const PHOTOS = process.argv.includes("--photos");
if (!RUN) { console.error("Usage: node evaluation/ortho-judge/survey.mjs --run=<replay run> [--limit=900] [--wait=90] [--out=file]"); process.exit(2); }

export const PHOTO_NOTE = " Street-level photos may follow the orthophoto, each captioned with its direction (along the profile's street direction, end A on the left, or back, end A on the right) and year; use them for what the photo from above cannot show (lane markings, bus lanes, sidewalks under trees, parking), keeping in mind they may be older or a few metres away.";
const SYSTEM = `You check street cross-sections an app derived from open data against an aerial orthophoto. A profile lists the strips of a street from end A to end B, each a type and a width in metres (lane, parking, sidewalk, cycle_lane, cycle_track, bus_lane, tram, green, tree_row, paved_area, shoulder, median, access_road, …), and what ends it at each end (building, fence, garden, green, open, car_park, water). On the image (north up, ${2 * HALF} m across) the cyan line is the profile's extent from A to B, the white ticks across it the boundaries between its strips in order, the yellow dot the clicked point. The street space is everything public between the facades or fences: roadway, parking, sidewalks, cycle tracks, tram tracks and platforms, tree rows, public verges and squares; private front gardens, yards and car parks of houses and firms are not. Judge first what the street is made of (the strips and their order), then the extent, then widths; widths within about 0.5 m are fine. verdict: "good" (it describes the street well), "minor" (small faults: a width off by more than 0.5 m, a strip's type debatable), "wrong" (a strip missing or invented, wrong types that matter, the extent clearly too short or too long), "unsure" (the photo does not tell: shadow, trees, a blurred or missing image). errors: each fault, its kind, the side (A, B, middle) and a short note; empty when good. summary: one sentence in Czech for the developer.${PHOTOS ? PHOTO_NOTE : ""}`;
const KINDS = ["missing_strip", "extra_strip", "wrong_type", "width", "extent_short", "extent_long", "end_type", "lanes_count", "other"];
const SCHEMA = { type: "object", properties: {
  verdict: { type: "string", enum: ["good", "minor", "wrong", "unsure"] },
  errors: { type: "array", items: { type: "object", properties: { kind: { type: "string", enum: KINDS }, side: { type: "string", enum: ["A", "B", "middle"] }, note: { type: "string" } }, required: ["kind", "side", "note"], additionalProperties: false } },
  summary: { type: "string" },
}, required: ["verdict", "errors", "summary"], additionalProperties: false };

const dir = path.join(OUT, RUN);
const ids = fs.readdirSync(dir).filter((f) => /^\d+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort((a, b) => a - b).slice(0, LIMIT);
const items = [];
for (const id of ids) {
  const o = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), "utf8")), segs = o.existing?.segments;
  if (!segs?.length || !o.cut) continue;
  const reach = o.cut.span || o.cut.reach || { left: 22, right: 22 };
  const total = segs.reduce((a, s) => a + s.width, 0);
  // The line is the profile itself: its strips' sum, split about the clicked point as the cut's reach is (a footpath of 1.5 m
  // in a reach of 43 m was drawn 43 m long, and the judge took the gardens under it for the profile; 127 of 806 cuts differ by
  // more than 2 m). The ticks are the strips' inner boundaries from A.
  const k = total / (reach.left + reach.right || 1), span = { left: reach.left * k, right: reach.right * k };
  const ticks = segs.slice(0, -1).reduce((a, s) => [...a, (a.at(-1) || 0) + s.width], []);
  const text = `Place: ${stateOf(o.cut)}, ${o.cut.city || "?"}, ${o.title || "unnamed"} (${o.cut.kind || "?"}).\nProfile A→B: ${segs.map((s) => `${s.type}${s.dir ? ` ${s.dir}` : ""} ${s.width} m`).join(", ")}; end A: ${o.existing.edges?.left ?? "–"}, end B: ${o.existing.edges?.right ?? "–"}; ${total.toFixed(2)} m in all.`;
  const photos = PHOTOS ? async () => (await streetPhotos(o.cut)).map((p) => ({ caption: `Street photo looking ${p.way === "along" ? "along the street direction (end A on the left)" : "back against it (end A on the right)"}, ${p.year}${p.pano ? ", panorama" : ""}, ${p.d} m from the cut:`, type: "image/jpeg", data: p.jpg })) : null;
  items.push({ key: `${id}|${JSON.stringify(o.existing.segments)}|${o.existing.edges?.left}|${o.existing.edges?.right}${PHOTOS ? "|photos" : ""}${Math.abs(reach.left + reach.right - total) > 2 ? "|line2" : ""}`, id, o, extra: photos,
    cut: { lat: o.cut.lat, lon: o.cut.lon, bearing: o.cut.bearing, city: o.cut.city, source: o.cut.sources?.orthoCity },
    lines: [{ left: Math.min(span.left, HALF - 1), right: Math.min(span.right, HALF - 1), color: "rgba(0,230,255,1)", width: 3, letters: true, ticks: span.left <= HALF - 1 && span.right <= HALF - 1 ? ticks : [] }], text });
}
// A batch holds at most 150 images (judgeBatch), so batch after batch while each brings answers.
let got = new Map();
for (let round = 0; round < 12; round++) {
  const before = got.size;
  got = await judgeBatch(items, { dir: path.join(DATA, "..", "ortho-judge", `survey-${RUN}${PHOTOS ? "-photos" : ""}`), system: SYSTEM, schema: SCHEMA, wait: WAIT });
  console.error(`survey: ${got.size} of ${items.length} judged`);
  if (got.size >= items.length || got.size === before) break;
}

// The report: verdicts by state, the kinds of error by state, the wrong cuts with their link.
const rows = items.filter((it) => got.has(it.key)).map((it) => ({ ...it, v: got.get(it.key), state: stateOf(it.o.cut) }));
const states = [...new Set(rows.map((r) => r.state))].sort();
const link = (o) => `https://streetspace.eu/profiles/#cut=${o.cut.lat.toFixed(6)},${o.cut.lon.toFixed(6)},${Math.round(o.cut.bearing * 10) / 10}`;
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)} %` : "–");
const out = [`# Posouzení profilů z ortofota (${RUN})`, "", `${rows.length} z ${items.length} řezů posouzeno (Claude ${"claude-opus-5-5"} přes Batch API).`, "",
  "| stát | řezů | dobře | drobnosti | špatně | nejisté |", "|---|---|---|---|---|---|"];
for (const s of [...states, "celkem"]) {
  const r = s === "celkem" ? rows : rows.filter((x) => x.state === s), n = (v) => r.filter((x) => x.v.verdict === v).length;
  out.push(`| ${s} | ${r.length} | ${pct(n("good"), r.length)} | ${pct(n("minor"), r.length)} | ${pct(n("wrong"), r.length)} | ${pct(n("unsure"), r.length)} |`);
}
out.push("", "## Druhy chyb (u řezů „špatně“ a „drobnosti“)", "", `| stát | ${KINDS.join(" | ")} |`, `|---|${KINDS.map(() => "---").join("|")}|`);
for (const s of [...states, "celkem"]) {
  const errs = (s === "celkem" ? rows : rows.filter((x) => x.state === s)).filter((x) => x.v.verdict !== "good").flatMap((x) => x.v.errors || []);
  out.push(`| ${s} | ${KINDS.map((k) => errs.filter((e) => e.kind === k).length || "").join(" | ")} |`);
}
out.push("", "## Řezy „špatně“", "");
for (const s of states) {
  const bad = rows.filter((x) => x.state === s && x.v.verdict === "wrong");
  if (!bad.length) continue;
  out.push(`### ${s} (${bad.length})`, "");
  for (const r of bad) out.push(`- #${r.id} ${r.o.cut.city}, ${r.o.title || "?"}: ${r.v.summary} (${(r.v.errors || []).map((e) => `${e.kind} ${e.side}`).join(", ")}) ${link(r.o)}`);
  out.push("");
}
const tokens = [...got.values()].reduce((a, v) => [a[0] + (v.usage?.input || 0), a[1] + (v.usage?.output || 0)], [0, 0]);
out.push(`Tokeny: vstup ${tokens[0]}, výstup ${tokens[1]} (Batch: asi ${((tokens[0] * 2 + tokens[1] * 10) / 1e6).toFixed(2)} USD).`);
const report = out.join("\n") + "\n";
if (opt("out")) fs.writeFileSync(opt("out"), report);
process.stdout.write(report);
