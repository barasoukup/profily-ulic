// The orthophoto of a cut for the API judges (judge.mjs: a measured change, logging/weekly.mjs: a visitor's correction):
// the image of the cut's own source (ortho/registry.js; WMS, ArcGIS export or stitched tiles), north up, 80 m across,
// with lines along the cut drawn on it, and the key of the API from .env.
import fs from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { sourcesAt, orthoHereAt } from "../../app/public/ortho/registry.js";
import { urlOf, tileUrlOf } from "../../app/public/ortho/service.js";
import { inside } from "../../app/public/derive/geometry.js";

const ROOT = new URL("../../", import.meta.url);
export const HALF = 40, PX = 640; // m of the image's half side, pixels
const R = 6378137;
const merc = (lon, lat) => [R * lon * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];

// The key from .env at the root (git ignores it) into process.env, never printed.
export function loadEnv() {
  const file = new URL(".env", ROOT);
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(["']?)(\S+?)\2\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[3];
  }
}

// The orthophoto of a state where the cut kept none of its own (a map's profile, a logged cut): the state's usual source.
const BY_STATE = { czechia: "cuzk", slovakia: "sk", austria: "at", germany: "de", switzerland: "ch", liechtenstein: "ch", netherlands: "nl", luxembourg: "lu", belgium: "be", poland: "pl", france: "fr", cyprus: "cy", italy: "it", estonia: "ee", slovenia: "si", finland: "fi", denmark: "dk", malta: "mt", spain: "es", portugal: "pt" };
const LATE = ["us", "ca", "nz"];
const STATES = JSON.parse(fs.readFileSync(new URL("app/public/states.json", ROOT), "utf8"));
// The state of a point (states.json); elsewhere (the US, Canada, New Zealand) the city id the cut keeps.
export const stateOf = ({ lon, lat, city }) => Object.keys(BY_STATE).find((k) => inside(STATES[k] || [], lon, lat)) || city;

// The image: cut { lat, lon, bearing }, source the registry id (null: the state's usual one), lines [{ left, right, color, width,
// letters }] each from `left` m to the left of the bearing (end A) to `right` m to its right (end B); a PNG buffer or null.
export async function orthoImage({ lat, lon, bearing, source, city }, lines) {
  // The late states (the US, Canada, New Zealand) are no key of BY_STATE: the chain whose area holds the point (review 14. 12.).
  const id = source || BY_STATE[stateOf({ lon, lat, city })] || LATE.find((c) => orthoHereAt(c, lon, lat));
  const sources = id ? await sourcesAt(id, lon, lat) : [];
  const s = sources[0];
  if (!s) throw new Error(`no orthophoto source${id ? ` of ${id}` : ""} here`);
  const [x, y] = merc(lon, lat), m = HALF / Math.cos(lat * Math.PI / 180);
  const cv = createCanvas(PX, PX), g = cv.getContext("2d");
  const get = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok || !/^image\//.test(res.headers.get("content-type") || "")) throw new Error(`no image ${res.status}`);
    return loadImage(Buffer.from(await res.arrayBuffer()));
  };
  if (s.service.type === "xyz") {
    // Tiles of Web Mercator stitched over the box: a tile's side in metres at the source's zoom, then each tile's place on the image.
    const W = Math.PI * R, side = 2 * W / 2 ** s.service.z, k = PX / (2 * m);
    for (let tx = Math.floor((x - m + W) / side); tx <= Math.floor((x + m + W) / side); tx++)
      for (let ty = Math.floor((W - y - m) / side); ty <= Math.floor((W - y + m) / side); ty++)
        g.drawImage(await get(tileUrlOf(s.service, tx, ty)), (tx * side - W - (x - m)) * k, (y + m - (W - ty * side)) * k, side * k, side * k);
  } else g.drawImage(await get(urlOf(s.service, [x - m, y - m, x + m, y + m], PX, PX)), 0, 0, PX, PX);
  // A to the left of the street's bearing (app/app/reach.js cutEnds); Mercator metres a ground metre times the pixels of one.
  const b = bearing * Math.PI / 180, k = PX / (2 * m) / Math.cos(lat * Math.PI / 180);
  const toPx = (dx, dy) => [PX / 2 + dx * k, PX / 2 - dy * k];
  for (const l of lines) {
    const A = toPx(-Math.cos(b) * l.left, Math.sin(b) * l.left), B = toPx(Math.cos(b) * l.right, -Math.sin(b) * l.right);
    g.strokeStyle = l.color; g.lineWidth = l.width; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke();
    // ticks: the strips' boundaries in metres from end A, short white bars across the line (the survey, 14. 12. 2026).
    for (const d of l.ticks || []) {
      const f = d / (l.left + l.right), P = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f], n = [-Math.sin(b) * 9, Math.cos(b) * 9];
      g.strokeStyle = "white"; g.lineWidth = 2; g.beginPath(); g.moveTo(P[0] - n[0], P[1] - n[1]); g.lineTo(P[0] + n[0], P[1] + n[1]); g.stroke();
    }
    // label: a number at the line's middle (the parking check, 14. 12. 2026: which strip a question is about).
    if (l.label) {
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      g.font = "bold 20px sans-serif"; g.fillStyle = "white"; g.strokeStyle = "black"; g.lineWidth = 3;
      g.strokeText(l.label, M[0] + 8, M[1] + 22); g.fillText(l.label, M[0] + 8, M[1] + 22);
    }
    if (!l.letters) continue;
    g.font = "bold 22px sans-serif"; g.fillStyle = "yellow"; g.strokeStyle = "black"; g.lineWidth = 3;
    for (const [t, p] of [["A", A], ["B", B]]) { g.strokeText(t, p[0] + 6, p[1] - 6); g.fillText(t, p[0] + 6, p[1] - 6); }
  }
  g.fillStyle = "yellow"; g.beginPath(); g.arc(PX / 2, PX / 2, 4, 0, 2 * Math.PI); g.fill();
  return cv.toBuffer("image/png");
}

// The answer of a judge's message as an object, or null when it is no usable answer (cut off at max_tokens, no text, not JSON,
// no verdict): such an answer is not kept, so the next run asks again (review 14. 12. 2026).
export function answerOf(m) {
  if (m.stop_reason === "refusal") return { verdict: "unsure", reason: "refused", cause: "", backlog: "" };
  if (m.stop_reason === "max_tokens") return null;
  try { const v = JSON.parse(m.content.find((b) => b.type === "text")?.text || ""); return v?.verdict ? v : null; } catch { return null; }
}
