// Undo and redo of every change of the profile, and edited(), which every change calls.
import { t as tr } from "../i18n.js";
import { state, $, status, render } from "./state.js";
import { save } from "./storage.js";

// Every change of the profile (dragging, the editor, the palette, edges) can be taken back: the
// state before it goes on a stack. A new cut or a loaded file starts a fresh history.
const UNDO_MAX = 50;
export const undoStack = [], redoStack = [];
let baseline = null; // the profile as it was after the last change
const snapshot = () => JSON.stringify({ existing: state.existing, proposal: state.proposal, proposalEdited: state.proposalEdited });
export function resetHistory() {
  $("#toast").hidden = true;
  undoStack.length = redoStack.length = 0;
  baseline = state.existing ? snapshot() : null;
  showUndo();
}
// The view turned round (Otočit): the changes made before it can still be taken back, in the new direction.
export function turnHistory(mirror) {
  $("#toast").hidden = true;
  const turn = (json) => {
    const was = JSON.parse(json);
    return JSON.stringify({ ...was, existing: mirror(was.existing), proposal: mirror(was.proposal) });
  };
  for (const stack of [undoStack, redoStack]) stack.splice(0, stack.length, ...stack.map(turn));
  baseline = snapshot();
  showUndo();
}
function showUndo() {
  $("#btn-undo").disabled = !undoStack.length;
  $("#btn-redo").disabled = !redoStack.length;
  $("#undo-bar").hidden = !undoStack.length && !redoStack.length;
}
function applySnapshot(json) {
  $("#toast").hidden = true;
  Object.assign(state, JSON.parse(json), { selected: null });
  baseline = json;
  save();
  render();
  showUndo();
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  applySnapshot(undoStack.pop());
  status(tr("app.changeUndone"), "ok");
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  applySnapshot(redoStack.pop());
  status("");
}
$("#btn-undo").onclick = undo;
$("#btn-redo").onclick = redo;
addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || e.target.closest?.("input, select, textarea")) return;
  e.preventDefault();
  if (e.shiftKey) redo(); else undo();
});
export function edited() {
  $("#toast").hidden = true; // its Zpět is about the change before (outcome.js told)
  // A confirmation such as "link copied" is about the moment before the edit: it goes with the next action (Fable's testing 1. 12. 2026).
  if ($("#status").classList.contains("ok")) status("");
  if (state.mode === "proposal") { state.proposalEdited = true; state.received = null; }
  else if (state.fixing) state.existingEdited = true;
  // Once the design is changed here, the address no longer holds it: a reload keeps the saved work.
  if (location.hash.includes("&")) history.replaceState(null, "", location.hash.split("&")[0]);
  const now = snapshot();
  if (baseline && baseline !== now) {
    undoStack.push(baseline);
    if (undoStack.length > UNDO_MAX) undoStack.shift();
    redoStack.length = 0;
  }
  baseline = now;
  save();
  showUndo();
}
