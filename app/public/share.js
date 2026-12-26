// A design carried in the address: the parts of Návrh (and of Stav when its data were corrected by
// hand), packed small (deflate, base64url) after the cut in the link: #cut=…&proposal=…&existing=…. The links of before
// 29. 11. 2026 (#rez=…&navrh=…&stav=…, Czech ids in the parts) are read too (legacy-ids.js).
// Only what the drawing needs travels: types, widths and their settings, edge kinds and looks.
import { t } from "./i18n.js";
import { LEGACY } from "./legacy-ids.js";

// The link of a cut: #cut=, or #rez= of the links of before.
export const isCutHash = (h) => /^#(?:cut|rez)=/.test(h);
const OLD_PARAM = Object.fromEntries(Object.entries(LEGACY.link).map(([old, now]) => [now, old]));
const SEG_KEYS = ["type", "width", "dir", "bikeDir", "orient", "use", "turn", "items", "source", "bed", "withBus", "rail", "deadRails", "roadClass", "position", "signs", "trolley", "wires", "color", "under", "permeable", "underSize", "zone", "bay", "peakBus"];
const EDGE_KEYS = ["left", "right", "leftStyle", "rightStyle", "leftLevels", "rightLevels"];

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined && o[k] !== null).map((k) => [k, o[k]]));

async function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  const zipped = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer();
  let bin = "";
  for (const b of new Uint8Array(zipped)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function unpack(text) {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const json = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
  return JSON.parse(json);
}

export const packProfile = (p) => pack({ s: p.segments.map((s) => pick(s, SEG_KEYS)), e: pick(p.edges, EDGE_KEYS), ...(p.note && { n: p.note }) });

// A link is short; anything far bigger is not a street (and must not freeze the page).
const MAX_TEXT = 20000, MAX_PARTS = 200;
export async function unpackProfile(text) {
  if (text.length > MAX_TEXT) throw new Error(t("share.linkTooLong"));
  const o = await unpack(text);
  if (!Array.isArray(o?.s) || o.s.length > MAX_PARTS) throw new Error(t("share.invalidNumberParts"));
  return { segments: o.s, edges: o.e || {}, ...(o.n && { note: o.n }) }; // n: the author's title and reason (validate.js cleans them)
}

// The cut's link: #cut=lat,lon,bearing,left,right,way (#rez= before 29. 11. 2026, still read). The last number is the
// OSM way the cut belongs to (Bára 25. 11. 2026: of 226 cuts opened again at the same point 10 took the other carriageway): a sixth number after the reach, so a
// page that does not know it, and logging/worker.js CUT_PATH, read the link as before. Links without it open as before.
// The position and the bearing are written as exactly as the cut has them (Fable 1. 12. 2026: Korunní in Prague, 22.89 m on
// the click and 22.84 m from its link; a centimetre or 0.01° off already changed a part by 0.1–0.3 m, the orthophoto's
// lines read a pixel elsewhere): a link opens the very cut of the click. The links of before (6 decimals, the bearing
// to 0.1° since 25. 11. 2026, whole degrees before) open as before, at the position they hold.
const linkBearing = (b) => Math.round(b * 10) / 10 || 0;
// The shortest decimal that reads back as the same number (no exponent: the link's readers take digits, points and minus).
const exact = (v) => (Math.abs(v) < 1e-6 ? "0" : String(v));
export function cutHash(cut, reach) {
  const way = Number.isSafeInteger(cut.wayId) && cut.wayId > 0 ? `,${cut.wayId}` : "";
  return `#cut=${exact(cut.lat)},${exact(cut.lon)},${exact(cut.bearing)},${reach.left.toFixed(1)},${reach.right.toFixed(1)}${way}`;
}
// "#cut=…" (or the old "#rez=…") anywhere in a text (an address, the copied position): { lat, lon, bearing, reach, way } or null.
export function parseCutHash(text) {
  const h = text.match(/#(?:cut|rez)=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+),([\d.]+)(?:,(\d{1,15}))?)?/);
  return h && { lat: +h[1], lon: +h[2], bearing: +h[3], reach: h[4] ? { left: +h[4], right: +h[5] } : null, way: h[6] ? +h[6] : null };
}
// Is it the same cut as a saved one (a reload)? A link without the way is, as before, whatever the way; one of whole
// degrees is compared in whole degrees.
const sameBearing = (link, cut) => linkBearing(link) === linkBearing(cut) || (Number.isInteger(link) && link === (Math.round(cut) || 0));
export const sameCut = (a, b) => !!a && !!b && a.lat.toFixed(6) === b.lat.toFixed(6) && a.lon.toFixed(6) === b.lon.toFixed(6) && sameBearing(a.bearing, b.bearing)
  && (!a.way || !b.wayId || a.way === b.wayId);

// The design parameters of a #cut= address: {proposal, existing} as packed strings (either may be missing); a link of
// before 29. 11. 2026 has them as #rez=…&navrh=…&stav=….
export function designParams(hash) {
  const q = new URLSearchParams(hash.replace(/^#(?:cut|rez)=[^&]*&?/, ""));
  return { proposal: q.get("proposal") ?? q.get(OLD_PARAM.proposal), existing: q.get("existing") ?? q.get(OLD_PARAM.existing) };
}
