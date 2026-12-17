// Australia (Bára 17. 12. 2026): Melbourne has no orthophoto the app may read (Vicmap's tiles are paid, the city's photo of 2020 is a
// file of 49 GB; evaluation/australia/SOURCES.md), so its map's "Orthophoto" is Mapbox Satellite, only to look at. Mapbox's product
// terms (10/2026, 1.5 and 1.6) forbid deriving data from it and using it for machine learning: hence `lanes: false` and no chain, so
// that neither the kerb model, the lanes nor the evaluation (sourcesAt, SOURCES, CHAINS) ever ask it, and AU.js keeps laneOrtho "none".
// The Static Tiles API of the style "satellite-v9" (the Raster Tiles API v4 answered 429 to a new account, 17. 12. 2026), tiles of 512 px
// (a quarter of the requests; free up to 200 000 a month), @2x for sharp screens, with the app's public token (keys.js mapboxToken: config.js on the site from the repository variable
// MAPBOX_TOKEN, locally config.local.js), limited to the site's addresses on Mapbox's account; without it the map has no layer. The
// credit with Mapbox's logo (credit-text.js credits.satelliteMapbox, as Mapbox's attribution guide asks of Leaflet).
// The layer comes with a cut there (late.js), over the state's rings (states-australia.json).
import { mapboxToken } from "../../keys.js";

export const MAPBOX_SATELLITE = "https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/512";
const tile = (z, x, y) => `${MAPBOX_SATELLITE}/${z}/${x}/${y}@2x?access_token=${encodeURIComponent(mapboxToken())}`;
export const sources = [
  { id: "au_mapbox", lanes: false, key: mapboxToken, credit: "credits.satelliteMapbox",
    service: { type: "xyz", base: MAPBOX_SATELLITE, z: 20, px: 512, tileUrl: tile },
    map: { kind: "tiles", late: true, state: "australia", limit: "kept", tileSize: 512, maxNativeZoom: 20 } },
];
