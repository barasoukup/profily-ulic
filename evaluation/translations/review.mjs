// A review of the interface's translations by Claude (Bára 14. 12. 2026, the API credit; the translations are machine-made,
// docs/languages.md): each language in chunks of keys, with the Czech original and the English, by the Batch API. It lists
// only the strings it would change (wrong meaning, unnatural, broken {names}, wrong terms) with a suggestion and a reason;
// nothing is changed in app/public/locales. Answers kept in data/translation-review/<lang>-<chunk>.json, a running batch in
// batch.json, collected by the next run.
//   node evaluation/translations/review.mjs [--langs=de,pl] [--wait=60] [--out=evaluation/translations/REVIEW.md]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { loadEnv } from "../ortho-judge/ortho-image.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const LOC = path.join(ROOT, "app", "public", "locales"), DIR = path.join(ROOT, "data", "translation-review");
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const cs = read(path.join(LOC, "cs.json")), en = read(path.join(LOC, "en.json"));
const LANGS = (opt("langs")?.split(",") || fs.readdirSync(LOC).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2))).filter((l) => l !== "cs" && l !== "en");
const CHUNK = 300, WAIT = +(opt("wait") || 60);
const NAMES = { bg: "Bulgarian", da: "Danish", de: "German", el: "Greek", es: "Spanish", et: "Estonian", fi: "Finnish", fr: "French", ga: "Irish", hr: "Croatian", hu: "Hungarian", it: "Italian", lt: "Lithuanian", lv: "Latvian", mt: "Maltese", nl: "Dutch", pl: "Polish", pt: "Portuguese", ro: "Romanian", sk: "Slovak", sl: "Slovenian", sv: "Swedish" };

const SYSTEM = (lang) => `You review the ${NAMES[lang] || lang} translation of the interface of "Street Profiles" (Czech "Profily ulic"), a web app that builds street cross-sections (profiles from facade to facade) from open data and lets people edit them. The strings were machine-translated from Czech; English is given for reference. Report only strings a native speaker would change: a wrong meaning, an unnatural or clumsy phrase, a wrong technical term of street design or traffic (lane, parking lane, cycle track, kerb, verge, tram track, sidewalk), a broken or changed placeholder in {braces}, a wrong register or inconsistency with the rest. Keep the project's rules: the app's name is "Street Profiles" translated into the language; the source of street surfaces is called "surface map" in every state (a "technical map" only as the name of a specific Czech source, translated literally); Czech town names are not declined or translated (Plzeň stays Plzeň); the author is "Bára Soukupová" in Slovak (and Czech), "Bara Soukup" in every other language. Do not report matters of taste or strings that are fine. For each: the key, your suggested string (with the same placeholders), and a short reason in English.`;
const SCHEMA = { type: "object", properties: { issues: { type: "array", items: { type: "object", properties: { key: { type: "string" }, suggestion: { type: "string" }, reason: { type: "string" }, severity: { type: "string", enum: ["error", "unnatural", "term", "placeholder"] } }, required: ["key", "suggestion", "reason", "severity"], additionalProperties: false } } }, required: ["issues"], additionalProperties: false };

loadEnv();
fs.mkdirSync(DIR, { recursive: true });
const client = new Anthropic();
const pendingFile = path.join(DIR, "batch.json");
const jobs = LANGS.flatMap((lang) => {
  const tr = read(path.join(LOC, `${lang}.json`)), keys = Object.keys(cs).filter((k) => typeof tr[k] === "string");
  return Array.from({ length: Math.ceil(keys.length / CHUNK) }, (_, i) => ({ lang, id: `${lang}-${i}`, keys: keys.slice(i * CHUNK, (i + 1) * CHUNK), tr }));
});
const done = (j) => fs.existsSync(path.join(DIR, `${j.id}.json`));

