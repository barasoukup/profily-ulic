// The visitors' corrections of the week judged on the orthophoto (Bára 13. 12. 2026, the second use of the API credit): each
// correction's cut drawn on its orthophoto (evaluation/ortho-judge/ortho-image.mjs) goes with the app's and the visitor's
// profile to Claude by the Batch API (half the price; most batches end within an hour), which says who is right, what probably
// made the app wrong and a line for docs/backlog.md. Answers are kept in data/ortho-judge/weekly/<key>.json, so a correction is
// judged once; a batch still running is kept in batch.json and collected by the next run.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { loadEnv, stateOf, orthoImage, answerOf, HALF } from "../evaluation/ortho-judge/ortho-image.mjs";
import { classifyChanges, editKey } from "./weekly-report.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "ortho-judge");
const MODEL = "claude-opus-5-5";
const strip = (x) => `${x.t}${x.o ? ` ${x.o}` : ""} ${x.w} m`;
const profile = (p) => `${(p.s || []).map(strip).join(", ")}; end A: ${p.l ?? "–"}, end B: ${p.r ?? "–"}; ${(p.s || []).reduce((a, x) => a + x.w, 0).toFixed(2)} m in all`;

const SYSTEM = `You check visitors' corrections of street cross-sections against an aerial orthophoto. The app derives the profile of a street from open data: its strips from end A to end B, each a type and a width in metres, and what ends it at each end (building, fence, garden, green, open, car_park, water). A visitor corrected it. On the image (north up, ${2 * HALF} m across) the cyan line is the cut through the clicked point (the yellow dot), drawn as far as the app searched for the street's ends, not to the profile's own ends; A is its end to the left of the street's direction. The street space is everything public between the facades or fences: roadway, parking, sidewalks, cycle tracks, tram tracks and platforms, tree rows, public verges and squares; private front gardens, yards and car parks of houses and firms are not. Decide from the photo whose version describes the street better: "visitor" (the correction fixes a real error of the app), "app" (the app's version was right; the correction is wrong, or is a wish for the street rather than a fix), "partly", or "unsure" (the photo does not tell). reason: one sentence on what the photo shows at the changed part. cause: when the visitor is at least partly right, what in the data or in the derivation probably made the app wrong (e.g. "a private front garden counted as a public verge", "the tram platform is mapped as green"); else empty. backlog: when the visitor is at least partly right, one line in Czech for the developer's backlog: the place, what the app does wrong, the likely cause; else empty.`;
const SCHEMA = { type: "object", properties: { verdict: { type: "string", enum: ["visitor", "app", "partly", "unsure"] }, reason: { type: "string" }, cause: { type: "string" }, backlog: { type: "string" } }, required: ["verdict", "reason", "cause", "backlog"], additionalProperties: false };

const idOf = (key) => createHash("sha256").update(key).digest("hex").slice(0, 32);
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

// Collects a batch that ended into the answer files of `dir`; true when it is done with (ended, or gone: expired, another
// workspace). An unusable result (cut off, not JSON, failed) is not kept and so is asked again by the next run (review 14. 12.).
async function collect(client, dir, pending) {
  let batch;
  try { batch = await client.messages.batches.retrieve(pending.id); }
  catch (e) { if (e.status === 404) { console.error(`judge: batch ${pending.id} is gone, sent again`); fs.rmSync(path.join(dir, "batch.json")); return true; } throw e; }
  if (batch.processing_status !== "ended") return false;
  try {
    for await (const r of await client.messages.batches.results(pending.id)) {
      const key = pending.keys[r.custom_id];
      if (!key) continue;
      if (r.result.type !== "succeeded") { console.error(`judge: ${r.custom_id} ${r.result.type}`); continue; }
      const m = r.result.message, v = answerOf(m);
      if (!v) { console.error(`judge: ${r.custom_id} no usable answer (${m.stop_reason}), asked again next run`); continue; }
      fs.writeFileSync(path.join(dir, `${r.custom_id}.json`), JSON.stringify({ ...v, usage: { input: m.usage.input_tokens, output: m.usage.output_tokens } }));
    }
  } catch (e) { console.error(`judge: the results of ${pending.id} cannot be read (${e.message}); its rows are sent again`); }
  fs.rmSync(path.join(dir, "batch.json"));
  return true;
}

