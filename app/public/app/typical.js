// The typical cut of the street on the page (Bára 15. 12. 2026: always computed, said where the cut shown is not like the
// street elsewhere, shown when asked): typical-core.js after each new cut, in the background; a newer cut stops it.
import { t as tr } from "../i18n.js";
import { P as ORTHO_P } from "../ortho-osm.js";
import { parkingVote, withParkingVote } from "../derive/park-vote.js";
import { $, fmtM, state, render } from "./state.js";
import { save } from "./storage.js";
import { typicalAround, PARK_NEAR } from "./typical-core.js";

const SAY_FROM = 3; // cuts alike: fewer is no typical street to tell of (a street that keeps changing)
const SAY_WIDER = 1; // the roadway here wider or narrower than the typical one by more than this (m), as the cuts are alike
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
  const t0 = performance.now();
  typicalAround(out, { signal }).then((res) => {
    // For the evaluation (the time and the cuts of the typical cut, as __profilyEval).
    if (mine === job) globalThis.__profilyTypical = { start: Math.round(t0), ms: Math.round(performance.now() - t0), cuts: res?.cuts.length ?? 0, typical: res?.pick?.typical ?? null, alike: res?.pick?.alike ?? 0 };
    if (mine !== job || !res?.pick) return;
    const { pick, cuts } = res;
    const parked = voteParking(out, cuts, pick);
    // Said only where the roadway here is not as wide (a flare, a bay, an island): another count of lanes on as wide a
    // roadway is the reading of its lines, not the cut's place (Bubenečská: 12.3 m here, 12.5 m elsewhere).
    const differs = pick.typical !== 0 && pick.alike >= SAY_FROM && Math.abs(pick.widths[pick.typical] - pick.widths[0]) > SAY_WIDER;
    if (!differs && !parked) return;
    const other = cuts[pick.typical].done.cut;
    $("#typical-text").textContent = [parked, differs && tr("app.typicalCutDiffers", { n: pick.alike, all: pick.kept.length, typical: fmtM(pick.widths[pick.typical]), here: fmtM(pick.widths[0]) })].filter(Boolean).join(" ");
    $("#typical-show").hidden = !differs;
    $("#typical-show").onclick = () => { hide(); show(other); };
    $("#typical").hidden = false;
  }).catch((err) => console.warn("typical", err));
}

// The estimated parking at the cut by the vote of the cuts along (derive/park-vote.js), into Stav (and Návrh, not yet edited)
// while nobody has edited the cut. Returns what is said of it, or null. ?off=parkvote: none.
function voteParking(out, cuts, pick) {
  if (ORTHO_P.off?.has("parkvote") || state.cut !== out.cut || state.existingEdited || state.proposalEdited || !state.existing) return null;
  const kept = pick.kept.filter((i) => Math.abs(cuts[i].m) <= PARK_NEAR).map((i) => ({ segments: cuts[i].segments, bearing: cuts[i].done.cut.bearing }));
  const vote = parkingVote(kept);
  const { segments, changed } = withParkingVote(state.existing.segments, vote);
  if (!changed.length) return null;
  state.existing = { ...state.existing, segments };
  state.computed = structuredClone(state.existing);
  state.proposal = structuredClone(state.existing);
  save();
  render();
  return changed.map((side) => tr("app.parkingByStreet", { side: side === "left" ? "A" : "B", what: vote[side].add ? tr("app.parkingAdded") : tr("app.parkingDropped"), n: vote[side].n, of: vote[side].of })).join(" ");
}

/** A cut dragged or another state of the page: what was said of the typical cut no longer holds. */
export function stopTypical() {
  job++;
  hide();
}
