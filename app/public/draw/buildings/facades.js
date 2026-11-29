// The windows and the ground floor, by the look (the groups of looks are in facades-*.js).
import { drawChurchFacade, drawFactoryFacade, drawGarageFacade, drawHallFacade, drawOfficeFacade, drawSchoolFacade } from "./facades-halls.js";
import { drawFunctionalistFacade, drawModernFacade, drawPanelFacade, drawPostwarFacade } from "./facades-flats.js";
import { drawTownFacade } from "./facades-town.js";

// The windows and the ground floor, by the look.
const FACADES = { factory: drawFactoryFacade, hall: drawHallFacade, office: drawOfficeFacade, modern: drawModernFacade, functionalist: drawFunctionalistFacade,
  postwar: drawPostwarFacade, panel: drawPanelFacade, church_house: drawChurchFacade, garage_house: drawGarageFacade, school_house: drawSchoolFacade, town: drawTownFacade };
function facadeLook({ factory, style, office, kind }) {
  if (factory) return "factory";
  if (style === "hall") return "hall";
  if (office) return "office";
  if (["modern", "functionalist", "postwar", "panel"].includes(style)) return style;
  return ["church_house", "garage_house", "school_house"].includes(kind) ? kind : "town";
}
// Windows and the ground floor. A panel house and a school keep their windows (and columns) for a set-back floor
// (setBack(z of the floor, n, its front): below).
export function drawFacade(hs) {
  hs.setBack = null;
  FACADES[facadeLook(hs)](hs);
}
