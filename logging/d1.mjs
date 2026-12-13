// Read-only access to the log's D1 database from Node (edits.mjs, reports.mjs, weekly.mjs). `npx` exits silently with
// code 194 under Node 26 on Bára's machine (decided 13. 12. 2026), so wrangler's script is run by node itself.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY } from "../app/public/legacy-ids.js";

// The new name of a kind or a detail and the old ones it was written with before 29. 11. 2026, as a SQL list.
export const sqlNames = (table, now) => [now, ...Object.keys(LEGACY[table]).filter((k) => LEGACY[table][k] === now)].map((x) => `'${x.replace(/\W/g, "")}'`).join(", ");

// wrangler.js of the repository's or logging/'s node_modules, WRANGLER_JS, or the newest copy npx has cached.
function findWrangler() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const found = [process.env.WRANGLER_JS, path.join(here, "node_modules/wrangler/bin/wrangler.js"), path.join(here, "../node_modules/wrangler/bin/wrangler.js")].filter(Boolean);
  const cache = path.join(os.homedir(), ".npm/_npx");
  if (fs.existsSync(cache)) {
    const dirs = fs.readdirSync(cache).map((d) => path.join(cache, d, "node_modules/wrangler/bin/wrangler.js")).filter((f) => fs.existsSync(f));
    found.push(...dirs.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs));
  }
  const file = found.find((f) => fs.existsSync(f));
  if (!file) throw new Error("wrangler not found: install it in logging/ or set WRANGLER_JS to its bin/wrangler.js");
  return file;
}

// The rows of one SELECT (read-only by what is asked here, nothing else is ever sent).
export function queryD1(sql) {
  if (!/^\s*SELECT\b/i.test(sql)) throw new Error("only SELECT is allowed");
  const out = execFileSync(process.execPath, [findWrangler(), "d1", "execute", "profily-ulic-log", "--remote", "--json", "--command", sql], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 });
  return JSON.parse(out)[0].results;
}
