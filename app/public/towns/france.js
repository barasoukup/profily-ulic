// France (Bára 22. 11. 2026): the state of a cut inside states.json's "france" (metropolitan France and Corsica). No
// Czech technical map, RÚIAN or ČÚZK orthophoto is asked: the profile is the estimate from OSM and IGN's orthophoto
// (lanes-ortho.js "fr"), except where a city publishes its street surfaces:
// - Paris: the city's Plan de voirie (opendata.paris.fr, Opendatasoft API, CORS *, ODbL): roadways (chaussées),
//   sidewalks (trottoirs), cycle tracks, bus lanes and the parking and delivery bays cut into the sidewalk (one layer,
//   "Piste": on IGN's orthophoto the bays along the kerb where the cars stand), medians (terre-pleins) and the mixed
//   areas of crossings and raised junctions. ?paris=0 leaves it out (the A/B test, evaluation/france/ab/).
// - Bordeaux Métropole: dp_usage_s (opendata.bordeaux-metropole.fr, Opendatasoft API, CORS *, Licence Ouverte): the roadway
//   and its islands; all the rest of the street is one kind (ANNEXE_VOIRIE), taken for the sidewalk (Bára 27. 12. 2026).
//   Off by default, ?bordeaux=1 asks for it: that kind holds verges and open ground too, drawn as sidewalks 7–18 m wide
//   (blind A/B of 28. 12. 2026, 17 : 10, evaluation/new-surface-maps/REPORT.md).
// - Buildings everywhere: IGN's BD TOPO (data.geopf.fr WFS, CORS *, Licence Ouverte 2.0): floors, height, year,
//   dwellings and use (?bdtopo=0 leaves them out).
// As Kraków's base map: the city's surfaces with OSM's buildings before them and OSM's green and water after, only
// where the city has a roadway, a cycle track, parking or a bus lane at the cut's centre or near it; a city that does
// not answer: the estimate, with a note.
import { flagsOf } from "../flags.js";
import { osmTiles, getJSON, asMtvu, asPassport } from "../gis.js";
import { MTVU_LABELS } from "../city.js";
import { inArea, inside } from "../places.js";
import { osmAreas } from "./slovakia.js";
import { ringsOf, cachedBy, boxKey, opendataRecords } from "./shared.js";

const flag = flagsOf("PROFILY_FR");

export const PARIS_API = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets";
export const AREAS = { paris: { box: [2.22, 48.81, 2.47, 48.91] }, bordeaux: { box: [-0.9, 44.72, -0.43, 45.05] } };
// The Plan de voirie's layers, in the order a point takes the first surface it lies in (derive.js classify): the bays
// and cycle tracks drawn over the roadway or the sidewalk first.
export const PARIS_LAYERS = ["plan-de-voirie-pistes-cyclables-et-couloirs-de-bus", "plan-de-voirie-terre-pleins", "plan-de-voirie-aires-mixtes-vehicules-et-pietons",
  "plan-de-voirie-chaussees", "plan-de-voirie-trottoirs-emprises"];
// lib_classe → MTVU codes (city.js MTVU_LABELS). A bus lane, or one for buses and bikes, is roadway marked BUS (1 a bus
// lane, 2 one for buses and bikes): the lanes over it are bus lanes (Bára 1. 12. 2026: rue de Rivoli's Couloir bus is a
// bus lane as the Czech one, OSM tags no busway there); a mixed area (a raised crossing, a plateau where cars and
// walkers share) is roadway too.
const PARIS_KIND = { "Chaussée": 701, Trottoir: 702, "Piste cyclable": 703, Piste: 704, "Couloir bus": 701, "Couloir mixte bus-vélo": 701, "Terre-plein": 1003, "Aire mixte véhicule-piéton": 701 };
export const parisCode = (p) => PARIS_KIND[p?.lib_classe] ?? null;
const PARIS_BUS = { "Couloir bus": 1, "Couloir mixte bus-vélo": 2 };

async function parisLayer(name, bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  // At most 100 records a request; a cut's box has a few dozen of each layer (five pages at most).
  return opendataRecords(`${PARIS_API}/${name}`, { where: `in_bbox(geo_shape,${y0},${x0},${y1},${x1})`, select: "lib_classe,geo_shape" });
}
export function parisFeatures(layers) {
  return { features: layers.flat().map((r) => ({ attributes: { code: parisCode(r), ...(PARIS_BUS[r.lib_classe] && { BUS: PARIS_BUS[r.lib_classe] }) }, geometry: { rings: ringsOf(r.geo_shape?.geometry) } })).filter((f) => f.attributes.code && f.geometry.rings) };
}
async function paris(bbox) {
  return parisFeatures(await Promise.all(PARIS_LAYERS.map((l) => parisLayer(l, bbox))));
}

