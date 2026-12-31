// The player of the recording in Node (node.mjs, tests/cut-core.test.js): the page's address, its storage, a canvas and
// the page's Math (node-browser.mjs, cr-math.mjs), fetch over the recorded answers as harness.js gives them, then the
// core of a cut (app/public/app/cut-core.js) imported and each cut captured as harness.js captures the fields Node can
// make. One player per process: it sets the globals the app's modules read when they load.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { keyOf, readIndex, answerFor, toError } from "./recording.js";
import { useAddress, useCanvas, canvasStats } from "./node-browser.mjs";
import { useCorrectMath } from "./cr-math.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const PUBLIC = path.join(HERE, "..", "..", "app", "public");
const ORIGIN = "http://localhost:5190"; // the recording keys the app's own server by its path (SELF), any port will do
// REPLAY_FILL=<regexp>: a request the recording lacks whose key matches is asked live once and added to the recording
// (fill: 1, as the page's ?replay=fill), so a change that asks a new source (RÚIAN's parcels, 13. 12. 2026) can be
// measured; the next runs are offline again. Only for a source named on purpose, never everything.
const FILL = process.env.REPLAY_FILL ? new RegExp(process.env.REPLAY_FILL) : null;
const liveFetch = globalThis.fetch;
async function fillLive(data, index, key, href, cut) {
  const r = await liveFetch(href);
  const buf = Buffer.from(await r.arrayBuffer());
  const sha = crypto.createHash("sha1").update(buf).digest("hex");
  fs.mkdirSync(path.join(data, "bodies", sha.slice(0, 2)), { recursive: true });
  fs.writeFileSync(path.join(data, "bodies", sha.slice(0, 2), sha), buf);
  const e = { key, cut, status: r.status, statusText: r.statusText, headers: { "content-type": r.headers.get("content-type") || "" }, sha, fill: 1 };
  fs.appendFileSync(path.join(data, "index.jsonl"), JSON.stringify(e) + "\n");
  if (!index.has(key)) index.set(key, []);
  index.get(key).push(e);
}
// The fields this player writes (compare.mjs compares only these against a run in the page).
export const FIELDS = ["status", "statusClass", "title", "city", "cut", "existing", "credits", "misses", "failed", "errors"];

// The app's longer timers (a second server asked when the first is slow: dmvs.js HEDGE) must not run out because the computer is
// loaded: the recorded answers come at once, so such a timer waits until none was given for QUIET turns of the event loop (31. 12.
// 2026: the tests of the recorded cuts failed now and then, the map images asked too and not recorded).
const LONG_MS = 500, QUIET = 30;
function patientTimers(given) {
  const set = globalThis.setTimeout, clear = globalThis.clearTimeout, cleared = new WeakSet();
  globalThis.setTimeout = (f, ms, ...args) => {
    if (!(ms >= LONG_MS)) return set(f, ms, ...args);
    const timer = set(async () => {
      for (let was = given(), quiet = 0; quiet < QUIET; quiet++) {
        await new Promise((r) => setImmediate(r));
        if (given() !== was) { was = given(); quiet = 0; }
      }
      if (!cleared.has(timer)) f(...args);
    }, ms);
    return timer;
  };
  globalThis.clearTimeout = (timer) => { if (timer && typeof timer === "object") cleared.add(timer); clear(timer); };
}

