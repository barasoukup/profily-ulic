// New Zealand (Bára 1. 12. 2026): LINZ Basemaps' aerial imagery (the national mosaic of the councils' urban photos, 7.5–12.5 cm in the
// cities; CC BY 4.0, "Sourced from LINZ" with the imagery's own holders), Web Mercator tiles (WebMercatorQuad) with CORS for any
// origin, no watermark (evaluation/new-zealand/SOURCES.md 1a). Only with the app's own Basemaps key (`key`, keys.js nzLinzKey: config.js
// on the site from the repository variable NZ_LINZ_KEY, locally config.local.js), sent as `api`; without it laneImage throws an error
// marked noKey (the estimate from OSM, said so) and the map has no layer. A key LINZ turns away answers 400 ("API Key Invalid"), which
// counts as a refused key too (`keyRefused`). Read at level 20 (about 11 cm a pixel at Wellington's latitude); the map's layer to 21.
// The layer and the source come with a cut there (late.js), over the state's rings (states-oceania.json).
import { nzLinzKey } from "../../keys.js";

export const LINZ_AERIAL = "https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad";
const tile = (z, x, y) => `${LINZ_AERIAL}/${z}/${x}/${y}.webp?api=${encodeURIComponent(nzLinzKey())}`;
export const sources = [
  { id: "nz", res: 0.1, key: nzLinzKey, keyRefused: [400, 401, 403], credit: "credits.orthophotoLinzBasemaps",
    service: { type: "xyz", base: LINZ_AERIAL, z: 20, px: 256, tileUrl: tile },
    map: { kind: "tiles", late: true, state: "new_zealand", limit: "kept", maxNativeZoom: 21 } },
];
