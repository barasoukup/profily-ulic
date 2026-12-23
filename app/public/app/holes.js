// Holes in a design: a part deleted, narrowed or not filled stays an empty part, so the parts beyond keep their places.
import { isHole } from "../profile.js";
import { HOLE, widenBeside } from "./room.js";
import { state } from "./state.js";

// Holes in a design (Bára): a deleted part, a narrowed one or what a new part did not fill stays an empty part of
// its width (Neurčeno drawn by the user, at road level), so the parts beyond keep their places (and the networks
// under them their places under them). The design keeps the street's width (HOLE: room.js).
// Where edits keep the street's places: Návrh and correcting the data in Stav (Bára).
export const keepsPlace = () => state.mode === "proposal" || (state.mode === "existing" && state.fixing);
export function mergeHoles(segs) {
  for (let k = segs.length - 1; k > 0; k--) if (isHole(segs[k]) && isHole(segs[k - 1])) {
    segs[k - 1].width = +(segs[k - 1].width + segs[k].width).toFixed(2);
    segs.splice(k, 1);
  }
  for (let k = segs.length - 1; k >= 0; k--) if (isHole(segs[k]) && segs[k].width < 0.01) segs.splice(k, 1);
}
// The room on the right of part i: holes whole, other parts down to their least width.
const roomRight = (segs, i) => segs.slice(i + 1).reduce((a, x) => a + Math.max(0, x.width - (isHole(x) ? 0 : minWidth(x))), 0);
// A part's new width: in Návrh and in a correction the rest keeps its place: a narrower part leaves a hole after it, a wider
// one takes the room beside it and grows no more than there is room; elsewhere just the width. In Návrh the neighbours
// keep a sensible width (room.js); a correction takes it from the right down to a sliver, as the street may really be.
export function setWidth(segs, i, w) {
  const s = segs[i];
  if (!keepsPlace()) { s.width = w; return; }
  if (state.mode === "proposal" && w > s.width) {
    widenBeside(segs, s, +(w - s.width).toFixed(2), state.cut);
    mergeHoles(segs);
    return;
  }
  const d = +(Math.min(w, s.width + roomRight(segs, i)) - s.width).toFixed(2);
  if (!d) return;
  s.width = +(s.width + d).toFixed(2);
  if (d < 0) {
    if (isHole(segs[i + 1])) segs[i + 1].width = +(segs[i + 1].width - d).toFixed(2);
    else segs.splice(i + 1, 0, { type: HOLE, width: -d, source: "user" });
    return;
  }
  let need = d;
  for (const pass of [isHole, (x) => !isHole(x)]) for (let k = i + 1; k < segs.length && need > 0.001; k++) {
    if (!pass(segs[k])) continue;
    const take = Math.min(need, Math.max(0, segs[k].width - (isHole(segs[k]) ? 0 : minWidth(segs[k]))));
    segs[k].width = +(segs[k].width - take).toFixed(2);
    need = +(need - take).toFixed(2);
  }
  mergeHoles(segs);
}
const minWidth = (seg) => (seg.type === "parking" && seg.orient === "perpendicular" ? 4.5 : 0.2);
