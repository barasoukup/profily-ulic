// Germany (Bára 17. 11. 2026): the state of a cut inside states.json's Germany. As in Austria, no Czech technical map,
// RÚIAN or ČÚZK orthophoto is asked: the profile is the estimate from OSM and the orthophoto of the Land (app.js,
// ortho-osm.js, lanes-ortho.js), the houses are OSM's. Cities' own maps of street surfaces where they have them
// (Bára: "ortofoto je minimum, ne optimum"), each with its A/B test (evaluation/germany/ab/):
// - Berlin: Straßenbefahrung 2014 (gdi.berlin.de WFS, CORS *, dl-de/zero-2-0): roadways, sidewalks, cycle tracks,
//   parking, green, tram beds, medians, stop areas of all public streets. ?berlin=0 leaves it out.
// - Hamburg: Feinkartierung Straße (api.hamburg.de OGC API Features, CORS *, dl-de/by-2-0 "Freie und Hansestadt
//   Hamburg"): the surfaces of the main and district roads with their use (even cycle and bus lanes) and material.
//   ?hamburg=0 leaves it out.
// - Aachen: the surfaces of the Straßendatenbank, mostly from a survey of 2022 (geoserver.aachen.de WFS, CORS *,
//   dl-de/zero-2-0 "Stadt Aachen"): roadway, gutter, sidewalk, cycle tracks and lanes, parking, green, islands.
//   ?aachen=0 leaves it out.
// - Erfurt: the Stadtgrundkarte 1 : 500 (geoportal.erfurt.de ArcGIS, CORS): roadway, sidewalk and path in one kind, cycle
//   track, parking bays, tram beds, islands, verges and lawns (27. 12. 2026). Off by default, ?erfurt=1 asks for it: the geoportal's terms forbid
//   processing its data without the city's written consent.
// As in Slovakia's passports: the city's surfaces with OSM's buildings before them and OSM's green and water after,
// only where the city has a surface of the street at the cut's centre (elsewhere the estimate); a city whose service
// does not answer: the estimate, with a note.
import { flagsOf } from "../flags.js";
import { osmTiles, getJSON, asMtvu, asPassport } from "../gis.js";
import { MTVU_LABELS } from "../city.js";
import { inArea, inside } from "../places.js";
import { osmAreas } from "./slovakia.js";
import { ringsOf } from "./shared.js";
import { P as ORTHO_P } from "../ortho/settings.js";

const flag = flagsOf("PROFILY_DE");
// The territories of the cities' maps (places.js inArea; the services are empty outside the city anyway).
export const AREAS = { berlin: { box: [13.08, 52.33, 13.77, 52.68] }, hamburg: { box: [9.72, 53.39, 10.34, 53.74] }, aachen: { box: [5.97, 50.63, 6.22, 50.86] }, erfurt: { box: [10.86, 50.88, 11.16, 51.08] } };

// Berlin: the area layers of the Straßenbefahrung → MTVU codes (city.js MTVU_LABELS). Tree pits, driveway crossings,
// stairs and ramps belong to the sidewalk they lie in; a median (Trennstreifen) is paved or green, its material code
// has no public legend: a median, the orthophoto tells grass (geoRings).
const BERLIN_GREEN = 15; // the Straßenbefahrung's material "Grün"
export const BERLIN_WFS = "https://gdi.berlin.de/services/wfs/strassenbefahrung";
export const BERLIN_LAYERS = { cm_fahrbahn: 701, ca_haltebereich_bus: 701, cl_gehweg: 702, cj_fussgaengerzone: 702, cb_haltestellenwartebereich: 702,
  by_gehwegueberfahrt: 702, cc_treppe: 702, cd_rampe: 702, bn_baumscheibe: 702, ch_radweg: 703, ck_parkflaeche: 704, bz_gleiskoerper_strab: 705,
  ce_gruenflaeche: 401, cf_trennstreifen: 1003, ci_oeffentlicher_platz: 1003 };
