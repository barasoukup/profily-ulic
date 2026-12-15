// The typical cut of the street round a cut (Bára 15. 12. 2026: always computed, one real cut of the street's section; the
// street database's way, moved here). The core's cut (computeCut) at points along the section, the sources read once for
// the whole section, and the cut most others are like (derive/typical.js). No page: in the browser and in Node.
import { streetSection, sectionOffsets } from "../derive/section.js";
import { typicalCut, streetWidth, roadWidth } from "../derive/typical.js";
import * as sources from "../sources.js";
import { computeCut } from "./cut-core.js";

const SECTION_MAX = 300; // the section walked each way at most (m; Bára 15. 12. 2026: the street round the cut, half the requests of the database's 1000 m)
export const PARK_NEAR = 100; // the cuts this near the point (m) vote on its parking (derive/park-vote.js), cut every 25 m
const SECTION_OSM = SECTION_MAX + 100; // OSM read round the point for it (m)
const AREA_PAD = 90; // the box of the sources reaches this far beyond the cuts' points (m): a cut's own box (cut-core.js dataBox, 40 m and 0.0004°) and its move off a junction
const M_LAT = 111320;

/**
 * The cuts along the street's section round a cut shown, and its typical one.
 * @param {object} done computeCut's answer for the point (its cut and view)
 * @param {{onCut?: (k: number, n: number) => void, signal?: AbortSignal, wait?: Function}} [deps]
 * @returns {Promise<{cuts: object[], pick: object|null, section: {back: number, ahead: number}}|null>} cuts[0] is the point's
 *   (done itself); pick: derive/typical.js typicalCut, its indices into cuts. null where the section has too few cuts.
 */
export async function typicalAround(done, deps = {}) {
  const { cut, view } = done || {};
  if (!cut || !view?.way) return null;
  const osm = await sources.osm(cut.lat, cut.lon, SECTION_OSM);
  const way = osm?.elements?.find((e) => e.id === view.way.id) || view.way;
  const section = streetSection(osm, { lat: cut.lat, lon: cut.lon }, way, { max: SECTION_MAX });
  if (!section) return null;
  const points = sectionOffsets(section, { near: PARK_NEAR }).map((m) => ({ m, ...section.at(m) })).filter((p) => p.lat !== undefined);
  if (points.length < 2) return null;
  // The sources' boxes: round runs of the cuts' points along the street, each at most AREA_MAX in size (a street running
  // diagonally would make one box of the whole section a square of mostly houses: rasters of DMVS by the square metre).
  const areas = areasOf(points, cut);
  const cuts = [{ m: 0, done, segments: done.existing?.segments || [] }];
  for (const [k, p] of points.entries()) {
    if (deps.signal?.aborted) return null;
    deps.onCut?.(k + 1, points.length);
    let out = null;
    try {
      out = await computeCut({ lat: p.lat, lon: p.lon, wantWay: p.way.id, wantName: p.way.tags?.name || null, shown: () => null, proposalEdited: () => false, aside: true, area: areas.get(p), osm }, { wait: deps.wait });
    } catch (err) { console.warn("typical", p.m, err); }
    if (out?.cut) cuts.push({ m: p.m, done: out, segments: out.existing?.segments || [] });
  }
  const pick = typicalCut(cuts, { oneway: isOneway(way.tags) });
  return { cuts, pick, section: { back: section.back, ahead: section.ahead } };
}

const AREA_MAX = 0.12; // km²: a box of about 500 by 220 m
function boxOf(pts, lat0) {
  const dLat = AREA_PAD / M_LAT, dLon = AREA_PAD / (M_LAT * Math.cos((lat0 * Math.PI) / 180));
  const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
  const b = [Math.min(...lons) - dLon, Math.min(...lats) - dLat, Math.max(...lons) + dLon, Math.max(...lats) + dLat];
  return { b, km2: ((b[2] - b[0]) * M_LAT * Math.cos((lat0 * Math.PI) / 180) * (b[3] - b[1]) * M_LAT) / 1e6 };
}
function areasOf(points, cut) {
  const out = new Map();
  let run = [];
  const close = () => { if (!run.length) return; const area = { bbox: boxOf(run, cut.lat).b.join(","), memo: new Map() }; for (const p of run) out.set(p, area); run = []; };
  for (const p of points) {
    if (run.length && (boxOf([...run, p], cut.lat).km2 > AREA_MAX || Math.sign(run[0].m) !== Math.sign(p.m))) close();
    run.push(p);
  }
  close();
  return out;
}

const isOneway = (tags) => ["yes", "1", "-1", "true"].includes(tags?.oneway) || tags?.junction === "roundabout";
export { streetWidth, roadWidth };