// data: the folder of index.jsonl and bodies/; search: the page's address after its "?" (switches, language).
// onServe(entry): told of every recorded answer given (fixture.mjs keeps those of a few cuts for a test); canvases: false
// draws every canvas in Node (the recorded readbacks left out).
export async function startPlayer({ data, search, onServe = () => {}, canvases = true }) {
  useAddress(`${ORIGIN}/?${search}`);
  useCorrectMath(); // the page's engine rounds Math.sin, cos … correctly, Node's does not (cr-math.mjs)
  const index = readIndex(fs.readFileSync(path.join(data, "index.jsonl"), "utf8"));
  const served = new Map(), misses = [], notes = [];
  let cutId = null, given = 0; // given: the recorded answers handed out so far
  const body = (e) => { const b = fs.readFileSync(path.join(data, "bodies", e.sha.slice(0, 2), e.sha)); return e.gz ? zlib.gunzipSync(b) : b; };
  useCanvas(canvases && ((key) => {
    const e = answerFor(index, served, cutId, key);
    if (e) onServe(e);
    return e && !e.error ? new Uint8ClampedArray(body(e)) : null;
  }));
  const isData = (u) => u.origin !== ORIGIN || u.pathname.startsWith("/api/") || u.pathname.startsWith("/data/");
  const own = (file) => (fs.existsSync(file) && fs.statSync(file).isFile() ? new Response(fs.readFileSync(file), { status: 200 }) : new Response("not found", { status: 404 }));
  globalThis.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url, location.href);
    // The app's own files from the disk (code, boundaries, texts, the model), the data from the recording.
    if (u.protocol === "file:") return own(decodeURIComponent(u.pathname));
    if (!isData(u)) return own(path.join(PUBLIC, decodeURIComponent(u.pathname)));
    const key = keyOf(u, init, ORIGIN);
    if (FILL && !index.has(key) && FILL.test(key) && (!init.method || init.method === "GET")) await fillLive(data, index, key, u.href, cutId);
    const e = answerFor(index, served, cutId, key);
    if (!e) { misses.push(key); throw new TypeError("replay: not recorded"); }
    given++;
    onServe(e);
    if (e.error) throw toError(e.error);
    const buf = body(e);
    if (init.signal?.aborted) throw init.signal.reason ?? new DOMException("The operation was aborted.", "AbortError");
    return new Response(e.status === 204 || e.status === 304 ? null : buf, { status: e.status, statusText: e.statusText || "", headers: e.headers });
  };
  // Errors and the app's warnings, per cut (as harness.js: compare.mjs counts the uncaught ones).
  for (const k of ["error", "warn"]) {
    console[k] = (...a) => { notes.push(`${k}: ${a.map((x) => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x))).join(" ").slice(0, 300)}`); };
  }
  process.on("uncaughtException", (e) => notes.push(`uncaught: ${e?.message}`));
  process.on("unhandledRejection", (e) => notes.push(`unhandled: ${e?.message || e}`));

  patientTimers(() => given);

  const { computeCut } = await import("../../app/public/app/cut-core.js");
  const { city } = await import("../../app/public/city.js");
  const { exportCredits } = await import("../../app/public/profile.js");
  const { streetName } = await import("../../app/public/app/state.js");
  const { t: tr } = await import("../../app/public/i18n.js");
  const { cleanProfile, cleanCut } = await import("../../app/public/validate.js");

  // The timer of the model's first download (cut-core.js AI_WAIT) does not keep Node running after the last cut.
  const wait = (ms) => new Promise((r) => setTimeout(r, ms).unref());
  // The page's state between cuts: a cut that finds no street leaves the one shown before, and that is the saved file
  // the page's replay loaded again after the cut before (harness.js capture: app/files.js restore, validate.js).
  let shown = null;
  function capture(p, done) {
    const out = { id: p.id, town: p.town, misses: [], notes: [] };
    out.status = done.status.text || "";
    out.statusClass = done.status.kind ? `muted ${done.status.kind}` : "muted";
    const now = done.cut ? JSON.parse(JSON.stringify({ cut: done.cut, existing: done.existing })) : shown;
    out.title = now ? streetName(now.cut) : null;
    out.city = JSON.parse(JSON.stringify(city));
    out.cut = now?.cut ?? null;
    out.existing = now?.existing ?? null;
    if (now) out.credits = exportCredits(now.cut?.sources);
    if (done.cut) {
      shown = JSON.parse(JSON.stringify(now));
      cleanProfile(shown.existing, tr("app.existing"));
      shown.cut = cleanCut(shown.cut);
    }
    return out;
  }
  // One cut of a sample (p: { id, lat, lon, town }), clicked as the page's replay clicks it; name: the cut in the recording;
  // input, deps: given to computeCut over the page's (tests/cut-core.test.js: the design edited while the cut loads).
  async function play(p, name, { input = {}, deps = {} } = {}) {
    cutId = name;
    const drawn = canvasStats.drawn;
    misses.length = 0; notes.length = 0;
    let out;
    try {
      let done;
      try {
        done = await computeCut({ lat: p.lat, lon: p.lon, bearing: p.bearing ?? null, reach: p.reach ?? null, wantWay: p.wayId ?? null, shown: () => shown?.cut ?? null, proposalEdited: () => false, ...input }, { wait, ...deps });
      } catch (err) {
        // The page's cutAt: the error on the status line, the cut shown before stays.
        notes.push(`error: ${err?.message}`);
        done = { status: { text: tr("app.dataCouldNotLoaded", { error: err.message }), kind: "error" } };
      }
      // What the cut started and did not wait for (a source asked after the profile) is its too, as harness.js settle().
      for (let quiet = 0; quiet < 30; quiet++) await new Promise((r) => setImmediate(r));
      out = capture(p, done);
    } catch (e) {
      out = { id: p.id, town: p.town, failed: String(e?.stack || e) };
    }
    out.misses = [...misses];
    out.notes = [...notes];
    // The uncaught errors of the cut on their own (review 29. 11. 2026: compare.mjs counted them from the notes, the control set
    // and tests/cut-core.test.js compare the fields and did not see them).
    out.errors = notes.filter((n) => /^(uncaught|unhandled):/.test(n));
    // Readbacks the recording did not have (drawn in Node, close but not equal: README "Přehrávka v Node"); not compared.
    if (canvasStats.drawn > drawn) out.canvasDrawn = canvasStats.drawn - drawn;
    return out;
  }
  return { play, canvasStats };
}
