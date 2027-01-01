// The statistics page's numbers into a file, for the page on this computer: node logging/stats-file.mjs status/stats.json [--again]
// One count reads most of a million rows and the free D1 gives 5 million a day (1. 1. 2027: several in a day came near the cap, beyond
// it no cut and no message is kept): a file younger than a day stays, --again counts anyway.
import fs from "node:fs";
import { queryD1 } from "./d1.mjs";
import { statsOf } from "./stats.mjs";

const out = process.argv[2];
if (!out) throw new Error("node logging/stats-file.mjs <file>");
const age = fs.existsSync(out) ? (Date.now() - fs.statSync(out).mtimeMs) / 36e5 : Infinity;
if (age < 24 && !process.argv.includes("--again")) console.log(`${out} is ${age.toFixed(1)} h old, kept (--again counts anew)`);
else fs.writeFileSync(out, JSON.stringify(await statsOf(queryD1)));
