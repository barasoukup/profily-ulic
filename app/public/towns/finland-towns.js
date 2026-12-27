// The street registers of Espoo, Turku (with Kaarina) and Tampere as surface maps (Bára 27. 12. 2026, found by the street
// database's survey), beside Helsinki's (finland.js): the parts of the streets the city keeps, with their use and paving.
// - Espoo: GIS:InfStreet (kartat.espoo.fi, Tekla WFS, CORS *, CC BY 4.0). ?espoo=0 leaves it out.
// - Turku and Kaarina: GIS:Katualueet (turku.asiointi.fi, Tekla WFS, CORS *, CC BY 4.0). ?turku=0 leaves it out.
// - Tampere: three layers of locus (geodata.tampere.fi, GeoServer, CORS * since December 2026): the parts for cars, those for
//   walking and cycling, the street's green. Off by default, ?tampere=1 asks for it: the city's catalogue names CC BY 4.0 for
//   the streets' axes, not for these areas.
// The Tekla servers ignore the bbox parameter and answer the whole register: the box goes in a filter, lon before lat.
// Each city's reading gives { features: [{ attributes: { code, LOOSE }, geometry: { rings } }] } for gis.js asMtvu.
import { getJSON } from "../gis.js";
import { flagsOf } from "../flags.js";
import { gmlMembers, gmlValue, polygonsOf } from "./shared.js";

const ESPOO_WFS = "https://kartat.espoo.fi/teklaogcweb/wfs.ashx";
const TURKU_WFS = "https://turku.asiointi.fi/TeklaOGCWeb/WFS.ashx";
const TAMPERE_WFS = "https://geodata.tampere.fi/geoserver/locus/wfs";
export const TOWN_AREAS = {
  espoo: { box: [24.49, 59.98, 24.86, 60.37] },
  turku: { box: [22.0, 60.33, 22.75, 60.72] },
  tampere: { box: [23.54, 61.41, 24.13, 61.84] },
};

export const teklaUrl = (service, type, bbox) => {
  const [x0, y0, x1, y1] = bbox.split(",");
  const filter = `<ogc:Filter xmlns:ogc="http://www.opengis.net/ogc" xmlns:gml="http://www.opengis.net/gml"><ogc:BBOX><ogc:PropertyName>Geometry</ogc:PropertyName>`
    + `<gml:Envelope srsName="EPSG:4326"><gml:lowerCorner>${x0} ${y0}</gml:lowerCorner><gml:upperCorner>${x1} ${y1}</gml:upperCorner></gml:Envelope></ogc:BBOX></ogc:Filter>`;
  return `${service}?${new URLSearchParams({ service: "WFS", version: "1.1.0", request: "GetFeature", typeName: type, srsName: "EPSG:4326", filter })}`;
};
// The polygons of a member: a posList a ring, or (Espoo) a ring of gml:pos along curves; an arc's three points stand for
// it, a point repeated where two segments meet is harmless to the even-odd test.
export function teklaRings(member) {
  return member.split(/<gml:(?:exterior|interior)>/).slice(1).map((part) => {
    const v = [...part.matchAll(/<gml:pos(?:List)?(?:\s[^>]*)?>([^<]*)</g)].flatMap((m) => m[1].trim().split(/\s+/).map(Number));
    return Array.from({ length: v.length >> 1 }, (_, i) => [v[2 * i], v[2 * i + 1]]);
  }).filter((r) => r.length > 3);
}
// The Tekla servers take their time over a big box; one try, as the small sources (shared.js askJson).
const TIMEOUT = 12000;
async function tekla(service, type, bbox) {
  const r = await fetch(teklaUrl(service, type, bbox), { signal: AbortSignal.timeout(TIMEOUT) });
  const text = r.ok ? await r.text() : "";
  // An error of the server comes as an XML of another root with the status 200.
  if (!/FeatureCollection/.test(text)) throw new Error(`${new URL(service).hostname} ${r.status}`);
  return gmlMembers(text);
}
const feature = (code, rings, loose) => ({ attributes: { code, ...(loose && { LOOSE: loose }) }, geometry: { rings } });
// Gravel, stone dust and crushed stone.
const looseOf = (paving) => (/sora|kivituhka|murske/i.test(paving || "") ? "unpaved" : null);
const PLANTED = /nurmi|istutus|kasvi/i;

// Espoo's use (USETYPETEXT) → MTVU codes (city.js MTVU_LABELS). A combined footway and cycleway stays a sidewalk (OSM tells
// the shared path), as in Helsinki; the strip between (Erotus/Välikaista) is paving unless it is grass; what lies above or
// under the street (PARTLAYER: bridges, tunnels) is another street's.
const ESPOO_USE = { "Erotus/Välikaista": 1003, Liikenteenjakaja: 1003, "Tori/Aukio": 1003, "Yhdistetty pyörätie ja jalkakäytävä": 702, Jalkakäytävä: 702,
  Puistoraitti: 702, "Polkupyöräpysäköinti": 702, "Potkulautapysäköinti": 702, Pyörätie: 703, Pysäköintialue: 704 };
export function espooCode(p) {
  if (p.layer && p.layer !== "Base") return null;
  const code = ESPOO_USE[p.use] ?? (p.part === "Ajorata" ? 701 : p.part === "Kevyt liikenne" ? 702 : null);
  return code === 1003 && PLANTED.test(p.paving || "") ? 401 : code;
}
async function espoo(bbox) {
  return { features: (await tekla(ESPOO_WFS, "GIS:InfStreet", bbox)).map((m) => {
    const p = { use: gmlValue(m, "USETYPETEXT"), part: gmlValue(m, "PARTCLASSTEXT"), layer: gmlValue(m, "PARTLAYER"), paving: gmlValue(m, "PAVINGCLASSTEXT") };
    return feature(espooCode(p), teklaRings(m), looseOf(p.paving));
  }).filter((f) => f.attributes.code) };
}

