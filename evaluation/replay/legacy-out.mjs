// A cut's output of a run made before the English ids (29. 11. 2026, app/public/legacy-ids.js) with the names of now, so
// compare.mjs sets an old run (Czech types, the field stav, city cesko, art praha/, /api/podlaznost) against a new one.
// An output of now comes out the same.
import { newId, profileNow, cutNow, savedNow } from "../../app/public/legacy-ids.js";

// The art folders renamed with their cities (app/public/praha → prague, cesko → czechia, slovensko → slovakia).
const DIRS = { praha: "prague", cesko: "czechia", slovensko: "slovakia" };
const dir = (p) => (typeof p === "string" ? p.replace(/^(\.\.\/)?(praha|cesko|slovensko)\//, (m, up, d) => `${up || ""}${DIRS[d]}/`) : p);
// The local server's API paths in the keys of the requests the recording did not have.
const API = { parkovani: "parking", podlaznost: "floors", linie: "lines", body: "points" };
const apiNow = (k) => (typeof k === "string" ? k.replace(/SELF\/api\/(parkovani|podlaznost|linie|body)\?/, (m, a) => `SELF/api/${API[a]}?`) : k);

export function outNow(out) {
  if (!out || typeof out !== "object") return out;
  savedNow(out); // stav, navrh, navrhEdited of the fields and their profiles, the cut's city
  if (out.restored) savedNow(out.restored);
  profileNow(out.existing);
  cutNow(out.cut);
  if (Array.isArray(out.misses)) out.misses = out.misses.map(apiNow);
  const c = out.city;
  if (c && typeof c === "object") {
    for (const k of ["id", "like"]) if (k in c) c[k] = newId("city", c[k]);
    if ("art" in c) c.art = DIRS[c.art] || c.art;
    if ("emptyImg" in c) c.emptyImg = dir(c.emptyImg);
    if (c.artMap) for (const k of Object.keys(c.artMap)) c.artMap[k] = dir(c.artMap[k]);
  }
  return out;
}