// The shared run of a judge by the Batch API: items [{ key, cut: { lat, lon, bearing, city }, lines, text, extra? }] (extra: an
// async function giving more pictures [{ caption, type, data }] put after the orthophoto; key: what makes an
// answer stale when it changes); a batch at a time in `dir`, waited for up to `wait` minutes. Returns Map key → answer so far.
// At most 150 images a batch (about 0.8 MB each in base64; the limit of a batch is 256 MB), the rest go with the next run.
export async function judgeBatch(items, { dir, system, schema, wait = 60, maxTokens = 8000 }) {
  loadEnv();
  fs.mkdirSync(dir, { recursive: true });
  const client = new Anthropic();
  const pendingFile = path.join(dir, "batch.json");
  const answers = () => new Map(items.map((it) => [it.key, path.join(dir, `${idOf(it.key)}.json`)]).filter(([, f]) => fs.existsSync(f)).map(([k, f]) => [k, read(f)]));
  if (fs.existsSync(pendingFile)) await collect(client, dir, read(pendingFile));
  const done = answers();
  const todo = fs.existsSync(pendingFile) ? [] : items.filter((it) => !done.has(it.key)).slice(0, 150);
  const requests = [], keys = {};
  for (const it of todo) {
    const id = idOf(it.key);
    const png = await orthoImage(it.cut, it.lines).catch((e) => console.error(`judge: no orthophoto at ${it.cut.city}: ${e.message}`));
    if (!png) continue;
    fs.writeFileSync(path.join(dir, `${id}.png`), png);
    // More pictures after the orthophoto (street-level photos: evaluation/ortho-judge/street-photos.mjs), each with its caption.
    const extra = it.extra ? await it.extra().catch((e) => { console.error(`judge: no photos at ${it.cut.city}: ${e.message}`); return []; }) : [];
    keys[id] = it.key;
    requests.push({ custom_id: id, params: { model: MODEL, max_tokens: maxTokens, system, output_config: { format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } },
        ...extra.flatMap((x) => [{ type: "text", text: x.caption }, { type: "image", source: { type: "base64", media_type: x.type, data: x.data.toString("base64") } }]),
        { type: "text", text: it.text }] }] } });
  }
  if (requests.length) {
    const batch = await client.messages.batches.create({ requests });
    fs.writeFileSync(pendingFile, JSON.stringify({ id: batch.id, keys }));
    console.error(`judge: batch ${batch.id} of ${requests.length} sent`);
  }
  for (const until = Date.now() + wait * 60e3; fs.existsSync(pendingFile) && Date.now() < until;) {
    await new Promise((ok) => setTimeout(ok, 30e3));
    if (await collect(client, dir, read(pendingFile))) break;
  }
  if (fs.existsSync(pendingFile)) console.error("judge: the batch is still running; the next run collects it");
  return answers();
}

// The cut on the photo: a cyan line through the clicked point as far as the app searched (a dragged end over 40 m is clipped).
export const reachLine = (r) => [{ left: Math.min(r.reach_left ?? 22, HALF - 2), right: Math.min(r.reach_right ?? 22, HALF - 2), color: "rgba(0,230,255,1)", width: 3, letters: true }];
export { profile, stateOf, ROOT };

// corrections: the deduplicated rows of the report (with profile.before/after, lat, lon, bearing, reach_*, city, street, highway).
// Returns Map editKey → { verdict, reason, cause, backlog } of what is judged so far; the answer's key holds the visitor's
// profile too, so a cut corrected again is judged again.
export async function judgeCorrections(corrections, { wait = 60 } = {}) {
  const items = corrections.map((r) => ({
    key: `${editKey(r)}|${JSON.stringify(r.profile.after)}`, row: r,
    cut: { lat: r.lat, lon: r.lon, bearing: r.bearing, city: r.city }, lines: reachLine(r),
    text: `Place: ${stateOf(r)}, ${r.city || "?"}, ${r.street || "unnamed"} (${r.highway || "?"}).\nAPP profile A→B: ${profile(r.profile.before)}.\nVISITOR profile A→B: ${profile(r.profile.after)}.\nChanges: ${classifyChanges(r.profile.before, r.profile.after).map((c) => c.text).join("; ") || "small"}.`,
  }));
  const got = await judgeBatch(items, { dir: path.join(ROOT, "weekly"), system: SYSTEM, schema: SCHEMA, wait });
  return new Map(items.filter((it) => got.has(it.key)).map((it) => [editKey(it.row), got.get(it.key)]));
}

