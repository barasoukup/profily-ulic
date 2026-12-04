// Estonia (EE; Bára 23. 11. 2026): what differs from the Czech rules of countries/default.js. Its sources are
// towns/estonia.js (ETAK's buildings), the Land and Spatial Development Board's orthophoto lanes-ortho.js "ee". Sources,
// norms and signs: evaluation/estonia/ (SOURCES.md, NORMS.md).
import { t } from "../i18n.js";
import { czechFurniture, TOWN_ART } from "../art.js";
import base, { CZ_CODE } from "./default.js";
import { cycleTrackLimits } from "./cycletrack.js";
import { GROUP, turnOnly } from "../norms.js";
import { estoniaDetails, estoniaLook } from "../house-looks.js";

// Norms (evaluation/estonia/NORMS.md D): the sidewalk of 1.5 m binding (the accessibility regulation of 2026 for new and
// rebuilt streets); the rest the street standard EVS 843:2016 (second hand: paid, unread) and Tallinn's guide, so only
// orange (min 0, as Lithuania's; hostile review 24. 11. 2026). No warning for parking (no figure found), a bus lane with
// bikes or a tram belt.
// The lane: 3 m (Tallinn's guide); 2.75 m is the standard's exceptional value, used only on local streets (OSM's
// residential, living_street, unclassified, service: GROUP D) and unknown ones.
const localStreet = (s, segs = []) => { const c = s.roadClass ?? segs.find((x) => x?.roadClass)?.roadClass; return !c || GROUP[c] === "D"; };
function limitsEE(s, segs = [], i = -1) {
  switch (s.type) {
    case "sidewalk":
      return { min: 1.5, zaklad: 2, why: t("country.ee.sidewalkLeast15") };
    case "sidewalk_bikes":
      return { min: 1.5, zaklad: 2.5, why: t("country.ee.sharedFootwayCycleTrack") };
    case "cycle_lane":
      return { min: 0, zaklad: 1.5, why: t("country.ee.cycleLane15") };
    case "cycle_track": {
      // The standard's figure for a track, whatever its direction; a half of a two-way track by the whole track
      // (countries/cycletrack.js; the review of 24. 11. 2026).
      const track = { min: 1.5, zaklad: 2.5, why: t("country.ee.cycleTrack25") };
      return cycleTrackLimits(s, segs, i, track, track);
    }
    case "bus":
      return { min: 0, zaklad: 3, why: t("country.ee.publicTransportLaneLeast") };
    case "lane": case "sharrow_lane":
      if (turnOnly(s)) return null;
      return localStreet(s, segs)
        ? { min: 0, zaklad: 2.75, why: t("country.ee.trafficLaneLocalStreet") }
        : { min: 0, zaklad: 3, why: t("country.ee.trafficLane3M") };
    default:
      return null;
  }
}

// The signs of the state EE (app/public/signs-EE/, README there; the signs regulation "Liiklusmärgid ja nende
// kasutamine"; Wikimedia Commons). Official texts are not protected (Autoriõiguse seadus § 5; the drawings read as part of
// them, NORMS.md C). Estonia's law has no pedestrian zone: the zone 381 with the footpath 432 (Commons' "386") stands
// for it, for Bára.
const EE_FILE = { b1: "311a", b11: "312", b8: "321", b30: "324", b28: "361", b29: "362", ip11a: "575a", disabled: "575d", ip12: "575g", ip14a: "511",
  ip20a: "525a", zone30: "381-351-30", ip26a: "573", ip27a: "386", c8a: "431", c9a: "435", c10a: "433", c7a: "432" };
const EE_CODE = { ...EE_FILE, zone30: "381", ip27a: "381" };
const EE_SPEEDS = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110];
function signFile(s, seg) {
  const dir = s.dir ?? seg?.dir;
  // 521 where the lane goes away (a one-way street), 331 where it comes towards the viewer (no entry); with cyclists in
  // contraflow 331 with the plate 891a and a bicycle (drawn in the file).
  if (s.k === "oneway") return dir === "backward" ? (s.plate === "contraflow" ? "331-plus-891a-kolo" : "331") : (s.plate === "contraflow" ? "521-plus-836" : "521");
  if (s.k === "b20a") return EE_SPEEDS.includes(s.v) ? `351-${s.v}` : null;
  if (s.k === "ip20a" && s.plate === "cycles_allowed") return "525b";
  // The pedestrians on their side (Bára 15. 11. 2026): 433 with them on the right, 434 on the left.
  if (s.k === "c10a") return s.walk === "left" ? "434" : "433";
  if (s.plate && !["parallel", "perpendicular", "angled", "contraflow"].includes(s.plate)) return null;
  return EE_FILE[s.k] || null;
}
// The one-way sign's label (signs.js gives the item no direction, only the drawing has the segment's): "521 / 331"
// as Finland's, unless the item says which.
const ONEWAY = { forward: "521", backward: "331" };
const signLabel = (x, own, label) => {
  const plate = x.plate === "contraflow" ? (x.dir === "backward" ? " + 891a" : x.dir === "forward" ? " + 836" : "") : "";
  const code = x.k === "oneway" ? (ONEWAY[x.dir] || "521 / 331") + plate : x.k === "b20a" ? "351" : x.k === "ip20a" && x.plate === "cycles_allowed" ? "525b"
    : x.k === "c10a" ? (x.walk === "left" ? "434" : "433") : EE_CODE[x.k];
  return code ? `${code} ${label.replace(CZ_CODE, "")}` : label.replace(CZ_CODE, "");
};

// No drawings of its own: the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));

/** @type {import("../types.js").Country} */
export default {
  ...base,
  code: "EE",
  oldHouse: "pitched",
  bounds: [21.6, 57.5, 28.3, 59.8],
  // Liiklusseadus § 21 (2) 7: 3 m only beside a continuous line; no general figure: 3 m a direction as elsewhere
  // (NORMS.md B1; for Bára). A car on the sidewalk only where a sign allows it, leaving 1.5 m (§ 20 (4)).
  freeLane: 3,
  halfKerbNote: (free, need) => t("country.ee.parkingHalfSidewalkOsm", { free, need }),
  parkGuess: true,
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsEE,
  contraflow: () => null,
  tramBelt: () => [],
  signs: { dir: "signs-EE", file: signFile, plate: () => null, label: signLabel, drawable: (x, seg) => !!signFile(x, seg) },
  bedOrtho: null,
  laneOrtho: "ee",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  art: { estonia: { ...czechFurniture, ...atPosts } },
  // Soviet panel estates are like the Czech ones (Lasnamäe, Mustamäe): panel houses and the blocks of the 1950s–60s
  // as in Czechia (Bára 23. 11. 2026).
  socialistLooks: true,
  search: ["inads"],
  // The regional looks of its old houses (house-looks.js, docs/house-types-europe.md; Bára 23. 11. 2026).
  houseLook: estoniaLook,
  houseDetails: estoniaDetails,
};
