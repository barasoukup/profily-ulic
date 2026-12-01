// Keys of services that need one in the browser, the app's own and public in the page by design. Denmark (Bára 23. 11. 2026):
// the Dataforsyningen token (address search GSearch) and, since 1. 12. 2026, the Datafordeler API key (the orthophoto
// GeoDanmarkOrto: Dataforsyningen's quick orthophoto left on 26. 11. 2026, the final one is on Datafordeler; IT system
// "Profily ulic", key valid to 1. 12. 2028). On the site config.js has them (the deploy fills them from the repository
// variables DK_TOKEN and DK_DATAFORDELER_KEY); locally config.local.js (git-ignored, export const DK_TOKEN = "…"); in Node
// (the evaluation) the environment variable of the same name, else config.local.js. Never logged; empty: the service is
// not asked (lanes-ortho.js, search/gsearch.js: the estimate from OSM and Photon, said so).
import { DK_TOKEN, DK_DATAFORDELER_KEY } from "./config.js";

const local = typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
const node = typeof location === "undefined";
const localConfig = local || node ? import("./config.local.js").catch(() => ({})) : Promise.resolve({});
const read = async (name, site) => site || (node && globalThis.process?.env?.[name]) || (local || node ? (await localConfig)[name] || "" : "");
let dk = await read("DK_TOKEN", DK_TOKEN);
let dkOrtho = await read("DK_DATAFORDELER_KEY", DK_DATAFORDELER_KEY);
export const dkToken = () => dk;
export const dkOrthoKey = () => dkOrtho;
// Tests set them (and empty them) themselves.
export const setDkToken = (v) => { dk = v || ""; };
export const setDkOrthoKey = (v) => { dkOrtho = v || ""; };
