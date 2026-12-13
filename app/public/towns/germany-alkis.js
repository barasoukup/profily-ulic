// Germany's land use of the cadastre (ALKIS, "Tatsächliche Nutzung") for the end of the street at the edge of its land
// (derive/parcel-edge.js; Bára 13. 12. 2026: as Czechia's RÚIAN parcels). The states that serve it openly in the common
// simplified schema (AdV "ALKIS vereinfacht", feature type Nutzung with nutzart), with CORS and in WGS84 on request
// (evaluation/parcels/sources-central.md, checked by hand 13. 12. 2026): Hamburg, Lower Saxony, North Rhine-Westphalia.
// Their boxes overlap along the borders: every state whose box holds the cut is asked, each answers only its own land.
// Brandenburg and Mecklenburg-Vorpommern serve the full AAA schema only, Bavaria for a fee, others nothing found.
import { askText, gmlMembers, gmlValue, gmlRings } from "./shared.js";

const STATES = [
  { id: "HH", box: [9.7, 53.39, 10.33, 53.75], url: "https://geodienste.hamburg.de/WFS_HH_ALKIS_vereinfacht" },
  { id: "NI", box: [6.6, 51.29, 11.6, 53.9], url: "https://opendata.lgln.niedersachsen.de/doorman/noauth/alkis_wfs_einfach" },
  { id: "NW", box: [5.86, 50.32, 9.47, 52.54], url: "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht" },
];
// The street's land (Straßenverkehr, Weg, Platz) and the plots drawn as a garden beyond it (Wohnbaufläche, Fläche
// gemischter Nutzung: houses with their gardens and yards); written with or without umlauts by the states.
const plain = (s) => String(s || "").toLowerCase().replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/[\s,-]+/g, " ").trim();
const STREET = new Set(["strassenverkehr", "weg", "platz"]);
const GARDEN = new Set(["wohnbauflaeche", "flaeche gemischter nutzung"]);

// The land use along the cut (path: its ends as [lon, lat]) as features of { attributes: { street, garden }, geometry }.
export async function alkisParcels(path) {
  const [[x0, y0], [x1, y1]] = path;
  const box = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
  const asked = STATES.filter((s) => box[2] >= s.box[0] && box[0] <= s.box[2] && box[3] >= s.box[1] && box[1] <= s.box[3]);
  const answers = await Promise.all(asked.map((s) => askText(`${s.url}?${new URLSearchParams({
    service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: "ave:Nutzung", count: "200",
    bbox: `${box[1]},${box[0]},${box[3]},${box[2]},urn:ogc:def:crs:EPSG::4326`, srsName: "urn:ogc:def:crs:EPSG::4326",
  })}`, 8000, `ALKIS ${s.id}`).catch((err) => { console.warn(err.message); return ""; })));
  return { features: answers.flatMap((gml) => gmlMembers(gml).map((m) => {
    const use = plain(gmlValue(m, "nutzart"));
    return { attributes: { street: STREET.has(use), garden: GARDEN.has(use) }, geometry: { rings: gmlRings(m, false) } };
  })) };
}