// Bordeaux: a roadway of public transport alone (tcsp) is a tram bed, OSM tells whether the tracks lie in the street;
// what lies over or under another street (NIVEAUX_SUPERPOSES) is left out.
const BORDEAUX_API = "https://opendata.bordeaux-metropole.fr/api/explore/v2.1/catalog/datasets/dp_usage_s";
const yes = (v) => String(v).toLowerCase() === "true"; // the field is a text
export const bordeauxCode = (r) => (r?.nature === "CHAUSSEE" ? (yes(r.tcsp) ? 705 : 701) : r?.nature === "ANNEXE_VOIRIE" ? (yes(r.ilot) ? 1003 : 702) : null);
async function bordeaux(bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  const records = await opendataRecords(BORDEAUX_API, { where: `in_bbox(geo_shape,${y0},${x0},${y1},${x1})`, select: "nature,ilot,tcsp,geo_shape" });
  return { features: records.map((r) => ({ attributes: { code: bordeauxCode(r), ...(yes(r.tcsp) && { ANY_TRAM: 1 }) }, geometry: { rings: ringsOf(r.geo_shape?.geometry) } })).filter((f) => f.attributes.code && f.geometry.rings) };
}

// A roadway, a cycle track or a parking bay near the cut's centre (a sidewalk alone is not enough, as in the
// Netherlands); up to 4 m when a sidewalk lies at the centre, else up to 10 m (a median between two roadways).
const STREET = new Set([701, 703, 704]);
const ring = (r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos((i * Math.PI) / 4), r * Math.sin((i * Math.PI) / 4)]);
const NEAR = [[0, 0], ...[1.5, 4].flatMap(ring)], WIDE = [...NEAR, ...[7, 10].flatMap(ring)];
export const FR_TOWNS = { paris, bordeaux };
const FR_OFF = new Set(["bordeaux"]); // only with ?<id>=1
export const frTownAt = (lon, lat) => Object.keys(FR_TOWNS).find((id) => (FR_OFF.has(id) ? flag(id) === "1" : flag(id) !== "0") && inArea(AREAS[id], lon, lat)) ?? null;

// One request a box (a cut moved a little asks the same box again: the box rounded to about 10 m), at most 30 kept.
const memo = new Map();
const cached = (id, bbox) => cachedBy(memo, `${id} ${boxKey(bbox)}`, () => FR_TOWNS[id](bbox));

// Bordeaux's tram bed under the axis of a street for cars (Place Bir-Hakeim, a junction the tram crosses) is roadway.
const NOT_CARS = new Set(["footway", "path", "pedestrian", "cycleway", "steps", "busway"]);
const bedAsRoad = (got, tags, cx, cy) => (!tags?.highway || NOT_CARS.has(tags.highway) ? got
  : { features: got.features.map((f) => (f.attributes.ANY_TRAM && inside(f.geometry.rings, cx, cy) ? { ...f, attributes: { code: 701 } } : f)) });

async function surfaces(bbox, tags = null) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const id = frTownAt(cx, cy);
  if (!id) return { features: [], abroad: true };
  let own;
  try {
    const got = bedAsRoad(await cached(id, bbox), tags, cx, cy);
    own = asMtvu([[got, (a) => a.code]], MTVU_LABELS);
  } catch {
    return { features: [], abroad: true, frFailed: id };
  }
  const my = 1 / 110574, mx = 1 / (111320 * Math.cos((cy * Math.PI) / 180));
  const centre = own.features.find((f) => inside(f.geometry.rings, cx, cy))?.attributes.CTVUK_KOD;
  const around = centre === 702 ? NEAR : WIDE;
  const at = own.features.some((f) => STREET.has(f.attributes.CTVUK_KOD) && around.some(([ox, oy]) => inside(f.geometry.rings, cx + ox * mx, cy + oy * my)));
  if (!at) return { features: [], abroad: true, ...(own.features.length && { noStreet: true }) };
  const o = await osmAreas(bbox);
  return { features: [...o.buildings, ...asPassport(own).features, ...o.rest], frTown: id, passport: true };
}

// ---------- BD TOPO (IGN) ----------
export const BDTOPO_WFS = "https://data.geopf.fr/wfs/ows";
const wfs = (layer, bbox, count) => {
  const [x0, y0, x1, y1] = bbox;
  // WFS 2.0 with the URN of EPSG:4326: the box lat, lon; the answer's GeoJSON lon, lat.
  return getJSON(`${BDTOPO_WFS}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: `BDTOPO_V3:${layer}`, SRSNAME: "EPSG:4326",
    BBOX: `${y0},${x0},${y1},${x1},urn:ogc:def:crs:EPSG::4326`, OUTPUTFORMAT: "application/json", COUNT: String(count) })}`);
};

const lines = async () => ({ features: [], edges: [], widths: [], areas: [] });

