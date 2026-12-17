// What is sent to the log about a cut: its place, and the corrections and designs of the visitor (each once per change).
import { city } from "../city.js";
import { lang } from "../i18n.js";
import { log, shortProfile } from "../log.js";
import { state } from "./state.js";

export const cutLog = () => (state.cut ? { city: city.id, street: state.cut.name, wayId: state.cut.wayId, lat: state.cut.lat, lon: state.cut.lon } : {});
// A cut computed, with the language of the page (ISO 639-1; Bára 17. 12. 2026). Whether the kerb model read it (cut-core.js
// kerbModelOf) goes with its corrections and reports too, kept here and not on the cut: a saved profile does not change.
let shown = null;
export function logShownCut(logCut) {
  shown = logCut;
  log("cut", { ...logCut, lang });
}
export const kerbModelLog = () => (shown?.kerbModel && state.cut && shown.wayId === state.cut.wayId && shown.lat === +state.cut.lat.toFixed(7) && shown.lon === +state.cut.lon.toFixed(7) ? { kerbModel: shown.kerbModel } : {});
// How visitors corrected the data (the detection against the corrected Stav) and what they designed
// (Stav against Návrh), each sent once per change: on Hotovo, on leaving a mode, on a new cut and when
// the page is left. The log shows where the detection fails and what people want of their streets (Bára).
const sentEdits = {};
export function logEdits() {
  if (!state.cut || !state.existing) return;
  const send = (detail, before, after) => {
    const key = `${state.cut.wayId}|${state.cut.lat}|${detail}`, text = JSON.stringify(after);
    if (JSON.stringify(before) === text || sentEdits[key] === text) return;
    sentEdits[key] = text;
    log("edits", { detail, ...cutLog(), ...kerbModelLog(), bearing: +state.cut.bearing.toFixed(1), profile: { before, after } });
  };
  const stav = shortProfile(state.existing);
  if (state.existingEdited && state.computed) send("correction", shortProfile(state.computed), stav);
  if (state.proposalEdited) send("proposal", stav, shortProfile(state.proposal));
}
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") logEdits(); });
