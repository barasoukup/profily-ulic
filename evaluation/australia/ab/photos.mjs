// Melbourne: the 29 cuts judged against Mapillary photos (17. 12. 2026, evaluation/australia/REPORT.md), derived again. Prints the changed
// ones beside the profile that was judged (before) and writes the new one (now).   node evaluation/australia/ab/photos.mjs
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const FILE = new URL("photos.json", import.meta.url), cuts = JSON.parse(fs.readFileSync(FILE, "utf8"));
for (const c of cuts) {
  const out = execFileSync("node", ["evaluation/live-cut.mjs", ...c.at.map(String), "--dirs", "--switches=osm=pack"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 90000 });
  c.now = out.split("\n")[1];
  if (c.now !== c.before) console.log(`#${c.i} ${c.name} [${c.photo}]\n - ${c.before}\n + ${c.now}`);
}
fs.writeFileSync(FILE, `${JSON.stringify(cuts, null, 1)}\n`);
