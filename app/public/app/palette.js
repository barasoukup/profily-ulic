// The palette of parts to add in Návrh ("+ Přidat díl") and the hints of the types.
import { TYPES, DEFAULT_WIDTH } from "../types.js";
import { country } from "../city.js";
import { isHole } from "../profile.js";
import { t as tr, ucfirst } from "../i18n.js";
import { edited } from "./history.js";
import { placeNew } from "./holes.js";
import { pairTracks } from "./track-pair.js";
import { state, $, status, render } from "./state.js";

// What a part with a term for a name is, in plain words (Fable: for lay people as well as experts).
export const TYPE_HINTS = {
  swale: tr("app.shallowGrassedDitchRainwater"),
  infiltration_trench: tr("app.gravelFilledTrenchRainwater"),
  retention_basin: tr("app.basinHoldsRainwaterBack"),
  sharrow_lane: tr("app.trafficLaneBicycleSymbols"),
  advisory_cycle_lane: tr("app.cycleLaneBehindBroken"),
  cycle_lane: tr("app.cycleLaneBehindSolid"),
  tramway: tr("app.tracksOffCarriagewaySeparated"),
  tram_lane: tr("app.laneCarriagewayTramsOnly"),
  tram_mixed: tr("app.tracksLaneCarsUse"),
  shoulder: tr("app.edgeCarriagewayOutsideTraffic"),
  access_road: tr("app.narrowRoadHousesParking"),
  median: tr("app.stripBetweenDirectionsTraffic"),
  platform: tr("app.wherePeopleWaitBoard"),
  shared_space: tr("app.sharedSpaceHint"),
};
// Parts to add, grouped as people look for them.
const PALETTE_GROUPS = [
  [tr("app.walking"), ["sidewalk", "sidewalk_bikes", "platform"]],
  // The shared path is first a cycling path in the lists (Bára).
  [tr("app.cycling"), ["cycle_lane", "advisory_cycle_lane", "sharrow_lane", "cycle_track", "shared_path"]],
  [tr("app.carsBuses"), ["lane", "parking", "bus", "bus_bike", "access_road", "shoulder", "shared_space"]],
  [ucfirst(tr("app.tram")), ["tram_mixed", "tram_lane", "tramway"]],
  [tr("common.railway"), ["railway"]],
  [tr("app.greeneryOther"), ["green", "tree_row", "front_garden", "median", "paved_area", "outdoor_seating", "wall"]],
  [tr("app.rainwater"), ["swale", "infiltration_trench", "retention_basin", "water"]],
];
// The palette's groups with the types in none of them under "Další" (withUnknown: the editor's list also offers
// "Neurčeno", the palette does not add it).
export function paletteGroups(withUnknown = false) {
  const shown = new Set(PALETTE_GROUPS.flatMap(([, ks]) => ks));
  const rest = Object.keys(TYPES).filter((k) => !shown.has(k) && (withUnknown || k !== "unknown"));
  return [...PALETTE_GROUPS, [tr("app.more"), rest]].map(([t, ks]) => [t, ks.filter((k) => TYPES[k])]).filter(([, ks]) => ks.length);
}
// The palette folded into "+ Přidat díl" (Fable: 27 parts always under the card made two screens of it); once
// opened it stays open for the visit.
let paletteOpen = false;
export function renderPalette(p) {
  const pal = $("#palette");
  pal.replaceChildren();
  const box = pal.appendChild(Object.assign(document.createElement("details"), { open: paletteOpen }));
  box.ontoggle = () => { paletteOpen = box.open; };
  box.append(Object.assign(document.createElement("summary"), { className: "btn", textContent: tr("app.addPart") }));
  const hint = document.createElement("div");
  hint.className = "pal-note muted";
  const selSeg = p.segments[state.selected];
  hint.textContent = state.mode === "proposal" && isHole(selSeg) ? tr("app.newPartFillsSelected")
    : state.mode === "proposal" ? (state.selected === null ? tr("app.newPartGoesEmpty") : tr("app.newPartGoesRight"))
    : state.selected === null ? tr("app.newPartGoesEnd") : tr("app.newPartGoesRightSelected");
  box.append(hint);
  for (const [title, list] of paletteGroups()) {
    const group = Object.assign(document.createElement("div"), { className: "pal-group" });
    group.append(Object.assign(document.createElement("span"), { className: "pal-name", textContent: title }));
    for (const k of list) {
      const t = TYPES[k];
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.style.setProperty("--c", t.color);
      chip.textContent = t.label;
      if (TYPE_HINTS[k]) chip.title = TYPE_HINTS[k];
      chip.onclick = () => {
        const segs = p.segments, seg = { type: k, width: DEFAULT_WIDTH[k], source: "user" };
        if (t.directional) seg.dir = "forward";
        let at = state.selected === null ? segs.length : state.selected + 1;
        if (state.mode === "proposal" && segs.length) at = placeNew(segs, state.selected, seg);
        if (at < 0) { status(tr("app.noRoomNewPart"), "error"); return; }
        segs.splice(at, 0, seg);
        pairTracks(segs, at, !!country.leftHand);
        state.selected = at;
        edited();
        render();
      };
      group.append(chip);
    }
    box.append(group);
  }
}
