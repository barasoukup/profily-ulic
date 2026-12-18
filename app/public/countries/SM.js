// San Marino (SM; Bára 18. 12. 2026): its own road traffic law, Italy's rules copied (countries/IT.js), AGEA's orthophoto 2023 (ortho/sources/it.js);
// its boundary is the hole of ISTAT's Italy (tools/build_boundaries.mjs). Only the law's sentence is its own.
import { t } from "../i18n.js";
import IT from "./IT.js";

/** @type {import("../types.js").Country} */
export default {
  ...IT,
  code: "SM",
  bounds: [12.40, 43.89, 12.52, 44.0],
  halfKerbNote: (free, need) => t("country.sm.parkingHalfSidewalkOsm", { need }),
  // The rest as in Italy, named here as the states' test asks (each state says its own).
  freeLane: IT.freeLane,
  parkGuess: IT.parkGuess,
  laneOrtho: IT.laneOrtho,
  bedOrtho: IT.bedOrtho,
  panorama: IT.panorama,
  signs: IT.signs,
  limits: IT.limits,
  contraflow: IT.contraflow,
  tramBelt: IT.tramBelt,
};
