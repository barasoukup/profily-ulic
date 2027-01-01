// The statistics page's numbers into a file, for the page on this computer: node logging/stats-file.mjs status/stats.json
import fs from "node:fs";
import { queryD1 } from "./d1.mjs";
import { statsOf } from "./stats.mjs";

const out = process.argv[2];
if (!out) throw new Error("node logging/stats-file.mjs <file>");
fs.writeFileSync(out, JSON.stringify(await statsOf(queryD1)));
