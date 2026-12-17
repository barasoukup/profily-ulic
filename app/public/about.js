// The About dialog (Bára 24. 11. 2026; menu Soubor → O aplikaci): what the app does and who made it, the overview map of
// where it has which data (coverage.json, made by tools/build_coverage.mjs from the modules) and a message to Bára
// through the Worker of logging/ (POST /contact, the same Worker as the log of cuts). No e-mail address on the page.
import { t, countryName } from "./i18n.js";
import { LOG_URL } from "./config.js";

// The Worker's address for messages: the log's (LOG_URL, filled by the deploy) with /contact; none without it.
export const CONTACT_URL = LOG_URL ? new URL("/contact", LOG_URL).href : "";
export const CONTACT_MAX = 3000;

// A message to the Worker: "ok", "off" (no Worker set or none answering), "limit" (too many this hour), "fail".
export async function sendContact(data, { url = CONTACT_URL, fetchFn = globalThis.fetch } = {}) {
  if (!url) return "off";
  try {
    const r = await fetchFn(url, { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "text/plain" }, signal: AbortSignal.timeout(10000) });
    return r.ok ? "ok" : r.status === 429 ? "limit" : r.status === 404 || r.status === 503 ? "off" : "fail";
  } catch {
    return "off";
  }
}

// The classes of the overview map, drawn in the order of coverage.json (later over earlier).
const COLORS = { surface: "#1d6b52", ortho: "#7fbf8e", osm: "#d9ecb8" };
let map = null;
// The views of the overview map: Europe (where nearly all of the data are) and North America (the United States and
// Toronto lie outside the first view; Fable 1. 12. 2026) and New Zealand (1. 12. 2026), as bounds [south, west, north, east].
const VIEWS = { europe: [[34, -12], [66, 36]], northAmerica: [[24, -128], [52, -66]], newZealand: [[-47.5, 166], [-34, 179]], australia: [[-44, 112], [-10, 154]] };
function viewButtons(L) {
  const control = L.control({ position: "topright" });
  control.onAdd = () => {
    const box = L.DomUtil.create("div", "leaflet-bar about-views");
    for (const [view, text] of [["europe", t("about.viewEurope")], ["northAmerica", t("about.viewNorthAmerica")], ["newZealand", t("about.viewNewZealand")], ["australia", countryName("AU")]]) {
      const b = L.DomUtil.create("button", "", box);
      b.type = "button";
      b.textContent = text;
      b.onclick = () => map.fitBounds(VIEWS[view], { animate: false });
    }
    L.DomEvent.disableClickPropagation(box);
    return box;
  };
  return control;
}
// The place clicked outside the covered states (Bára 1. 12. 2026): a mark on the coverage map, so one sees where it was
// against where the app has data.
let mark = null;
function markPlace(L, at) {
  mark?.remove();
  mark = at ? L.circleMarker([at.lat, at.lon], { radius: 7, color: "#b3261e", weight: 2, fillColor: "#fff", fillOpacity: 1 }).addTo(map) : null;
  // The mark in sight (Fable 2. 12. 2026: a click in Sydney showed Europe without it, one in London after the New Zealand
  // button showed New Zealand): the view of VIEWS that holds the place, else the place itself at a zoom showing its region.
  if (at && !map.getBounds().contains([at.lat, at.lon])) {
    const view = Object.values(VIEWS).find(([[s, w], [n, e]]) => at.lat >= s && at.lat <= n && at.lon >= w && at.lon <= e);
    if (view) map.fitBounds(view, { animate: false });
    else map.setView([at.lat, at.lon], 4, { animate: false });
  }
}
async function showMap(el, at = null) {
  if (map) { map.invalidateSize(); markPlace(globalThis.L, at); return; }
  const L = globalThis.L;
  // Fitted at once, to Europe, not to the whole coverage (it reached to America: the world with grey bands and Europe a
  // small blob) and before the colours come, so the view does not jump when they do.
  map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, zoomSnap: 0.5 });
  map.fitBounds(VIEWS.europe, { animate: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, opacity: 0.55, attribution: `© <a href="https://www.openstreetmap.org/copyright">${t("common.openstreetmapContributors")}</a>` }).addTo(map);
  viewButtons(L).addTo(map);
  markPlace(L, at);
  try {
    const data = await (await fetch("coverage.json")).json();
    L.geoJSON(data, { interactive: false, style: (f) => ({ color: "#3d5a48", weight: 0.4, fillColor: COLORS[f.properties.c] || "#ccc", fillOpacity: 0.8 }) }).addTo(map);
  } catch (err) {
    console.warn("coverage.json", err);
  }
}

