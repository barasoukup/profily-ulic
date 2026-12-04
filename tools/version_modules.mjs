// Versions the ES modules of a built site (the app's folder, e.g. _site before it is moved to profily/), so that a visitor
// never gets a mix of old and new modules after a deploy (docs/code-health-plan.md, step 10). No bundler: every module
// `*.js` / `*.mjs` of the site is renamed to `<name>.<first 10 hex of the SHA-256 of its content>.js` and an import map
// written into index.html sends `./x.js` to `./x.<hash>.js`; the entry `<script type="module" src>` (a script's src does
// not go through the map) gets the hashed name itself. Static `import "./x.js"` and dynamic `import()` resolve to a URL
// that is a key of the map, so they go through it; the sources stay as they are, only the output is changed.
// A query (?v=) would not do: GitHub Pages ignores it and serves the new file to an old page (review 29. 11. 2026). With
// the hashed names an old page open during a deploy gets either the very file it knew (same content, same name) or a
// 404, never a newer module; the 404 is told by errors.js ("the app was updated, reload"), which asks version.json first.
// The map is an inline script, so its SHA-256 is added to the page's CSP (script-src), never 'unsafe-inline'. The id of
// the build (a hash of the map) goes into the page (<meta name="profily-build">) and into version.json beside it.
//   node tools/version_modules.mjs _site
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

// Classic scripts (not modules): errors.js, Leaflet, MapillaryJS.
const SKIP = (rel) => rel === "errors.js" || rel.startsWith("leaflet/") || rel.startsWith("mapillary-js/");

export function moduleFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.m?js$/.test(e.name)) {
        const rel = path.relative(dir, p).split(path.sep).join("/");
        if (!SKIP(rel)) out.push(rel);
      }
    }
  };
  walk(dir);
  return out.sort();
}

export const versionOf = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
const hashedName = (rel, v) => rel.replace(/(\.m?js)$/, `.${v}$1`);

export function versionSite(dir) {
  const imports = {};
  for (const rel of moduleFiles(dir)) {
    const to = hashedName(rel, versionOf(path.join(dir, rel)));
    fs.renameSync(path.join(dir, rel), path.join(dir, to));
    imports[`./${rel}`] = `./${to}`;
  }
  const json = JSON.stringify({ imports }, null, 1);
  const hash = "sha256-" + crypto.createHash("sha256").update(`\n${json}\n`).digest("base64");
  const build = crypto.createHash("sha256").update(json).digest("hex").slice(0, 12);
  const htmlFile = path.join(dir, "index.html");
  let html = fs.readFileSync(htmlFile, "utf8");
  // The entry modules of the page.
  let entries = 0;
  html = html.replace(/(<script\s+type="module"\s+src=")([^"?]+)(")/g, (all, a, src, b) => {
    const v = imports[`./${src.replace(/^\.\//, "")}`];
    if (!v) throw new Error(`index.html: the module ${src} is not in the site`);
    entries++;
    return `${a}${v.slice(2)}${b}`;
  });
  if (!entries) throw new Error("index.html has no <script type=\"module\" src>");
  // The id of the build, for errors.js (a module that does not load: a new deploy or the network?), before errors.js.
  const head = html.search(/<script\b/);
  html = html.slice(0, head) + `<meta name="profily-build" content="${build}">\n  ` + html.slice(head);
  // The map goes before the first module script.
  const at = html.search(/<script\s+type="module"/);
  html = html.slice(0, at) + `<script type="importmap">\n${json}\n</script>\n  ` + html.slice(at);
  // …and its hash into the CSP of the page.
  const csp = /(<meta http-equiv="Content-Security-Policy" content="[^"]*?script-src )([^;"]*)/;
  if (!csp.test(html)) throw new Error("index.html: no script-src in the CSP");
  html = html.replace(csp, (all, a, b) => `${a}${b} '${hash}'`);
  fs.writeFileSync(htmlFile, html);
  fs.writeFileSync(path.join(dir, "version.json"), JSON.stringify({ build }) + "\n");
  return { count: Object.keys(imports).length, hash, build };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) throw new Error("použití: node tools/version_modules.mjs <adresář webu>");
  const { count, hash, build } = versionSite(dir);
  console.log(`verze modulů: ${count} souborů, import mapa ${hash}, sestavení ${build}`);
}
