// The replay in Node (code-health plan, step 13b, 28. 11. 2026): every cut of a sample made by the core of a cut
// (app/public/app/cut-core.js computeCut) over the recorded answers, as harness.js makes it in the page, without a
// browser (node-player.mjs). What the page alone makes (the drawings and their export, the Návrh's editors and palette,
// the saved file loaded again) is not written: compare.mjs compares only the fields this run has (README "Přehrávka v Node").
//   node evaluation/replay/node.mjs <sample> <run> [--jobs=N] [--canvas=draw] [--lang=cs] [--from=N --to=N] [--switches='wien=0&off=mapfill'] [--keep]
//   node evaluation/replay/compare.mjs <run in the page> <run>
// The run's folder is made anew (review 29. 11. 2026: cuts of an earlier run with other switches stayed in it); --keep goes on
// with the cuts not written yet, only with the same sample, language, switches and canvases as the run in it (_done.json).
// _done.json says ok: true only when every process ended well (a crashed one leaves ok: false and the run fails).
// --jobs=N: N processes, each a stretch of the sample. Every stretch (also --from, or a cut --keep left out) first makes the
// cut before it unwritten (a click near the cut shown is placed differently, cut-core.js AGAIN_M), so the cuts come out as
// in one process. --canvas=draw: every canvas drawn in Node, none of the recorded readbacks (README "Přehrávka v Node").
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { DATA, OUT } from "./paths.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [SAMPLE = "sample", RUN = `node-${SAMPLE}`] = args.filter((a) => !a.startsWith("--"));
const LANG = opt("lang") || "cs", FROM = Number(opt("from") ?? 0), TO = Number(opt("to") ?? Infinity), JOBS = Number(opt("jobs") || 1);
const PART = opt("part"); // "k/N": one of the processes of --jobs
const KEEP = args.includes("--keep");
// The page's address as the replay in the page has it (?osm=balik: the packed OSM tiles that were recorded).
const SEARCH = `replay=play&run=${RUN}&sample=${SAMPLE}&lang=${LANG}&osm=balik${opt("switches") ? "&" + opt("switches") : ""}`;
const all = JSON.parse(fs.readFileSync(path.join(HERE, `${SAMPLE}.json`), "utf8"));
const chosen = all.filter((p) => p.id >= FROM && p.id <= TO);
const dir = path.join(OUT, RUN), DONE = path.join(dir, "_done.json");
// What makes two runs comparable: --keep goes on only with the same.
const SETTINGS = { mode: "node", sample: SAMPLE, lang: LANG, search: `?${SEARCH}`, canvas: opt("canvas") || "recorded" };
const t0 = Date.now();

if (!PART) startRun();

if (JOBS > 1 && !PART) {
  // The parent: the processes, then what they did together.
  const own = args.filter((a) => !a.startsWith("--jobs="));
  const codes = await Promise.all(Array.from({ length: JOBS }, (_, k) => new Promise((ok) => {
    spawn(process.execPath, [new URL(import.meta.url).pathname, ...own, `--part=${k}/${JOBS}`], { stdio: ["ignore", "ignore", "inherit"] }).on("exit", ok);
  })));
  const partFile = (k) => path.join(dir, `_part${k}.json`);
  const parts = Array.from({ length: JOBS }, (_, k) => (fs.existsSync(partFile(k)) ? JSON.parse(fs.readFileSync(partFile(k), "utf8")) : null));
  parts.forEach((p, k) => p && fs.rmSync(partFile(k)));
  const failed = codes.map((c, k) => (c || !parts[k] ? `process ${k + 1}/${JOBS} ended with ${c}` : null)).filter(Boolean);
  if (failed.length) fail(failed.join("; "));
  finish(chosen.length, parts.reduce((a, p) => a + p.recorded, 0), parts.reduce((a, p) => a + p.drawn, 0), parts[0].fields);
  process.exit(0);
}

const { startPlayer, FIELDS } = await import("./node-player.mjs");
const { play, canvasStats } = await startPlayer({ data: DATA, search: SEARCH, canvases: opt("canvas") !== "draw" });
const name = (p) => p.rec || `${SAMPLE}:${p.id}`; // p.rec: the cut as another recording named it (sample-states.json)
let stretch = chosen;
if (PART) {
  const [k, n] = PART.split("/").map(Number), size = Math.ceil(chosen.length / n);
  stretch = chosen.slice(k * size, (k + 1) * size);
}
const outFile = (p) => path.join(dir, `${p.id}.json`);
try {
  let last = null; // the cut played last (the one shown on the page when the next is clicked)
  for (const [n, p] of stretch.entries()) {
    if (KEEP && fs.existsSync(outFile(p))) continue;
    const before = all[all.indexOf(p) - 1];
    if (before && last !== before) await play(before, name(before));
    const out = await play(p, name(p));
    last = p;
    fs.writeFileSync(outFile(p), JSON.stringify(out));
    if (process.stdout.isTTY) process.stdout.write(`\r${n + 1}/${stretch.length} ${p.id}   `);
  }
} catch (err) {
  if (PART) throw err;
  fail(String(err?.stack || err));
}
if (PART) {
  fs.writeFileSync(path.join(dir, `_part${PART.split("/")[0]}.json`), JSON.stringify({ ...canvasStats, fields: FIELDS }));
  process.exit(0);
}
finish(stretch.length, canvasStats.recorded, canvasStats.drawn, FIELDS);
process.exit(0);

// The folder of the run: new (an earlier run's cuts away), or with --keep the same run going on. _done.json says it is not done.
function startRun() {
  if (KEEP && fs.existsSync(DONE)) {
    const was = JSON.parse(fs.readFileSync(DONE, "utf8"));
    const differs = Object.keys(SETTINGS).filter((k) => was[k] !== SETTINGS[k]);
    if (differs.length) {
      console.error(`${RUN}: --keep, but the run in ${dir} was made with another ${differs.map((k) => `${k} (${was[k]} ≠ ${SETTINGS[k]})`).join(", ")}`);
      process.exit(2);
    }
  } else if (KEEP && fs.existsSync(dir) && fs.readdirSync(dir).length) {
    console.error(`${RUN}: --keep, but ${dir} has no _done.json to say how its cuts were made`);
    process.exit(2);
  } else fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DONE, JSON.stringify({ ...SETTINGS, ok: false, progress: "running" }));
}
function fail(why) {
  fs.writeFileSync(DONE, JSON.stringify({ ...SETTINGS, ok: false, progress: `failed: ${why.split("\n")[0]}` }));
  console.error(`\n${RUN}: failed, ${why}`);
  process.exit(1);
}
function finish(cuts, recorded, drawn, fields) {
  const progress = `done ${cuts} in ${Math.round((Date.now() - t0) / 1000)} s${JOBS > 1 ? ` (${JOBS} processes)` : ""}`;
  // The canvases' readbacks: given back from the recording (?replay=canvas in the page) or drawn here (close, not equal).
  const canvas = `canvas: ${recorded} recorded, ${drawn} drawn in Node`;
  fs.writeFileSync(DONE, JSON.stringify({ ...SETTINGS, ok: true, progress, canvasStats: canvas, fields }));
  process.stdout.write(`\n${RUN}: ${progress}, ${canvas}\n`);
}
