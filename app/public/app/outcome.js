// What a design brings, told by the profile: the change of the street's space against today, the words its author sent with
// the link, and what a visitor who opened such a link can do next (the brainstorm of 23. 12. 2026: a shared design opened
// in the editor and nothing said what changed).
import { TYPES, partLabel } from "../types.js";
import { balance } from "../shares.js";
import { DESIGN_NOTE } from "../validate.js";
import { t as tr } from "../i18n.js";
import { showSelected } from "./fit.js";
import { edited } from "./history.js";
import { state, $, status, current, render, fmtM } from "./state.js";

// The words sent with the link on the screen, state.received: { title, why }, either may be missing; null: no such link.
export function renderOutcome() {
  const design = state.existing && state.mode !== "existing" && state.proposalEdited;
  const box = $("#balance"), changes = design ? balance(state.existing, state.proposal) : [];
  box.hidden = !changes.length;
  box.replaceChildren(Object.assign(document.createElement("span"), { className: "muted", textContent: tr("app.comparedToday") }));
  for (const g of changes) {
    const item = Object.assign(document.createElement("span"), { className: "gain", textContent: `${g.label} ${g.d > 0 ? "+" : "−"}${fmtM(Math.abs(g.d))}` });
    item.style.setProperty("--c", g.color);
    box.append(" ", item);
  }
  const got = design && state.mode === "compare" ? state.received : null;
  $("#received").hidden = !got;
  $("#received-title").textContent = got?.title || tr("app.someoneRedesigned");
  $("#received-why").textContent = got?.why || "";
  $("#received-by").hidden = !(got?.title || got?.why);
  $("#share-cta").hidden = !design || !!got;
  $("#share-text").textContent = tr("app.shareInvitation");
  for (const [id, key] of NOTE_FIELDS) if (document.activeElement !== $(id)) $(id).value = state.proposal?.note?.[key] || "";
  renderPartList();
}

const NOTE_FIELDS = [["#design-title", "title"], ["#design-why", "why"]];
for (const [id, key] of NOTE_FIELDS) {
  $(id).maxLength = DESIGN_NOTE[key];
  $(id).onchange = () => {
    if (!state.proposal) return;
    const note = { ...state.proposal.note, [key]: $(id).value.trim() };
    if (note.title || note.why) state.proposal.note = note;
    else delete state.proposal.note;
    edited();
  };
}
$("#btn-my-way").onclick = () => { state.mode = "proposal"; state.selected = null; render(); };
$("#btn-my-street").onclick = () => {
  status(tr("app.findYourStreet"));
  $("#map").scrollIntoView({ block: "start" });
  $("#map input[type=search]")?.focus();
};

// On a phone the names under narrow parts are left out (fit.js): the parts as a list to tap, shown when one is missing.
function renderPartList() {
  const box = $("#part-list"), left = box.scrollLeft;
  box.replaceChildren();
  if (!state.existing || state.mode === "compare") return;
  current().segments.forEach((s, i) => {
    const b = Object.assign(document.createElement("button"), { className: "chip", textContent: `${partLabel(s)} ${fmtM(s.width)}` });
    b.style.setProperty("--c", TYPES[s.type]?.color);
    b.setAttribute("aria-pressed", String(i === state.selected));
    b.onclick = () => { state.selected = i; state.edge = null; render(); requestAnimationFrame(showSelected); };
    box.append(b);
  });
  // The row stays where it was moved, but the selected part is in sight (scrollIntoView would move the page too).
  box.scrollLeft = left;
  const on = box.querySelector("[aria-pressed='true']");
  if (on && (on.offsetLeft < box.scrollLeft || on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = on.offsetLeft - 40;
}

// A line at the bottom of the window with Zpět, when the status line above the profile is out of sight: on a phone the
// palette is far below it.
let timer = 0;
export function told(text) {
  const box = $("#toast"), at = $("#status").getBoundingClientRect(), pane = $("#profile-pane").getBoundingClientRect();
  clearTimeout(timer);
  box.hidden = !text || (at.top >= Math.max(0, pane.top) && at.bottom <= innerHeight);
  if (box.hidden) return;
  $("#toast-text").textContent = text;
  // Not while the pointer or the keyboard is on it.
  const hide = () => { if (box.matches(":hover, :focus-within")) timer = setTimeout(hide, 2000); else box.hidden = true; };
  timer = setTimeout(hide, 7000);
}
$("#toast-undo").onclick = () => { $("#toast").hidden = true; $("#btn-undo").click(); };