// A building of BD TOPO → the facts of app.js ruianFacts and an OSM building type for profile.js (as the BAG).
export function bdtopoBuilding(f) {
  const p = f?.properties || {};
  const year = parseInt(String(p.date_d_apparition || ""), 10);
  const built = year > 1005 && year <= new Date().getFullYear() + 2 ? year : undefined;
  // nombre_d_etages: the floors of the building, the ground floor included (IGN's description of BD TOPO).
  // The count is noisy (the hostile review: 8 floors on 16.7 m, 1 on 15.9 m) and often missing where the height is
  // known: the height decides when the count lies outside 2.4–5 m a floor (tall ground floors and roofs of Paris), or is missing (about 3 m a floor).
  const byHeight = p.hauteur > 0 ? Math.max(1, Math.round(p.hauteur / 3)) : undefined;
  const counted = p.nombre_d_etages > 0 ? Math.round(p.nombre_d_etages) : undefined;
  const floors = counted && (!byHeight || (counted >= p.hauteur / 5 && counted <= p.hauteur / 2.4)) ? counted : byHeight;
  const uses = [p.usage_1, p.usage_2].filter(Boolean);
  const living = uses[0] === "Résidentiel";
  // A church or a synagogue is no office; a department store ("Industriel, agricole ou commercial") no hall: only an
  // industrial or agricultural use makes one (the hostile review).
  const office = !living && uses[0] === "Commercial et services" ? true : undefined;
  const type = p.nature === "Eglise" || p.nature === "Chapelle" || uses[0] === "Religieux" ? "church" : uses[0] === "Industriel" || uses[0] === "Agricole" ? "industrial"
    : living ? (p.nombre_de_logements > 1 ? "apartments" : p.nombre_de_logements === 1 ? "house" : undefined) : office ? "office" : undefined;
  return {
    built, office, house: (living && p.nombre_de_logements === 1) || undefined, type,
    ...(floors && { cornice: floors, total: floors, roof: 0, fromHeight: true, height: p.hauteur > 0 ? Math.round(p.hauteur * 10) / 10 : undefined }),
  };
}
async function podlaznost(lat, lon) {
  if (flag("bdtopo") === "0") return {};
  const d = 0.000005; // about half a metre around the facade's point
  const json = await wfs("batiment", [lon - d, lat - d, lon + d, lat + d], 5);
  const standing = (json?.features || []).filter((f) => f.properties?.etat_de_l_objet === "En service" && !f.properties?.construction_legere);
  const b = standing.find((f) => { const r = ringsOf(f.geometry); return r && inside(r, lon, lat); }) || standing[0];
  return b ? bdtopoBuilding(b) : {};
}

// ---------- parking: Paris's register of parking places ----------
// Every regulated place on the public road (opendata.paris.fr stationnement-voie-publique-emplacements, ODbL, updated
// daily): one point a stretch of stalls, in the middle of the strip, with its length along the kerb (lon), depth (lar),
// arrangement (typsta: Longitudinal, Bataille perpendicular, Epi angled), use (regpri: paid, delivery, the disabled,
// two-wheelers…) and place (locsta). Only stretches on the roadway: "Chaussée", a painted bay ("Faux lincoln") and one
// along a median ("Contre terre plein"); a bay cut into the sidewalk (Lincoln) is the Plan de voirie's own surface.
// The register covers all of Paris (all parking there is regulated): a kerb with no stretch at the cut has none
// (derive.js kerbParking). Paris's wide roadways have no lines on IGN's image (shade, few markings): without it the
// rules left their parking strips as shoulders (Bd Saint-Germain, Rue de Castiglione). ?parisstani=0 leaves it out.
export const PARIS_PARKING_SET = "stationnement-voie-publique-emplacements";
const PARIS_ORIENT = { Longitudinal: "parallel", Bataille: "perpendicular", Epi: "angled" };
const ON_ROAD = new Set(["Chaussée", "Faux lincoln", "Contre terre plein"]);
export function parisParking(records) {
  return records.filter((r) => ON_ROAD.has(r.locsta) && PARIS_ORIENT[r.typsta] && r.lon > 0 && r.lar > 0 && r.geo_point_2d)
    .map((r) => ({ lon: r.geo_point_2d.lon, lat: r.geo_point_2d.lat, len: r.lon, w: r.lar, orient: PARIS_ORIENT[r.typsta], street: r.nomvoie || "" }));
}
async function parking(bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (flag("parisparking") === "0" || flag("paris") === "0" || !inArea(AREAS.paris, cx, cy)) return { features: [] };
  const out = await opendataRecords(`${PARIS_API}/${PARIS_PARKING_SET}`, { where: `in_bbox(geo_point_2d,${y0},${x0},${y1},${x1})`, select: "typsta,locsta,lon,lar,nomvoie,geo_point_2d" });
  return { features: [], kerbParking: parisParking(out), parisParking: true };
}

export const sources = {
  osm: (lat, lon, radius) => osmTiles(lat, lon, radius),
  surfaces,
  lines,
  parking,
  podlaznost,
};

// No fallback to the DMVS (sources.js national).
export const national = true;
export const ortho = null;

// The overview map of the About dialog (tools/build_coverage.mjs): where this module's own map of the street surfaces
// answers: the towns' maps (their AREAS).
export const SURFACE_MAPS = Object.keys(FR_TOWNS).filter((id) => !FR_OFF.has(id));
