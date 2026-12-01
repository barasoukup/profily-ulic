// Address search on the map: a Leaflet control at the map's top left. The services that answer (RÚIAN of ČÚZK, ZBGIS, Photon,
// each state's own…) are the registry search/registry.js, asked by search/run.js; this file is the field, the list and the
// moving of the map. Considerate to the services: nothing under 3 characters, 300 ms debounce, a stale request is
// cancelled, recent answers are kept in memory. Pure parts (labels, ranking, geometry) and the services: tests/search*.test.js.
import { t } from "./i18n.js";
import { norm } from "./search/text.js";
import { formatLabel, rankResults } from "./search/rank.js";
import { getJSON, isQueryError } from "./search/http.js";
import { SERVICES } from "./search/registry.js";
import { runSearch } from "./search/run.js";
import { locate } from "./search/locate.js";

const MIN_CHARS = 3;
const DEBOUNCE = 300;
const NOTE_MS = 4000; // a note alone (nothing found) goes away by itself: it lies over the map's zoom buttons

// The field and the list of the options, above the zoom buttons.
function createControl(map) {
  const L = globalThis.L;
  const el = L.DomUtil.create("div", "search leaflet-bar");
  el.innerHTML = `<input id="search-input" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false"
    aria-controls="search-list" aria-label="${t("search.searchAddressStreetRuian")}" placeholder="${t("search.searchAddressStreet")}"
    autocomplete="off" spellcheck="false" enterkeyhint="search"><ul id="search-list" role="listbox" aria-label="${t("search.suggestions")}" hidden></ul>`;
  L.DomEvent.disableClickPropagation(el);
  L.DomEvent.disableScrollPropagation(el);
  const Ctl = L.Control.extend({ options: { position: "topleft" }, onAdd: () => el });
  new Ctl().addTo(map);
  el.parentNode.insertBefore(el, el.parentNode.firstChild);
  return { input: el.querySelector("input"), list: el.querySelector("ul") };
}

// The options of the list (one a found item, or the note when there are none); a click picks one.
function fillList(list, found, note, pick) {
  list.replaceChildren();
  found.forEach((it, i) => {
    const { main, sub, kind } = formatLabel(it);
    const li = document.createElement("li");
    li.id = `search-opt-${i}`;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", "false");
    li.setAttribute("aria-label", [main, sub, kind].filter(Boolean).join(", "));
    const b = document.createElement("span"); b.className = "search-main"; b.textContent = main;
    const s = document.createElement("span"); s.className = "search-sub muted"; s.textContent = [sub, kind].filter(Boolean).join(" · ");
    li.append(b, s);
    li.addEventListener("mousedown", (e) => e.preventDefault()); // keep the focus in the field
    li.addEventListener("click", () => pick(i));
    list.append(li);
  });
  if (!found.length && note) {
    const li = document.createElement("li"); li.className = "search-note muted"; li.textContent = note; list.append(li);
  }
}

