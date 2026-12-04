// Where the app gets its data. false: through the local server (node app/server.mjs), which
// caches the IPR answers. true: straight from the browser (static hosting, e.g. GitHub Pages);
// the deploy workflow rewrites this file with STATIC = true.
export const STATIC = false;

// Mapy.com API key (street panorama). Not kept in the repository: the deploy workflow fills it in
// from the repository secret MAPY_KEY; locally it comes from config.local.js (git-ignored,
// export const MAPY_KEY = "…"). Without a key the panorama button stays hidden.
export const MAPY_KEY = "";

// Address of the Worker that keeps the log of cuts (logging/README.md). Filled by the deploy workflow from
// the repository variable LOG_URL; empty: nothing is logged (a local run).
export const LOG_URL = "";


// Datafordeler API key (Denmark: the orthophoto GeoDanmarkOrto; keys.js). Filled by the deploy workflow from the repository
// variable DK_DATAFORDELER_KEY; locally from config.local.js. Empty: Denmark's profile is the estimate from OSM, said so.
export const DK_DATAFORDELER_KEY = "";

// LINZ Basemaps API key (New Zealand: the aerial imagery; keys.js). Filled by the deploy workflow from the repository variable
// NZ_LINZ_KEY; locally from config.local.js. Empty: New Zealand's profile is the estimate from OSM, said so.
export const NZ_LINZ_KEY = "";

// Mapillary client token (street photos where Mapy.com has no panoramas; app/mapillary.js). Filled by the deploy workflow
// from the repository variable MAPILLARY_TOKEN; locally from config.local.js. Empty: no street photo button there.
export const MAPILLARY_TOKEN = "";
