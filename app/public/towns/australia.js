// Australia (Bára 17. 12. 2026): the state of a cut inside states-australia.json's "australia", so far only the City of Melbourne
// (the municipality: the centre and the suburbs round it, not the whole metropolis; the rest is closed_au). Its sources:
// - the city's surface map (data.melbourne.vic.gov.au "Road segments, with surface type": carriageways, footways, kerbs, channels,
//   medians, nature strips and tram beds as polygons with their material; Opendatasoft API 2.1, CORS for any origin, no key,
//   CC BY 4.0, City of Melbourne) by the shared adapter (planimetrics.js). ?melbourne=0 leaves it out (the estimate from OSM).
// - the city's building footprints of 2023 (the same API, CC BY 4.0) as the ends of the profile and, by the height of the part of
//   the house under the facade, its floors, which OSM's building:levels overrules. ?melbournehouse=0 leaves the floors out.
// - its register of on-street parking bays (the same API, CC BY 4.0): which kerb has parking and how the cars stand.
// - the trees, street furniture, café terraces and the census of buildings: towns/melbourne-street.js; the storm drains: site.js NETS.
// No orthophoto: Victoria's aerial tiles (Vicmap Basemap) are a paid licence, the city's own photos only files to download
// (evaluation/australia/SOURCES.md). At most eight requests a cut (memo by the box) beside OSM's tiles.
import { flagsOf, offOf } from "../flags.js";
import { getJSON, metres } from "../gis.js";
import { inArea, inSkTown } from "../places.js";
import { heightHouse } from "../floors.js";
import { planimetricMap, carriageway, osmTracks, memory, WALKED } from "./planimetrics.js";
import { ringsOf } from "./shared.js";
import { streetOsm, censusAt, censusHouse, snapBox } from "./melbourne-street.js";

const flag = flagsOf("PROFILY_AU");
const off = offOf("PROFILY_AU");
export const AREAS = { melbourne: { box: [144.89, -37.86, 145.0, -37.77], town: "melbourne", near: 30 } };

const API = "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets";
// The dataset of a layer, its geometry field and the fields read.
export const SETS = {
  street: { set: "road-segments-with-surface-type", geo: "json_geometry", fields: ["type", "surfacematerial", "description"] },
  houses: { set: "2023-building-footprints", geo: "geo_shape", fields: ["footprint_max_elevation", "structure_min_elevation"] },
};
// (The export gives a whole box at once; the records come by a hundred at most.)
export function melbourneUrl(id, bbox) {
  const { set, geo, fields } = SETS[id], [x0, y0, x1, y1] = bbox.split(",").map(Number);
  const box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map((p) => p.join(" ")).join(",");
  return `${API}/${set}/exports/geojson?${new URLSearchParams({ where: `intersects(${geo}, geom'POLYGON((${box}))')`, select: [geo, ...fields].join(",") })}`;
}
// A house's parts (a podium, the tower on it): the highest first, so a facade two parts share has the taller one's height.
const top = (a) => Number(a.footprint_max_elevation) - Number(a.structure_min_elevation);
export function esriOf(id, json) {
  const features = (json?.features || []).map((f) => ({ attributes: f.properties || {}, geometry: { rings: ringsOf(f.geometry) } })).filter((f) => f.geometry.rings);
  if (id === "houses") features.sort((a, b) => (top(b.attributes) || 0) - (top(a.attributes) || 0));
  return { features };
}
const polygons = memory();
const ask = (id, bbox) => polygons(`${id} ${snapBox(bbox)}`, async () => esriOf(id, await getJSON(melbourneUrl(id, snapBox(bbox)), { quota: true })));

