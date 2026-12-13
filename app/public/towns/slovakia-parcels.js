// Slovakia's cadastral parcels (ÚGKK, INSPIRE WFS, open, CORS) for the end of a street at the edge of its land
// (derive/parcel-edge.js, ?off=parcelend; Bára 13. 12. 2026). The INSPIRE parcels carry no use: the street's are those
// under its own surfaces (parcel-edge.js).
import { askJson, ringsOf } from "./shared.js";

const WFS = "https://inspirews.skgeodesy.sk/geoserver/cp/ows";

/**
 * Parcels around the cut, as { features: [{ attributes: { street: null }, geometry: { rings } }] } in lon/lat.
 * @param {number[][]} path the cut's ends [lon, lat]
 */
export async function skParcels(path) {
  const lons = path.map((p) => p[0]), lats = path.map((p) => p[1]);
  const bbox = [Math.min(...lats), Math.min(...lons), Math.max(...lats), Math.max(...lons)].join(",") + ",urn:ogc:def:crs:EPSG::4326";
  const q = new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: "cp:CP.CadastralParcel", count: "200", bbox, outputFormat: "application/json", srsName: "EPSG:4326" });
  const json = await askJson(`${WFS}?${q}`, 8000);
  return { credit: "ugkk", features: (json?.features || []).map((f) => ({ attributes: { street: null }, geometry: { rings: ringsOf(f.geometry) || [] } })) };
}
