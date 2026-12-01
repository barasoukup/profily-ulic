// What the drawing needs to know about a part: its labels, whether it is raised, which way the traffic goes.
import { country } from "../city.js";
import { t as tr } from "../i18n.js";
import { TURNS, TYPES } from "../types.js";

// Direction of the nearest driving lane, so parked cars face the traffic next to them.
// A lane with no direction of its own is a two-way one (a single lane of a two-way street): its traffic runs on the
// right of the roadway forward (the left where traffic keeps left), so the cars parked on each side stand with the
// traffic of their side (Broulíkova: Bára 27. 11. 2026, the car on the left side turned). `right`: the part is on the
// right half of the profile.
export function laneDir(segs, i, right) {
  for (let d = 1; d < segs.length; d++) {
    for (const j of [i - d, i + d]) {
      if (["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed"].includes(segs[j]?.type)) {
        if (segs[j].dir || right === undefined) return segs[j].dir || "forward";
        return right !== !!country.leftHand ? "forward" : "backward";
      }
    }
  }
  return "forward";
}

// The direction a traffic lane is drawn and labelled with. A lane with none of its own is one lane of a two-way street;
// when the roadway has exactly two such lanes, one on each half of the profile, they are one lane each way (the right-hand
// one forward ↑, the other ↓ where traffic keeps right), not both "↑↓" (Fable 1. 12. 2026, Veveří). Else undefined.
export function pairedLaneDir(segs, i, x, w, total) {
  const bare = [];
  let at = 0;
  segs.forEach((s, j) => { if (s.type === "lane" && !s.dir) bare.push({ j, mid: at + s.width * 50 }); at += s.width * 100; });
  if (bare.length !== 2 || !bare.some((b) => b.j === i)) return undefined;
  const half = total / 2;
  if ((bare[0].mid < half) === (bare[1].mid < half)) return undefined;
  return (x + w / 2 < half) === !!country.leftHand ? "forward" : "backward";
}

export const ORIENT_LABEL = { parallel: tr("common.parallel"), angled: tr("common.angled"), perpendicular: tr("common.perpendicular") };
export const CAR_TRACK = 170; // wheel to wheel of the parked car's sprite (cm), for its tilt across the kerb
export const KERB_PAVING = "#c4c0b4"; // the sidewalk's paving under parked cars, a shade darker than the sidewalk
// On the curb: raised types, and cars parked fully on the sidewalk.
// An empty place left in a design (a deleted part: Neurčeno by the user) lies at road level, no kerbs (Fable).
export const isHole = (s) => s?.type === "unknown" && s.source === "user";
export const isRaised = (s) => !!s && !isHole(s) && (!!TYPES[s.type]?.raised || (s.type === "parking" && s.position === "on_kerb"));
export const turnLabel = (v) => v.split(";").map((x) => TURNS[x] || x).join(" + ");
