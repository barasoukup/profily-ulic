// Germany's land use of the cadastre (ALKIS, "Tatsächliche Nutzung") for the end of the street at the edge of its land
// (derive/parcel-edge.js; Bára 13. 12. 2026: as Czechia's RÚIAN parcels). The states that serve it openly in the common
// simplified schema (AdV "ALKIS vereinfacht", feature type Nutzung with nutzart), with CORS and in WGS84 on request
// (evaluation/parcels/sources-central.md, checked by hand 13. 12. 2026): Hamburg, Lower Saxony, North Rhine-Westphalia.
// Their boxes overlap along the borders: every state whose box holds the cut is asked, each answers only its own land.
// Berlin and Brandenburg serve their parcels without a use (Berlin's own WFS; Brandenburg's full AAA schema answers one
// class a request): there the street's parcels are those under its own surfaces (parcel-edge.js). Mecklenburg-Vorpommern
// answered nothing, Bavaria for a fee, others nothing found.
import { askText, gmlMembers, gmlValue, gmlRings } from "./shared.js";
import { landsAt, landAt } from "../ortho/regions.js";

const CITY_STATES = new Set(["BE", "HH", "HB"]);
const STATES = [
  { id: "HH", box: [9.7, 53.39, 10.33, 53.75], url: "https://geodienste.hamburg.de/WFS_HH_ALKIS_vereinfacht" },
  { id: "NI", box: [6.6, 51.29, 11.6, 53.9], url: "https://opendata.lgln.niedersachsen.de/doorman/noauth/alkis_wfs_einfach" },
  { id: "NW", box: [5.86, 50.32, 9.47, 52.54], url: "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht" },
  { id: "BE", box: [13.08, 52.33, 13.77, 52.68], url: "https://gdi.berlin.de/services/wfs/alkis_flurstuecke", type: "alkis_flurstuecke:flurstuecke", srs: "EPSG:4326", lonLat: true },
  { id: "BB", box: [11.26, 51.36, 14.77, 53.56], url: "https://isk.geobasis-bb.de/ows/alkis_sf_wfs", type: "adv:AX_Flurstueck" },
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
  // Only the Länder the cut lies in or within about 2 km of (laender.json): the boxes overlap, so Hamburg, Berlin and the
  // north of NRW asked two states a click, Bremen a neighbour with nothing for it (the review of 14. 12. 2026).
  // A city state the cut's middle lies in is asked alone (Brandenburg's ring in laender.json has no hole for Berlin).
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const lands = await landsAt(mx, my).catch(() => null), own = lands && (await landAt(mx, my).catch(() => null));
  const near = own && CITY_STATES.has(own) ? [own] : lands;
  const asked = STATES.filter((s) => box[2] >= s.box[0] && box[0] <= s.box[2] && box[3] >= s.box[1] && box[1] <= s.box[3] && (!near || near.includes(s.id)));
  if (!asked.length) return { credit: undefined, features: [] };
  const answers = await Promise.all(asked.map((s) => askText(`${s.url}?${new URLSearchParams({
    service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: s.type || "ave:Nutzung", count: "200",
    bbox: `${box[1]},${box[0]},${box[3]},${box[2]},urn:ogc:def:crs:EPSG::4326`, srsName: s.srs || "urn:ogc:def:crs:EPSG::4326",
  })}`, 8000, `ALKIS ${s.id}`).catch((err) => { console.warn(err.message); return null; })));
  const credit = asked.find((s, i) => answers[i] && gmlMembers(answers[i]).length)?.id.toLowerCase();
  // failed: a Land did not answer; the parcels of the others still serve this cut, but the session does not keep them
  // (cut-core.js parcelsOf; Fable's review of 14. 12. 2026: one timeout left the cut without parcels until a reload).
  return { credit, failed: answers.includes(null) || undefined, features: answers.flatMap((gml, i) => gmlMembers(gml || "").map((m) => {
    const use = asked[i].type ? null : plain(gmlValue(m, "nutzart"));
    const attributes = use === null ? { street: null } : { street: STREET.has(use), garden: GARDEN.has(use) };
    return { attributes, geometry: { rings: gmlRings(m, !!asked[i].lonLat) } };
  })) };
}
