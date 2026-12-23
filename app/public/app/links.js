// The start of the page: the cut saved in the browser or given in the link, the link of a cut with a design, sharing.
import { loadSprites, artEvents } from "../profile.js";
import { cleanProfile } from "../validate.js";
import { packProfile, unpackProfile, designParams, sameCut, isCutHash } from "../share.js";
import { cityAt } from "../city.js";
import { log } from "../log.js";
import { t as tr } from "../i18n.js";
import { newId } from "../legacy-ids.js";
import { cutAt, parseCut } from "./cut.js";
import { savedPlace, restore } from "./files.js";
import { resetHistory } from "./history.js";
import { cutLog } from "./logging.js";
import { startCity, map } from "./map.js";
import { state, $, status, render } from "./state.js";
import { STORE, save, optsKey, storedItem, savedCut } from "./storage.js";

artEvents.addEventListener("ready", () => render()); // a house of North America drawn in Europe (profile.js)
state.opening = isCutHash(location.hash);
render(); // the intro shows at once (for a link that its street is coming); the illustrations follow
window.profilyReady = true; // errors.js: from now on a failure is not a failed start
await loadSprites();
let linked = isCutHash(location.hash) ? parseCut(location.hash) : null;
state.opening = !!linked;
try {
  // This tab's cut kept over a change of language comes first (once), then the browser's saved one.
  let tab = null;
  try { tab = savedCut(sessionStorage.getItem("profily-tab")); sessionStorage.removeItem("profily-tab"); } catch {}
  const saved = tab || savedCut(storedItem(localStorage, STORE));
  // A reload of the same cut (no design in the link) keeps the work saved in this browser.
  const design = linked && designParams(location.hash);
  if (linked && saved?.existing && !design.proposal && !design.existing && sameCut(linked, saved.cut) && (tab || (saved.opts ?? "") === optsKey())) linked = null;
  // A former city page (?city=, ?mesto= before) opens over that city, not over a cut saved elsewhere.
  const elsewhere = startCity && !linked && saved?.cut && cityAt(saved.cut.lat, saved.cut.lon) !== startCity;
  if (saved?.existing && !linked && !elsewhere) {
    await savedPlace(saved);
    restore(saved);
    takeMode();
  } else render();
} catch {
  render();
}
if (!linked && state.opening) { state.opening = false; render(); } // the saved cut was taken instead, or could not be read
// A cut link, possibly with a design in it (shareLink): the street is derived from the data as
// always, then the design (and the hand-corrected Stav) from the link replace the parts.
let opened = 0;
async function openLink(hash) {
  const c = parseCut(hash);
  if (!c) return;
  const design = designParams(hash);
  $("#pano-dialog").close();
  map.setView([c.lat, c.lon], 19);
  const my = ++opened, shown = await cutAt(c.lat, c.lon, false, c.bearing, c.reach, null, c.way);
  if (my !== opened) return; // another link came meanwhile
  state.opening = false;
  // Nothing there (the introduction, the status says why), or another cut was asked for: the design is not for that one.
  if (!shown) return render();
  const cut = state.cut;
  if (!design.proposal && !design.existing) return;
  try {
    const read = async (text, what) => (text ? cleanProfile(await unpackProfile(text), what) : null);
    const existing = await read(design.existing, tr("app.existing")), proposal = await read(design.proposal, tr("app.proposal"));
    if (state.cut !== cut) return; // clicked elsewhere while the design was unpacked
    const take = (p, into) => {
      state[into] = { segments: p.segments, edges: { ...state.existing.edges, ...p.edges } };
      return p.note;
    };
    if (existing) take(existing, "existing");
    if (proposal) {
      // Whoever gets a design sees first what it changes, today and the design (the brainstorm of 23. 12. 2026).
      state.received = take(proposal, "proposal") || {};
      state.proposalEdited = true;
      state.mode = "compare";
    } else { state.proposal = structuredClone(state.existing); state.proposalEdited = false; }
    resetHistory();
    save();
    render();
    // The address keeps the design (cutAt wrote the bare cut), so the link can be reloaded and passed on.
    history.replaceState(null, "", location.hash.split("&")[0] + hash.slice(hash.indexOf("&")));
  } catch (err) {
    console.warn("link", err);
    status(tr("app.proposalLinkCouldNot"), "error");
  }
}
// The mode kept over a change of language (the lang button) applies once the cut is there, from storage or a link.
function takeMode() {
  let mode = null;
  try { mode = newId("mode", storedItem(sessionStorage, "profily-mode")); sessionStorage.removeItem("profily-mode"); } catch {}
  if (state.existing && ["proposal", "compare"].includes(mode)) { state.mode = mode; render(); }
}
if (linked) openLink(location.hash).then(takeMode);
// A cut link pasted into the address bar of an open tab (the app's own updates use replaceState,
// which fires no hashchange).
addEventListener("hashchange", () => {
  if (isCutHash(location.hash)) openLink(location.hash);
});
// The row under a design: the same sharing and picture as in the header, the answer told in the row (the status line may be
// out of the screen on a phone).
$("#btn-share-design").onclick = async () => {
  $("#share-text").textContent = (await share()) || tr("app.shareInvitation");
};
$("#btn-picture").onclick = () => $("#btn-export-png").click();
// Share: the address of the cut with the design (and a hand-corrected Stav) packed into it.
// Returns the answer to the visitor, null when the browser's own window gave it.
$("#btn-share").onclick = share;
async function share() {
  log("share", cutLog());
  if (!state.existing) return null;
  const base = location.href.split("#")[0] + location.hash.split("&")[0];
  const stavEdited = state.existing.segments.some((s) => s.source === "user");
  let url = base;
  if (state.proposalEdited) url += "&proposal=" + (await packProfile({ ...state.proposal, note: state.proposal.note || state.received }));
  if (stavEdited) url += "&existing=" + (await packProfile(state.existing));
  let answer = state.proposalEdited ? tr("app.linkProposalCopiedClipboard") : tr("app.linkStreetCopiedClipboard");
  try { await navigator.clipboard.writeText(url); }
  catch { try { prompt(tr("app.copyLink"), url); return null; } catch { answer = url; } } // no prompt in some web views
  status(answer, "ok");
  return answer;
}
