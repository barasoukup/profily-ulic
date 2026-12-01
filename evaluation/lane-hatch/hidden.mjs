// The hidden-lanes test of the lane-count rule (Bára 1. 12. 2026): on the roadways of the replay samples whose lanes OSM counts,
// the count by width (lanes.js countByWidth) without and with the hatching of the hatch model (?aihatch=1) subtracted,
// against the OSM count. The probe is lanes.js's, switched on by ?lanesbywidth=test (the app's lanes are not changed by it).
//   node evaluation/lane-hatch/hidden.mjs <sample> <out.json> [--switches='aihatch=1']
// then node evaluation/lane-hatch/report.mjs <out.json>...
import fs from "node:fs";
import path from "node:path";
import { DATA } from "../replay/paths.mjs";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [SAMPLE, OUTF] = args.filter((a) => !a.startsWith("--"));
const HERE = path.dirname(new URL(import.meta.url).pathname);
const SAMPLE_NAME = path.basename(SAMPLE, ".json");
const SEARCH = `replay=play&run=lh-${SAMPLE_NAME}&sample=${SAMPLE_NAME}&lang=cs&osm=${opt("osm") || "pack"}&lanesbywidth=test${opt("switches") ? "&" + opt("switches") : ""}`;
// <sample>: a replay sample (sample, sample-cz, sample-states) or the path of a list of cuts ({ id, town, lat, lon, rec, group, loss }; cuts.json).
// --only=<sample>: the cuts of one replay sample of the list (the recordings of different samples do not mix in one process: the cached OSM pack index of one is wrong for another).
const all = JSON.parse(fs.readFileSync(SAMPLE.endsWith(".json") ? SAMPLE : path.join(HERE, "..", "replay", `${SAMPLE}.json`), "utf8")).filter((p) => !opt("only") || p.sample === opt("only"));
const { startPlayer } = await import("../replay/node-player.mjs");
const { play } = await startPlayer({ data: DATA, search: SEARCH });
// The recording gave the tiles the type "application/octet-stream" (the page's log), which orthoPatch (askImage) takes for a service's
// exception: they are images (the replay's own player is not changed for it).
const replayFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const r = await replayFetch(input, init);
  if (r.ok && /octet-stream/.test(r.headers.get("content-type") || "") && /\/tile\/\d+\/\d+\/\d+$/.test(String(input?.url || input))) return new Response(await r.arrayBuffer(), { status: r.status, headers: { "content-type": "image/jpeg" } });
  return r;
};
let cur = [];
const rows = [], missing = new Set();
globalThis.__lanesProbe = (r) => cur.push(r);
for (const p of all) {
  cur = [];
  const out = await play(p, p.rec || `${SAMPLE_NAME}:${p.id}`);
  for (const k of out.misses || []) missing.add(k);
  const onMap = !out.cut?.sources?.estimate; // a surface map under the roadway, not the orthophoto estimate
  // the last derivation of each roadway (the estimate derives again, with the hatching)
  const last = new Map();
  // (a later derivation without the hatching, beside a map, does not replace the one that had it)
  for (const r of cur) { const k = `${r.s.toFixed(1)}:${r.e.toFixed(1)}`; if (r.hatch != null || last.get(k)?.hatch == null) last.set(k, r); }
  for (const r of last.values()) rows.push({ id: p.id, town: p.town, onMap, ...(p.group && { group: p.group }), ...(p.loss && { loss: p.loss }), ...r });
}
fs.writeFileSync(OUTF, JSON.stringify(rows));
// --misses=<file>: the requests the recording lacks (the orthophoto crops of cuts under a surface map: fetch-crops.mjs downloads them once).
if (opt("misses")) fs.writeFileSync(opt("misses"), JSON.stringify([...missing], null, 1));
console.log(SAMPLE_NAME, rows.length, "roadways");
process.exit(0);
