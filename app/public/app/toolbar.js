// The buttons by the profile: the modes (Stav, Návrh, Porovnat), the row of traffic signs, correcting the data.
import { setSignsShown, getSignsShown, totalWidth } from "../profile.js";
import { log } from "../log.js";
import { cutLog, logEdits } from "./logging.js";
import { state, $, render } from "./state.js";
import { storedItem } from "./storage.js";
import { newId } from "../legacy-ids.js";
import { chooseUnits, feetOn } from "../draw/svg.js";

document.querySelectorAll(".seg-toggle button").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.mode !== state.mode && b.dataset.mode !== "existing") log(b.dataset.mode, cutLog());
  if (b.dataset.mode !== state.mode) logEdits();
  state.mode = b.dataset.mode;
  state.selected = null;
  state.fixing = false;
  // Until the proposal is edited, it follows the current (possibly corrected) existing state.
  if (state.existing && !state.proposalEdited) state.proposal = structuredClone(state.existing);
  render();
}));
// The row of traffic signs: shown or not, remembered per browser (Bára 27. 11. 2026).
const SIGNS_KEY = "profily-signs";
try { if (newId("yesNo", storedItem(localStorage, SIGNS_KEY)) === "no") setSignsShown(false); } catch {}
const showSignsSwitch = () => $("#btn-signs").setAttribute("aria-checked", String(getSignsShown()));
showSignsSwitch();
$("#btn-signs").addEventListener("click", () => {
  setSignsShown(!getSignsShown());
  try { localStorage.setItem(SIGNS_KEY, getSignsShown() ? "yes" : "no"); } catch {}
  showSignsSwitch();
  render();
});
// Widths in metres or feet (Bára 2. 12. 2026): feet by default in the United States, the choice remembered per browser.
const UNITS_KEY = "profily-units";
try { const u = localStorage.getItem(UNITS_KEY); if (u === "m" || u === "ft") chooseUnits(u); } catch {}
const showFeetSwitch = () => $("#btn-feet").setAttribute("aria-checked", String(feetOn()));
showFeetSwitch();
$("#btn-feet").closest("details")?.addEventListener("toggle", showFeetSwitch); // the state of the cut decides the default
$("#btn-feet").addEventListener("click", () => {
  const u = feetOn() ? "m" : "ft";
  chooseUnits(u);
  try { localStorage.setItem(UNITS_KEY, u); } catch {}
  showFeetSwitch();
  render();
});
// Illustrations: always each city's own (Bára 27. 11. 2026: the switch to Streetmix's is gone; profile.js setArt stays for the replay).

$("#btn-fix").onclick = () => {
  state.fixing = !state.fixing;
  state.selected = null;
  if (!state.fixing) logEdits();
  // Corrections keep the street's width: the width measured before them is the target (renderWidthCheck).
  if (state.fixing) { state.fixBase ??= totalWidth(state.existing); log("correction", cutLog()); }
  render();
};
