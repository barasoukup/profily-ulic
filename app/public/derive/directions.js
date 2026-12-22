// The directions of a two-way roadway whose number of lanes changed (the model's parked cars took a lane, the orthophoto's
// lines gave fewer): both directions stay.
import { P } from "../ortho/settings.js";

// The directions for n lanes in place of the lanes that had `dirs`, in order across the roadway: the outer lanes keep theirs,
// the ones between take the nearest old lane's; a single lane goes both ways (undefined).
function spread(dirs, n) {
  return Array.from({ length: n }, (_, q) => (n === 1 ? undefined : dirs[Math.round((q * (dirs.length - 1)) / (n - 1))]));
}

// lanes: the lanes left (changed in place); dirs: the directions of the lanes before, in the same order. Only where a two-way
// roadway lost one of its directions (Corso Secondigliano in Naples, Avenida Fernão de Magalhães in Porto: the model's rows of
// cars left two lanes of four, always the first two, so all the traffic ran one way; the street database 22. 12. 2026).
// ?off=bothways: as before.
export function keepBothWays(lanes, dirs) {
  if (P.off?.has("bothways") || !lanes.length) return;
  const both = (list) => list.includes("forward") && list.includes("backward");
  if (!both(dirs) || both(lanes.map((x) => x.dir))) return;
  spread(dirs, lanes.length).forEach((dir, q) => { if (dir) lanes[q].dir = dir; else delete lanes[q].dir; });
}

// Of the lanes of a roadway in segs only the first n stay, both directions among them.
export function dropLanes(segs, lanes, n) {
  const dirs = lanes.map((x) => x.dir);
  for (const x of lanes.slice(n)) segs.splice(segs.indexOf(x), 1);
  keepBothWays(lanes.slice(0, n), dirs);
}
