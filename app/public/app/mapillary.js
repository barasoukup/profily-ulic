// Street photos of Mapillary at the cut where Mapy.com has no panoramas (outside the Czech Republic; Bára 4. 12. 2026:
// "mapillary v zahraničí místo Mapy.com panorama", free, the photos CC BY-SA 4.0). The button shows only where Mapillary
// has a photo within REACH m of the cut (Bára: "odkaz jen v těch místech, kde je pokrytí"): one query of its Graph API
// per cut. The click shows the photo looking along the profile (A on the left, B on the right), a panorama turned that
// way and turned further by dragging,
// way, with its date, author and a link to Mapillary. The token: config.js (the deploy fills it from the repository
// variable MAPILLARY_TOKEN), locally config.local.js; empty or ?mapillary=0: no button.
import { MAPILLARY_TOKEN } from "../config.js";
import { country, cityAt, countryOfCity } from "../city.js";
import { flag } from "../flags.js";
import { t as tr } from "../i18n.js";
import { state, $ } from "./state.js";

const REACH = 40; // m
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const token = MAPILLARY_TOKEN || (local ? await import("../config.local.js").then((m) => m.MAPILLARY_TOKEN || "", () => "") : "");
const FIELDS = "id,computed_geometry,computed_compass_angle,compass_angle,captured_at,is_pano,thumb_1024_url,thumb_2048_url,creator";
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
let asked = 0, photo = null;

// The photo for the cut: near, recent (the profile is the street of today: a year older weighs as 4 m further), a flat
// one looking along the profile; a panorama before it (it can be turned: Bára 4. 12. 2026, "dát přednost těm otáčecím
// fotkám"), as a flat photo 20 m nearer.
function bestPhoto(images, cut) {
  const kx = 111320 * Math.cos((cut.lat * Math.PI) / 180), ky = 110574;
  let best = null;
  for (const x of images) {
    const [lon, lat] = (x.computed_geometry || {}).coordinates || [];
    if (lon == null) continue;
    const d = Math.hypot((lon - cut.lon) * kx, (lat - cut.lat) * ky), heading = x.computed_compass_angle ?? x.compass_angle ?? 0;
    if (d > REACH || (!x.is_pano && turn(heading, cut.bearing) > 45)) continue;
    const age = (Date.now() - x.captured_at) / 3.156e10;
    const score = d + 4 * age + (x.is_pano ? -20 : turn(heading, cut.bearing) / 5);
    if (!best || score < best.score) best = { score, id: x.id, heading, pano: !!x.is_pano, date: new Date(x.captured_at), author: x.creator?.username || "", src: x.is_pano ? x.thumb_2048_url : x.thumb_1024_url };
  }
  return best;
}

// The photos round a point: asked as soon as the cut is clicked, while the profile is computed (Bára 4. 12. 2026: the
// button came long after the profile), in a box a little wider than REACH for the cut the click snaps to.
let near = null; // { lat, lon, photos: Promise<array> }
const kxAt = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export function askStreetPhotos(lat, lon) {
  if (!token || flag("mapillary") === "0" || countryOfCity(cityAt(lat, lon)).panorama) return;
  const r = REACH + 25, dx = r / kxAt(lat), dy = r / 110574;
  const bbox = [lon - dx, lat - dy, lon + dx, lat + dy].map((v) => v.toFixed(6)).join(",");
  near = { lat, lon, photos: fetch(`https://graph.mapillary.com/images?${new URLSearchParams({ access_token: token, bbox, limit: "500", fields: FIELDS })}`)
    .then((res) => (res.ok ? res.json() : { data: [] })).then((j) => j.data || [], () => []) };
}

// Called with every new or moved cut (cutview.js showCutInfo): the button for the cut, or none. A cut far from the
// point asked (moved by dragging) asks again.
export async function checkStreetPhoto() {
  const btn = $("#mly-btn"), cut = state.cut, mine = ++asked;
  btn.hidden = true;
  photo = null;
  if (!cut || !token || country.panorama || flag("mapillary") === "0") return;
  if (!near || Math.hypot((near.lon - cut.lon) * kxAt(cut.lat), (near.lat - cut.lat) * 110574) > 25) askStreetPhotos(cut.lat, cut.lon);
  const images = near ? await near.photos : [];
  if (mine !== asked) return;
  photo = bestPhoto(images, cut);
  if (photo) photo.bearing = cut.bearing;
  btn.hidden = !photo;
}

