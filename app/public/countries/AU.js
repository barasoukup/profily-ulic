// Australia (AU; Bára 17. 12. 2026): what differs from the Czech rules of countries/default.js. Only the City of Melbourne is covered
// (states-australia.json "australia"; the rest is closed_au); its sources are towns/australia.js (the city's surface map and building
// footprints), no orthophoto. Traffic keeps LEFT (leftHand, as New Zealand). Loaded with a cut there (late.js, australia.js).
// Sources and norms: evaluation/australia/ (SOURCES.md, NORMS.md, REPORT.md).
import { t } from "../i18n.js";
import { norm } from "../norm-text.js";
import { northAmericaLook, northAmericaDetails } from "../house-looks-america.js";
import { LATE_BOUNDS } from "../late.js";
import { czechFurniture, TOWN_ART } from "../art.js";
import base, { CZ_CODE, lawNote } from "./default.js";
import { cycleTrackLimits } from "./cycletrack.js";

// Norms (evaluation/australia/NORMS.md): guidance for new design, and the app reads existing streets, so orange only, no red. Only
// what was read in an original: the City of Melbourne's Bike Lane Design Guidelines (2019), Victoria's Infrastructure Design Manual
// (4.4.2) and Yarra Trams' platform standard. Nothing for a plain traffic lane, a bus lane, a turning lane, a two-way cycle track nor
// angled stalls: Austroads' guides and AS 2890.5 are paid for, VicRoads' pages refuse automated readers.
const BIKE = "City of Melbourne, Bike Lane Design Guidelines 2019", IDM = "Infrastructure Design Manual (Victoria, new subdivisions) 4.4.2";
function limitsAU(s, segs = [], i = -1) {
  switch (s.type) {
    case "sidewalk": case "sidewalk_bikes":
      return { min: 0, zaklad: 1.5, why: norm("sidewalk", [["min", 1.5]], [IDM, ["chapter", "13.3"]]) };
    case "shared_path":
      return { min: 0, zaklad: 2.5, why: norm("sharedPath", [["min", 2.5]], [IDM, ["chapter", "13.3"]]) };
    case "cycle_lane": case "advisory_cycle_lane":
      return { min: 0, zaklad: 1.8, why: norm("cycleLane", [["min", 1.8]], [BIKE, ["table", "8"]]) };
    case "cycle_track":
      return cycleTrackLimits(s, segs, i, { min: 0, zaklad: 1.8, why: norm("oneWayCycleTrack", [[null, [1.8, 3]]], [BIKE, ["table", "3"]]) }, null);
    case "parking":
      return s.orient === "perpendicular" || s.orient === "angled" ? null : { min: 0, zaklad: 2.2, why: norm("parallelParking", [[null, 2.2]], [BIKE, ["table", "3"]]) };
    case "platform":
      return { min: 0, zaklad: 3.1, why: t("country.au.tramPlatform") };
    default:
      return null;
  }
}

// The signs of the state AU (app/public/signs-AU/, README there; AS 1742, the redrawings of Commons in the public domain). The file is
// the code of AS 1742 (R4-1-50 = R4-1 with 50). What has no public-domain drawing is null: the bus lane R7-1-1, the cycle path
// R8-1, the separated path R8-3 and the shared zone R4-4 (CC BY), a car park, a motorway; a one-way street seen along has none.
const AU_CODE = { b1: "R2-4", b8: "R6-10-3", b30: "R6-15", b28: "R5-35", b29: "R5-40", c9a: "R8-2" };
const AU_SPEEDS = new Set([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]);
function signFile(s, seg) {
  if (s.k === "b20a") return AU_SPEEDS.has(s.v) ? `R4-1-${s.v}` : null;
  if (s.plate) return null;
  if (s.k === "oneway") return (s.dir ?? seg?.dir) === "backward" ? "R2-4" : null;
  return AU_CODE[s.k] || null;
}
function signLabel(x, own, label) {
  const code = x.k === "oneway" ? (x.dir === "backward" ? "R2-4" : "") : x.k === "b20a" ? "R4-1" : AU_CODE[x.k];
  const name = x.k === "b1" ? t("signs.noEntry") : label.replace(CZ_CODE, ""); // (R2-4 is "No entry", as New Zealand's)
  return code ? `${code} ${name}` : name;
}

// No drawings of its own (Bára decides later): the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts, the
// bench and the street light of New Zealand.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));
const auArt = { ...czechFurniture, ...atPosts, "bench-center": "../new-zealand/bench-center",
  "lamp-modern-left": "../new-zealand/lamp-left", "lamp-modern-right": "../new-zealand/lamp-right" };

/** @type {import("../types.js").Country} */
export default {
  ...base,
  code: "AU",
  oldHouse: "brickblock",
  // The City of Melbourne (states-australia.json "australia", the OSM pack au_mel).
  bounds: LATE_BOUNDS.AU,
  // Traffic keeps left (Road Safety Road Rules 2017 (Vic), rules 129 to 132).
  leftHand: true,
  // The register of bays does not hold every kerb with parking: OSM's own parking stays where it has none.
  kerbRegisterOpen: true,
  // Rule 208 (7): at least 3 m of the road beside a parked vehicle. Rule 197 (1): no stopping on a footpath, a shared path or a nature
  // strip, so the estimate puts no cars on the kerb.
  freeLane: 3,
  halfKerbNote: lawNote("Road Safety Road Rules 2017 (Vic), r. 208"),
  parkGuess: true,
  // Cars stand along the collectors and main streets too, where the register of bays is not complete (Mapillary: Boundary Road, 17. 12. 2026).
  parkGuessRoads: new Set(["residential", "unclassified", "tertiary", "secondary"]),
  parkOnKerb: false,
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsAU,
  contraflow: () => null,
  tramBelt: () => [],
  signs: { dir: "signs-AU", file: signFile, plate: () => null, label: signLabel, drawable: (x, seg) => !!signFile(x, seg) },
  bedOrtho: null,
  laneOrtho: "none",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  art: { australia: auArt, melbourne: auArt },
  socialistLooks: false,
  livingStreet: "shared",
  // The houses: North America's looks and drawings (the terrace, the main-street shop, towers in the centre), as New Zealand's.
  houseLook: northAmericaLook,
  houseDetails: northAmericaDetails,
  search: ["photon-au"],
};