// Turku's kind (Katuosalaji). A cycle lane (Pyöräkaista) that touches the roadway lies in it, OSM gives the lane; one behind a
// divider (Itäinen Rantakatu) is a cycle track, not a lane for cars 1.8 m wide. A bridge is what goes over it.
const TURKU_KIND = { Ajorata: 701, Pyöräkaista: 701, Jalkakäytävä: 702, "Yhdistetty kevyen liikenteen väylä": 702, Portaat: 702, Tonttiliittymä: 702, Odotustila: 702,
  Pyörätie: 703, Pysäköintialue: 704, Välikaista: 1003, "Muu liikennealue": 1003, Muu: 1003 };
export function turkuCode(kind, paving) {
  const code = TURKU_KIND[kind] ?? null;
  return code === 1003 && PLANTED.test(paving || "") ? 401 : code;
}
const TOUCH = 0.4; // m
function nearRing(rings, [x, y], lat) {
  const my = 110574, mx = 111320 * Math.cos((lat * Math.PI) / 180);
  return rings.some((r) => r.some((a, i) => {
    const b = r[(i + 1) % r.length], ax = (a[0] - x) * mx, ay = (a[1] - y) * my, dx = (b[0] - a[0]) * mx, dy = (b[1] - a[1]) * my, len = dx * dx + dy * dy;
    const k = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    return Math.hypot(ax + k * dx, ay + k * dy) <= TOUCH;
  }));
}
export function turkuFeatures(members) {
  const parts = members.map((m) => ({ kind: gmlValue(m, "Katuosalaji"), paving: gmlValue(m, "Pintamateriaali"), rings: teklaRings(m) })).filter((p) => p.rings.length);
  const roads = parts.filter((p) => p.kind === "Ajorata");
  // Beside the roadway along most of its outline's points: a track only meets it at a junction.
  const inRoad = (p) => p.rings[0].filter((q) => roads.some((r) => nearRing(r.rings, q, q[1]))).length > p.rings[0].length / 3;
  return { features: parts.map((p) => feature(p.kind === "Pyöräkaista" && !inRoad(p) ? 703 : turkuCode(p.kind, p.paving), p.rings, looseOf(p.paving))).filter((f) => f.attributes.code) };
}
const turku = async (bbox) => turkuFeatures(await tekla(TURKU_WFS, "GIS:Katualueet", bbox));

// Tampere's kinds (katuosalaji) of the parts for cars and for walking and cycling; the street's green is all green but its
// paved bits. A separated footway and cycleway (EROTETTU JK/PP) is one part here: a sidewalk, OSM tells the track.
const TAMPERE_KIND = { AJORATA: 701, "AJORATA/PIHAKATU": 701, "AJORATA/RAITIOTIE": 701, "AJORATA/PYÖRÄKATU": 701, AJOPOLKU: 701, TONTTILIITTYMÄ: 702,
  "PYSÄKÖINTIALUE": 704, RAITIOTIE: 705, "PYÖRÄKAISTA": 701, "PYÖRÄTIE": 703, "JALKAKÄYTÄVÄ": 702, "YHDISTETTY JK/PP": 702, "EROTETTU JK/PP": 702, PORTAAT: 702, "TORI / AUKIO": 1003 };
const TAMPERE_PAVED = /KIVETYS|KIVITUHKA|MURSKE|SORA|POLKU|OLESKELU/;
export const tampereCode = (p) => (p.viheralueosalaji !== undefined ? (TAMPERE_PAVED.test(p.viheralueosalaji) ? 1003 : 401) : TAMPERE_KIND[p.katuosalaji] ?? null);
const TAMPERE_LAYERS = ["Katualueen_osa_katu_RpaStreetPart_Polygon_gsview", "Katualueen_osa_klv_RpaStreetPart_Polygon_gsview", "Katuviheralue_RpaParkPart_Polygon_gsview"];
export const tampereUrl = (layer, bbox) => {
  const [x0, y0, x1, y1] = bbox.split(",");
  return `${TAMPERE_WFS}?${new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: `locus:${layer}`, outputFormat: "application/json",
    srsName: "EPSG:4326", count: "2000", bbox: `${y0},${x0},${y1},${x1},urn:ogc:def:crs:EPSG::4326` })}`;
};
async function tampere(bbox) {
  const layers = await Promise.all(TAMPERE_LAYERS.map((l) => getJSON(tampereUrl(l, bbox))));
  return { features: layers.flatMap((json) => json.features || []).flatMap((f) => {
    const code = tampereCode(f.properties);
    return code ? polygonsOf(f.geometry).map((rings) => feature(code, rings, looseOf(f.properties.pintamateriaali))) : [];
  }) };
}

export const FI_TOWNS = { espoo, turku, tampere };
// The cities asked for only with ?<id>=1 (the licence of the areas is not confirmed).
const FI_OFF = new Set(["tampere"]);
const flag = flagsOf("PROFILY_FI");
export const townOn = (id) => (FI_OFF.has(id) ? flag(id) === "1" : flag(id) !== "0");
export const TOWN_MAPS = Object.keys(FI_TOWNS).filter((id) => !FI_OFF.has(id));
