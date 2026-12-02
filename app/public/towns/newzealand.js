// New Zealand (Bára 1. 12. 2026): the state of a cut inside states-oceania.json's "new_zealand" (the North and South Islands and
// Stewart Island). No national surface map of the streets is open without a key (evaluation/new-zealand/SOURCES.md 2): the profile
// is the estimate from OSM and LINZ's aerial imagery (lanes-ortho.js "nz", with the app's key; without it OSM alone, said so).
// Its own source: Wellington City Council's kerb lines (ArcGIS MapServer Transportation/Roads, layer 1 "Kerb": kerb, ti the kerb
// of a traffic island, eos the edge of the seal where there is no kerb; drawn from photos of 1999–2017, 0.2–0.3 m; CORS for the
// app's origin, no key), asked only inside Wellington City (towns-nz.json "wellington"), as candidates for the kerbs of the
// estimate (ortho-osm.js edges, as Copenhagen's vejkant); ?wcckerb=0 leaves them out. A/B: evaluation/new-zealand/REPORT.md.
// Christchurch: the council's on-street parking (newzealand-parking.js) as the cut's way's parking tags, ?chchpark=0 leaves it out.
// Auckland: OSM and the orthophoto only.
import { flagsOf } from "../flags.js";
import { osmTiles } from "../gis.js";
import { inArea } from "../places.js";
import { pathsOf, cachedBy, askJson } from "./shared.js";
import { casualUrl, restrictedUrl, featuresOf, parkingTags } from "./newzealand-parking.js";

const flag = flagsOf("PROFILY_NZ");
export const on = (k) => (flag(k) ?? "1") === "1";

export const WCC_ROADS = "https://gis.wcc.govt.nz/arcgis/rest/services/Transportation/Roads/MapServer";
// Wellington City by its boundary (towns-nz.json), within its box.
// (30 m beyond it: a cut at the city's edge, Hutt Road, Ngauranga, still has its kerbs; the hostile review of 1. 12. 2026.)
export const AREAS = { "wcc-kerb": { box: [174.6, -41.37, 174.9, -41.13], town: "wellington", near: 30 },
  "ccc-parking": { box: [172.4, -43.85, 172.9, -43.4], town: "christchurch", near: 30 } };
const KERB = new Set(["kerb", "ti", "eos"]);
// More than the service gives at once (2000) is a failure, not a cut short without a word.
export const kerbPaths = (json) => { if (json?.exceededTransferLimit || json?.properties?.exceededTransferLimit) throw new Error("Kerb: over 2000 lines"); return (json?.features || []).filter((f) => KERB.has(f.properties?.feat_code)).flatMap((f) => pathsOf(f.geometry)); };
export const kerbUrl = (bbox) => `${WCC_ROADS}/1/query?${new URLSearchParams({ geometry: bbox, geometryType: "esriGeometryEnvelope", inSR: "4326",
  spatialRel: "esriSpatialRelIntersects", outFields: "feat_code", outSR: "4326", resultRecordCount: "2000", f: "geojson" })}`;
// One short try (the lesson of Copenhagen, the review of 24. 11. 2026: a hanging server held every cut); a failure is not kept, the
// next cut asks again and this one says so (nzFailed, app/cut-core.js).
const TIMEOUT = 8000;
const memo = new Map();
const kerbs = (bbox) => cachedBy(memo, bbox, () => askJson(kerbUrl(bbox), TIMEOUT).then(kerbPaths), { evictFirst: true });
const centreOf = (bbox) => { const [x0, y0, x1, y1] = bbox.split(",").map(Number); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
// Christchurch's parking stalls near the cut as the way's parking tags (wayTags: cut-core.js applies them to the way and its OSM
// element). One query for each of the two layers a cut; one that does not answer is no parking tags, said so (nzFailed).
const stalls = new Map();
const parkingAnswer = (bbox) => cachedBy(stalls, bbox, async () => {
  const [casual, restricted] = await Promise.all([casualUrl(bbox), restrictedUrl(bbox)].map((u) => askJson(u, TIMEOUT).then(featuresOf)));
  return { casual, restricted };
}, { evictFirst: true });
async function surfaces(bbox, _tags, way) {
  const none = { features: [], abroad: true };
  if (!bbox || !way || !on("chchpark") || !inArea(AREAS["ccc-parking"], ...centreOf(bbox))) return none;
  const answer = await parkingAnswer(bbox).catch((err) => { console.warn("Christchurch parking", err.message); return null; });
  if (!answer) return { ...none, nzFailed: "parking" };
  const wayTags = parkingTags(way, centreOf(bbox), answer);
  return Object.keys(wayTags).length ? { ...none, wayTags, nzParking: true } : none;
}
const NONE = { features: [], edges: [], symbols: [], widths: [], areas: [] };

async function lines(bbox) {
  if (!bbox) return { features: [] };
  if (!on("wcckerb") || !inArea(AREAS["wcc-kerb"], ...centreOf(bbox))) return NONE;
  const edges = await kerbs(bbox).catch((err) => { console.warn("Wellington Kerb", err.message); return null; });
  if (!edges) return { ...NONE, nzFailed: "kerb" };
  return { ...NONE, edges, edgesFrom: edges.length ? "wcc-kerb" : null };
}

export const sources = {
  osm: (lat, lon, radius) => osmTiles(lat, lon, radius),
  surfaces,
  lines,
  parking: async () => ({ features: [] }),
  podlaznost: async () => ({}),
};

// No fallback to the DMVS (sources.js national).
export const national = true;
export const ortho = null;
// The overview map of the About dialog (tools/build_coverage.mjs): no surface map of polygons.
export const SURFACE_MAPS = [];
