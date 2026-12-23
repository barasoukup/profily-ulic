// The cut on the page: the core (cut-core.js computeCut: from a point to the profile, no page, also in Node) and then
// what the page does with it: the cut on the map, the state of the page, the log, the browser's storage, the drawing.
import { loadSprites } from "../profile.js";
import { parseCutHash } from "../share.js";
import { log } from "../log.js";
import { reportStale } from "../stale.js";
import { t as tr, num } from "../i18n.js";
import { dataLayers, mtvuLayer } from "./basemaps.js";
import { computeCut, cutLayers } from "./cut-core.js";
import { drawCut, showCutInfo, drawMtvu, cutLine, selLine, centerMarker, endMarkers } from "./cutview.js";
import { resetHistory } from "./history.js";
import { logEdits, logShownCut } from "./logging.js";
import { map } from "./map.js";
import { askStreetPhotos } from "./mapillary.js";
import { cutEnds, cutSpan } from "./reach.js";
import { state, $, status, streetName, render } from "./state.js";
import { save } from "./storage.js";
import { loadUnderground } from "./underground.js";

// The cut asked for last: an older one that comes later is not shown over it.
let asked = 0;
// Returns whether its cut was shown.
export async function cutAt(lat, lon, keepWay = false, bearing = null, reach = null, wantName = null, wantWay = null) {
  const my = ++asked;
  logEdits(); // what was done with the previous cut, before it is replaced
  askStreetPhotos(lat, lon); // Mapillary's photos round the point, while the profile is computed
  try {
    const out = await computeCut({ lat, lon, keepWay, bearing, reach, wantName, wantWay, shown: () => state.cut, proposalEdited: () => state.proposalEdited },
      { onStatus: (text) => { if (my === asked) status(text); }, onCityChange: loadSprites });
    if (my !== asked) return false;
    if (!out.cut) {
      // A click with no street found is logged too (Bára: how many try outside the Czech Republic).
      if (out.noStreet) log("no_street", out.noStreet);
      // A link (or a pasted position) that gives no cut: the address is the link's, so the profile of before goes (Fable
      // 1. 12. 2026: London's link showed Jihlava's profile, Share would have sent it as London). Not saved: the work of
      // before stays in the browser for a reload without the link; a click that finds nothing keeps the cut shown.
      if (bearing !== null && !keepWay) hideCut();
      status(out.status.text, out.status.kind);
      // Outside the covered states: the About dialog at its coverage map, the place marked (about.js; Bára 1. 12. 2026). // DOM (13b)
      if (out.uncovered) document.dispatchEvent(new CustomEvent("profily:uncovered", { detail: { lat, lon } }));
      return false;
    }
    showCut(out, keepWay);
    return true;
  } catch (err) {
    // A module that did not load (a new deploy or the network): errors.js says which (stale.js).
    if (my !== asked || reportStale(err)) return false;
    console.error(err);
    status(tr("app.dataCouldNotLoaded", { error: err.message }), "error");
    return false;
  }
}

function hideCut() {
  Object.assign(state, { cut: null, existing: null, proposal: null, computed: null, proposalEdited: false, received: null, selected: null, underground: null });
  cutLine.setLatLngs([]);
  selLine.setLatLngs([]);
  for (const m of [centerMarker, ...endMarkers]) m.setOpacity(0);
  mtvuLayer.clearLayers();
  dataLayers.clear();
  $("#street-name").textContent = "";
  resetHistory();
  render();
}

// An end dragged out beyond where the profile ends (a house, a garden, a fence): the line goes back to that edge, said
// in the status (Fable 1. 12. 2026: it snapped back unexplained while the address kept the reach of 63.4 m; the reach is
// how far the data are read, the profile still ends at the edge).
function endedShort(before, cut) {
  if (!before?.reach || !cut?.reach || !cut.span) return null;
  const side = ["left", "right"].find((s) => cut.reach[s] > before.reach[s] + 0.5 && cut.span[s] < cut.reach[s] - 1);
  return side ? tr("app.profileEndsAtEdge", { m: num(cut.span[side], 1) }) : null;
}

