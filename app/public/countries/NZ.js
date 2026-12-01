// New Zealand (NZ; Bára 1. 12. 2026): what differs from the Czech rules of countries/default.js. Traffic keeps LEFT (leftHand:
// derive.js reads the directions of a two-way roadway the other way round, every part in place, as Cyprus and Malta). Its sources
// are towns/newzealand.js (the estimate, Wellington's kerb lines), LINZ's aerial imagery lanes-ortho.js "nz" (with the app's key).
// Loaded with a cut there (late.js, oceania.js). Sources and norms: evaluation/new-zealand/ (SOURCES.md, NORMS.md, REPORT.md).
import { t } from "../i18n.js";
import { GROUP, fmt } from "../norms.js";
import { LATE_BOUNDS } from "../late.js";
import { czechFurniture, TOWN_ART } from "../art.js";
import base, { CZ_CODE } from "./default.js";
import { cycleTrackLimits } from "./cycletrack.js";

// Norms (evaluation/new-zealand/NORMS.md): all guidance for new design (Waka Kotahi NZTA, Auckland Transport), read from the
// Auckland Transport Code of Practice 2013 and, for NZTA, only from secondary sources (its pages refuse automated readers): orange
// only, no red. Where no New Zealand figure was found (a turning lane, a bus lane shared with cycles, angled stalls, a stop platform),
// the Czech manual's basic width as a guide, said so ("zdroj nenalezen"). No tram (no street trams in the cities).
// Collectors and arterials (OSM tertiary and above: GROUP A to C) against local roads (D).
const NZ_MAIN = new Set(["A", "B", "C"]);
const roadClassOf = (s, segs) => s.roadClass ?? segs.find((x) => x.roadClass)?.roadClass;
const notFound = (w) => ({ min: 0, zaklad: w, why: t("country.nz.notFound", { w: `${fmt(w)} m` }) });
function limitsNZ(s, segs = [], i = -1) {
  const parking = [segs[i - 1], segs[i + 1]].find((x) => x?.type === "parking");
  switch (s.type) {
    case "sidewalk": case "sidewalk_bikes":
      return { min: 0, zaklad: 1.8, why: t("country.nz.footpath18") };
    case "shared_path":
      return notFound(2.5);
    case "lane": case "sharrow_lane": {
      if (s.turn) return notFound(2.5);
      // Table 16: 2.7 m in a local road, 3 m in a collector and an arterial (OSM class: derive.js osmGroup).
      const w = NZ_MAIN.has(GROUP[roadClassOf(s, segs)]) ? 3 : 2.7;
      return { min: 0, zaklad: w, why: t("country.nz.lane", { w: `${fmt(w)} m` }) };
    }
    case "bus":
      return { min: 0, zaklad: 3.2, why: t("country.nz.busLane32") };
    case "bus_bike":
      return notFound(4.25);
    case "cycle_lane": case "advisory_cycle_lane":
      if (parking && parking.orient !== "perpendicular" && parking.orient !== "angled") return { min: 0, zaklad: 1.8, why: t("country.nz.cycleLaneParking18") };
      return { min: 0, zaklad: 1.6, why: t("country.nz.cycleLane16") };
    case "cycle_track":
      return cycleTrackLimits(s, segs, i, { min: 0, zaklad: 2.1, why: t("country.nz.cycleTrack") }, { min: 0, zaklad: 3, why: t("country.nz.cycleTrack") });
    case "parking":
      return s.orient === "perpendicular" || s.orient === "angled" ? notFound(5) : { min: 0, zaklad: 1.9, why: t("country.nz.parallelParking19") };
    case "platform":
      return notFound(2);
    default:
      return null;
  }
}

// No drawings of its own (Bára decides later): the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));

/** @type {import("../types.js").Country} */
export default {
  ...base,
  code: "NZ",
  // The North and South Islands and Stewart Island (states-oceania.json "new_zealand", the OSM pack nz).
  bounds: LATE_BOUNDS.NZ,
  // Traffic keeps left (Land Transport (Road User) Rule 2004, clause 2.1).
  leftHand: true,
  // No width that must stay free beside a parked vehicle was found (the Road User Rule speaks of obstruction only; NORMS.md), so
  // the app's usual 3 m a direction. Clause 6.14: no stopping or parking on a footpath.
  freeLane: 3,
  halfKerbNote: (free, need) => t("country.nz.parkingHalfSidewalkOsm", { free, need }),
  parkGuess: true,
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsNZ,
  contraflow: () => null,
  tramBelt: () => [],
  // No sign row yet: NZTA lets its sign drawings be reproduced, but only the files of its own site are named (evaluation/new-zealand/
  // REPORT.md); nothing drawn, nothing offered in the design.
  signs: { dir: "signs-NZ", file: () => null, plate: () => null, label: (x, own, label) => label.replace(CZ_CODE, ""), drawable: () => false },
  bedOrtho: null,
  laneOrtho: "nz",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  art: { new_zealand: { ...czechFurniture, ...atPosts } },
  socialistLooks: false,
  search: ["photon-nz"],
};
