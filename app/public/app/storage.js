// The last cut kept in the browser (localStorage), and the switches it was made under.
import { flagPairs } from "../flags.js";
import { LEGACY, savedNow, paramsNow } from "../legacy-ids.js";
import { LANES_ORTHO } from "./options.js";
import { state } from "./state.js";

export const STORE = "streetdesign-pilot" + (LANES_ORTHO ? "" : "-no-ortho"); // the last cut (Prague's key from the time of one page per city); ?ortho=0 its own
export function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ cut: state.cut, existing: state.existing, proposal: state.proposal, proposalEdited: state.proposalEdited, opts: optsKey() }));
  } catch {}
}
// The link's switches but the language (?ai=1, ?passport=0…): a cut saved under others is derived again, not restored.
export function optsKey() {
  return flagPairs().sort().map(([k, v]) => `${k}=${v}`).join("&");
}
// The switches kept with a cut of before 29. 11. 2026 under the names of now (?pasport=0 is ?passport=0), in optsKey's order.
const pairOf = (p) => { const i = p.indexOf("="); return i < 0 ? [p, ""] : [p.slice(0, i), p.slice(i + 1)]; };
const optsNow = (text) => paramsNow(text.split("&").filter(Boolean).map(pairOf)).sort().map(([k, v]) => `${k}=${v}`).join("&");

// A value of the browser's storage (localStorage, sessionStorage) under its key, or under its key of before 29. 11. 2026
// (legacy-ids.js storage), which is moved to the new key then. Throws as the storage throws (a private window).
export function storedItem(store, key) {
  const now = store.getItem(key);
  if (now !== null) return now;
  const old = Object.keys(LEGACY.storage).find((k) => LEGACY.storage[k] === key);
  const was = old ? store.getItem(old) : null;
  if (was !== null) { store.setItem(key, was); store.removeItem(old); }
  return was;
}
// A cut kept in the browser (the text of STORE, or of the tab over a change of language) with the names of now.
export function savedCut(text) {
  const data = savedNow(JSON.parse(text || "null"));
  if (data && typeof data.opts === "string") data.opts = optsNow(data.opts);
  return data;
}