// A new cut (a click, a searched place, a link) in view with both its ends, clear of the search field and the zoom
// buttons at the top left (Fable 1. 12. 2026: a click at a low zoom left A and B as one point; on a phone, after a link,
// the cut lay at the map's top edge, end A under the search field). A click at a good zoom with the cut in view moves
// nothing.
const VIEW_ZOOM = 17, MAX_ZOOM = 19;
const VIEW_PAD = { paddingTopLeft: [56, 90], paddingBottomRight: [24, 24] };
function bringIntoView(ends) {
  map.invalidateSize(); // the map's box may have changed (a phone's layout) since it was last measured
  const lls = ends.map(([lon, lat]) => L.latLng(lat, lon));
  if (map.getZoom() < VIEW_ZOOM) return map.fitBounds(L.latLngBounds(lls), { ...VIEW_PAD, maxZoom: MAX_ZOOM });
  const size = map.getSize(), [l, t] = VIEW_PAD.paddingTopLeft, [r, b] = VIEW_PAD.paddingBottomRight;
  const inView = (ll) => { const p = map.latLngToContainerPoint(ll); return p.x >= l && p.y >= t && p.x <= size.x - r && p.y <= size.y - b; };
  if (lls.every(inView)) return;
  map.fitBounds(L.latLngBounds(lls), { ...VIEW_PAD, maxZoom: Math.max(map.getZoom(), VIEW_ZOOM) });
}

// The cut computed becomes the page's: its state (Stav, a new Návrh unless the design is kept), the map, the log, the
// browser's storage, the status line and the drawing.
function showCut(out, keepWay) {
  const before = state.cut;
  if (!keepWay) state.proposalEdited = false;
  state.received = null; // the words of a link's author are about the cut of the link, not a moved one
  state.cut = out.cut;
  // The log of cuts (log.js): the cut exactly, and how it came (a click, a moved cut, a link).
  logShownCut(out.logCut);
  state.existing = out.existing;
  // For the evaluation (evaluation/holdout, the replay's light capture): the surfaces along the cut and how the profile came.
  globalThis.__profilyEval = out.eval;
  state.computed = structuredClone(state.existing); // the detection, for the log of corrections
  state.existingEdited = false;
  if (!state.proposalEdited) state.proposal = structuredClone(state.existing);
  state.selected = null;
  state.edge = null;
  state.fixing = false;
  state.fixBase = null;
  resetHistory();
  const v = out.view, ends = cutEnds(v.frame, v.normal, cutSpan(state.cut));
  drawCut(ends);
  showCutInfo(!keepWay && out.logCut?.detail === "click");
  drawMtvu(v.polys);
  dataLayers.draw({ frame: v.frame, dir: v.dir, osm: v.osm, way: v.way, polys: v.polys, tracks: v.tracks, lines: v.lines, parking: v.parking, span: cutSpan(state.cut), facades: v.facades });
  if (keepWay) { if (!map.getBounds().contains(v.at)) map.panTo(v.at); } else bringIntoView(ends);
  // The heading is the street only (Bára 16. 11. 2026); where the data come from is said under it (#profile-sub).
  $("#street-name").textContent = streetName(state.cut);
  const short = keepWay ? endedShort(before, state.cut) : null;
  status([out.status.text, short].filter(Boolean).join(" "), out.status.kind);
  save();
  state.underground = null;
  loadUnderground();
  render();
  // On a phone the profile is under the map: bring it into view.
  if (matchMedia("(max-width: 760px)").matches) $("#profile-head").scrollIntoView({ behavior: "smooth", block: "start" });
}
// The map's layers of a cut shown again without being derived (files.js restore: a reload, a change of language, a
// file): read once more, drawn unless another cut came meanwhile.
export async function showLayers() {
  const cut = state.cut;
  if (!cut) return;
  try {
    const v = await cutLayers(cut);
    if (!v || state.cut !== cut) return;
    drawMtvu(v.polys);
    const facades = ["left", "right"].map((side) => state.existing?.edges?.[`${side}Info`]?.point).filter(Boolean);
    dataLayers.draw({ ...v, span: cutSpan(cut), facades });
  } catch (err) {
    if (!reportStale(err)) console.warn("layers", err);
  }
}
// Paste "lat, lon · azimut N°" (or a #rez= link) to jump to a cut.
export function parseCut(text) {
  const m = text.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)(?:[^\d]+?(\d+(?:\.\d+)?)\s*°?)?/);
  const h = parseCutHash(text);
  if (h) return h;
  if (!m) return null;
  return { lat: +m[1], lon: +m[2], bearing: m[3] !== undefined ? +m[3] + 90 : null };
}