async function berlin(bbox) {
  // WFS 1.1 takes several types with a bbox in one request (2.0 refuses the bbox for more than one type).
  const json = await getJSON(`${BERLIN_WFS}?${new URLSearchParams({ service: "WFS", version: "1.1.0", request: "GetFeature",
    typeName: Object.keys(BERLIN_LAYERS).map((l) => `strassenbefahrung:${l}`).join(","), outputFormat: "application/json", srsName: "EPSG:4326",
    bbox: `${bbox},EPSG:4326` })}`);
  return geoRings(json, (f) => BERLIN_LAYERS[String(f.id).split(".")[0]]);
}

// Hamburg: the use (nutzung) of the Feinkartierung → MTVU codes; cycle, bus and protected lanes lie in the roadway
// (OSM and the orthophoto give the lanes); anything else by its category.
export const HAMBURG_API = "https://api.hamburg.de/datasets/v1/feinkartierung_strasse/collections/strassenflaechen/items";
const HAMBURG_USE = { Fahrbahn: 701, Mischverkehrsfläche: 701, Busbuchten: 701, Bussonderstreifen: 701, Radfahrstreifen: 701, Schutzstreifen: 701,
  Gehweg: 702, Fußgängerzone: 702, Treppe: 702, Überfahrt: 702, "gemeinsamer Geh- und Radweg": 702, "Parkplätze Radverkehr": 702, Fahrgastunterstand: 702,
  Radweg: 703, "Parkplätze Kfz": 704, Grünfläche: 401, Wasserfläche: 501, "sonstige bzw. nicht-Verkehrsflächen": 1003 };
const HAMBURG_KIND = { Verkehrsflächen: 1003, Grünflächen: 401, Wasserflächen: 501, "sonstige Flächen": 1003 };
export const hamburgCode = (p) => (/tunnel|unter/i.test(p.ebene || "") ? null : HAMBURG_USE[p.nutzung] ?? HAMBURG_KIND[p.kategorie] ?? null);
// Its loose surfaces (inhalt): Grand, the fine gravel of Hamburg's sidewalks and stalls, overgrown too, and unpaved ground.
export const hamburgLoose = (p) => (/wassergebunden|Grandfläche|unbefestigt/.test(p.inhalt || "") ? "unpaved" : null);
async function hamburg(bbox) {
  const features = [];
  let url = `${HAMBURG_API}?${new URLSearchParams({ f: "json", limit: "1000", bbox })}`;
  // A cut's box has a few hundred surfaces; more come on the next page (at most three).
  for (let page = 0; url && page < 3; page++) {
    const json = await getJSON(url);
    features.push(...(json.features || []));
    url = (json.links || []).find((l) => l.rel === "next")?.href || null;
  }
  return geoRings({ features }, (f) => hamburgCode(f.properties || {}), (f) => hamburgLoose(f.properties || {}));
}

// Aachen: feat_type → MTVU codes; a gutter, a bus bay and a cycle lane on the roadway are roadway; under- and
// overpasses (level) are left out (not the street of the cut).
export const AACHEN_WFS = "https://geoserver.aachen.de/opendata/strassendatenbank/wfs";
const AACHEN_TYPE = { Fahrbahn: 701, Rinne: 701, Busbucht: 701, "Fahrradweg auf Fahrbahn": 701, Gehweg: 702, Fahrradweg: 703, Parkplatz: 704,
  Gruenflaeche: 401, Verkehrsinsel: 1003, Sonstiges: 1003, Bahngleis: 1100 };
export const aachenCode = (p) => (p.level ? null : AACHEN_TYPE[p.feat_type] ?? null);
async function aachen(bbox) {
  const json = await getJSON(`${AACHEN_WFS}?${new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature",
    typeNames: "strassendatenbank:logo_flaechen", outputFormat: "application/json", srsName: "EPSG:4326", count: "3000",
    propertyName: "feat_type,level,wkb_geometry", bbox: `${bbox},EPSG:4326` })}`);
  return geoRings(json, (f) => aachenCode(f.properties || {}));
}

