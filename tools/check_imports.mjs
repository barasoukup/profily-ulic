// Imports of the app, the tools and the live measuring scripts (evaluation/ without archive/): every relative import exists,
// every name imported from a module (import { a }, export { a } from, const { a } = await import(…)) is one it exports, and
// no module imports itself in a circle (a cycle of modules is a plan to untangle, docs/code-health-plan.md; the ones in
// ALLOWED_CYCLES may only be removed). Dynamic import() is not followed for cycles (it is how a cycle is broken on purpose),
// only its names are checked. Review 29. 11. 2026: three measuring scripts imported constants lanes-ortho.js no longer had.
// Run: node tools/check_imports.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";
import { scriptFiles } from "./check_syntax.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Files of today's cycles (the smallest one: its modules, sorted, joined by " > "). Only ever shortened.
export const ALLOWED_CYCLES = [
  "app/public/dmvs.js > app/public/dtmwfs.js",
];

const IMPORT_RE = /^\s*(?:import|export)\s[^;'"]*?from\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm;

const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
// The live scripts of the measuring (evaluation/ without archive/ and the data folders).
function evaluationFiles(dir = path.join(root, "evaluation"), out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!["archive", "data", "node_modules", "images", "results"].includes(e.name) && !e.name.startsWith(".")) evaluationFiles(p, out); }
    else if (/\.m?js$/.test(e.name)) out.push(p);
  }
  return out;
}
export const checkedFiles = () => [...scriptFiles(), ...evaluationFiles()].sort();

export function importGraph(files = checkedFiles()) {
  const graph = new Map(), missing = [];
  for (const f of files) {
    const src = strip(fs.readFileSync(f, "utf8"));
    const deps = new Set();
    for (const m of src.matchAll(IMPORT_RE)) {
      const spec = m[1] || m[2];
      if (!spec.startsWith(".")) continue;
      const target = path.resolve(path.dirname(f), spec);
      if (!fs.existsSync(target)) { missing.push(`${path.relative(root, f)} imports ${spec}`); continue; }
      if (/\.m?js$/.test(target)) deps.add(target);
    }
    graph.set(f, [...deps]);
  }
  return { graph, missing };
}

// The names a module exports (null: not known, e.g. `export *` of a package), read from its syntax tree (espree, ESLint's
// parser): declarations, destructuring, export { … }, default, and what `export * from "./…"` brings.
const trees = new Map();
const treeOf = (file) => {
  if (!trees.has(file)) trees.set(file, espree.parse(fs.readFileSync(file, "utf8"), { ecmaVersion: "latest", sourceType: "module" }));
  return trees.get(file);
};
const patternNames = (p, out = []) => {
  if (!p) return out;
  if (p.type === "Identifier") out.push(p.name);
  else if (p.type === "ObjectPattern") for (const q of p.properties) patternNames(q.type === "RestElement" ? q.argument : q.value, out);
  else if (p.type === "ArrayPattern") for (const q of p.elements) patternNames(q, out);
  else if (p.type === "AssignmentPattern") patternNames(p.left, out);
  else if (p.type === "RestElement") patternNames(p.argument, out);
  return out;
};
const nameOf = (n) => n.name ?? n.value;
const exportsCache = new Map();
export function exportsOf(file, seen = new Set()) {
  if (exportsCache.has(file)) return exportsCache.get(file);
  if (seen.has(file)) return new Set();
  seen.add(file);
  const names = new Set();
  let known = true;
  for (const node of treeOf(file).body) {
    if (node.type === "ExportDefaultDeclaration") names.add("default");
    else if (node.type === "ExportNamedDeclaration") {
      const d = node.declaration;
      if (d?.type === "VariableDeclaration") for (const v of d.declarations) for (const n of patternNames(v.id)) names.add(n);
      else if (d?.id) names.add(d.id.name);
      for (const s of node.specifiers) names.add(nameOf(s.exported));
    } else if (node.type === "ExportAllDeclaration") {
      if (node.exported) { names.add(nameOf(node.exported)); continue; }
      const spec = node.source.value, target = spec.startsWith(".") ? path.resolve(path.dirname(file), spec) : null;
      const more = target && fs.existsSync(target) ? exportsOf(target, seen) : null;
      if (!more) known = false; else for (const n of more) if (n !== "default") names.add(n);
    }
  }
  const out = known ? names : null;
  exportsCache.set(file, out);
  return out;
}