// The visitors' reports (the button "Nahlásit chybu", reports.mjs --judge; Bára 14. 12. 2026): the visitor's own words, the
// profile the app showed and the cut on its orthophoto; Claude says whether the report holds, what in the data or the derivation
// probably causes it and what to check in OSM, in Czech for Bára.
const REPORT_SYSTEM = `You help the developer of a web app that derives street cross-sections from open data (OpenStreetMap, cadastre, building footprints, an aerial orthophoto). A profile lists the strips of a street from end A to end B, each a type and a width in metres (lane, parking, sidewalk, cycle_lane, cycle_track, bus_lane, tram, green, tree_row, paved_area, …), and what ends it at each end (building, fence, garden, green, open, car_park, water). A visitor reported a problem with the profile at a cut, in their own words and language. On the image (north up, ${2 * HALF} m across) the cyan line is the cut through the clicked point (the yellow dot), drawn as far as the app searched for the street's ends; A is its end to the left of the street's direction. Things the photo cannot show (time-limited bus lanes, parking bans at rush hour, building heights) are judged by whether the report is plausible and what data the app would need. Street-level photos may follow the orthophoto, captioned with their direction and year: use them for what cannot be seen from above. Answer in Czech: verdict "visitor" (the report points at a real error of the app), "partly", "app" (the profile is right, or the report asks for something the app does not model), or "unsure" (neither the photo nor the text tells). reason: one or two sentences on what the photo shows at the reported part. cause: what in the data or derivation probably causes it (e.g. "the buffer of cycleway:left:buffer is not read", "a busway:right=lane with a time condition is drawn as a car lane"). check: what to look at in OSM or the app to confirm (tags of the way, a layer); empty if nothing. backlog: one line for the developer's backlog: the place, what the app does wrong, the likely cause; empty when the app was right.`;
const REPORT_SCHEMA = { type: "object", properties: { verdict: { type: "string", enum: ["visitor", "app", "partly", "unsure"] }, reason: { type: "string" }, cause: { type: "string" }, check: { type: "string" }, backlog: { type: "string" } }, required: ["verdict", "reason", "cause", "check", "backlog"], additionalProperties: false };

// rows: the report rows as reports.mjs reads them, with p = the report's profile ({ text, topics, computed, existing, corrected }).
// Returns Map row key (ts|lat|lon) → answer so far.
export async function judgeReports(rows, { wait = 60 } = {}) {
  const items = rows.filter((r) => r.lat != null && r.p?.existing?.s).map((r) => ({
    key: `${r.ts}|${r.lat}|${r.lon}|${r.p.text || ""}|photos`, row: r,
    cut: { lat: +r.lat, lon: +r.lon, bearing: +r.bearing, city: r.city }, lines: reachLine(r),
    // Street photos where Mapillary has them (lanes, bus lanes, sidewalks: what the reports are mostly about).
    extra: async () => (await (await import("../evaluation/ortho-judge/street-photos.mjs")).streetPhotos({ lat: +r.lat, lon: +r.lon, bearing: +r.bearing }))
      .map((p) => ({ caption: `Street photo looking ${p.way === "along" ? "along the street direction (end A on the left)" : "back against it (end A on the right)"}, ${p.year}${p.pano ? ", panorama" : ""}, ${p.d} m from the cut:`, type: "image/jpeg", data: p.jpg })),
    text: `Place: ${stateOf({ lat: +r.lat, lon: +r.lon, city: r.city })}, ${r.city || "?"}, ${r.street || "unnamed"}.\nThe visitor's topics: ${(r.p.topics || []).join(", ") || "none"}.\nThe visitor wrote: "${r.p.text || ""}"\nProfile ${r.p.corrected ? "after the visitor's own correction" : "the app showed"} A→B: ${profile(r.p.existing)}.${r.p.computed && JSON.stringify(r.p.computed) !== JSON.stringify(r.p.existing) ? `\nProfile the app built A→B: ${profile(r.p.computed)}.` : ""}`,
  }));
  const got = await judgeBatch(items, { dir: path.join(ROOT, "reports"), system: REPORT_SYSTEM, schema: REPORT_SCHEMA, wait });
  return new Map(items.filter((it) => got.has(it.key)).map((it) => [`${it.row.ts}|${it.row.lat}|${it.row.lon}`, got.get(it.key)]));
}
