// Denmark (Bára 23. 11. 2026): the spring orthophoto of GeoDanmark ("Ortofoto forår", 10–12.5 cm, a new national mosaic each
// spring), CC BY 4.0 with credit to DMI, Kort og Grunddata (evaluation/denmark/SOURCES.md 1). Since 1. 12. 2026 from Datafordeler's
// WMS in Web Mercator (GeoDanmarkOrto/orto_foraar, CORS for any origin): Dataforsyningen's quick orthophoto (orto_foraar_webm_DAF)
// was taken down on 26. 11. 2026 until the 2027 production, the final one is on Datafordeler (its WMTS only in EPSG:25832, so the
// WMS). Only with the app's own Datafordeler API key (`key`, keys.js dkOrthoKey: config.js on the site from the repository variable
// DK_DATAFORDELER_KEY, locally config.local.js), sent as `apikey`; without it laneImage throws an error marked noKey (the estimate
// from OSM, said so), as it does when the service turns the key away (401/403), and the map has no layer.
import { dkOrthoKey } from "../../keys.js";

export const DK_WMS = "https://wms.datafordeler.dk/GeoDanmarkOrto/orto_foraar/1.0.0/WMS";
export const sources = [
  { id: "dk", res: 0.1, blank: true, key: dkOrthoKey, credit: "common.orthophotoIndeholderDataFra",
    service: { type: "wms", keys: "upper", base: DK_WMS, layers: "orto_foraar", params: () => ({ apikey: dkOrthoKey() }) },
    map: { kind: "bbox", state: "denmark", limit: "inside", jpegInside: true } },
];
