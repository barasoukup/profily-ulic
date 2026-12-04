// A paved strip of a car's width between the kerb of the roadway and a sidewalk or path is a parking strip (Bára 4. 12. 2026:
// German Parkstreifen paved apart from the asphalt; Lüchower Straße in Dannenberg and others were corrected by their users
// from "paved area" to parking). Only what the estimate made of it (a surface map's own paved area stays), only in a town
// street (not a motorway nor a road faster than 60 km/h) and only where the state's law lets cars stand at the kerb
// (countries/<ISO>.js parkGuess). ?off=parkstrip: left a paved area.
import { country } from "../city.js";
import { P as ORTHO_P } from "../ortho-osm.js";

const STRIP_MIN = 2.0, STRIP_MAX = 2.8; // a parallel stall's width with its gutter (m)
const KERB_SIDE = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "shoulder", "cycle_lane", "advisory_cycle_lane"]);
const WALK_SIDE = new Set(["sidewalk", "sidewalk_bikes", "shared_path", "cycle_track"]);
const FAST_ROADS = /^(motorway|trunk)(_link)?$/;
const MAX_SPEED = 60;

function townStreet(tags = {}) {
  if (FAST_ROADS.test(tags.highway || "")) return false;
  const speed = parseInt(tags.maxspeed, 10);
  return !(speed > MAX_SPEED);
}

// parts: the profile's segments ({ type, width, source, items }, in screen order), after the lanes measured on the orthophoto
// (cut-core.js: a parking strip before them would be split into lanes with the roadway); changed in place and returned. A tree may
// stand between the stalls; a lamp, bench or stop on the strip means it is walked on.
export function parkStrips(parts, tags) {
  if (ORTHO_P.off?.has("parkstrip") || !country.parkGuess || !townStreet(tags)) return parts;
  parts.forEach((x, i) => {
    const w = x.width;
    if (x.type !== "paved_area" || x.source !== "estimate" || x.items?.some((it) => it.kind !== "tree") || w < STRIP_MIN - 1e-9 || w > STRIP_MAX + 1e-9) return;
    const [a, b] = [parts[i - 1], parts[i + 1]];
    if (!a || !b) return;
    if ((KERB_SIDE.has(a.type) && WALK_SIDE.has(b.type)) || (KERB_SIDE.has(b.type) && WALK_SIDE.has(a.type))) Object.assign(x, { type: "parking", orient: "parallel" });
  });
  return parts;
}