// The dialog: cut() gives the link of the current cut (or null), country() the state of the cut (its module,
// countries/<ISO>.js: its code and the author's name as its credits give it), lang the page's.
export function setupAbout({ $, cut, country, lang }) {
  const dlg = $("#about-dialog"), status = $("#contact-status"), send = $("#contact-send");
  const say = (text) => { status.textContent = text; };
  // at: { lat, lon } of a click outside the covered states: the dialog opens at its map with the place marked.
  const open = (at = null) => {
    // The author's name is a text of the language (Bára 26. 11. 2026): "Bára Soukupová" in Czech and Slovak, "Bara
    // Soukup" in the others, whatever the state of the cut.
    $("#about-author").textContent = t("about.authorName", { name: t("about.authorFullName") });
    const link = cut();
    $("#contact-cut").disabled = !link;
    $("#contact-cut-row").hidden = !link;
    send.disabled = !CONTACT_URL;
    say(CONTACT_URL ? "" : t("about.messagesCannotSentYet"));
    dlg.showModal();
    showMap($("#about-map"), at);
    if (at) $("#about-map").scrollIntoView({ block: "center" });
  };
  $("#menu-about").onclick = () => open();
  // A click where the app has no state (cut.js): the dialog shows where it has (Bára 1. 12. 2026: send them there).
  document.addEventListener("profily:uncovered", (e) => open(e.detail));
  $("#about-close").onclick = () => dlg.close();
  // The footer's "kontakt" links open the dialog at the form (Bára 24. 11. 2026: the form instead of the e-mail address).
  // Delegated, because the footer's text is replaced by the language's; the hash stays (#rez= is the cut's link).
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".open-contact")) return;
    e.preventDefault();
    $("#menu-about").onclick();
    $("#contact-text").scrollIntoView({ block: "center" });
    $("#contact-text").focus({ preventScroll: true });
  });
  // "Sources and licences" (the dialog's link, the exports' https://…/profiles/#sources) open the footer's credits, in the
  // page's language, not the Czech document on GitHub (Bára 30. 11. 2026). The cut's hash (#cut=) is left as it is.
  const openSources = () => {
    const box = $("#sources");
    dlg.close();
    box.open = true;
    box.scrollIntoView({ block: "end" });
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".open-sources")) return;
    e.preventDefault();
    openSources();
  });
  if (location.hash === "#sources") openSources();
  addEventListener("hashchange", () => { if (location.hash === "#sources") openSources(); });
  send.onclick = async () => {
    const message = $("#contact-text").value.trim().slice(0, CONTACT_MAX), email = $("#contact-email").value.trim();
    if (!message) { say(t("about.pleaseWriteMessage")); $("#contact-text").focus(); return; }
    if (email && !$("#contact-email").checkValidity()) { say(t("about.emailInvalid")); $("#contact-email").focus(); return; }
    send.disabled = true;
    say(t("common.sending"));
    const result = await sendContact({ message, email, cut: $("#contact-cut").checked ? cut() : null, website: $("#contact-web").value, lang, country: country().code || null });
    send.disabled = false;
    if (result === "ok") {
      $("#contact-text").value = "";
      $("#contact-cut").checked = false;
      say(t("about.thankYouMessageHas"));
    } else say(result === "limit" ? t("about.tooManyMessagesRight") : result === "off" ? t("about.messagesCannotSentYet") : t("about.messageCouldNotSent"));
  };
}