// Erfurt: the kind (FUNKTION) of the map's surfaces → MTVU codes. The layer has the whole city map; what is no part of a
// street or its green (plots, buildings' parts, furniture, a river under a bridge) is left to OSM. Its where clause is
// refused by the city's firewall, so the box is read whole, page after page of 1000 (a cut's box has a few hundred).
export const ERFURT_API = "https://geoportal.erfurt.de/arcgis/rest/services/WebOffice/Stadtgrundkarte/MapServer/31/query";
const ERFURT_USE = { Fahrbahn: 701, Richtungsfahrbahn: 701, Mischverkehrsbereich: 701, "befestigter Fahrbahnrandbereich": 701, "befahrbarer Gleisbereich (VB)": 705,
  "besonderer Gleiskörper (VB)": 705, "Weg in Verkehrsbereich (öffentlich)": 702, "Fuss- und Radweg": 702, "Fußgängerzone / -bereich": 702, Zufahrt: 702, "Parkweg, allgemein": 702,
  "Treppe im Verkehrsbereich": 702, "Treppe mit Rampe im Verkehrsbereich": 702, "Mülltonnenstandplatz im Verkehrsbereich": 702, "Radbahn, Radweg": 703, Parkbucht: 704, Parkplatz: 704,
  Verkehrsinsel: 1003, Haltestelleninsel: 1003, Kappen: 1003, "Seitenstreifen, Bankett": 1003, Bankett: 401, Begleitgrün: 401, "Grünfläche, nicht näher spezifiziert": 401, Beet: 401 };
export const erfurtCode = (p) => (/ueberdeckt/.test(p.LAYER || "") ? null : ERFURT_USE[p.FUNKTION] ?? null);
async function erfurt(bbox) {
  const features = [];
  for (let page = 0; page < 3; page++) {
    const json = await getJSON(`${ERFURT_API}?${new URLSearchParams({ geometry: bbox, geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326",
      outFields: "LAYER,FUNKTION", resultOffset: String(page * 1000), resultRecordCount: "1000", f: "geojson" })}`);
    features.push(...(json.features || []));
    if (!(json.exceededTransferLimit || json.properties?.exceededTransferLimit)) break;
  }
  const out = geoRings({ features }, (f) => erfurtCode(f.properties || {}));
  // Its tram beds take in tracks lying in the roadway: OSM tells (derive.js), as with Berlin's Gleiskörper.
  for (const f of out.features) if (f.attributes.code === 705) f.attributes.ANY_TRAM = 1;
  return out;
}

// GeoJSON polygons as the ESRI-like features asMtvu takes, with their code.
function geoRings(json, code, loose = () => null) {
  return {
    features: (json?.features || []).map((f) => {
      const g = f.geometry;
      const rings = ringsOf(g);
      let c = code(f);
      // Berlin's Trennstreifen is a median; its material (Datenformatbeschreibung Straßenbefahrung 2014: 15 Grün, 17 other,
      // the rest paving) tells grass, the orthophoto or an OSM lawn where it is "other" (ortho/estimate-info.js
      // medianGapsByImage; Müllerstraße: a 5.2 m lawn with shrubs was a paved area; the street database, 10. 12. 2026).
      // ?off=demedian: a paved area.
      const trenn = String(f.id).startsWith("cf_trennstreifen.") && !ORTHO_P.off?.has("demedian");
      const mat = trenn ? parseInt(f.properties?.material, 10) : NaN;
      if (trenn) c = mat === BERLIN_GREEN ? 401 : 9950;
      const median = trenn && c === 9950 && !(mat >= 1 && mat <= 16);
      // Berlin's Gleiskörper takes in tracks in the asphalt too (its art 0 and 1 both): derive.js asks OSM.
      return rings && c ? { attributes: { code: c, ...(loose(f) && { LOOSE: loose(f) }), ...(String(f.id).startsWith("bz_gleiskoerper_strab.") ? { ANY_TRAM: 1 } : {}), ...(median && { MEDIAN_GAP: 1 }), ...(trenn && { street: 1 }) }, geometry: { rings } } : null;
    }).filter(Boolean),
  };
}