// The map's kinds. The kerb (about 15 cm, KERB till kerbs below gives it to what stands behind it) and the channel (the gutter,
// part of the roadway). A strip of grass or plants is green, a paved median the median. Loose ground (types.js LOOSE) is
// fine gravel or bark on a median, a strip or a footway: Lygon Street's median of granitic gravel. ?off=looseground: such a strip green.
const KERB = -1;
const SOFT = /turf|plants|mulch|unmade|gravel|crushed rock/i;
const LOOSE_KIND = [[/gravel|crushed rock/i, "unpaved"], [/mulch/i, "bark"]];
const looseOf = (material) => (off("looseground") ? undefined : LOOSE_KIND.find(([re]) => re.test(material))?.[1]);
export function streetCode(a) {
  const loose = looseOf(a.surfacematerial || ""), soft = !loose && SOFT.test(a.surfacematerial || ""), ground = loose ? [undefined, loose] : [];
  switch (a.type) {
    case "Road Carriageway": case "Road Arterial": case "Road Channel": return [701, 4];
    case "Road Footway": return [702, 3, ...ground];
    case "Road Median": return [soft ? 401 : 9950, 2, ...ground];
    case "Road Nature Strip": return [loose ? 1003 : /resin/i.test(a.surfacematerial || "") ? 702 : 401, 2, ...ground];
    case "Road Tram Formation": return [705, 2];
    case "Road Kerb": case "Road Kerb & Or Channel": return [KERB, 1];
    default: return null;
  }
}
// Each kerb to its neighbour that is no roadway; one with a roadway on both sides (a separator) is a median from 0.2 m.
// (The runs changed in place; neighbours of one code made one.)
function joined(runs) {
  for (let i = runs.length - 1; i > 0; i--) if (runs[i].code === runs[i - 1].code && runs[i].loose === runs[i - 1].loose) { runs[i - 1].e = runs[i].e; if (!runs[i].gap) delete runs[i - 1].gap; runs.splice(i, 1); }
  return runs;
}
const isRoad = (r) => r?.code === 701;
const DRAIN = 0.6; // m
export function kerbs(runs) {
  runs.forEach((r, i) => {
    if (r.code !== KERB) return;
    const near = [runs[i - 1], runs[i + 1]].filter((x) => x && x.code !== KERB);
    const behind = near.find((x) => !isRoad(x) && x.code !== 705) || near.find((x) => !isRoad(x));
    r.code = behind ? behind.code : r.e - r.s >= 0.2 ? 9950 : 701;
    if (behind?.gap) r.gap = true;
    if (behind?.loose) r.loose = behind.loose;
  });
  // A drain's channel across the footway is the footway's (Lygon Street).
  runs.forEach((r, i) => { if (isRoad(r) && r.e - r.s <= DRAIN && runs[i - 1]?.code === 702 && runs[i + 1]?.code === 702) r.code = 702; });
  return joined(runs);
}

// The strip between the footway's kerb and a house up to GAP_PAVED wide (the facade drawn a little behind the footway's polygon) is
// the footway's; a wider one is a front garden or a yard and stays green.
const GAP_PAVED = 2;
export function pavedGaps(runs) {
  runs.forEach((r, i) => {
    const near = [runs[i - 1]?.code, runs[i + 1]?.code];
    if (r.gap && r.e - r.s <= GAP_PAVED && near.includes(702) && near.includes(601)) { r.code = 702; delete r.gap; }
  });
  return joined(runs);
}
// In the centre (the Hoddle Grid, Southbank, Docklands) the open ground between a footway and the houses is a paved forecourt, not a
// lawn, unless OSM has a park or grass there (Flagstaff Gardens).
const CENTRE = { box: [144.943, -37.8275, 144.975, -37.8055] };
const isGreen = (t) => /^(park|garden|pitch|playground|golf_course)$/.test(t.leisure || "") || /^(grass|recreation_ground|cemetery|village_green|meadow)$/.test(t.landuse || "") || /^(wood|grassland|scrub)$/.test(t.natural || "");
export function forecourts(runs, areaAt) {
  for (const r of runs) if (r.gap && r.code === 401 && !areaAt((r.s + r.e) / 2, isGreen)) r.code = 1003;
  return runs;
}
// A cycle track behind its separating island: the map has it as a roadway strip between the island and the footway's kerb, OSM says
// what it is (La Trobe Street, St Kilda Road: tracks of planimetrics.js cycleTracks, at a kerb or at t).
const TRACK = [1.2, 3.8], ISLAND_MAX = 2.5;
export function islandTracks(runs, tracks) {
  for (const { t, kerb } of tracks) {
    const at = carriageway(runs, true);
    if (!at) break;
    const i = kerb ? at[kerb === "lo" ? 0 : 1] : runs.findIndex((r) => isRoad(r) && t >= r.s - 0.5 && t <= r.e + 0.5);
    const r = runs[i], w = r ? r.e - r.s : 0;
    if (w < TRACK[0] || w > TRACK[1]) continue;
    const island = (k) => [401, 9950].includes(runs[i + k]?.code) && runs[i + k].e - runs[i + k].s <= ISLAND_MAX && isRoad(runs[i + 2 * k]);
    if (island(1) || island(-1)) { r.code = 703; delete r.loose; }
  }
  return runs;
}

