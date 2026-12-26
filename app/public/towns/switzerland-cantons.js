// The cantons' own services of the official cadastral survey's land cover, asked where geodienste.ch (towns/switzerland.js)
// refuses: since December 2026 it answers only Switzerland and its neighbours, 403 elsewhere (Czechia too; Bára 26. 12.
// 2026: "tak to vem z kantonu, pro ty kterým to blokují"). The same survey, so the same kinds. Only the cantons whose
// service answers from abroad and lets a web page read it (26. 12. 2026): Zürich, Basel-Stadt, Uri. ?avcanton=0 leaves
// them out.
import { askJson, opendataRecords, ringsOf } from "./shared.js";

const TIME = 12000, EARTH = 6378137;
// Zürich numbers the kinds as the survey's model DM.01 lists them (Bodenbedeckung, BBArt); past the list lies bare land.
const ZH_KINDS = ["Gebaeude", "Strasse_Weg", "Trottoir", "Verkehrsinsel", "Bahn", "Flugplatz", "Wasserbecken", "uebrige_befestigte",
  "Acker_Wiese_Weide", "Reben", "uebrige_Intensivkultur", "Gartenanlage", "Hoch_Flachmoor", "uebrige_humusierte", "stehendes", "fliessendes",
  "Schilfguertel", "geschlossener_Wald", "Wytweide_dicht", "Wytweide_offen", "uebrige_bestockte"];
const URN = "urn:ogc:def:crs:EPSG::4326";
const wfs = (base, type, srs, [x0, y0, x1, y1], format) => askJson(`${base}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature",
  TYPENAMES: type, SRSNAME: srs, BBOX: `${y0},${x0},${y1},${x1},${URN}`, COUNT: "3000", OUTPUTFORMAT: format })}`, TIME).then((j) => j.features || []);
const fromMercator = ([x, y]) => [(x / EARTH) * (180 / Math.PI), (2 * Math.atan(Math.exp(y / EARTH)) - Math.PI / 2) * (180 / Math.PI)];
const polygon = ([x0, y0, x1, y1]) => `POLYGON((${[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map((p) => p.join(" ")).join(",")}))`;

// Basel gives some surfaces as a collection of polygons and stray lines.
const collected = (g) => (g?.type === "GeometryCollection" ? g.geometries.flatMap((x) => ringsOf(x) || []) : ringsOf(g));

// Each: a box around the canton, and its surfaces as { kind: a path of the survey's kinds, rings in lon, lat }.
const SERVICES = [
  { canton: "BS", box: [7.554, 47.518, 7.695, 47.602],
    ask: async (b) => (await opendataRecords("https://data.bs.ch/api/explore/v2.1/catalog/datasets/100477", { select: "bodenbedeckungsart,geo_shape", where: `intersects(geo_shape,geom'${polygon(b)}')`, order_by: "id" }, 2000))
      .map((r) => ({ kind: r.bodenbedeckungsart, rings: collected(r.geo_shape?.geometry) })) },
  { canton: "ZH", box: [8.357, 47.159, 8.985, 47.695],
    ask: async (b) => (await wfs("https://maps.zh.ch/wfs/OGDZHWFS", "ms:ogd-0401_arv_basis_avzh_bodenbedeckung_f", URN, b, "application/json; subtype=geojson"))
      .map((f) => ({ kind: ZH_KINDS[f.properties?.artchid], rings: ringsOf(f.geometry) })) },
  // Uri's server rounds to three decimals, of a degree too: so in the metres of Web Mercator.
  { canton: "UR", box: [8.387, 46.527, 8.958, 46.994],
    ask: async (b) => (await wfs("https://geo.ur.ch/wfs", "av:ch055_bodenbedeckung_flaechen", "EPSG:3857", b, "application/json"))
      .map((f) => ({ kind: f.properties?.art, rings: ringsOf(f.geometry)?.map((r) => r.map(fromMercator)) })) },
];

export const cantonService = (lon, lat) => SERVICES.find(({ box }) => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3]) ?? null;

// The canton's surfaces in bbox as the module's features, code by its kinds ("befestigt.Bahn.Tramareal": the one kinds knows).
export async function cantonSurfaces({ canton, ask }, bbox, kinds) {
  const features = (await ask(bbox.split(",").map(Number))).map(({ kind, rings }) => {
    const code = kinds[String(kind ?? "").split(".").find((k) => kinds[k])];
    return code && rings ? { attributes: { code, canton }, geometry: { rings } } : null;
  }).filter(Boolean);
  return { features, own: true };
}
