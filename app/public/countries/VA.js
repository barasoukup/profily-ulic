// The Vatican City (VA; Bára 18. 12. 2026): Italy's rules copied (countries/IT.js), AGEA's orthophoto 2023 (ortho/sources/it.js);
// its boundary is the hole of ISTAT's Italy (tools/build_boundaries.mjs). Only the law's sentence is its own.
import { t } from "../i18n.js";
import IT from "./IT.js";

/** @type {import("../types.js").Country} */
export default {
  ...IT,
  code: "VA",
  bounds: [12.44, 41.73, 12.67, 41.91],
  halfKerbNote: (free, need) => t("country.va.parkingHalfSidewalkOsm", { need }),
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