// A street along the city's boundary: the map ends in it (Nicholson Street at its second track). Where a gap that begins at a roadway or
// a tram bed, or has a way for cars or a track of OSM in it, lies outside the boundary, the map has not the whole street.
export function cutByBoundary(runs, { place, tracks, streets }, inTown = (lon, lat) => inSkTown("melbourne", lon, lat)) {
  // (Beyond the nearest houses it is another street's.)
  const walls = runs.filter((r) => r.code === 601), lo = Math.max(-Infinity, ...walls.filter((r) => r.e <= 0).map((r) => r.e)), hi = Math.min(Infinity, ...walls.filter((r) => r.s >= 0).map((r) => r.s));
  const gaps = runs.filter((r) => r.gap && r.s >= lo && r.e <= hi && r.e - r.s >= 1 && inTown(...place((r.s + r.e) / 2)) === false);
  if (!gaps.length) return false;
  const ways = [...tracks(), ...streets().map((w) => w.t)];
  return gaps.some((r) => { const i = runs.indexOf(r); return ways.some((t) => t > r.s && t < r.e) || [runs[i - 1], runs[i + 1]].some((x) => isRoad(x) || x?.code === 705); });
}
// The strip of the roadway between a separating kerb and the footway, too narrow for a car, is a cycle track also where OSM has only a
// cycle lane (Bourke Street: 1.4 m behind a kerb of 0.3 m).
const SEPARATOR = 0.6, NARROW = [1.2, 2.2];
export function kerbedTracks(runs) {
  runs.forEach((r, i) => {
    const w = r.e - r.s, sep = (k) => runs[i + k]?.code === 9950 && runs[i + k].e - runs[i + k].s <= SEPARATOR && isRoad(runs[i + 2 * k]) && runs[i - k]?.code === 702;
    if (isRoad(r) && w >= NARROW[0] && w <= NARROW[1] && (sep(1) || sep(-1))) r.code = 703;
  });
  return runs;
}
const BED_MAX = 16;
export const MELBOURNE_MAP = {
  id: "melbourne", area: AREAS.melbourne, on: () => flag("melbourne") !== "0", ask,
  layers: [{ id: "houses", code: () => [601, 0] }, { id: "street", code: streetCode }],
  junction: { layer: "street", test: (a) => /intersection of/i.test(a.description || "") && /carriageway|arterial/i.test(a.type || "") },
  // A tram bed wider than BED_MAX under the cut's centre is another street's, crossed at a junction (Victoria Street at Peel Street).
  adjust: (runs) => (runs.some((r) => r.code === 705 && r.s <= 0 && r.e >= 0 && r.e - r.s > BED_MAX) ? { junction: true } : {}),
  gapsGuessed: true,
  prepare: (runs, { tags, at, areaAt, place, tracks: rails, streets, cycleTracks }) => {
    if (cutByBoundary(runs, { place, tracks: rails, streets })) return false;
    pavedGaps(kerbs(runs));
    if (inArea(CENTRE, ...at)) forecourts(runs, areaAt);
    if (WALKED.has(tags?.highway) || off("roadtracks")) return true;
    const tracks = cycleTracks();
    islandTracks(runs, tracks);
    kerbedTracks(runs);
    osmTracks(runs, tracks, 1.8, !off("trackaxis"), true);
    return true;
  },
};
const map = planimetricMap(MELBOURNE_MAP);

