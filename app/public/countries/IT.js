// Italy (IT; Bára 23. 11. 2026): what differs from the Czech rules of countries/default.js. Only where an orthophoto has
// an open licence (states.json "italy"). Its sources are towns/italy.js (Bologna's road areas and buildings), the open
// orthophotos lanes-ortho.js "it". Sources, norms and signs: evaluation/italy/ (SOURCES.md, NORMS.md).
import { t } from "../i18n.js";
import { GROUP, turnOnly } from "../norms.js";
import { czechFurniture, TOWN_ART } from "../art.js";
import base, { CZ_CODE } from "./default.js";
import { mediterraneanDetails, mediterraneanLook, italyAfter, italyOldHouse } from "../house-looks.js";

// Norms (evaluation/italy/NORMS.md): the accessibility route 0.9 m binding (D.M. 236/1989 8.2.1 through D.P.R. 503/1996);
// the rest D.M. 5. 11. 2001 (binding for new roads, so only orange) and D.M. 557/1999 for cycling. No warning for a bus
// lane with bikes or a tram belt (no source found).
// The lane by the street's class (D.M. 5. 11. 2001 tab. 3.4.a, urban columns): the OSM class as the Codice's category is
// the app's reading (NORMS.md A3): motorway/trunk in a town as D "urbana di scorrimento" 3.25 m, primary/secondary as E
// "urbana di quartiere" 3.00 m, the rest as F "locale" 2.75 m. Residential zones are outside the table (chap. 1 and 3.5).
const IT_LANE_BY_GROUP = {
  A: { min: 0, zaklad: 3.25, why: t("country.it.laneUrbanArterialRoad") },
  B: { min: 0, zaklad: 3, why: t("country.it.laneUrbanCollectorStreet") },
};
const IT_LANE = { min: 0, zaklad: 2.75, why: t("country.it.laneLocalStreetCategory") };
const inZone = (segs, k) => (segs || []).some((x) => x?.signs?.some((g) => g.k === k));
function limitsIT(s, segs = [], i = -1) {
  switch (s.type) {
    case "sidewalk":
      return { min: 0.9, zaklad: 1.5, why: t("country.it.sidewalkAccessibleRouteLeast") };
    case "sidewalk_bikes": case "shared_path":
      // D.M. 557/1999 art. 4 c. 5: a shared path "adeguatamente incrementata" over the minima of art. 7, without a figure
      // (a recommendation): orange below the two-way cycle track's 2.5 m, no red.
      return { min: 0, zaklad: 2.5, why: t("country.it.sharedPathPedestriansCyclists") };
    case "cycle_lane":
      return { min: 1, zaklad: 1.5, why: t("country.it.oneWayCycleLane") };
    case "cycle_track": {
      // D.M. 557/1999 art. 7 c. 1: 1.50 m a lane, two lanes 1.25 m each (2.50 m); c. 2: 1.00 m on a short stretch. A track
      // without a direction is two-way (OSM's default for a cycleway); derive.js cycleTrack splits a wide two-way one in halves.
      if (!s.dir) return { min: 1, zaklad: 2.5, why: t("country.it.twoWayCycleTrack") };
      const half = [segs[i - 1], segs[i + 1]].some((x) => x?.type === "cycle_track" && x.dir && x.dir !== s.dir);
      return half ? { min: 1, zaklad: 1.25, why: t("country.it.halfTwoWayCycle") }
        : { min: 1, zaklad: 1.5, why: t("country.it.oneWayCycleLane") };
    }
    case "bus":
      // Binding only for new roads (as the sidewalk's 1.5 m): orange, not red (the review of 23. 11. 2026).
      return { min: 0, zaklad: 3.5, why: t("country.it.busLane35") };
    case "lane": case "sharrow_lane": {
      if (turnOnly(s) || inZone(segs, "ip26a")) return null;
      return IT_LANE_BY_GROUP[GROUP[s.roadClass ?? segs.find((x) => x?.roadClass)?.roadClass]] || IT_LANE;
    }
    case "parking":
      if (s.orient === "angled") return { min: 0, zaklad: 4.8, why: t("country.it.angledParking45Strip") };
      return s.orient === "perpendicular" ? { min: 0, zaklad: 5, why: t("country.it.perpendicularParkingStrip5") }
        : { min: 1.8, zaklad: 2, why: t("country.it.parallelParkingStrip2") };
    default:
      return null;
  }
}

