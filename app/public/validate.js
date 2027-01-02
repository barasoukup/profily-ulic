// Checks a saved profile (from the browser's storage or a JSON file) before the app uses it: a broken
// or edited file must not break the drawing. Unknown types and items are made harmless, numbers
// that the drawing needs must be numbers, a part without a usable width is an error.
import { TYPES, SOURCES, ITEMS, PARKING_USE, PARKING_POSITION, TRAM_BEDS, HDV_UNDER, UNDER_TYPES, PERMEABLE_TYPES, LOOSE, LAMP_HEIGHTS, ITEM_STYLES, PEAK_HOURS, isTurn } from "./types.js";
import { SIGNS, signChoice, MAX_PER_PART } from "./signs.js";
import { knownSources } from "./credits.js";
import { COUNTRIES } from "./countries/index.js";
import { LATE_BOUNDS } from "./late.js";
import { t } from "./i18n.js";
import { ZONES, ZONE_LANES } from "./zones.js";
import { profileNow, cutNow } from "./legacy-ids.js";

const EDGE_KINDS = new Set(["building", "structure", "garden", "green", "water", "car_park", "fence", "open"]);
// The looks of profile.js BUILDING_STYLES (tests/buildings.test.js checks they match); the old names of saved files are
// turned into these first (legacy-ids.js).
export const EDGE_STYLES = new Set(["pitched", "socialist_realist", "brick_block", "postwar", "functionalist", "panel", "modern", "office_block", "town_house", "villa_house", "cube_house", "new_house",
  "village_house", "burgher_house", "school_house", "church_house", "palace_house", "garage_house", "hall",
  "haussmann", "mediterranean", "azulejo", "galeria", "malta", "cypriot", "brick", "gable", "danish", "stenstad", "wooden", "puukaupunki", "tallinnamaja", "hanseatic",
  "bayrow", "porchrow", "framehouse", "brickblock", "slab", "podium", "glasstower", "mainstreet", "stripmall", "brownstone", "tenement", "tripledecker", "baygable", "victorian"]);

const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
// Building facts at the edges that end up in SVG attributes (heights, floors, area).
const INFO_NUMBERS = ["height", "levels", "cornice", "roof", "roofType", "iprKind", "area", "km", "period", "built", "panel", "solid", "house", "farm", "office", "garage", "across", "arcade", "atWalk", "main", "tint"];

