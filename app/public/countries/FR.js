// France (FR; Bára 22. 11. 2026): what differs from the Czech rules of countries/default.js. Its sources are
// towns/france.js (Paris's Plan de voirie, IGN's BD TOPO), IGN's orthophoto lanes-ortho.js "fr". Sources, norms and
// signs: evaluation/france/ (SOURCES.md, NORMS.md, ab/).
import { t } from "../i18n.js";
import { czechFurniture, ownArt, TOWN_ART } from "../art.js";
import base, { CZ_CODE } from "./default.js";
import { franceDetails, franceLook } from "../house-looks.js";
import { turnOnly } from "../norms.js";

// Norms (evaluation/france/NORMS.md): France has no binding national table of widths beyond accessibility (the arrêté
// of 15. 1. 2007 on the accessibility of streets: a sidewalk's free passage 1.4 m, 1.2 m where nothing stands beside
// it). Cycling by CEREMA's national recommendations (second hand: the ministry's annex and Paris's guide citing them)
// and Paris's guide of 2023; parking by Paris's guide; lanes by Grand Lyon's reference of 2010, only as the base
// (orange; Lyon's is a city's figure). No warning for a bus lane alone, a tram belt (no source found) or angled parking.
const lanes = (segs) => segs.filter((x) => x.type === "lane" || x.type === "sharrow_lane");
function limitsFR(s, segs) {
  switch (s.type) {
    case "sidewalk": case "sidewalk_bikes":
      // 1.2 m only with no wall nor obstacle on either side (de part et d'autre): a sidewalk at a facade has one (the
      // hostile review); the arrêté as published in 2007, a later amendment not verified (NORMS.md).
      return { min: 1.4, zaklad: 1.8, why: t("country.fr.sidewalkLeast14") };
    case "shared_path":
      return { min: 0, zaklad: 3, why: t("country.fr.greenwayVoieVertePedestrians") };
    case "cycle_track":
      return { min: 1.6, zaklad: 2, why: t("country.fr.oneWayCycleTrack") };
    case "cycle_lane":
      // Paris's 1 m is for a short stretch only (the hostile review): Lyon's 1.2 m as the minimum.
      return { min: 1.2, zaklad: 1.5, why: t("country.fr.cycleLane15") };
    case "bus_bike":
      return { min: 3, zaklad: 3.2, why: t("country.fr.sharedBusCycleLane") };
    case "lane": case "sharrow_lane": {
      if (turnOnly(s)) return null;
      const L = lanes(segs), oneway = L.length > 0 && L.every((x) => (x.dir ?? "forward") === (L[0].dir ?? "forward"));
      // Two lanes or more one way: Grand Lyon's 2.5 m (double voie; the hostile review).
      if (oneway && L.length >= 2) return { min: 0, zaklad: 2.5, why: t("country.fr.laneMultiLaneOne") };
      return oneway ? { min: 0, zaklad: 3, why: t("country.fr.laneOneWayStreet") }
        : { min: 0, zaklad: 2.75, why: t("country.fr.laneTwoWayStreet") };
    }
    case "parking":
      if (s.orient === "angled") return null;
      return s.orient === "perpendicular" ? { min: 4.5, zaklad: 5, why: t("country.fr.perpendicularParkingLength5") }
        : { min: 1.8, zaklad: 2, why: t("country.fr.parallelParking25") };
    default:
      return null;
  }
}

// The signs of the state FR (app/public/signs-FR/, README there; arrêté of 24. 11. 1967 on the signs of roads and
// motorways; Wikimedia Commons). Official works as in Luxembourg (Bára 21. 11. 2026: "značky jsou úřední dílo"; for France
// 23. 11. 2026: "Značky jsou volně"): the
// CC BY-SA of a redrawing on Commons is not credited. France has no sign of a cycle street, a paid zone or a path
// split between walkers and cyclists; no plate for the disabled's parking without "SAUF" (left out).
const FR_FILE = { b1: "B0", b11: "B7b", b8: "B9b", b30: "B9a", b28: "B6d", b29: "B6a1", ip11a: "C1a", ip14a: "C207", ip15a: "C107", ip20a: "B27a",
  zone30: "B30-30", shared_zone: "B52", ip27a: "B54", c8a: "B22a", c9a: "C115", c7a: "B22b" };
