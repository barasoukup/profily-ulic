// How far a profile goes over a wide lawn or other open land beside the street, with a surface map and without one alike (Bára
// 1. 1. 2027: "jdeme klidně těch 12 m k plotu či budově"). A lawn is shown whole up to what bounds it within the reach: a fence or a
// wall, a wood, a field, a garden or water ("až k poli nebo k lesu do těch 22 m"), as it is up to a house; with none, LAWN_AROUND of it.
// A wood or a field itself is no lawn of the street: only a fence within WILD_FENCE of where it begins ends the profile (Bedľová in
// Bratislava: a wood beyond the verge, its fence 10.8 m in), else LAWN_AROUND of it is shown.
// ?off=lawnaround: the profile ends where the lawn begins, a fence counts within WILD_FENCE only.
import { P as ORTHO_P, WOOD } from "../ortho-osm.js";
import { inside } from "./geometry.js";

const LAWN_AROUND = 5; // m
const WILD_FENCE = 5; // m
const AT_END = 0.3; // m: a fence this near the end of the lawn stands at it
const LAWN_MIN = 1; // m: a strip of lawn narrower than this before a wood is the wood's
const STEP = 0.25, FINE = 0.05; // m: a wood is looked for by STEP, its edge by FINE

const isLawn = (code) => code >= 400 && code < 500;
// What bounds a lawn by its own code: a field or a meadow, a garden, water.
const BOUND = (code) => (code === 100 || code === 200 ? "green" : code === 300 ? "garden" : code >= 500 && code < 600 ? "water" : null);

// The woods of OSM (the maps and the estimate have them as greenery too), as rings in metres.
const woodsOf = ({ osm, frame }) => (osm?.elements || []).filter((el) => el.type === "area" && WOOD(el.tags) && el.geometry?.length > 2)
  .map((el) => [el.geometry, ...(el.holes || [])].map((r) => r.map((g) => frame.toXY(g.lon, g.lat))));

/**
 * What becomes of the open land r on a side (step 1: larger t) that no house follows; next: the run beyond it.
 * @returns {{ fence: true } | { from: number, cap: number, edge: string } | null} the fence in it ends the profile; or it is shown from from up to cap (t)
 *   and ends as edge; null: as before
 */
export function lawnEnd(ctx, r, { step, limit, fences, next }) {
  const { ref, center, normal } = ctx, start = step > 0 ? r.s : r.e, width = r.e - r.s, depth = (t) => step * (t - start);
  const old = ORTHO_P.off?.has("lawnaround"), within = (d) => Math.abs(start + step * d - ref) <= limit;
  const fence = Math.min(Infinity, ...fences.map(depth).filter((d) => d > 0.3 && d < width + (old ? -0.3 : AT_END) && within(d)));
  if (fence <= WILD_FENCE) return { fence: true };
  if (old || !within(0)) return null;
  const part = { from: start, cap: start + step * LAWN_AROUND, edge: "green" };
  if (!isLawn(r.code)) return part;
  const woods = woodsOf(ctx), wood = (d) => woods.some((w) => inside(w, center[0] + normal[0] * (start + step * d), center[1] + normal[1] * (start + step * d)));
  let d = 0;
  while (woods.length && d < Math.min(width, fence) && !wood(d)) d += STEP;
  while (woods.length && d > FINE && wood(d - FINE)) d -= FINE;
  if (woods.length && d < Math.min(width, fence)) return d < LAWN_MIN || !within(d) ? part : { from: start, cap: start + step * d, edge: "green" };
  if (fence < Infinity) return { fence: true };
  const edge = BOUND(next?.code);
  return edge && within(width) ? { from: start, cap: start + step * width, edge } : part;
}
