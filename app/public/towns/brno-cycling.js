// Cycling measures of Brno (data.brno.cz, Cykloopatření – zrealizovaná) as OSM tags of the streets they lie on.
import { P } from "../ortho/settings.js";
import { isOnewayTags } from "../derive/tags.js";

const KIND = {
  "Vyhrazený jízdní pruh pro cyklisty - V14": "lane", "Ochranný jízdní pruh pro cyklisty": "soft_lane",
  "Piktogramový koridor pro cyklisty - V20": "shared_lane", "Jízda cyklistů v protisměru (jízdní pruh)": "opposite_lane",
};
const CONTRAFLOW = /^Jízda cyklistů v protisměru/;
const NO_STREET = new Set(["footway", "path", "cycleway", "steps", "pedestrian"]);
const NEAR = 8; // m from the street's axis to the measure's line
const STEP = 5; // m between the points of the street asked
const ALONG_COS = 0.9; // the measure's line runs along the street, not across it
const COVERED = 0.5; // the share of the street the measure runs along
const ON_AXIS = 1; // m: a line nearer the axis tells its side by its direction only

// Points every STEP m of a line in metres, each with the line's direction there.
function pointsOf(line) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!len) continue;
    const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = Math.max(1, Math.round(len / STEP));
    for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * len; out.push({ p: [a[0] + d[0] * s, a[1] + d[1] * s], d }); }
  }
  return out;
}
// How far to the left (+) or right (−) of a street's point the line runs beside it, and whether it is drawn the street's way
// (along 1, against it −1); null where it does not.
function beside({ p, d }, line) {
  let best = null;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const cos = len ? (dx * d[0] + dy * d[1]) / len : 0;
    if (Math.abs(cos) < ALONG_COS) continue;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (len * len)));
    const v = [a[0] + t * dx - p[0], a[1] + t * dy - p[1]], off = Math.hypot(...v);
    if (off <= NEAR && (!best || off < Math.abs(best.off))) best = { off: Math.sign(d[0] * v[1] - d[1] * v[0]) * off, along: Math.sign(cos) };
  }
  return best;
}
// The sides of a street (left, right of its drawing) a measure's lines run along for at least half of it. A line is drawn the
// way one rides, on the right; some lie on the axis. Where OSM has a lane on one side only (160 stretches, 26. 12. 2026), the
// line's place was right on a two-way street from ON_AXIS off the axis (60 of 63), its direction nearer (26 of 28) and on a
// one-way street (63 of 69).
function sidesOf(points, paths, oneway) {
  const sides = new Set(), sum = (at, k) => at.reduce((a, x) => a + x[k], 0);
  for (const path of paths) {
    const at = points.map((q) => beside(q, path)).filter(Boolean);
    if (at.length < COVERED * points.length) continue;
    const off = sum(at, "off") / at.length;
    const left = oneway || Math.abs(off) < ON_AXIS ? sum(at, "along") < 0 : off > 0;
    sides.add(left ? "left" : "right");
  }
  return sides;
}

/**
 * The measures put on the streets as tags (a changed street is a copy: the cached tile keeps OSM's own tags). What OSM says
 * of a cycle lane wins; its "none" does not (Bára 26. 12. 2026: Údolní and Tvrdého, OSM's cycleway:both=no older than the lanes
 * or wrong; the city takes a removed measure out). ?off=brnocycle: "none" wins too.
 * @param {object[]} elements OSM's elements, changed in place
 * @param {object[]} measures the city's features
 * @param {number} kx metres a degree of longitude, @param {number} ky of latitude
 */
export function addCycling(elements, measures, kx, ky) {
  const known = measures.filter((m) => KIND[m.attributes?.typ_opatreni] || CONTRAFLOW.test(m.attributes?.typ_opatreni || ""))
    .map((m) => ({ kind: m.attributes.typ_opatreni, paths: (m.geometry?.paths || []).map((path) => path.map(([x, y]) => [x * kx, y * ky])) }));
  if (!known.length) return;
  elements.forEach((e, i) => {
    if (e.type !== "way" || !e.tags?.highway || NO_STREET.has(e.tags.highway) || !(e.geometry?.length > 1)) return;
    const said = Object.keys(e.tags).filter((k) => k.startsWith("cycleway") || k === "oneway:bicycle");
    const none = said.length > 0 && !P.off?.has("brnocycle") && said.every((k) => k !== "oneway:bicycle" && ["no", "none"].includes(e.tags[k]));
    if (said.length && !none) return;
    const points = pointsOf(e.geometry.map((q) => [q.lon * kx, q.lat * ky])), add = {};
    for (const { kind, paths } of known) {
      if (none && !KIND[kind]) continue;
      const sides = sidesOf(points, paths, isOnewayTags(e.tags));
      if (sides.size && CONTRAFLOW.test(kind)) add["oneway:bicycle"] = "no";
      if (KIND[kind]) for (const side of sides) add[`cycleway:${side}`] = KIND[kind];
    }
    if (!Object.keys(add).length) return;
    const tags = { ...e.tags };
    if (none) for (const k of said) delete tags[k];
    elements[i] = { ...e, tags: { ...tags, ...add } };
  });
}