async function collect() {
  const pending = read(pendingFile);
  const batch = await client.messages.batches.retrieve(pending.id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
  if (batch && batch.processing_status !== "ended") return false;
  if (batch) for await (const r of await client.messages.batches.results(pending.id)) {
    if (r.result.type !== "succeeded" || r.result.message.stop_reason !== "end_turn") { console.error(`review: ${r.custom_id} ${r.result.type} ${r.result.message?.stop_reason || ""}`); continue; }
    const m = r.result.message;
    try { fs.writeFileSync(path.join(DIR, `${r.custom_id}.json`), JSON.stringify({ ...JSON.parse(m.content.find((b) => b.type === "text").text), usage: { input: m.usage.input_tokens, output: m.usage.output_tokens } })); }
    catch { console.error(`review: ${r.custom_id} no usable answer`); }
  }
  fs.rmSync(pendingFile);
  return true;
}
if (fs.existsSync(pendingFile)) await collect();
const todo = fs.existsSync(pendingFile) ? [] : jobs.filter((j) => !done(j));
if (todo.length) {
  const requests = todo.map((j) => ({ custom_id: j.id, params: { model: "claude-opus-5-5", max_tokens: 32000, system: SYSTEM(j.lang),
    output_config: { format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: `Strings as JSON lines: key, Czech original, English, ${NAMES[j.lang] || j.lang}.\n${j.keys.map((k) => JSON.stringify([k, cs[k], en[k], j.tr[k]])).join("\n")}` }] } }));
  const batch = await client.messages.batches.create({ requests });
  fs.writeFileSync(pendingFile, JSON.stringify({ id: batch.id }));
  console.error(`review: batch ${batch.id} of ${requests.length} chunks sent`);
}
for (const until = Date.now() + WAIT * 60e3; fs.existsSync(pendingFile) && Date.now() < until;) {
  await new Promise((ok) => setTimeout(ok, 30e3));
  if (await collect()) break;
}
if (fs.existsSync(pendingFile)) console.error("review: the batch is still running; the next run collects it");

// The report: per language the strings to change, errors and placeholders first.
const ORDER = { placeholder: 0, error: 1, term: 2, unnatural: 3 };
const out = ["# Kontrola překladů (Claude přes Batch API)", "", "Jen návrhy, v `app/public/locales` se nic nezměnilo. Překlady jsou strojové; tohle nenahrazuje rodilého mluvčího.", "",
  "| jazyk | chyby | zástupné {…} | termíny | nepřirozené |", "|---|---|---|---|---|"];
const per = {}, tokens = [0, 0];
for (const lang of LANGS) {
  const answers = jobs.filter((j) => j.lang === lang && done(j)).map((j) => read(path.join(DIR, `${j.id}.json`)));
  answers.forEach((a) => { tokens[0] += a.usage?.input || 0; tokens[1] += a.usage?.output || 0; });
  per[lang] = answers.flatMap((a) => a.issues || []).filter((i) => i.key in cs).sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  const n = (s) => per[lang].filter((i) => i.severity === s).length;
  out.push(`| ${lang}${answers.length < jobs.filter((j) => j.lang === lang).length ? " (neúplné)" : ""} | ${n("error")} | ${n("placeholder")} | ${n("term")} | ${n("unnatural")} |`);
}
for (const lang of LANGS) {
  if (!per[lang].length) continue;
  const tr = read(path.join(LOC, `${lang}.json`));
  out.push("", `## ${lang} (${NAMES[lang] || lang})`, "");
  for (const i of per[lang]) out.push(`- **${i.severity}** \`${i.key}\`: „${tr[i.key]}“ → „${i.suggestion}“ (${i.reason})`);
}
out.push("", `Tokeny: vstup ${tokens[0]}, výstup ${tokens[1]} (Batch: asi ${((tokens[0] * 2 + tokens[1] * 10) / 1e6).toFixed(2)} USD).`);
const report = out.join("\n") + "\n";
fs.writeFileSync(path.join(DIR, "issues.json"), JSON.stringify(per));
if (opt("out")) fs.writeFileSync(opt("out"), report);
process.stdout.write(report.split("\n").slice(0, 32).join("\n") + "\n");