// import("…"), also with .catch(…) or .then(…) after it: its source.
const importedBy = (node) => {
  while (node?.type === "CallExpression" && node.callee.type === "MemberExpression" && ["catch", "then"].includes(node.callee.property.name)) node = node.callee.object;
  return node?.type === "ImportExpression" && node.source.type === "Literal" ? node.source.value : null;
};
// Every name a file asks of a module: { spec, names } of import { … }, export { … } from, const { … } = await import(…) and
// (await import(…)).name.
function asked(file) {
  const out = [];
  const walk = (node) => {
    if (!node || typeof node.type !== "string") return;
    if (node.type === "ImportDeclaration") out.push({ spec: node.source.value, names: node.specifiers.filter((s) => s.type !== "ImportNamespaceSpecifier").map((s) => (s.type === "ImportDefaultSpecifier" ? "default" : nameOf(s.imported))) });
    else if ((node.type === "ExportNamedDeclaration" && node.source)) out.push({ spec: node.source.value, names: node.specifiers.map((s) => nameOf(s.local)) });
    else if (node.type === "VariableDeclarator" && node.id.type === "ObjectPattern" && node.init?.type === "AwaitExpression") {
      const spec = importedBy(node.init.argument);
      if (spec) out.push({ spec, names: node.id.properties.filter((p) => p.type === "Property" && !p.computed).map((p) => nameOf(p.key)) });
    } else if (node.type === "MemberExpression" && !node.computed && node.object.type === "AwaitExpression") {
      const spec = importedBy(node.object.argument);
      if (spec) out.push({ spec, names: [node.property.name] });
    }
    for (const key of Object.keys(node)) {
      if (key === "parent") continue;
      const v = node[key];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") walk(v);
    }
  };
  walk(treeOf(file));
  return out;
}

// Every name imported from a relative module that the module does not export ("file imports name from spec").
export function missingNames(files = checkedFiles()) {
  const bad = [];
  for (const f of files) {
    for (const { spec, names } of asked(f)) {
      if (!spec.startsWith(".")) continue;
      const target = path.resolve(path.dirname(f), spec);
      if (!fs.existsSync(target) || !/\.m?js$/.test(target)) continue;
      const has = exportsOf(target);
      if (has) for (const name of names) if (!has.has(name)) bad.push(`${path.relative(root, f)} imports ${name} from ${spec}`);
    }
  }
  return bad;
}
// Strongly connected components with more than one module (Tarjan).
export function cycles(graph) {
  let index = 0;
  const idx = new Map(), low = new Map(), onStack = new Set(), stack = [], out = [];
  const visit = (v) => {
    idx.set(v, index); low.set(v, index); index++; stack.push(v); onStack.add(v);
    for (const w of graph.get(v) || []) {
      if (!graph.has(w)) continue;
      if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (onStack.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const comp = [];
      let w;
      do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
      if (comp.length > 1) out.push(comp.map((f) => path.relative(root, f)).sort());
    }
  };
  for (const v of graph.keys()) if (!idx.has(v)) visit(v);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { graph, missing } = importGraph();
  const names = missingNames();
  const found = cycles(graph).map((c) => c.join(" > "));
  const fresh = found.filter((c) => !ALLOWED_CYCLES.includes(c));
  const gone = ALLOWED_CYCLES.filter((c) => !found.includes(c));
  for (const m of missing) console.error(`missing file: ${m}`);
  for (const m of names) console.error(`missing export: ${m}`);
  for (const c of fresh) console.error(`import cycle: ${c}`);
  for (const c of gone) console.error(`cycle gone, remove it from ALLOWED_CYCLES: ${c}`);
  console.log(`${graph.size} modules, ${names.length} missing names, ${found.length} import cycles`);
  process.exit(missing.length || names.length || fresh.length || gone.length ? 1 : 0);
}
