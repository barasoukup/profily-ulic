// American lots for the end of a street at the edge of its land (derive/parcel-edge.js, ?off=parcelend; Bára 13. 12.
// 2026). The street's right of way has no lot: the first lot beyond the sidewalk is a house's or a yard's. New York's
// MapPLUTO says the use (01–03 homes: a front yard is a garden), Washington's tax lots do not (the street's are those
// under its own surfaces). Checked by hand 13. 12. 2026 (evaluation/parcels/sources-other.md): open, CORS, WGS84.
import { askJson } from "./shared.js";

const CITIES = [
  { box: [-74.26, 40.49, -73.69, 40.92], url: "https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/MAPPLUTO/FeatureServer/0/query", fields: "LandUse" },
  { box: [-77.12, 38.79, -76.9, 39.0], url: "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Property_and_Land_WebMercator/MapServer/39/query", fields: "SSL" },
];
const HOMES = new Set(["01", "02", "03"]);

/** @param {number[][]} path the cut's ends [lon, lat] */
export async function usaParcels(path) {
  const lons = path.map((p) => p[0]), lats = path.map((p) => p[1]);
  const box = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
  const city = CITIES.find((c) => box[0] >= c.box[0] && box[2] <= c.box[2] && box[1] >= c.box[1] && box[3] <= c.box[3]);
  if (!city) return { features: [] };
  const q = new URLSearchParams({ where: "1=1", geometry: box.join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: city.fields, returnGeometry: "true", resultRecordCount: "300", f: "json" });
  const json = await askJson(`${city.url}?${q}`, 8000);
  return { credit: city.fields === "LandUse" ? "nyc" : "dc", features: (json?.features || []).map((f) => {
    const use = f.attributes?.LandUse;
    return { attributes: use === undefined ? { street: null } : { street: false, garden: HOMES.has(use) }, geometry: { rings: f.geometry?.rings || [] } };
  }) };
}
