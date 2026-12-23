// The palette of parts to add in Návrh ("+ Přidat díl") and the hints of the types.
import { TYPES, DEFAULT_WIDTH, partLabel } from "../types.js";
import { country } from "../city.js";
import { isHole } from "../profile.js";
import { t as tr, ucfirst, list as listed } from "../i18n.js";
import { edited } from "./history.js";
import { mergeHoles } from "./holes.js";
import { addTram, parkingToCycleLanes, parkingToTrees } from "./quick.js";
import { placeNew } from "./room.js";
import { told } from "./outcome.js";
import { pairTracks } from "./track-pair.js";
import { state, $, status, render, fmtM } from "./state.js";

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
// What an edit made narrower or took away, for the line above the profile: "Parkovací pruh 2,10 m, Chodník 0,40 m".
function lessOf(before, after) {
  // A lane the trams share with the cars is still a lane, nobody lost it.
  const name = (s) => (s.type === "tram_mixed" ? TYPES.lane.label : partLabel(s));
  const count = (segs) => segs.reduce((m, s) => (isHole(s) ? m : m.set(name(s), (m.get(name(s)) || 0) + s.width)), new Map());
  const now = count(after);
  return [...count(before)].map(([label, w]) => [label, w - (now.get(label) || 0)]).filter(([, d]) => d >= 0.05).map(([label, d]) => `${label} ${fmtM(d)}`);
}
function done(p, before, selected) {
  state.selected = selected;
  edited();
  render();
  const less = lessOf(before, p.segments);
  const text = less.length ? tr("app.roomTakenFrom", { parts: listed(less) }) : "";
  status(text, "ok");
  told(text);
}
const parked = (segs) => segs.reduce((w, s) => w + (s.type === "parking" ? s.width : 0), 0);
// Adds a part of type k to the design (trial: only tries it). False: no room.
function add(p, k, { dropParking = false, trial = false } = {}) {
  const segs = p.segments, before = segs.map((s) => ({ ...s })), leftHand = !!country.leftHand;
  const at = placeNew(segs, state.selected, { type: k, width: DEFAULT_WIDTH[k], source: "user" }, { leftHand, street: state.cut, dropParking });
  if (at < 0) return false;
  if (trial) return true;
  pairTracks(segs, at, leftHand);
  done(p, before, at);
  return true;
}
// The quick edits, only those the street has something for (quick.js).
const QUICK = [[tr("app.quickCycleLanes"), parkingToCycleLanes], [tr("app.quickTrees"), parkingToTrees], [tr("app.quickTram"), addTram]];
function quickRow(p) {
  const row = Object.assign(document.createElement("div"), { className: "pal-group quick" });
  for (const [title, edit] of QUICK) {
    const segs = edit(p.segments, state.selected, { leftHand: !!country.leftHand, street: state.cut });
    if (!segs) continue;
    // An edit that takes parking though its name does not say it (a tram) says so before the click.
    const takes = edit === addTram && parked(p.segments) - parked(segs) > 0.5;
    const chip = Object.assign(document.createElement("button"), { className: "chip", textContent: takes ? tr("app.quickTakesParking", { name: title }) : title });
    // What it would cost, before the click (the pointer over it).
    chip.title = tr("app.roomTakenFrom", { parts: listed(lessOf(p.segments, segs)) });
    chip.onclick = () => {
      const before = p.segments;
      p.segments = segs;
      mergeHoles(segs);
      done(p, before, null);
    };
    row.append(chip);
  }
  if (row.children.length) row.prepend(Object.assign(document.createElement("span"), { className: "pal-name", textContent: tr("app.quickEdits") }));
  return row;
}
export function renderPalette(p) {
  const pal = $("#palette");
  pal.replaceChildren();
  pal.append(quickRow(p));
  const box = pal.appendChild(Object.assign(document.createElement("details"), { open: paletteOpen }));
  box.ontoggle = () => { paletteOpen = box.open; };
  box.append(Object.assign(document.createElement("summary"), { className: "btn", textContent: tr("app.addPart") }));
  const hint = document.createElement("div");
  hint.className = "pal-note muted";
  hint.textContent = isHole(p.segments[state.selected]) ? tr("app.newPartFillsSelected") : state.selected === null ? tr("app.newPartGoesEmpty") : tr("app.newPartGoesRight");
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
        if (add(p, k)) return;
        // No room: only with the parking gone? Then the visitor decides, here where they clicked.
        if (!add({ segments: p.segments.map((s) => ({ ...s })) }, k, { dropParking: true, trial: true })) { status(tr("app.noRoomNewPart"), "error"); return; }
        const drop = Object.assign(document.createElement("button"), { textContent: tr("app.dropParkingAdd") });
        drop.onclick = () => add(p, k, { dropParking: true });
        hint.replaceChildren(tr("app.noRoomOnlyParking", { name: t.label }), " ", drop);
        hint.scrollIntoView({ block: "nearest" });
      };
      group.append(chip);
    }
    box.append(group);
  }
}
