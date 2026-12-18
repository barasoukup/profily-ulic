# Italy: open surface-map sources (street surfaces, kerbs), survey of 18 Dec 2026

Scale of this survey: roughly 30 tool calls. Only GetCapabilities or tiny GetFeature requests (bbox ~300 m, count 50), with UA "profily-ulic" and Origin https://streetspace.eu, 1 s pauses. No Overpass, no Nominatim, nothing written to the repository.

| region / city | service URL | layer + class field + classes | geometries returned? | CORS | licence | scale / year | verdict |
|---|---|---|---|---|---|---|---|
| Sardegna (DBGT 10K, 2022 release) | https://webgis2.regione.sardegna.it/geoserver/dbu/ows (WFS 2.0) | dbu:dbgt_10k_22_v05_01_area_circolazione_veicolare (AC_VEI; field classid = AC_VEI_SR_*, attributes sede, livello, fondo, zona: "tronco carreggiata", "area a traffico strutturato - incrocio", "parcheggio"); also area_circolazione_pedonale (AC_PED), area_circolazione_ciclabile (AC_CIC), area_stradale. No 1:2000 road classes found (linee_separazione_dbgt2k and qu_dbgt2k_cu are outlines only) | yes, verified: 22 MultiPolygon features for a central Cagliari bbox | verified: Access-Control-Allow-Origin: * | unverified (Regione Sardegna geoportal, not checked) | 1:10000, 2022 release (verified from layer names) | maybe (best data model in this survey, but 1:10000 is coarse for kerbs; zona separates carriageway from intersection and parking) |
| Bolzano (Provincia, p_bz-Inspire) | https://geoservices8.civis.bz.it/geoserver/p_bz-Inspire/ows (WFS 2.0) | TN.RoadTransportNetwork.RoadArea and VehicleTrafficArea (INSPIRE) | no: verified numberMatched = 0 for both layers in the central-Bolzano bbox and with no bbox | verified: Access-Control-Allow-Origin echoes the origin | unverified | unverified | no (layers exist but are empty on this server) |
| Lazio (geoportale.regione.lazio.it, GeoNode) | https://geoportale.regione.lazio.it/geoserver/ows | 254 layers, none named for road surfaces, sidewalks or kerbs | not tested (no matching layer) | verified: Access-Control-Allow-Origin: * | regional pages say CC BY 4.0 (unverified for any dataset) | unknown | no |
| Liguria (geoservizi.regione.liguria.it) | https://geoservizi.regione.liguria.it/geoserver/ows | about 6,580 layers, mostly coded names (M1732, M2039, ...), none matching road surface or sidewalk | not tested | verified: Access-Control-Allow-Origin: * | unverified | regional CTR 1:5000 mentioned in search | no (layer codes not inspected) |
| Veneto (idt2-geoserver.regione.veneto.it) | https://idt2-geoserver.regione.veneto.it/geoserver/ows | not checked: the first GetCapabilities timed out, the retry returned HTTP 200, but the next fetch was refused by the permission classifier and not retried. Known layer: rv:comuni_ztl (ZTL zones only) | unverified | unverified | IODL 2.0 for geoportal base data (search result) | unknown | unverified (open item) |
| Firenze (Comune; opendata.comune.fi.it) | not found; portal answers HTTP 200, the CKAN API path returns 404 | INSPIRE record (c_d612 series): "area destinata alla circolazione dei pedoni" incl. marciapiedi, portici, sottopassi; another record for road areas (strade, weekly update). Pedestrianisation dataset under CC BY 4.0 (search result) | no: no endpoint found | unverified | CC BY 4.0 for pedestrianisation dataset (search, unverified) | unknown | maybe (sidewalk class exists, but no service found) |
| Roma Capitale (dati.comune.roma.it) | CKAN API redirects to a SSO login page (302) | GeoRoma; search mentions WFS/WFS-T, unverified. New municipal technical cartography in progress (MediaGeo) | no | not testable | unknown | unknown | no (for now: login wall, endpoint unconfirmed) |
| Torino (Comune; aperto.comune.torino.it) | not found | Carta tecnica 1:1000 published as sheet index plus PDF/CSV; derived layers at 1:10000. No road/sidewalk WFS found | no | unverified | unverified | 1:1000 (sheet PDFs) | maybe (only if vector 1:1000 is published; not seen) |
| Trento (Provincia, CTP) | not found | CTP 1:10000, 215 sheets, vector themes as ZIP download (search). Comune di Trento GIS (gis.comune.trento.it) unchecked | no | unverified | unverified | 1:10000 | no |
| Friuli Venezia Giulia | https://serviziogc.regione.fvg.it/geoserver/RETI_TRASP/wfs (from INSPIRE record) | GRAFO_STRADALE_FVG (road graph, not surfaces). CTRN 1:5000, 1:2000 mentioned, no road-area layer found | unverified (only the record gives the URL) | unverified | IODL 2.0 by default (search) | CTRN 1:2000 (unverified) | maybe (check whether the CTRN 1:2000 vector has road areas) |
| Trieste (Comune) | not found | nothing confirmed; an INSPIRE "aree stradali" record exists (c_d612:a44ea551-...), URL not read | no | unverified | unknown | unknown | no (for now) |
| Puglia | not found | PUGLIA.CON 2014 guide lists CTR, orthophotos, PPTR services, no DBT road layers | no | unverified | IODL 2.0 for some datasets (search) | unknown | no |
| Sicilia | not found | DBTR specification (AR_STR, EL_STR, GZ_STR) and a 2023 tender for the CTR 1:10000 update; no WFS found | no | unverified | unknown | 1:10000 (tender) | no |
| Marche | WFS found for other themes (aree di salvaguardia, wmscartografia.regione.marche.it). The DBGT catalogue lists AC_VEI 010101, AC_PED 010102, AC_CIC 010103 | DBGT classes exist in catalogue; GrafoViabilita 2019 specification | unverified (no GetCapabilities checked) | unverified | unverified | DBGT 2019 (spec) | maybe (classes exist in the catalogue; a WFS was not confirmed) |
| Umbria | not found | DBGT from 2013 aerial survey; no WFS or road layer found | no | unverified | MOOD document CC BY-SA (not the dataset) | 2013 flight | no |
| Campania / Napoli | not found | nothing found | no | unverified | unknown | unknown | no |
| Genova (Comune) | GeoServer mentioned (2021 presentation), endpoint not found | new municipal DBT (2021) | no | unverified | unknown | unknown | maybe (DBT exists; endpoint unknown) |
| Valle d'Aosta | not found | CTR 1:10000 (1999), 1:5000 partial (valley floor and urban areas); no sidewalk or road-surface layer found. Contact u-cartografia@regione.vda.it | no | unverified | unknown | 1:5000 partial | no |
| Venezia / Verona | not found | nothing municipal found | no | unverified | unknown | unknown | no |
| Padova (Comune) | not found | Region agreed with Comune di Padova to update the CTR as a DBT (search, unverified) | no | unverified | unknown | unknown | maybe (only as a lead) |

## Most promising

1. Sardegna DBGT 10K, WFS on webgis2.regione.sardegna.it/geoserver/dbu: verified polygons of AC_VEI with CORS wildcard, but 1:10000 scale and licence not checked. Use it only if 1:2000 data is not available elsewhere.
2. Friuli Venezia Giulia CTRN 1:2000: check whether its vector set includes road areas. The RETI_TRASP WFS only has the road graph.
3. Marche DBGT: AC_VEI, AC_PED and AC_CIC are catalogued. Find the WFS (GetCapabilities on the Marche geoserver) before judging.
4. Firenze: the INSPIRE records describe sidewalks and road areas. Find the WFS behind opendata.comune.fi.it.
5. Veneto: not verified; the GetCapabilities fetch was refused, so the layer list is still open.
6. Genova: a municipal DBT exists; its endpoint was not found.

Rejected for now: Bolzano (empty layers), Lazio, Liguria, Roma (login wall), Trento, Puglia, Sicilia, Umbria, Campania, Valle d'Aosta, Venezia, Verona, Trieste.
