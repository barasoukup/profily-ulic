// Where the rails lie in the finished parts (Bára 26. 12. 2026: a lane made partly of the tracks and partly of the room left
// beside them was drawn with the rails and the tram in its middle). The parts stay as they are, only the drawing reads this.
import { P as ORTHO_P } from "../ortho/settings.js";
import { crossings, lineCrossings } from "./crossings.js";
import { round } from "./geometry.js";
import { RAIL_HALF } from "./tram.js";

const OFF_CENTRE = 0.15; // m: a track nearer the middle of its part is drawn there
const TRACKS = new Set(["tram_mixed", "tram_lane", "tramway"]);

// The part under a place x metres from the left end, with its middle.
function partAt(segments, x) {
  let from = 0;
  for (const s of segments) {
    if (x >= from && x < from + s.width) return { s, mid: from + s.width / 2 };
    from += s.width;
  }
  return null;
}

/**
 * Sets a track part's rail (metres of the track's axis from the part's middle, + to the right) and any part's deadRails (the
 * same of each rail of a track out of service in its surface). ?off=railplace: rails in the middle, ?off=deadtram: no dead ones.
 * @param {object[]} segments the parts, left to right
 * @param {object} cut { osm, frame, dir, extent, way, tracks } of the cut; tracks: a map's measured track axes
 */
export function placeRails(segments, { osm, frame, dir, extent, way, tracks }) {
  const normal = [-dir[1], dir[0]], half = Math.max(Math.abs(extent[0]), Math.abs(extent[1])) + 1;
  const across = (elements) => crossings({ elements }, frame, [0, 0], normal, half, way).map((c) => extent[1] - c.t);
  if (!ORTHO_P.off?.has("railplace")) {
    const measured = tracks?.length ? lineCrossings(tracks, [0, 0], normal, half).map((t) => extent[1] - t) : [];
    const axes = measured.length ? measured : across((osm.elements || []).filter((e) => e.type === "way" && e.tags?.railway === "tram" && !e.tags.highway));
    const under = new Map();
    for (const x of axes) {
      const p = partAt(segments, x);
      if (p && TRACKS.has(p.s.type)) under.set(p.s, [...(under.get(p.s) || []), x - p.mid]);
    }
    // One track in the part: more of them (a turnout, a bed of two tracks as one part) stay in the middle.
    for (const [s, at] of under) if (at.length === 1 && Math.abs(at[0]) >= OFF_CENTRE) s.rail = round(at[0]);
  }
  if (ORTHO_P.off?.has("deadtram")) return;
  // The tiles' tracks out of service (gis.js: an element of its own type, so nothing else reads them as tracks).
  const dead = (osm.elements || []).filter((e) => e.type === "deadtram").map((e) => ({ ...e, type: "way" }));
  for (const x of across(dead)) {
    for (const rail of [x - RAIL_HALF, x + RAIL_HALF]) {
      const p = partAt(segments, rail);
      if (p) (p.s.deadRails ||= []).push(round(rail - p.mid));
    }
  }
}