// The signs of the state IT (app/public/signs-IT/, README there; the Regolamento of the Codice della strada, D.P.R.
// 495/1992, figures II.x; Wikimedia Commons). Texts of official acts are not protected (art. 5 of L. 633/1941), the
// figures read as part of them (NORMS.md C). Italy has no sign of a shared zone, a cycle street or a cycle zone; a
// reserved bus lane is a panel "Uso corsie" (II.337–340) Commons does not draw: no sign.
const IT_FILE = { b1: "II-46", b11: "II-58", b8: "II-55", b30: "II-54", b28: "II-75", b29: "II-74", ip11a: "II-76", disabled: "II-79a-invalidi", ip14a: "II-345-autostrada",
  ip15a: "II-314", zone30: "II-323a-30", ip26a: "II-318", ip27a: "II-320", c8a: "II-90", c9a: "II-92b", c10a: "II-92a", c7a: "II-88" };
const IT_CODE = { ...Object.fromEntries(Object.entries(IT_FILE).map(([k, v]) => [k, v.replace(/^II-(\d+)([a-z]?).*$/, (m, n, l) => `II.${n}${l ? `/${l}` : ""}`)])) };
const IT_SPEEDS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130];
function signFile(s, seg) {
  const dir = s.dir ?? seg?.dir;
  // II.349 where the lane goes away (a one-way street), II.47 where it comes towards the viewer (no entry); with cyclists
  // in contraflow II.47 with the plate II.4/b and a bicycle (drawn in the file).
  if (s.k === "oneway") return dir === "backward" ? (s.plate === "contraflow" ? "II-47-plus-II-4b" : "II-47") : "II-349";
  if (s.k === "b20a") return IT_SPEEDS.includes(s.v) ? `II-50-${s.v}` : null;
  // An area pedonale lets bikes in by itself (CdS art. 3 point 2; NORMS.md B3): no plate needed.
  if (s.k === "ip27a") return IT_FILE.ip27a;
  if (s.plate && !["parallel", "perpendicular", "angled", "contraflow"].includes(s.plate)) return null;
  return IT_FILE[s.k] || null;
}
// A one-way sign from the data has no direction of its own (signs.js; signFile takes the part's): the label names both
// figures then, as the Czech "IP 4b / B 2". II.58 bans "autoveicoli", not motorcycles (NORMS.md C2): its own name.
const onewayCode = (x) => (x.dir === "backward" ? "II.47" : x.dir === "forward" ? "II.349" : "II.349 / II.47") + (x.plate === "contraflow" && x.dir !== "forward" ? " + II.4/b" : "");
const signLabel = (x, own, label) => {
  if (x.k === "b11") return `${IT_CODE.b11} ${t("country.it.noEntryCarsMotorcycles")}`;
  const code = x.k === "oneway" ? onewayCode(x) : x.k === "b20a" ? "II.50" : IT_CODE[x.k];
  return code ? `${code} ${label.replace(CZ_CODE, "")}` : label.replace(CZ_CODE, "");
};

// No drawings of its own: the neutral vehicles of generic/, the Czech furniture, the Austrian stop posts.
const atPosts = Object.fromEntries(["stop-post-left", "stop-post-right", "stop-post-tram-left", "stop-post-tram-right"].map((k) => [k, `../austria/${TOWN_ART[k]}`]));

/** @type {import("../types.js").Country} */
export default {
  ...base,
  code: "IT",
  oldHouse: italyOldHouse,
  bounds: [6.6, 35.4, 18.6, 47.1],
  // Codice della strada art. 157 c. 4 gives 3 m free only beside a car parked on the left of a one-way street; the law has
  // no figure for a two-way street. 3 m a direction is the app's convention, as in every state (Bára 23. 11. 2026;
  // NORMS.md B1), not the law's. Parking on the sidewalk banned (art. 158 c. 1 h) but where signs allow it.
  freeLane: 3,
  halfKerbNote: (free, need) => t("country.it.parkingHalfSidewalkOsm", { free, need }),
  parkGuess: true,
  parkByCycleLane: true,
  roadClassFromOsm: true,
  limits: limitsIT,
  contraflow: () => null,
  tramBelt: () => [],
  signs: { dir: "signs-IT", file: signFile, plate: () => null, label: signLabel, drawable: (x, seg) => !!signFile(x, seg) },
  bedOrtho: null,
  laneOrtho: "it",
  orthoEstimate: true,
  besideMax: 25,
  panorama: false,
  art: { italy: { ...czechFurniture, ...atPosts } },
  search: ["photon-it"],
  // The regional looks of its old houses (house-looks.js, docs/house-types-europe.md; Bára 23. 11. 2026).
  houseLook: mediterraneanLook({ after: italyAfter }),
  houseDetails: mediterraneanDetails(),
};
