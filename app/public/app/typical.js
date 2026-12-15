// The typical cut of the street on the page (Bára 15. 12. 2026: always computed, said where the cut shown is not like the
// street elsewhere, shown when asked): typical-core.js after each new cut, in the background; a newer cut stops it.
import { t as tr } from "../i18n.js";
import { $, fmtM } from "./state.js";
import { typicalAround } from "./typical-core.js";

const SAY_FROM = 3; // cuts alike: fewer is no typical street to tell of (a street that keeps changing)
let job = 0;

function hide() {
  const box = $("#typical");
  if (box) box.hidden = true;
}

/**
 * Computes the typical cut round a new cut shown and says so where it differs.
 * @param {object} out computeCut's answer shown
 * @param {(cut: object) => void} show shows a cut of the street (cut.js cutAt)
 */
export function startTypical(out, show) {
  const mine = ++job;
  hide();
  if (!out?.cut) return;
  const signal = { get aborted() { return mine !== job; } };
  typicalAround(out, { signal }).then((res) => {
    if (mine !== job || !res?.pick) return;
    const { pick, cuts } = res;
    if (pick.typical === 0 || pick.alike < SAY_FROM) return;
    const other = cuts[pick.typical].done.cut;
    const box = $("#typical");
    $("#typical-text").textContent = tr("app.typicalCutDiffers", { n: pick.alike, all: pick.kept.length, typical: fmtM(pick.widths[pick.typical]), here: fmtM(pick.widths[0]) });
    $("#typical-show").onclick = () => { hide(); show(other); };
    box.hidden = false;
  }).catch((err) => console.warn("typical", err));
}

/** A cut dragged or another state of the page: what was said of the typical cut no longer holds. */
export function stopTypical() {
  job++;
  hide();
}