// The census's count first (melbourne-street.js), then the height; a year or a use beside either.
export function melbourneHouse(a, census = [], at = null) {
  const h = a && top(a), c = censusHouse(census, h, at);
  const out = c.cornice || !(h > 0) ? c : { ...c, ...heightHouse(h) };
  return Object.keys(out).length ? { ...out, auHouse: true, ...(h > 0 && { facadeH: h }) } : {};
}
async function podlaznost(lat, lon) {
  if (flag("melbournehouse") === "0" || !MELBOURNE_MAP.on() || !inArea(AREAS.melbourne, lon, lat)) return {};
  const f = await map.at("houses", lat, lon);
  return f ? melbourneHouse(f.attributes, await censusAt(f.geometry.rings), [lon, lat]) : {};
}

// ---------- parking: the city's register of on-street bays ----------
// One point in the middle of each marked bay (on-street-parking-bays, CC BY 4.0, 29 000 bays), read as Paris's register: a kerb with a
// bay at the cut has parking there, one with none has none (derive.js kerbParking). How the bays stand is told by their distance
// along the row. Where the box has no bay at all, the register says nothing. ?melbournepark=0 leaves it out.
const BAY_KINDS = [[3.4, "perpendicular", 5], [4.6, "angled", 4.5], [Infinity, "parallel", 2.1]]; // bays up to this far apart (m), their depth
// (A parallel bay speaks for its row a little beyond itself: Victoria Street, parked cars 8.5 m from the next bay's point.)
const BAY_REACH = 8; // m
export function melbourneBays(records) {
  const bays = records.filter((r) => r.latitude && r.longitude);
  if (!bays.length) return null;
  const [kx, ky] = metres(bays[0].latitude);
  return bays.map((b) => {
    const street = String(b.roadsegmentdescription || "").split(/ between | from /i)[0];
    const next = Math.min(...bays.filter((o) => o !== b && o.roadsegmentdescription === b.roadsegmentdescription)
      .map((o) => Math.hypot((o.longitude - b.longitude) * kx, (o.latitude - b.latitude) * ky)));
    const [, orient, w] = BAY_KINDS.find(([max]) => next <= max || max === Infinity);
    return { lon: b.longitude, lat: b.latitude, len: orient === "parallel" ? BAY_REACH : Math.max(2.5, next), w, orient, street, ...(inArea(CENTRE, b.longitude, b.latitude) && { full: true }) };
  });
}
export function baysUrl(bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  return `${API}/on-street-parking-bays/exports/json?${new URLSearchParams({ where: `latitude>${y0} and latitude<${y1} and longitude>${x0} and longitude<${x1}`, select: "latitude,longitude,roadsegmentdescription" })}`;
}
const baysCached = memory();
const baysOf = (box) => baysCached(box, () => getJSON(baysUrl(box), { quota: true }));
async function parking(bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  if (flag("melbournepark") === "0" || !MELBOURNE_MAP.on() || !inArea(AREAS.melbourne, (x0 + x1) / 2, (y0 + y1) / 2)) return { features: [] };
  const kerbParking = melbourneBays(await baysOf(snapBox(bbox)));
  return { features: [], ...(kerbParking && { kerbParking }) };
}

const here = (lat, lon) => inArea(AREAS.melbourne, lon, lat);
// (No lines; auStreet: the credit of the city's other data.)
async function lines(bbox) {
  const [x0, y0, x1, y1] = String(bbox || "").split(",").map(Number);
  return { features: [], edges: [], widths: [], areas: [], ...(here((y0 + y1) / 2, (x0 + x1) / 2) && ["melbournepoints", "melbournecafe"].some((id) => flag(id) !== "0") && { auStreet: true }) };
}
export const sources = { osm: (lat, lon, radius) => streetOsm(lat, lon, radius, here(lat, lon)), surfaces: map.surfaces, lines, parking, podlaznost };
// No fallback to the DMVS (sources.js national).
export const national = true;
export const ortho = null;
// The overview map of the About dialog (tools/build_coverage.mjs).
export const SURFACE_MAPS = ["melbourne"];
