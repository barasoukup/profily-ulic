// One command to measure a change of the derivation (Bára 1. 12. 2026: small changes must be cheap and fast; agents wrote
// their own replay scripts each time). The change sits behind a switch of flags.js; the tool plays the recorded samples
// in Node with the switch's address (the old state) and without it (the new one), compares them cut by cut and runs the
// control set, all offline (no request). --regression adds the estimate's regression against MTVU of Prague and Brno
// (evaluation/ortho-osm/regression.mjs; slower, only for changes of the ortho/OSM estimate). --judge[=20] sends up to that many
// changed cuts a sample to the orthophoto judge (evaluation/ortho-judge/judge.mjs: Claude by the API, about a cent a cut, the key
// in .env; Bára 13. 12. 2026) and prints its counts and the cuts it found worse or could not tell, to look at by eye.
//   node tools/measure_change.mjs --old='off=lanecount'                         new code vs the same with the switch
//   node tools/measure_change.mjs --old='off=lanecount' --samples=sample-states --regression
//   node tools/measure_change.mjs --new='lanecount=1'                           a switch that is off by default: --new
//   node tools/measure_change.mjs --old='off=parcelend' --judge                 and the changed cuts judged on the orthophoto
// Prints per sample how many cuts changed and their ids (compare.mjs shows the details: the run names are printed),
// the control set's result and the regression lines side by side. Level 2 of docs/measuring.md "Úrovně ověření".
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OLD = opt("old") || "", NEW = opt("new") || "";
if (!OLD && !NEW) { console.error("Usage: node tools/measure_change.mjs --old='off=<switch>' | --new='<switch>=1' [--samples=sample,sample-cz,sample-states] [--jobs=8] [--regression] [--judge[=20]]"); process.exit(2); }
const JUDGE = args.find((a) => a === "--judge" || a.startsWith("--judge=")) ? +(opt("judge") || 20) : 0;
const SAMPLES = (opt("samples") || "sample,sample-cz,sample-states").split(",");
const JOBS = opt("jobs") || "8";
const tag = (OLD || NEW).replace(/[^a-z0-9]+/gi, "-").slice(0, 30);
const run = (cmd, a, env = {}) => spawnSync(process.execPath, [cmd, ...a], { cwd: ROOT, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 64 << 20 });
const t0 = Date.now();

for (const s of SAMPLES) {
  const A = `mc-${tag}-${s}-old`, B = `mc-${tag}-${s}-new`;
  for (const [name, sw] of [[A, OLD], [B, NEW]]) {
    const r = run("evaluation/replay/node.mjs", [s, name, `--jobs=${JOBS}`, ...(sw ? [`--switches=${sw}`] : [])]);
    if (r.status) { console.error(`${s} ${name}: the replay failed\n${(r.stderr || r.stdout).slice(-1500)}`); process.exit(1); }
  }
  const c = run("evaluation/replay/compare.mjs", [A, B, "--show=1"]);
  const out = c.stdout || "";
  const ids = [...out.matchAll(/^— řez (\d+) \(([^)]*)\)/gm)].map((m) => `${m[1]} ${m[2]}`);
  const sum = out.split("\n").find((l) => l.includes("→")) || out.trim().split("\n").at(-1);
  console.log(`${s}: ${sum}`);
  if (ids.length) console.log(`  změněné: ${ids.slice(0, 40).join(" · ")}${ids.length > 40 ? ` … (+${ids.length - 40})` : ""}\n  podrobně: node evaluation/replay/compare.mjs ${A} ${B}`);
  if (JUDGE && ids.length) {
    const j = run("evaluation/ortho-judge/judge.mjs", [`--old=${A}`, `--new=${B}`, `--limit=${JUDGE}`]);
    const lines = (j.stdout || "").trim().split("\n");
    if (j.status || !lines.at(-2)) { console.log(`  posouzení z ortofota selhalo: ${(j.stderr || "").trim().split("\n").at(-1)}`); continue; }
    console.log(`  ortofoto (Claude): ${lines.at(-2)}`);
    for (const l of lines.filter((x) => /: (WORSE|UNSURE) – |no orthophoto/.test(x))) console.log(`    ${l}`);
  }
}

const ctl = run("evaluation/lib/control.mjs", NEW ? [`--switches=${NEW}`] : []);
console.log((ctl.stdout || ctl.stderr).trim().split("\n").filter((l) => /kontrolní sada|^— |řez/.test(l)).slice(0, 12).join("\n"));

if (args.includes("--regression")) {
  // The address of the old and the new state for flags.js in Node (it reads location.search when there is one).
  const loc = (sw) => `data:text/javascript,globalThis.location={search:${JSON.stringify(sw ? "?" + sw : "")},href:${JSON.stringify("http://localhost/" + (sw ? "?" + sw : ""))}};`;
  const reg = (sw) => {
    const r = spawnSync(process.execPath, ["--import", loc(sw), "evaluation/ortho-osm/regression.mjs"], { cwd: ROOT, encoding: "utf8", env: { ...process.env, RUIAN: "first" }, maxBuffer: 64 << 20 });
    return (r.stdout || "").split("\n").filter((l) => /^(praha|brno) /.test(l));
  };
  const [a, b] = [reg(OLD), reg(NEW)];
  console.log("regrese (staré → nové):");
  a.forEach((l, i) => console.log(l === b[i] ? `  = ${l}` : `  - ${l}\n  + ${b[i] ?? "(chybí)"}`));
}
console.log(`(${Math.round((Date.now() - t0) / 1000)} s)`);
