// The typical cut of a street: one real cut of its section, not a profile of medians (Bára 15. 12. 2026: "jeden skutečný"
// řez; a profile of medians would be one nobody can find on the street). Moved here from the street database
// (lib/typical-cut.mjs, Bára 9. 12. 2026: "the most typical or the most problematic cut of the section, not the middle
// one"), with the composition as well as the width (the database chose by the width alone and caught a cut of the
// other carriageway: Bojnická, Haanova). Pure.

import { ROADWAY } from "./part-types.js";

// Beyond the street itself: not counted in its width.
const OUTSIDE = new Set(["railway", "wall", "water", "outdoor_seating"]);
// Lanes for motor traffic (a tram track open to cars is one).
const MOTOR = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed"]);
const CLOSE = 1; // two cuts this alike in width are the same street (m)

/** The width of the street at a cut (m): its parts without what lies beyond it. */
export const streetWidth = (segs) => Math.round((segs || []).filter((s) => !OUTSIDE.has(s.type)).reduce((a, s) => a + (+s.width || 0), 0) * 100) / 100;
/** The width of its roadway (m), kerb to kerb: what the cuts are compared by. A street's width from house to house
 * varies with what the cut finds at its ends (a parallel access road, a garden, a piece not read: Milady Horákové in
 * Hradec Králové, 12 to 42 m along 400 m), its roadway hardly but at a flare, a bay or an island. */
export const roadWidth = (segs) => Math.round((segs || []).filter((s) => ROADWAY.has(s.type)).reduce((a, s) => a + (+s.width || 0), 0) * 100) / 100;
const motor = (segs) => (segs || []).filter((s) => MOTOR.has(s.type));
const dirs = (segs) => new Set(motor(segs).map((s) => s.dir).filter((d) => d === "forward" || d === "backward"));

/**
 * Picks the typical cut of a section.
 * @param {{m: number, segments: object[]}[]} cuts the point's cut first (m 0), then those along the section.
 * @param {{oneway?: boolean}} [opts] OSM tags the street one-way (decides a tie of the cuts).
 * @returns {{typical: number, narrowest: number, widths: number[], kept: number[], alike: number}|null} indices into
 *   cuts; widths: their roadways; null with fewer than 3 cuts of the street. alike: how many cuts are like the typical
 *   one (itself included).
 */
export function typicalCut(cuts, { oneway = false } = {}) {
  if (!cuts?.[0]?.segments?.length) return null;
  // Lanes both ways or one way: as most cuts of the section have them (the point may be the odd one: at a flare it caught
  // one carriageway of two, Kaplířova in Plzeň; OSM's oneway tells a one-way street from one carriageway of two no better:
  // both are oneway=yes), the point's own and then OSM's tag deciding a tie.
  const n2 = cuts.filter((c) => dirs(c.segments).size === 2).length, n1 = cuts.filter((c) => dirs(c.segments).size === 1).length;
  const both = n2 !== n1 ? n2 > n1 : dirs(cuts[0].segments).size === 2 || (!dirs(cuts[0].segments).size && !oneway);
  // A cut whose motor lanes go one way where the street's go both caught one carriageway of two (Bojnická), one with lanes
  // both ways in a one-way street a two-way part of it (Haanova): no cut of this street. The point stays, as asked.
  const lost = (c, i) => i > 0 && dirs(c.segments).size === (both ? 1 : 2);
  const widths = cuts.map((c) => roadWidth(c.segments));
  const kept = cuts.map((c, i) => i).filter((i) => cuts[i].segments?.length && !lost(cuts[i], i));
  if (kept.length < 3) return null;
  const lanes = cuts.map((c) => motor(c.segments).length);
  const like = (i, j) => Math.abs(widths[i] - widths[j]) <= CLOSE && lanes[i] === lanes[j];
  const alike = (i) => kept.filter((j) => like(i, j)).length;
  const most = Math.max(...kept.map(alike));
  const narrowest = kept.reduce((a, i) => (widths[i] < widths[a] ? i : a));
  // No two cuts alike (a street that keeps changing): the narrowest, the most problematic, stands in.
  const typical = most === 1 ? narrowest : alike(0) === most ? 0 : kept.filter((i) => alike(i) === most).sort((a, b) => Math.abs(cuts[a].m) - Math.abs(cuts[b].m))[0];
  return { typical, narrowest, widths, kept, alike: most };
}
