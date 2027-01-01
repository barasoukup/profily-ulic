// How far a profile goes over a wide lawn or other open land beside the street, with a surface map and without one alike (Bára
// 1. 1. 2027: "jdeme klidně těch 12 m k plotu či budově"). A lawn is shown whole up to what bounds it within the reach: a fence or a
// wall, a wood, a field, a garden, water, a pitch, a railway ("až k poli nebo k lesu do těch 22 m"; osm-along.js edgeLand), as it is
// up to a house. With none it is not shown at all: a width of it would be made up (5 m were, for a day: "a fakt chceme těch 5 m
// přidávat?"); the profile ends where it begins and its edge is drawn as greenery.
// A wood or a field itself is no lawn of the street: only a fence within WILD_FENCE of where it begins ends the profile (Bedľová in
// Bratislava: a wood beyond the verge, its fence 10.8 m in).
// ?off=lawnaround: the profile ends where any of them begins, a fence counts within WILD_FENCE only.
import { P as ORTHO_P, edgeLand } from "../ortho-osm.js";
import { inside } from "./geometry.js";

const WILD_FENCE = 5; // m
const AT_END = 0.3; // m: a fence this near the end of the lawn stands at it
const LAWN_MIN = 1; // m: a strip of lawn narrower than this before such land is that land's
const STEP = 0.25, FINE = 0.05; // m: such land is looked for by STEP, its edge by FINE

const isLawn = (code) => code >= 400 && code < 500;
// What bounds a lawn by its own code: a field or a meadow, a garden, water.
const BOUND = (code) => (code === 100 || code === 200 ? "green" : code === 300 ? "garden" : code >= 500 && code < 600 ? "water" : null);

// The land of OSM that ends a street's space (the maps and the estimate have a wood as greenery too), as rings in metres.
const landsOf = ({ osm, frame }) => (osm?.elements || []).filter((el) => el.type === "area" && !el.tags?.building && el.geometry?.length > 2 && edgeLand(el.tags))
  .map((el) => ({ edge: edgeLand(el.tags), rings: [el.geometry, ...(el.holes || [])].map((r) => r.map((g) => frame.toXY(g.lon, g.lat))) }));

/**
 * What becomes of the open land r on a side (step 1: larger t) that no house follows; next: the run beyond it.
 * @returns {{ fence: true } | { from: number, cap: number, edge: string } | null} the fence in it ends the profile; or it is shown from from up to cap (t)
 *   and ends as edge; null: the profile ends where it begins
 */
export function lawnEnd(ctx, r, { step, limit, fences, next }) {
  const { ref, center, normal } = ctx, start = step > 0 ? r.s : r.e, width = r.e - r.s, depth = (t) => step * (t - start);
  const old = ORTHO_P.off?.has("lawnaround"), within = (d) => Math.abs(start + step * d - ref) <= limit;
  const fence = Math.min(Infinity, ...fences.map(depth).filter((d) => d > 0.3 && d < width + (old ? -0.3 : AT_END) && within(d)));
  if (fence <= WILD_FENCE) return { fence: true };
  if (old || !within(0) || !isLawn(r.code)) return null;
  const lands = landsOf(ctx), landAt = (d) => lands.find((w) => inside(w.rings, center[0] + normal[0] * (start + step * d), center[1] + normal[1] * (start + step * d)));
  let d = 0;
  while (lands.length && d < Math.min(width, fence) && !landAt(d)) d += STEP;
  while (lands.length && d > FINE && landAt(d - FINE)) d -= FINE;
  // The map's own edge of the same land is the more exact one (Svitavské nábřeží in Brno: the river of OSM 2.3 m nearer).
  const edge = within(width) ? BOUND(next?.code) : null, land = lands.length && d < Math.min(width, fence) ? landAt(d)?.edge || "green" : null;
  if (land && !(edge === land && fence === Infinity && d >= LAWN_MIN)) return d < LAWN_MIN || !within(d) ? null : { from: start, cap: start + step * d, edge: land };
  if (fence < Infinity) return { fence: true };
  return edge ? { from: start, cap: start + step * width, edge } : null;
}
