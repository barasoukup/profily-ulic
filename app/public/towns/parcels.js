// Cadastral parcels without a use, for the end of a street at the edge of its land (derive/parcel-edge.js,
// ?off=parcelend; Bára 13. 12. 2026): the street's parcels are those under its own surfaces. Where the public road has
// no parcel (France, Spain), the first parcel beyond the sidewalk is a house's or a yard's. Checked by hand 13. 12. 2026
// (evaluation/parcels/sources-other.md): open, CORS, WGS84.
import { askJson, askText, gmlMembers, gmlRings, ringsOf } from "./shared.js";

const TIMEOUT = 8000;
const boxOf = (path) => {
  const lons = path.map((p) => p[0]), lats = path.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
};
const unknown = (rings) => ({ attributes: { street: null }, geometry: { rings } });

/** France: IGN's API carto, the cadastre's parcels (Etalab 2.0), GeoJSON. @param {number[][]} path the cut's ends [lon, lat] */
export async function frParcels(path) {
  const [x0, y0, x1, y1] = boxOf(path);
  const geom = JSON.stringify({ type: "Polygon", coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const json = await askJson(`https://apicarto.ign.fr/api/cadastre/parcelle?geom=${encodeURIComponent(geom)}&_limit=500`, TIMEOUT);
  return { credit: "ign", features: (json?.features || []).map((f) => unknown(ringsOf(f.geometry) || [])) };
}

/** Spain: the Catastro's INSPIRE parcels (GML, lat lon); Navarre and the Basque Country keep their own. */
export async function esParcels(path) {
  const [x0, y0, x1, y1] = boxOf(path);
  const q = new URLSearchParams({ service: "wfs", version: "2.0.0", request: "GetFeature", typeNames: "cp:CadastralParcel", bbox: `${y0},${x0},${y1},${x1},urn:ogc:def:crs:EPSG::4326`, srsName: "urn:ogc:def:crs:EPSG::4326" });
  const gml = await askText(`https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx?${q}`, TIMEOUT);
  return { credit: "catastro", features: gmlMembers(gml).map((m) => unknown(gmlRings(m, false))) };
}

/** The Netherlands: the Kadaster's parcels on PDOK (GeoJSON in WGS84). */
export async function nlParcels(path) {
  const [x0, y0, x1, y1] = boxOf(path);
  const q = new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: "kadastralekaart:perceel", count: "200", bbox: `${y0},${x0},${y1},${x1},urn:ogc:def:crs:EPSG::4326`, srsName: "urn:ogc:def:crs:EPSG::4326", outputFormat: "application/json" });
  const json = await askJson(`https://service.pdok.nl/kadaster/kadastralekaart/wfs/v5_0?${q}`, TIMEOUT);
  return { credit: "kadaster", features: (json?.features || []).map((f) => unknown(ringsOf(f.geometry) || [])) };
}
