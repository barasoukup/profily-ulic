# Cadastral parcel services outside Czechia: test results

Tested 13 Dec 2026 with curl (Origin: https://streetspace.eu), samples of about 60 m, a handful of requests per service. Nothing bulk-downloaded.

## Summary

**Ready to use (polygons, CORS OK, open licence, no key):**
- **Netherlands** (PDOK Kadastrale Kaart WFS): polygons, CORS `*`. No land-use attribute, only area, section and parcel number.
- **Boston** (city ArcGIS Parcels26): polygons, CORS allowed for the origin. Has `poly_type` (FEE, the field exists; ROW value not seen in the sample).
- **New York City** (MapPLUTO, DCP ArcGIS FeatureServer): polygons with `LandUse` codes, CORS `*`. Best land-use attribute of the set.
- **Washington DC** (Tax Lots, DCGIS MapServer layer 39): polygons, CORS allowed for the origin. No land-use attribute on the lot layer.

**Partly usable:**
- **Spain** (Catastro INSPIRE WFS): polygons, CORS `*` on GetCapabilities. No land use in the WFS; use is only in the non-WFS consultation service. Verify GetFeature CORS in the browser.
- **France** (apicarto cadastre, parcel API): polygons as GeoJSON, CORS echoes the origin. No land-use attribute (only section, number, area). The BDParcellaire WFS responded but returned 0 features for the test bbox, not verified further.

**Not usable or not verified:**
- **New Zealand (LINZ)**: needs a free LINZ key (`NZ_LINZ_KEY`); without it 401. Not tested with the key.
- **Denmark**: needs a Datafordeler key (`DK_DATAFORDELER_KEY`); the probe path returned 404. No working endpoint verified.
- **Finland**: MML open parcel WFS answers 401, so a key is needed. Not verified.
- **Toronto**: the city ArcGIS folders do not expose a property-boundary layer that I could reach; the CKAN open-data host was unreachable from here. Not verified.
- **San Francisco**: the Socrata host redirects; no parcel dataset was tested.
- **Belgium (Flanders, Wallonia, Brussels)**, **Luxembourg**, **Estonia**, **Lithuania**, **Portugal**, **Italy**, **Malta**, **Cyprus**, **Monaco**: no working parcel polygon endpoint verified. Several hosts were unreachable from here (DNS or timeout), or returned errors (Italy WFS 500, Malta 403, Flanders and Wallonia paths returned error pages or no parcel layer). Luxembourg has an open WMS on `wmts.geoportail.lu` (200, CORS `*`), but I did not find its parcel layer.

**Street-land case:** NYC MapPLUTO and Boston Parcels store lots only. The street itself is normally outside any lot, so "outside = street, inside = private" fits there. This is general knowledge of those datasets, not verified on the sample. For NL, ES and FR the public road land was not checked.

## Table

| state/city | service URL (exact, as tested) | protocol | layer with geometry | use/kind attribute or "street unparcelled" | CORS header (from curl, Origin https://streetspace.eu) | licence | tested (features returned) | notes |
|---|---|---|---|---|---|---|---|---|
| NL | `https://service.pdok.nl/kadaster/kadastralekaart/wfs/v5_0?service=WFS&version=2.0.0&request=GetFeature&typeName=kadastralekaart:perceel&srsName=EPSG:28992&bbox=120900,486950,121000,487050,EPSG:28992&count=3` | WFS 2.0 (GML 3.2) | `kadastralekaart:perceel`, `geom` (EPSG:28992) | no use attribute. Has `kadastraleGrootteWaarde`, `soortGrootteWaarde`, `perceelnummer`, `sectie`. Street unparcelled: not checked | `Access-Control-Allow-Origin: *` on GetCapabilities; GetFeature on same host (not separately checked) | Kadaster open data via PDOK, I believe CC0; verify on PDOK page | 3 features (Amsterdam, RD bbox 120900,486950 to 121000,487050) | Coordinates are RD New, reproject in the browser (e.g. proj4). Use `version=2.0.0`; WFS 1.x requests gave an exception. The `count` parameter pages with `next`. |
| BE-Brussels | not verified | | | | | | 0 | |
| BE-Flanders | `https://geo.api.vlaanderen.be/Adp/wfs` tested: error page, not a parcel service | | | | | | 0 | Need the right Geopunt/GRB parcel endpoint. |
| BE-Wallonia | `https://geoservices.wallonie.be/arcgis/rest/services/...` root lists no parcel folder; GeoServer WFS capabilities has no parcel typename found | | | | | | 0 | Not verified. |
| LU | `https://wmts.geoportail.lu/opendata/service?service=WMS&request=GetCapabilities` (200, CORS `*`) | WMS | parcel layer not found | not verified | `*` | Geoportail Luxembourg open data | capabilities only | No parcel polygon endpoint verified. |
| FR | `https://apicarto.ign.fr/api/cadastre/parcelle?geom={"type":"LineString","coordinates":[[2.3480,48.8600],[2.3500,48.8606]]}` (URL-encoded) | REST GeoJSON (IGN API carto) | MultiPolygon, WGS84 | no use attribute. Properties: `idu`, `numero`, `section`, `feuille`, `contenance`, `nom_com`, `code_com`, `code_dep` | echoes Origin (`https://streetspace.eu`) | Etalab Open Licence 2.0 (cadastre); verify | returned Paris parcel features (`idu` 75104000AB0001) | No land use. Street land unparcelled: not checked. |
| FR (WFS) | `https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetFeature&typeName=BDPARCELLAIRE-VECTEUR_WLD_BDD_WGS84G:parcelle&bbox=48.8600,2.3480,48.8606,2.3500,EPSG:4326&srsName=EPSG:4326&outputFormat=application/json` | WFS 2.0 | `BDPARCELLAIRE-VECTEUR_WLD_BDD_WGS84G:parcelle` | not checked | `*` | Etalab Open Licence 2.0 | 0 features for test bbox | Same typename is advertised in GetCapabilities. Bbox not verified as the cause. |
| ES | `https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx?service=wfs&version=2.0.0&request=GetFeature&typeNames=cp:CadastralParcel&bbox=40.4170,-3.7060,40.4190,-3.7030,urn:ogc:def:crs:EPSG::4326&count=3` | INSPIRE WFS 2.0 (GML) | `cp:CadastralParcel`, `cp:geometry` | no use in WFS. Has `nationalCadastralReference`, `areaValue`, `label`. Use only in the non-WFS consultation service | `*` on GetCapabilities | Catastro reuse terms (free reuse with attribution, Ley 37/2007); verify | 3 features (Madrid bbox) | Call the GetFeature URL with CORS header check. Larger bboxes returned 86 features at the same site. |
| PT | `https://snigapi.dgterritorio.gov.pt/...` and `servicos.dgterritorio.gov.pt` | | | | | | host unreachable (000) | Not verified. |
| IT | `https://wms.cartografia.agenziaentrate.gov.it/inspire/wfs/geoserver/wfs?...` | WFS | | | | | 500 on GetCapabilities | Not verified. |
| MC | `geoportail.mc` | | | | | | unreachable | Not verified. |
| MT | `geoserver.lands.gov.mt`, `lands.gov.mt` | | | | | | 403 / unreachable | Not verified. |
| CY | `eservices.dls.moi.gov.cy`, `dls.moi.gov.cy` | | | | | | 404 / unreachable | Not verified. |
| DK | `services.datafordeler.dk/MATRIKLEN/...` | WFS/REST (Datafordeler MAT) | | | | Datafordeler key required (`DK_DATAFORDELER_KEY`) | 404 on probed path, no working parcel query | Needs a key; find the exact MAT service path with the key. |
| EE | `https://inspire.maaamet.ee/` and `https://kataster.ee/` (200 HTML) | | | | | | no WFS URL verified | Not verified. |
| FI | `https://avoin-paikkatieto.maanmittauslaitos.fi/kiinteisto-avoin/simple/wfs/v1?service=WFS&request=GetCapabilities` | WFS | | | | MML open data, key needed (401 without key) | 401 | Needs key. |
| LT | `https://get.geoportal.lt/` and `geoportal.lt` | | | | | | unreachable / 302 | Not verified. |
| NZ (LINZ) | `https://data.linz.govt.nz/services;key=<KEY>/wfs?service=WFS&request=GetCapabilities` | WFS | parcels layer (LINZ, not verified by id) | not checked | `*` (on 401 response) | CC BY 4.0 (LINZ), free key `NZ_LINZ_KEY` | 401 without key; not tested with key | Key from project config (`NZ_LINZ_KEY`). Not verified further. |
| USA: Washington DC | `https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Property_and_Land_WebMercator/MapServer/39/query?geometry=-77.0335,38.8960,-77.0300,38.8990&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&resultRecordCount=5&f=json` | ArcGIS REST | layer 39 "Tax Lots" (polygons, WGS84 out) | street unparcelled: not checked. Lot attributes: `SSL`, `LOT`, `SQUARE`, `STATEDAREA`, `CALCULATEDAREA`. No use attribute on this layer. `District Land` (layer 61) not tested | `https://streetspace.eu` echoed | DC open data (public), verify terms | 5 features | Land use would need a separate DC zoning/land use layer (not tested). |
| USA: New York City | `https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/MAPPLUTO/FeatureServer/0/query?where=1%3D1&geometry=-73.9800,40.7500,-73.9790,40.7510&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&resultRecordCount=3&f=json` | ArcGIS REST FeatureServer (DCP MapPLUTO) | MAPPLUTO polygons (WGS84) | `LandUse` (01 to 11, PLUTO codes), `OwnerName`, `BBL`, `ZoneDist1`. Street: lots only, so streets fall outside lots (not verified on sample) | `*` | NYC Open Data terms (free use, attribution); verify | features returned, `LandUse` = `05` (commercial) | Socrata `64uk-42ks` (PLUTO table, no geometry) also works with `Access-Control-Allow-Origin: *`. |
| USA: Boston | `https://gisportal.boston.gov/arcgis/rest/services/Parcels/Parcels26/MapServer/0/query?geometry=-71.0690,42.3400,-71.0660,42.3420&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&returnGeometry=true&resultRecordCount=5&f=json` (with the same geometry envelope) | ArcGIS REST MapServer (Parcels26) | parcels polygons | `poly_type` (FEE seen; ROW not seen in sample), `map_par_id`, `loc_id`, `source`, `town_id`. Use code not in this layer | `https://streetspace.eu` echoed | City of Boston open data (CKAN `odc-pddl`/PDDL), verify for this layer | 3+ features (FEE) | Layer name changes by year (Parcels26 = current at test). Boston ROW query in a central bbox returned 0. |
| USA: San Francisco | `https://data.sfgov.org/resource/acdm-wktn.json` (301 redirect) | Socrata | not tested | not tested | redirect to data.sfgov.org | | not tested | Needs check of the parcel dataset id. |
| Canada: Toronto | `https://gis.toronto.ca/arcgis/rest/services/primary/cot_geospatial/MapServer/?f=json` (200) | ArcGIS REST | no property layer found in folder listing | not verified | `https://streetspace.eu` on service root | City open data (CKAN unreachable from here) | 0 | Not verified; find the property-boundaries layer via open data. |

## Notes on the test

- All CORS values are from `curl -s -D - -o /dev/null -H "Origin: https://streetspace.eu" <url>`. For services that reply `Access-Control-Allow-Origin: *`, the header was on the probed URL. Where the header echoes the origin, the server reflects it; that is fine for the browser.
- Coordinate order: WFS 2.0 with EPSG:4326 uses lat,lon. NL is in RD New (EPSG:28992) and needs reprojection in the browser.
- Keys: NZ (LINZ), DK (Datafordeler), FI (MML) need keys. The keys stay in `app/public/config.local.js` and the repository secrets; none were written here.
- Not done: no Overpass or OSM calls; no Socrata/CKAN bulk download.
