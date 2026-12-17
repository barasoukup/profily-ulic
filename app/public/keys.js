// Keys of services that need one in the browser, the app's own and public in the page by design: Denmark's Datafordeler API
// key (1. 12. 2026; the orthophoto GeoDanmarkOrto: Dataforsyningen's quick orthophoto left on 26. 11. 2026, the final one is
// on Datafordeler; IT system "Profily ulic", key valid to 1. 12. 2028; the Dataforsyningen token of 23. 11. 2026 went with
// GSearch, closed on 26. 11.). On the site config.js has it (the deploy fills it from the repository variable
// DK_DATAFORDELER_KEY); locally config.local.js (git-ignored, export const DK_DATAFORDELER_KEY = "…"); in Node (the evaluation)
// the environment variable of the same name, else config.local.js. Never logged; empty: the service is not asked
// (lanes-ortho.js: the estimate from OSM, said so). New Zealand's LINZ Basemaps key (1. 12. 2026, the aerial imagery; repository
// variable NZ_LINZ_KEY, locally config.local.js NZ_LINZ_KEY), the same way.
import { DK_DATAFORDELER_KEY, NZ_LINZ_KEY, MAPBOX_TOKEN } from "./config.js";

const local = typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
const node = typeof location === "undefined";
const localConfig = local || node ? import("./config.local.js").catch(() => ({})) : Promise.resolve({});
const read = async (name, site) => site || (node && globalThis.process?.env?.[name]) || (local || node ? (await localConfig)[name] || "" : "");
let dkOrtho = await read("DK_DATAFORDELER_KEY", DK_DATAFORDELER_KEY);
export const dkOrthoKey = () => dkOrtho;
// Tests set it (and empty it) themselves.
export const setDkOrthoKey = (v) => { dkOrtho = v || ""; };
let nzLinz = await read("NZ_LINZ_KEY", NZ_LINZ_KEY);
export const nzLinzKey = () => nzLinz;
export const setNzLinzKey = (v) => { nzLinz = v || ""; };
// Mapbox's public token (17. 12. 2026, the satellite background where there is no orthophoto: ortho/sources/au.js; repository variable
// MAPBOX_TOKEN, locally config.local.js MAPBOX_TOKEN), the same way. Limited to the site's addresses on Mapbox's account.
let mapbox = await read("MAPBOX_TOKEN", MAPBOX_TOKEN);
export const mapboxToken = () => mapbox;
export const setMapboxToken = (v) => { mapbox = v || ""; };
