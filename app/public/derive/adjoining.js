// The technical maps' "přidružená plocha" (code 757 in Brno, 0320 in the national DTM): shoulders, gutters and strips beside a road,
// on the orthophoto never a lane (the street database 1. 1. 2027: none of 24 in the regions; Brno: 20 of 24). It was roadway
// (Smolná: 9.05 m, 6.2 m on the photo), now a paved area beside it. Still roadway: one with the roadway on both its sides (a
// bridge's joint, a strip between two lanes) and one under the street's axis. ?off=adjoining: all of it.
import { P as ORTHO_P } from "../ortho-osm.js";
import { inside } from "./geometry.js";

const NEXT = 0.3, STEP = 0.1; // m beyond its edge where the neighbour is looked for; m between the points tried
const isRoad = (p) => p.code === 700 || p.code === 701;
export function adjoiningAreas(polys, { center, normal, half, axisT }) {
  if (!polys.some((p) => p.adjoining)) return polys;
  const asRoad = (p) => ({ ...p, code: 701, label: "" });
  if (ORTHO_P.off?.has("adjoining")) return polys.map((p) => (p.adjoining ? asRoad(p) : p));
  const at = (p, t) => inside(p.rings, center[0] + normal[0] * t, center[1] + normal[1] * t), road = (t) => polys.some((p) => isRoad(p) && at(p, t));
  return polys.map((p) => {
    if (!p.adjoining) return p;
    if (at(p, axisT)) return asRoad(p);
    let lo = Infinity, hi = -Infinity;
    for (let t = -half; t <= half; t += STEP) if (at(p, t)) { lo = Math.min(lo, t); hi = Math.max(hi, t); }
    return hi >= lo && road(lo - NEXT) && road(hi + NEXT) ? asRoad(p) : p;
  });
}