// The list: the options shown, the one highlighted, the query they belong to ("" while searching); a note alone goes away
// by itself after a while (it lies over the map's zoom buttons).
function createListView(input, list, pick) {
  const v = { items: [], active: -1, itemsFor: "" };
  let noteTimer = 0;
  v.close = () => { clearTimeout(noteTimer); list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); v.active = -1; };
  v.highlight = (i) => {
    v.active = i;
    [...list.children].forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
    if (i >= 0 && list.children[i]?.id) { input.setAttribute("aria-activedescendant", list.children[i].id); list.children[i].scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  v.show = (found, note, forQuery) => {
    clearTimeout(noteTimer);
    v.items = found;
    v.itemsFor = forQuery;
    fillList(list, found, note, pick);
    list.hidden = !(found.length > 0 || !!note);
    input.setAttribute("aria-expanded", String(found.length > 0));
    v.highlight(-1);
    if (!found.length && note && note !== t("search.searching")) noteTimer = setTimeout(v.close, NOTE_MS);
  };
  return v;
}

// "Nothing found", and where it was searched: the services are those of the state the map shows (user testing 1. 12. 2026).
const nothingNote = (where) => (where ? t("search.nothingFoundIn", { where }) : t("search.nothingFound"));

// What the services are told of the place (search/run.js).
function searchContext(map, signal, { services, inVienna, inCzechia }) {
  const listed = new Set(services);
  return { getJSON, signal, near: () => [map.getCenter().lat, map.getCenter().lng], listed: (id) => listed.has(id), inVienna, inCzechia };
}

// The found point for a few seconds.
function createFlash(map) {
  let marker = null, timer = 0;
  return ({ lat, lon }) => {
    clearTimeout(timer);
    marker?.remove();
    marker = globalThis.L.circleMarker([lat, lon], { radius: 9, color: "#185fa5", weight: 3, fillColor: "#fff", fillOpacity: 0.9, interactive: false }).addTo(map);
    timer = setTimeout(() => { marker?.remove(); marker = null; }, 4000);
  };
}

// onPick({ item, lat, lon, cut }) after the map has moved; status(msg, kind) for a failure.
// services(): the ids of the search services of the state the map shows (countries/<ISO>.js search).
// inVienna(): does the map show Vienna. inCzechia(): does the map show Czechia (RÚIAN asked first; elsewhere last).
// where(): the name of the state the search asks (the note "nothing found" says it: the services are the map's state's).
export function mountSearch(map, { status, onPick, services = () => [], inVienna = () => false, inCzechia = () => true, where = () => "" }) {
  const { input, list } = createControl(map);

  const cache = new Map(); // normalized query → items, the 40 most recent
  let timer = 0, ctrl = null, lastQuery = "", asking = "", pickWhenFound = ""; // asking: the query asked; pickWhenFound: the one Enter waits for
  const flash = createFlash(map);
  const view = createListView(input, list, (i) => pick(i));
  const { close, highlight } = view, show = (found, note = "", forQuery = lastQuery) => view.show(found, note, forQuery);
  // The old list is gone the moment the text changes (user testing 1. 12. 2026: Enter chose the old query's result).
  const searching = () => show([], t("search.searching"), "");
  const finish = (key, found, note) => {
    asking = "";
    if (key !== lastQuery) return; // the text has changed since: that query's own answer will come
    show(found, note, key);
    if (pickWhenFound === key) { pickWhenFound = ""; if (found.length) pick(0); }
  };

  async function ask(text) {
    const key = norm(text);
    if (key.length < MIN_CHARS) { ctrl?.abort(); return show([]); }
    if (cache.has(key)) return finish(key, cache.get(key), nothingNote(where()));
    ctrl?.abort();
    asking = key;
    const mine = (ctrl = new AbortController());
    try {
      const ctx = searchContext(map, mine.signal, { services: services(), inVienna: inVienna(), inCzechia: inCzechia() });
      const found = rankResults(await runSearch(SERVICES, text, ctx), text);
      cache.set(key, found);
      if (cache.size > 40) cache.delete(cache.keys().next().value);
      if (mine === ctrl && document.activeElement === input) finish(key, found, nothingNote(where()));
    } catch (err) {
      if (err.name === "AbortError") return;
      console.warn("hledání", err);
      // A service that did not understand the query (400…) found nothing; only one that is down is reported.
      if (mine === ctrl) finish(key, [], isQueryError(err) ? nothingNote(where()) : t("search.cuzkSearchNotResponding"));
    }
  }

  async function pick(i) {
    const item = view.items[i];
    if (!item) return;
    close();
    pickWhenFound = "";
    input.value = item.text;
    lastQuery = norm(item.text);
    input.blur(); // the phone's keyboard goes away
    ctrl?.abort();
    const mine = (ctrl = new AbortController());
    try {
      const where = await locate(item, mine.signal);
      map.setView([where.lat, where.lon], where.zoom);
      flash(where);
      onPick?.({ item, ...where });
    } catch (err) {
      if (err.name === "AbortError") return;
      console.warn("hledání", err);
      status(item.sk ? t("search.placeCouldNotLoadedZbgis") : t("search.placeCouldNotLoaded"), "error");
    }
  }

  input.addEventListener("input", () => {
    clearTimeout(timer);
    const text = input.value;
    if (norm(text) === lastQuery) return;
    lastQuery = norm(text);
    pickWhenFound = "";
    if (lastQuery.length < MIN_CHARS) { ctrl?.abort(); asking = ""; return show([]); }
    if (cache.has(lastQuery)) return finish(lastQuery, cache.get(lastQuery), nothingNote(where()));
    searching();
    timer = setTimeout(() => ask(text), DEBOUNCE);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (list.hidden && view.items.length) { list.hidden = false; input.setAttribute("aria-expanded", "true"); }
      if (!view.items.length) return;
      e.preventDefault();
      const n = view.items.length, { active } = view;
      highlight(e.key === "ArrowDown" ? (active + 1) % n : (active - 1 + n) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const key = norm(input.value);
      if (key.length < MIN_CHARS) return;
      // Only a result of this very query is picked; else the query is searched (or awaited) and its first result picked.
      if (view.items.length && !list.hidden && view.itemsFor === key) pick(view.active >= 0 ? view.active : 0);
      else {
        pickWhenFound = view.itemsFor === "" && !list.hidden && lastQuery === key ? key : ""; // typed and being searched: Enter goes to its first result when it comes
        if (asking !== key) { clearTimeout(timer); lastQuery = key; ask(input.value); }
      }
    } else if (e.key === "Escape") {
      if (!list.hidden) { e.preventDefault(); close(); } else if (input.value) { input.value = ""; lastQuery = ""; show([]); }
    }
  });
  input.addEventListener("focus", () => { if (view.items.length) { list.hidden = false; input.setAttribute("aria-expanded", "true"); } });
  input.addEventListener("blur", () => setTimeout(close, 150));
  // Another cut by the address (the arrows, a link): the list of the old search does not stay over the map.
  window.addEventListener("hashchange", () => { clearTimeout(timer); ctrl?.abort(); pickWhenFound = ""; asking = ""; close(); });
  return { input };
}