// A panorama turned by dragging (a mouse or a finger): the share of its width at the middle of the box.
function turnable(el, at) {
  const show = () => { el.style.backgroundPositionX = `calc(50cqw - ${(at * 400).toFixed(3)}cqw)`; };
  let x0 = null;
  el.onpointerdown = (e) => { x0 = e.clientX; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => {
    if (x0 === null) return;
    at = (((at - (e.clientX - x0) / (4 * el.clientWidth)) % 1) + 1) % 1;
    x0 = e.clientX;
    show();
  };
  el.onpointerup = el.onpointercancel = () => { x0 = null; };
  show();
}

// Mapillary's own viewer (MapillaryJS 4.1.2, MIT, in mapillary-js/; Bára 4. 12. 2026: "otáčecí a chodící ovládání jako
// na webu Mapillary") in a frame of its own page (viewer.html: it needs 'unsafe-eval', which the app's CSP forbids),
// loaded on the click only, as the Mapy.com panorama. If it shows no image in TIMEOUT (no WebGL, not loaded), the picture
// alone, a panorama turned by dragging.
const TIMEOUT = 12000; // ms
let shown = 0;

// The header and the credit of the image shown (the first, then each one walked to).
function describe({ id, date, author, pano }) {
  $("#mly-note").textContent = tr("app.takenDMY", { d: date.getDate(), m: date.getMonth() + 1, y: date.getFullYear() }) + (pano ? ` · ${tr("app.dragToTurnPanorama")}` : "");
  $("#mly-out").href = `https://www.mapillary.com/app/?pKey=${id}`;
  $("#mly-credit").textContent = tr("app.mapillaryCredit", { author });
}
addEventListener("message", (e) => {
  const m = e.origin === location.origin && e.data?.mapillary;
  if (!m || e.source !== $("#mly-view iframe")?.contentWindow) return;
  shown++;
  describe({ id: m.id, date: new Date(m.capturedAt), author: m.author || photo?.author || "", pano: m.pano });
});

function showPicture(view, at) {
  view.replaceChildren();
  if (photo.pano) {
    view.append(Object.assign(document.createElement("div"), { className: "mly-pano" }));
    view.firstChild.style.backgroundImage = `url("${photo.src}")`;
    turnable(view.firstChild, at);
  } else view.append(Object.assign(document.createElement("img"), { src: photo.src, alt: "" }));
  // Mapillary's logo with a link to the image, as its terms ask of a picture shown outside its viewer (§ 11); the white
  // logo of the viewer (mapillary-js/logo.svg) on a dark plate, as the viewer has it.
  view.append(Object.assign(document.createElement("a"), { className: "mly-logo", href: `https://www.mapillary.com/app/?pKey=${photo.id}`, target: "_blank", rel: "noopener", title: "Mapillary" }));
}

$("#mly-btn").onclick = () => {
  if (!photo) return;
  const view = $("#mly-view");
  // An equirectangular panorama: the share of its width that looks along the profile (its middle is the heading).
  const at = ((((photo.bearing - photo.heading) / 360 + 0.5) % 1) + 1) % 1;
  const hash = new URLSearchParams({ token, id: photo.id, ...(photo.pano && { at: at.toFixed(4) }) });
  view.replaceChildren(Object.assign(document.createElement("iframe"), { src: `mapillary-js/viewer.html#${hash}`, title: tr("page.streetPhotoMapillary"), className: "mly-viewer" }));
  describe(photo);
  $("#mly-dialog").showModal();
  const mine = ++shown;
  setTimeout(() => { if (shown === mine && $("#mly-dialog").open) showPicture(view, at); }, TIMEOUT);
};
$("#mly-dialog").addEventListener("close", () => { shown++; $("#mly-view").replaceChildren(); });
$("#mly-close").onclick = () => $("#mly-dialog").close();
