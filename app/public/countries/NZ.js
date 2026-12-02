// New Zealand (NZ; Bára 1. 12. 2026): what differs from the Czech rules of countries/default.js. Traffic keeps LEFT (leftHand:
// derive.js reads the directions of a two-way roadway the other way round, every part in place, as Cyprus and Malta). Its sources
// are towns/newzealand.js (the estimate, Wellington's kerb lines), LINZ's aerial imagery lanes-ortho.js "nz" (with the app's key).
// Loaded with a cut there (late.js, oceania.js). Sources and norms: evaluation/new-zealand/ (SOURCES.md, NORMS.md, REPORT.md).
import { t } from "../i18n.js";
import { GROUP, fmt, turnOnly } from "../norms.js";
import { LATE_BOUNDS } from "../late.js";
import { czechFurniture, ownArt, TOWN_ART } from "../art.js";
import { northAmericaLook, northAmericaDetails, NA_DOWNTOWNS } from "../house-looks-america.js";
import { inOldTown, placeOf } from "../house-looks.js";
import { offOf } from "../flags.js";
import base, { CZ_CODE } from "./default.js";
import { cycleTrackLimits } from "./cycletrack.js";

// Norms (evaluation/new-zealand/NORMS.md): all guidance for new design (Waka Kotahi NZTA, Auckland Transport), read from the
// Auckland Transport Code of Practice 2013 and, for NZTA, only from secondary sources (its pages refuse automated readers): orange
// only, no red. Where no New Zealand figure was found (a turning lane, a bus lane shared with cycles, angled stalls, a stop platform),
// the Czech manual's basic width as a guide, said so ("zdroj nenalezen"). No tram (no street trams in the cities).
// Collectors and arterials (OSM tertiary and above: GROUP A to C) against local roads (D).
const NZ_MAIN = new Set(["A", "B", "C"]);
const roadClassOf = (s, segs) => s.roadClass ?? segs.find((x) => x.roadClass)?.roadClass;
const notFound = (w) => ({ min: 0, zaklad: w, why: t("country.nz.notFound", { w: fmt(w) }) });
function limitsNZ(s, segs = [], i = -1) {
  const parking = [segs[i - 1], segs[i + 1]].find((x) => x?.type === "parking");
  switch (s.type) {
    case "sidewalk": case "sidewalk_bikes":
      return { min: 0, zaklad: 1.8, why: t("country.nz.footpath18") };
    case "shared_path":
      return notFound(2.5);
    case "lane": case "sharrow_lane": {
      if (turnOnly(s)) return notFound(2.5);
      // Table 16: 2.7 m in a local road, 3 m in a collector and an arterial (OSM class: derive.js osmGroup).
      const w = NZ_MAIN.has(GROUP[roadClassOf(s, segs)]) ? 3 : 2.7;
      return { min: 0, zaklad: w, why: t("country.nz.lane", { w: fmt(w) }) };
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

// The signs of the state NZ (app/public/signs-NZ/, README there; NZTA Traffic Control Devices Manual, sign specifications, the
// Commons redrawings licensed NZTA-Sign-Spec; Bára 2. 12. 2026). The file is the NZTA code (R4-7-1 = R4-7.1). What NZ has no
// drawing of here is null: no sign for no parking by itself (R6-70 is only a symbol of other signs), for parking without a time or
// a class (unsigned in NZ), for a zone of 30 or a living street, for no motor vehicles, nor a frontal one-way (R3-12 stands along
// the street), and a plate "except access" (R3-5.3 says authorised vehicles).
const NZ_FILE = { b1: "R3-4", b8: "R5-1", b30: "R5-2", b28: "R6-10", ip14a: "A41-1", c8a: "R4-9-1", c9a: "R4-11", c7a: "R5-5", ip27a: "R5-5",
  shared_zone: "A40-7", disabled: "R6-55" };
const NZ_CODE = { b1: "R3-4", b8: "R5-1", b30: "R5-2", b28: "R6-10", ip14a: "A41-1", c8a: "R4-9.1", c9a: "R4-11", c7a: "R5-5", ip27a: "R5-5",
  shared_zone: "A40-7", disabled: "R6-55", b20a: "R1-1" };
const NZ_SPEEDS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110];
function signFile(s, seg) {
  const dir = s.dir ?? seg?.dir;
  // R3-4 where the lane comes towards the viewer, with R3-5.2 "except cycles" for contraflow cyclists; where it goes away
  // there is no frontal sign.
  if (s.k === "oneway") return dir === "backward" ? (s.plate === "contraflow" ? "R3-4-plus-R3-5-2" : "R3-4") : null;
  if (s.k === "b20a") return NZ_SPEEDS.includes(s.v) ? `R1-1-${s.v}` : null;
  // R4-7 (without "only") lets cycles into the bus lane, R4-7.1 reserves it for buses.
  if (s.k === "ip20a") return s.plate === "cycles_allowed" ? "R4-7" : s.plate ? null : "R4-7-1";
  if (s.k === "c10a") return s.walk === "left" ? "R4-11-1" : "R4-11-2";
  if (s.plate) return null;
  return NZ_FILE[s.k] || null;
}
const signLabel = (x, own, label) => {
  const code = x.k === "oneway" ? (x.dir === "backward" ? (x.plate === "contraflow" ? "R3-4 + R3-5.2" : "R3-4") : "")
    : x.k === "ip20a" ? (x.plate === "cycles_allowed" ? "R4-7" : "R4-7.1") : x.k === "c10a" ? (x.walk === "left" ? "R4-11.1" : "R4-11.2") : NZ_CODE[x.k];
  // R3-4 is "No entry" (Fable 2. 12. 2026: the Czech B 1's "No vehicles" under it was not what it says).
  const name = x.k === "b1" ? t("signs.noEntry") : label.replace(CZ_CODE, "");
  return code ? `${code} ${name}` : name;
};

// No drawings of its own (Bára decides later): the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));

// Own drawings (Bára 2. 12. 2026, evaluation/new-zealand/art/): a Wellington-style slatted bench and a plain galvanised LED street
// light for the whole state, each city's bus in its operator's colours (Auckland AT Metro, Wellington Metlink, Christchurch Metro).
const nzArt = { ...czechFurniture, ...atPosts, "bench-center": "../new-zealand/bench-center",
  "lamp-modern-left": "../new-zealand/lamp-left", "lamp-modern-right": "../new-zealand/lamp-right" };
const BUSES = ["bus-inbound", "bus-outbound"];

// The floors of a house NZ's data say nothing about (Bára's test of 2. 12. 2026: Christchurch, Picton Avenue, a ground-floor hall drawn
// as a four-storey brick block; Napier, Dalton Street, an office of five floors): the tall looks' defaults (4–5 floors, North
// American downtowns) belong in the CBDs (house-looks-america.js NA_DOWNTOWNS) only; outside them a house of no known floors is
// low, one floor for a big footprint (a hall, a shop, a shed), else two. Floors, height or a flat's own kind in OSM decide as
// before. ?off=nzlowfloors.
const off = offOf("PROFILY_OPTS");
const NZ_TALL_LOOKS = new Set(["brickblock", "slab", "podium", "tenement", "glasstower", "office_block"]);
const NZ_FLATS = new Set(["apartments", "dormitory", "condominium", "hotel"]);
const NZ_BIG_FOOTPRINT = 450; // m²
const lowRise = (info) => !off("nzlowfloors") && !inOldTown(NA_DOWNTOWNS, placeOf(info)) && !NZ_FLATS.has(info?.type);
function nzHouseLook(style, info, n, city) {
  const look = northAmericaLook(style, info, n, city);
  // A big building of no known kind, floors or office use is a hall or a shop, not the brick apartment block.
  return look === "brickblock" && !n && !info?.type && !info?.office && info?.footprint > NZ_BIG_FOOTPRINT && lowRise(info) ? "stripmall" : look;
}
const nzHouseFloors = (info, look) => (NZ_TALL_LOOKS.has(look) && lowRise(info) ? (info?.footprint > NZ_BIG_FOOTPRINT ? 1 : 2) : undefined);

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
  // No cars on the footpath (Rule 6.14, halfKerbNote above): the model's estimate reads cars standing at a green strip or the
  // sidewalk (Auckland, Picton Street: "half on the sidewalk") as roadway cars only. ?off=nzkerbpark.
  parkOnKerb: false,
  // Kerbside parking is allowed on any NZ road unless signed otherwise (Land Transport (Road User) Rule 2004 part 6: only
  // stopping on a footpath, a cycle lane, near junctions and crossings is banned; broken yellow lines and clearways mark the
  // exceptions), and collectors and arterials of the towns (OSM tertiary, secondary: Picton Avenue, Wakefield Street)
  // carry parked cars along the unmarked kerb. Bára's test of 2. 12. 2026: a leftover of 3-5 m on those was drawn as a "hard
  // strip" (shoulder). So the estimate runs on them as in the USA; primary and trunk roads stay out (clearways, no kerb
  // parking). ?off=nzparkroads.
  parkGuessRoads: new Set(["residential", "unclassified", "tertiary", "secondary"]),
  parkGuessRoadsSwitch: "nzparkroads",
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsNZ,
  contraflow: () => null,
  tramBelt: () => [],
  signs: { dir: "signs-NZ", file: signFile, plate: () => null, label: signLabel, drawable: (x, seg) => !!signFile(x, seg) },
  bedOrtho: null,
  laneOrtho: "nz",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  art: { new_zealand: nzArt, auckland: { ...nzArt, ...ownArt(BUSES) }, wellington: { ...nzArt, ...ownArt(BUSES) },
    christchurch: { ...nzArt, ...ownArt(BUSES) } },
  socialistLooks: false,
  // OSM's living_street is the shared zone of the Road User Rule (sign A40-7 "Shared zone"; Bára 2. 12. 2026).
  livingStreet: "shared",
  // The houses (Bára 2. 12. 2026: the Central European house of the 19th century does not fit): North America's looks and
  // drawings (house-looks-america.js; the timber villa, the main-street shop, offices in the CBDs of NA_DOWNTOWNS).
  houseLook: nzHouseLook,
  houseDetails: northAmericaDetails,
  houseFloors: nzHouseFloors,
  search: ["photon-nz"],
};
