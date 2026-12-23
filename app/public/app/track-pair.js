// The direction of a tram track added next to another one: the two make a pair, one track each way.
import { TYPES } from "../types.js";

const isTrack = (seg) => !!TYPES[seg?.type]?.tracks;

// Gives the part just added at `at` its direction. On a street seen away from the viewer the right track of a pair goes
// away and the left one towards the viewer (the other way round where traffic keeps left). A neighbour drawn by the user
// gets its half too (alone it went away by default, whichever side it ends on); one from the data keeps its direction and
// the new track goes against it. Next to a pair already complete the new track is a third one and keeps the default.
export function pairTracks(segs, at, leftHand = false) {
  if (!isTrack(segs[at])) return;
  const alone = (k, step) => isTrack(segs[k]) && !isTrack(segs[k + step]);
  const other = alone(at - 1, -1) ? at - 1 : alone(at + 1, 1) ? at + 1 : -1;
  if (other < 0 || (isTrack(segs[at - 1]) && isTrack(segs[at + 1]))) return;
  const [left, right] = leftHand ? ["forward", "backward"] : ["backward", "forward"];
  const old = segs[other];
  if (old.source === "user" || !old.dir) {
    segs[Math.min(at, other)].dir = left;
    segs[Math.max(at, other)].dir = right;
  } else segs[at].dir = old.dir === "forward" ? "backward" : "forward";
}