const STREET = new Set([701, 702, 703, 704, 705, 1003, 9950]);
export const DE_TOWNS = { berlin, hamburg, aachen, erfurt };
const DE_OFF = new Set(["erfurt"]); // only with ?<id>=1
export const deTownAt = (lon, lat) => Object.keys(DE_TOWNS).find((id) => (DE_OFF.has(id) ? flag(id) === "1" : flag(id) !== "0") && inArea(AREAS[id], lon, lat)) ?? null;

async function surfaces(bbox) {
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const id = deTownAt(cx, cy);
  if (!id) return { features: [], abroad: true };
  let own, raw;
  try {
    raw = await DE_TOWNS[id](bbox);
    own = asMtvu([[raw, (a) => a.code]], MTVU_LABELS);
  } catch {
    return { features: [], abroad: true, deFailed: id };
  }
  // Only where the city has a surface of the street at the cut's centre or 1.5 m around it.
  const dy = 1.5 / 110574, dx = 1.5 / (111320 * Math.cos((cy * Math.PI) / 180));
  // A median of the street (Berlin's Trennstreifen, green or not) is the street too.
  const at = raw.features.some((f) => (STREET.has(f.attributes.code) || f.attributes.street) && [[0, 0], [dx, 0], [-dx, 0], [0, dy], [0, -dy]].some(([ox, oy]) => inside(f.geometry.rings, cx + ox, cy + oy)));
  if (!at) return { features: [], abroad: true, ...(own.features.length && { noStreet: true }) };
  const o = await osmAreas(bbox);
  return { features: [...o.buildings, ...asPassport(own).features, ...o.rest], deTown: id, passport: true };
}

// Berlin's road markings along the street (Fahrbahnmarkierung_Linie: 1 lane line, 2 lane or roadway edge, 8 cycle lane
// line, 9–10 bus lane lines; stop lines, the junctions' guide lines and the parking markings 11 left out: these end the
// stalls, no lane, Stuttgarter Platz: two rows of perpendicular stalls came out as lanes of 5 m), for the lanes as a
// second layer beside the orthophoto (ortho/lanes.js mapMarks): of 2014, used only where they agree with what is read now.
// ?off=demarks: none.
const BERLIN_MARKS = { 1: "dashed", 2: "solid", 8: "solid", 9: "solid", 10: "dashed" };
async function lines(bbox) {
  const none = { features: [], edges: [], widths: [], areas: [] };
  const [x0, y0, x1, y1] = bbox.split(",").map(Number);
  if (deTownAt((x0 + x1) / 2, (y0 + y1) / 2) !== "berlin" || ORTHO_P.off?.has("demarks")) return none;
  // A second layer only: when the service does not answer, the cut goes on without it (no error shown).
  const json = await getJSON(`${BERLIN_WFS}?${new URLSearchParams({ service: "WFS", version: "1.1.0", request: "GetFeature",
    typeName: "strassenbefahrung:be_fahrbahnmarkierunglinie", outputFormat: "application/json", srsName: "EPSG:4326", bbox: `${bbox},EPSG:4326` })}`).catch(() => null);
  const marks = (json?.features || []).filter((f) => BERLIN_MARKS[f.properties?.fbl]).map((f) => ({
    kind: Number(f.properties.fbl), solid: BERLIN_MARKS[f.properties.fbl] === "solid",
    lines: f.geometry?.type === "MultiLineString" ? f.geometry.coordinates : f.geometry?.type === "LineString" ? [f.geometry.coordinates] : [],
  }));
  return { ...none, marks };
}

async function osm(lat, lon, radius) {
  return osmTiles(lat, lon, radius);
}

export const sources = {
  osm,
  surfaces,
  lines,
  parking: async () => ({ features: [] }),
  podlaznost: async () => ({}),
};

// No fallback to the DMVS (sources.js national).
export const national = true;
export const ortho = null;

// The overview map of the About dialog (tools/build_coverage.mjs): where this module's own map of the street surfaces
// answers: the cities' street surfaces (their AREAS).
export const SURFACE_MAPS = Object.keys(DE_TOWNS).filter((id) => !DE_OFF.has(id));