const FR_CODE = { ...FR_FILE, zone30: "B30" };
const FR_SPEEDS = [20, 30, 50, 70, 80, 90, 110, 130];
function signFile(s, seg) {
  const dir = s.dir ?? seg?.dir;
  // C12 where the lane goes away (a one-way street), B1 where it comes towards the viewer (no entry); with cyclists in
  // contraflow B1 with the plate M9v2 "sauf cyclistes" (drawn in the file).
  if (s.k === "oneway") return dir === "backward" ? (s.plate === "contraflow" ? "B1-plus-M9" : "B1") : "C12";
  if (s.k === "b20a") return FR_SPEEDS.includes(s.v) ? `B14-${s.v}` : null;
  if (s.plate && !["parallel", "perpendicular", "angled", "contraflow"].includes(s.plate)) return null;
  return FR_FILE[s.k] || null;
}
const signLabel = (x, own, label) => {
  const code = x.k === "oneway" ? (x.dir === "backward" ? "B1" + (x.plate === "contraflow" ? " + M9v2" : "") : "C12") : x.k === "b20a" ? "B14" : FR_CODE[x.k];
  return code ? `${code} ${label.replace(CZ_CODE, "")}` : label;
};

// No drawings of its own (as Belgium): the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));

/** @type {import("../types.js").Country} */
export default {
  ...base,
  code: "FR",
  // IGN's cadastre (API carto) without a use: the street ends at the edge of the parcels under its own surfaces (towns/parcels.js;
  // derive/parcel-edge.js, ?off=parcelend; Bára 13. 12. 2026).
  streetParcels: "fr",
  oldHouse: "stenstad",
  bounds: [-5.2, 41.3, 9.6, 51.1],
  // Code de la route R417-10 and R417-11: no free width beside parked cars in figures (only "gêner le moins possible"
  // and a continuous line that the others would have to cross); a car on the sidewalk or a cycle lane is "très
  // gênant" (R417-11 I 8°). As Luxembourg and Poland (Bára 21. 11. 2026: with no general free width parking is
  // allowed almost everywhere): the lanes beside the cars stay drivable, 3 m at least.
  freeLane: 3,
  // A living street is a zone de rencontre (R110-2 of the Code de la route, sign B52): a shared zone (Bára 29. 11. 2026).
  livingStreet: "shared",
  lawNeed: (oneway, lanes, minLane) => Math.max(3, minLane * Math.max(oneway ? 1 : 2, lanes)),
  halfKerbNote: (free, need) => t("country.fr.parkingHalfSidewalkOsm", { need }),
  parkGuess: true,
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsFR,
  contraflow: () => null,
  tramBelt: () => [],
  signs: { dir: "signs-FR", file: signFile, plate: () => null, label: signLabel, drawable: (x, seg) => !!signFile(x, seg) },
  bedOrtho: null,
  laneOrtho: "fr",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  // Paris its own bus (RATP's Heuliez GX 337 in the livery of Île-de-France Mobilités, paris/; Bára 1. 12. 2026), its
  // trams the neutral ones (they run mostly on the outskirts).
  art: { france: { ...czechFurniture, ...atPosts }, paris: { ...czechFurniture, ...atPosts, ...ownArt(["bus-inbound", "bus-outbound"]) } },
  search: ["geopf"],
  // The regional looks of its old houses (house-looks.js, docs/house-types-europe.md; Bára 23. 11. 2026).
  houseLook: franceLook,
  houseDetails: franceDetails,
};
