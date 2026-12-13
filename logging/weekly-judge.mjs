// The visitors' corrections of the week judged on the orthophoto (Bára 13. 12. 2026, the second use of the API credit): each
// correction's cut drawn on its orthophoto (evaluation/ortho-judge/ortho-image.mjs) goes with the app's and the visitor's
// profile to Claude by the Batch API (half the price; most batches end within an hour), which says who is right, what probably
// made the app wrong and a line for docs/backlog.md. Answers are kept in data/ortho-judge/weekly/<key>.json, so a correction is
// judged once; a batch still running is kept in batch.json and collected by the next run.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { loadEnv, stateOf, orthoImage, HALF } from "../evaluation/ortho-judge/ortho-image.mjs";
import { classifyChanges, editKey } from "./weekly-report.js";

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "data", "ortho-judge", "weekly");
const MODEL = "claude-opus-5-5";
const strip = (x) => `${x.t}${x.o ? ` ${x.o}` : ""} ${x.w} m`;
const profile = (p) => `${(p.s || []).map(strip).join(", ")}; end A: ${p.l ?? "–"}, end B: ${p.r ?? "–"}; ${(p.s || []).reduce((a, x) => a + x.w, 0).toFixed(2)} m in all`;

const SYSTEM = `You check visitors' corrections of street cross-sections against an aerial orthophoto. The app derives the profile of a street from open data: its strips from end A to end B, each a type and a width in metres, and what ends it at each end (building, fence, garden, green, open, car_park, water). A visitor corrected it. On the image (north up, ${2 * HALF} m across) the cyan line is the cut through the clicked point (the yellow dot), drawn as far as the app searched for the street's ends, not to the profile's own ends; A is its end to the left of the street's direction. The street space is everything public between the facades or fences: roadway, parking, sidewalks, cycle tracks, tram tracks and platforms, tree rows, public verges and squares; private front gardens, yards and car parks of houses and firms are not. Decide from the photo whose version describes the street better: "visitor" (the correction fixes a real error of the app), "app" (the app's version was right; the correction is wrong, or is a wish for the street rather than a fix), "partly", or "unsure" (the photo does not tell). reason: one sentence on what the photo shows at the changed part. cause: when the visitor is at least partly right, what in the data or in the derivation probably made the app wrong (e.g. "a private front garden counted as a public verge", "the tram platform is mapped as green"); else empty. backlog: when the visitor is at least partly right, one line in Czech for the developer's backlog: the place, what the app does wrong, the likely cause; else empty.`;
const SCHEMA = { type: "object", properties: { verdict: { type: "string", enum: ["visitor", "app", "partly", "unsure"] }, reason: { type: "string" }, cause: { type: "string" }, backlog: { type: "string" } }, required: ["verdict", "reason", "cause", "backlog"], additionalProperties: false };

const idOf = (key) => createHash("sha256").update(key).digest("hex").slice(0, 32);
const answerFile = (key) => path.join(DIR, `${idOf(key)}.json`);
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const answers = (rows) => new Map(rows.map((r) => [editKey(r), answerFile(editKey(r))]).filter(([, f]) => fs.existsSync(f)).map(([k, f]) => [k, read(f)]));

// Collects a batch that ended into the answer files; true when it has ended.
async function collect(client, pending) {
  const batch = await client.messages.batches.retrieve(pending.id);
  if (batch.processing_status !== "ended") return false;
  for await (const r of await client.messages.batches.results(pending.id)) {
    const key = pending.keys[r.custom_id];
    if (!key) continue;
    if (r.result.type !== "succeeded") { console.error(`judge: ${r.custom_id} ${r.result.type}`); continue; }
    const m = r.result.message;
    const v = m.stop_reason === "refusal" ? { verdict: "unsure", reason: "refused", cause: "", backlog: "" } : JSON.parse(m.content.find((b) => b.type === "text")?.text || "{}");
    fs.writeFileSync(answerFile(key), JSON.stringify({ ...v, usage: { input: m.usage.input_tokens, output: m.usage.output_tokens } }));
  }
  fs.rmSync(path.join(DIR, "batch.json"));
  return true;
}

// corrections: the deduplicated rows of the report (with profile.before/after, lat, lon, bearing, reach_*, city, street, highway).
// Waits for the batch up to `wait` minutes; returns Map editKey → { verdict, reason, cause, backlog } of what is judged so far.
export async function judgeCorrections(corrections, { wait = 60 } = {}) {
  loadEnv();
  fs.mkdirSync(DIR, { recursive: true });
  const client = new Anthropic();
  const pendingFile = path.join(DIR, "batch.json");
  if (fs.existsSync(pendingFile)) await collect(client, read(pendingFile));
  const done = answers(corrections);
  const todo = fs.existsSync(pendingFile) ? [] : corrections.filter((r) => !done.has(editKey(r)));
  const requests = [], keys = {};
  for (const r of todo) {
    const key = editKey(r), id = idOf(key);
    const png = await orthoImage({ lat: r.lat, lon: r.lon, bearing: r.bearing, city: r.city }, [{ left: r.reach_left ?? 22, right: r.reach_right ?? 22, color: "rgba(0,230,255,1)", width: 3, letters: true }]).catch((e) => console.error(`judge: no orthophoto at ${r.city}, ${r.street}: ${e.message}`));
    if (!png) continue;
    fs.writeFileSync(path.join(DIR, `${id}.png`), png);
    const changes = classifyChanges(r.profile.before, r.profile.after).map((c) => c.text).join("; ");
    const text = `Place: ${stateOf(r)}, ${r.city || "?"}, ${r.street || "unnamed"} (${r.highway || "?"}).\nAPP profile A→B: ${profile(r.profile.before)}.\nVISITOR profile A→B: ${profile(r.profile.after)}.\nChanges: ${changes || "small"}.`;
    keys[id] = key;
    requests.push({ custom_id: id, params: { model: MODEL, max_tokens: 3000, system: SYSTEM, output_config: { format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } }, { type: "text", text }] }] } });
  }
  if (requests.length) {
    const batch = await client.messages.batches.create({ requests });
    fs.writeFileSync(pendingFile, JSON.stringify({ id: batch.id, keys }));
    console.error(`judge: batch ${batch.id} of ${requests.length} corrections sent`);
  }
  for (const until = Date.now() + wait * 60e3; fs.existsSync(pendingFile) && Date.now() < until;) {
    await new Promise((ok) => setTimeout(ok, 30e3));
    if (await collect(client, read(pendingFile))) break;
  }
  if (fs.existsSync(pendingFile)) console.error("judge: the batch is still running; the next run collects it");
  return answers(corrections);
}