// The author's words with a design: a title and why, plain text of at most so many characters (anyone can write anything
// into a link: shown as text only, app/outcome.js).
export const DESIGN_NOTE = { title: 80, why: 300 };
function cleanNote(n) {
  const out = {};
  for (const [k, max] of Object.entries(DESIGN_NOTE)) {
    if (typeof n?.[k] !== "string") continue;
    // Control characters and those that show nothing to a space (but the joiners inside emoji and Persian words), at most
    // four marks on a letter, cut between characters.
    const plain = n[k].slice(0, 4 * max).replace(/(?:(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}\s\u115f\u1160\u2800\u3164\uffa0])+/gu, " ").replace(/(\p{M}{4})\p{M}+/gu, "$1").trim();
    const text = [...plain].slice(0, max).join("");
    if (/[\p{L}\p{N}\p{P}\p{S}]/u.test(text)) out[k] = text;
  }
  return Object.keys(out).length ? out : null;
}
export function cleanProfile(p, what = "profil") {
  if (!Array.isArray(p?.segments) || !p.segments.length) throw new Error(`${what}: ${t("validate.profileHasNoParts")}`);
  if ("note" in p) { p.note = cleanNote(p.note); if (!p.note) delete p.note; }
  profileNow(p); // a file, a link or the browser's storage from before 29. 11. 2026: the Czech ids (legacy-ids.js)
  for (const s of p.segments) {
    if (typeof s !== "object" || !s) throw new Error(`${what}: ${t("validate.invalidPart")}`);
    if (!(s.type in TYPES)) s.type = "unknown";
    if (!num(s.width, 0.01, 200)) throw new Error(`${what}: ${t("validate.invalidPartWidth")}`);
    if (s.source && !(s.source in SOURCES)) s.source = "user";
    // Values the drawing reads as words: anything else is dropped.
    for (const k of ["dir", "bikeDir"]) if (k in s && !["forward", "backward"].includes(s[k])) delete s[k];
    if ("orient" in s && !["parallel", "angled", "perpendicular"].includes(s.orient)) delete s.orient;
    if ("use" in s && !(s.use in PARKING_USE)) delete s.use;
    // OSM's hours of a bus lane at peak (derive/peak-bus.js): a short plain text, only on parking.
    if ("peakBus" in s && !(s.type === "parking" && typeof s.peakBus === "string" && PEAK_HOURS.test(s.peakBus))) delete s.peakBus;
    if ("position" in s && !(s.type === "parking" && Object.hasOwn(PARKING_POSITION, s.position))) delete s.position;
    if ("turn" in s && !isTurn(s.turn)) delete s.turn; // only words the drawing can name (TURNS)
    // The surface colour of a cycle lane (OSM, derive.js COLOURS) goes into the SVG as it is: a hex colour only.
    if ("color" in s && !/^#[0-9a-f]{6}$/i.test(String(s.color))) delete s.color;
    for (const k of ["trolley", "wires"]) if (k in s && s[k] !== true) delete s[k];
    if ("zone" in s && !ZONES.includes(s.zone)) delete s.zone;
    // A profile saved before the three kinds of tram (11/2026) has no bed on its tram belt: panels.
    if ("bed" in s && !(s.bed in TRAM_BEDS)) delete s.bed;
    if ("narrow" in s && !(s.narrow === true && s.type === "railway")) delete s.narrow;
    if ("bay" in s && !(s.bay === true && s.type === "bus")) delete s.bay; // a stop's bay (derive/bus-bay.js)
    // Where the rails lie, metres from the part's middle (derive/rail-places.js).
    if ("rail" in s && !num(s.rail, -100, 100)) delete s.rail;
    if ("deadRails" in s && !(Array.isArray(s.deadRails) && s.deadRails.length <= 12 && s.deadRails.every((x) => num(x, -100, 100)))) delete s.deadRails;
    for (const k of ["withBus", "bedGuess"]) if (k in s && s[k] !== true) delete s[k];
    if ("permeable" in s && s.permeable !== true && !Object.hasOwn(LOOSE, s.permeable)) delete s.permeable;
    // A rainwater object under the part (types.js HDV_UNDER), a known one on a part that may have it.
    if ("under" in s && !(Object.hasOwn(HDV_UNDER, s.under) && UNDER_TYPES.includes(s.type))) delete s.under;
    // Its size set by hand (types.js underSize): numbers in metres, only with an object.
    if ("underSize" in s) {
      const z = s.underSize;
      const ok = s.under && z && typeof z === "object" && Object.keys(z).every((k) => ["w", "top", "h"].includes(k))
        && (z.w === undefined || num(z.w, 0.3, 50)) && (z.top === undefined || num(z.top, 0, 5)) && (z.h === undefined || num(z.h, 0.2, 5));
      if (!ok) delete s.underSize;
    }
    if (s.permeable && !PERMEABLE_TYPES.includes(s.type)) delete s.permeable;
    if ("roadClass" in s && !/^(motorway|local[1-4]|road[1-3])$/.test(s.roadClass)) delete s.roadClass;
    if ("wayId" in s && !(Number.isSafeInteger(s.wayId) && s.wayId > 0)) delete s.wayId;
    if ("signs" in s) s.signs = cleanSigns(s.signs).slice(0, MAX_PER_PART);
    if (s.signs && !s.signs.length) delete s.signs;
    s.items = Array.isArray(s.items) ? s.items.filter((it) => it && it.kind in ITEMS && num(it.f, 0, 1)) : [];
    // A lamp's height (types.js LAMP_HEIGHTS) and a bike rack along the street (Magdalena, 13. 11. 2026).
    for (const it of s.items) {
      if ("h" in it && !(it.kind === "lamp" && LAMP_HEIGHTS.includes(it.h))) delete it.h;
      if ("along" in it && !(it.kind === "bike_rack" && it.along === true)) delete it.along;
      // The look of an item (types.js ITEM_STYLES) and a concrete crash barrier (6. 12. 2026); a historic lamp has no
      // height of its own.
      if ("style" in it && !ITEM_STYLES[it.kind]?.includes(it.style)) delete it.style;
      if (it.style) delete it.h;
      if ("concrete" in it && !(it.kind === "crash_barrier" && it.concrete === true)) delete it.concrete;
    }
  }
  delete p.zones; // signs for the whole profile were dropped (Bára 10. 11. 2026)
  p.edges = typeof p.edges === "object" && p.edges ? p.edges : {};
  for (const side of ["left", "right"]) {
    if (side in p.edges && !EDGE_KINDS.has(p.edges[side])) p.edges[side] = "open";
    if (`${side}Style` in p.edges && !EDGE_STYLES.has(p.edges[`${side}Style`])) delete p.edges[`${side}Style`];
    // Floors of the building set by hand (app.js renderEdge).
    const lv = p.edges[`${side}Levels`];
    if (lv !== undefined && !(Number.isInteger(lv) && lv >= 1 && lv <= 60)) delete p.edges[`${side}Levels`];
  }
  for (const side of ["leftInfo", "rightInfo"]) {
    const info = p.edges[side];
    if (!info || typeof info !== "object") { delete p.edges[side]; continue; }
    for (const k of INFO_NUMBERS) if (k in info && !num(info[k], 0, 100000)) delete info[k];
    // The block's shape (derive.js blockShape) decides panel house or tenement: all four numbers or none.
    const b = info.block;
    if (b !== undefined && !(b && ["length", "width", "fill", "parts"].every((k) => num(b[k], 0, 100000)))) delete info.block;
  }
  return p;
}

// The parts a setting belongs to (derive.js sets it there, profile.js and streetmix.js read it there). On a part
// of another type it is a leftover of a type change in Návrh, and the drawing would still follow it (the sidewalk
// paving of position under a lane, the arrows and the cyclist of a lane under a sidewalk).
const LANES = ["lane", "sharrow_lane", "bus", "bus_bike"];
const FIELD_TYPES = {
  dir: Object.keys(TYPES).filter((k) => TYPES[k].directional), bikeDir: ["lane", "sharrow_lane"], turn: [...LANES, "tram_mixed"],
  orient: ["parking"], use: ["parking"], position: ["parking"], color: ["cycle_lane", "advisory_cycle_lane"],
  bed: Object.keys(TYPES).filter((k) => TYPES[k].bed), bedGuess: Object.keys(TYPES).filter((k) => TYPES[k].bed),
  narrow: ["railway"],
  zone: [...ZONE_LANES],
  withBus: Object.keys(TYPES).filter((k) => TYPES[k].tracks), rail: Object.keys(TYPES).filter((k) => TYPES[k].tracks), trolley: LANES, wires: LANES, roadClass: LANES,
  under: UNDER_TYPES, underSize: UNDER_TYPES, permeable: PERMEABLE_TYPES,
};
// Gives a part a new type and drops the settings that do not belong to it; a directional type gets a direction.
export function retype(s, type) {
  s.type = type;
  for (const [k, types] of Object.entries(FIELD_TYPES)) if (k in s && !types.includes(type)) delete s[k];
  if (TYPES[type]?.directional && !s.dir) s.dir = "forward";
  return s;
}

// Traffic signs (signs.js): known keys, a speed as a number, a plate only in a known pair (SIGN_CHOICES), a
// direction word.
function cleanSigns(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((x) => x && Object.hasOwn(SIGNS, x.k)).map((x) => ({ k: x.k,
    ...(num(x.v, 1, 200) ? { v: x.v } : {}),
    ...(signChoice(x) ? { plate: x.plate } : {}),
    ...(["forward", "backward"].includes(x.dir) ? { dir: x.dir } : {}),
    ...(["left", "right"].includes(x.walk) ? { walk: x.walk } : {}),
    ...(x.k === "ip14a" && typeof x.ref === "string" && /^[A-Z0-9 -]{1,12}$/.test(x.ref) ? { ref: x.ref } : {}) })).slice(0, 12);
}

// Where a saved cut may lie: the states of the app with the margins of their OSM extracts (countries/<ISO>.js bounds,
// [lon0, lat0, lon1, lat1]; Bára 16. 11. 2026: a cut in Košice or Graz was lost on reload).
const inStates = (lat, lon) => [...Object.values(COUNTRIES).map((c) => c.bounds), ...Object.values(LATE_BOUNDS)].some(([x0, y0, x1, y1]) => num(lat, y0, y1) && num(lon, x0, x1));

// Position of the cut: numbers in and around the states of the app, reach of each side 1–100 m (dragging reaches 100 m, Bára 27. 11. 2026); else no cut.
export function cleanCut(c) {
  cutNow(c);
  if (!c || !num(c.lat, -90, 90) || !num(c.lon, -180, 180) || !inStates(c.lat, c.lon) || !num(c.bearing, -360, 360)) return null;
  const reach = c.reach && num(c.reach.left, 1, 100) && num(c.reach.right, 1, 100) ? { left: c.reach.left, right: c.reach.right } : undefined;
  const span = c.span && num(c.span.left, 0, 70) && num(c.span.right, 0, 70) ? { left: c.span.left, right: c.span.right } : undefined;
  // What the export credits (app.js, city.js creditLines): a region's name, the DMVS flag and the keys of the sources
  // that gave data (credits.js), nothing else.
  const src = c.sources || {};
  const known = knownSources(src);
  // In the order of the files saved before (ortho, orthoCity, passport), the newer keys after them.
  const first = Object.fromEntries(["ortho", "orthoCity", "passport"].filter((k) => k in known).map((k) => [k, known[k]]));
  const sources = { ...(typeof src.region === "string" && src.region && { region: src.region.slice(0, 80) }), ...(src.dmvs === true && { dmvs: true }), ...first, ...known };
  return { ...c, name: String(c.name || ""), note: typeof c.note === "string" ? c.note : "", reach, span, sources };
}
