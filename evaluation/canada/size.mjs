// What a visitor's start loads (gzip): the static module graph of app.js, a language's texts, the page and the JSON files fetched
// at its start (the boundaries of app/boundaries.js and what app/cut-core.js names before useCity).
//   node evaluation/canada/size.mjs <app/public> [<another>]
// Since app.js was split (28. 11. 2026) the JSON files are in app/boundaries.js and app/cut-core.js, the texts in locales/<lang>.json
// (review 29. 11. 2026: the script looked for a comment app.js no longer had and counted nothing). What it does not find stops it.
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const START_END = "// The city of a point becomes the current one";
const size = (root) => {
  const seen = new Set(), gz = (f) => gzipSync(fs.readFileSync(f), { level: 9 }).length;
  const walk = (f) => {
    if (seen.has(f) || !fs.existsSync(f)) return;
    seen.add(f);
    for (const m of fs.readFileSync(f, "utf8").matchAll(/^\s*(?:import|export)\b[^;'"]*?["'](\.[^"']+\.js)["']/gm)) walk(path.join(path.dirname(f), m[1]));
  };
  walk(path.join(root, "app.js"));
  const read = (f) => { const p = path.join(root, f); if (!fs.existsSync(p)) throw new Error(`${p}: not found`); return fs.readFileSync(p, "utf8"); };
  const core = read("app/cut-core.js"), at = core.indexOf(START_END);
  if (at < 0) throw new Error(`app/cut-core.js: «${START_END}» not found (the start of the cut moved?)`);
  const start = read("app/boundaries.js") + core.slice(0, at);
  const json = [...new Set([...start.matchAll(/["']([\w-]+\.json)["']/g)].map((m) => m[1]))];
  if (!json.length) throw new Error("no JSON file fetched at the start found in app/boundaries.js and app/cut-core.js");
  const out = { js: [...seen].reduce((s, f) => s + gz(f), 0), json: json.reduce((s, f) => s + gz(path.join(root, f)), 0), "index.html + style.css": gz(path.join(root, "index.html")) + gz(path.join(root, "style.css")) };
  for (const l of ["en", "de", "hu"]) out[`locales/${l}.json`] = gz(path.join(root, "locales", `${l}.json`));
  return { ...out, files: json.join(" "), modules: seen.size };
};
for (const root of process.argv.slice(2)) console.log(root, size(path.resolve(root)));
