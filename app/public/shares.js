// How the width of the street is shared out: walking, cycling, public transport, moving cars,
// parking, green and the rest (metres and per cent of the whole cut, edges not counted). A part
// shared by two counts half for each (Bára): the shared path for walking and cycling, the bus lane
// open to cyclists, the lane with a tram. Where cyclists are only let in (a sidewalk open to them, a
// lane with sharrows) the part counts for walking or cars alone.
import { t } from "./i18n.js";
import { LOOSE } from "./types.js";

export const SHARE_GROUPS = [
  { key: "pesi", label: t("shares.walking"), color: "#cbb89a" },
  { key: "cyclists", label: t("shares.cycling"), color: "#c0604f" },
  { key: "mhd", label: t("shares.publicTransport"), color: "#d8413f" },
  { key: "auta", label: t("shares.movingCars"), color: "#5c5c59" },
  { key: "parking", label: t("common.parking"), color: "#9b9b97" },
  { key: "green", label: t("common.greenery"), color: "#7fb04a" },
  { key: "ostatni", label: t("shares.other"), color: "#dcd8cd" },
];
const SHARE_OF = {
  sidewalk: "pesi", sidewalk_bikes: "pesi", shared_path: ["pesi", "cyclists"],
  cycle_track: "cyclists", cycle_lane: "cyclists", advisory_cycle_lane: "cyclists",
  platform: "mhd", bus: "mhd", bus_bike: ["mhd", "cyclists"], tram_mixed: ["mhd", "auta"], tram_lane: "mhd", tramway: "mhd",
  // One surface for all (zones.js): half for walking, half for the cars.
  shared_space: ["pesi", "auta"],
  lane: "auta", sharrow_lane: "auta", access_road: "auta", shoulder: "auta",
  parking: "parking",
  green: "green", tree_row: "green", front_garden: "green",
  // Rainwater objects (types.js water) count with the green: they are green and blue infrastructure.
  swale: "green", infiltration_trench: "green", retention_basin: "green",
};

// The lawn beyond the street's last sidewalk, roadway or trees, shown up to a fence or a river, is its surroundings, not its space: it is not
// shared out (Bára 1. 1. 2027; Gargulákova in Brno: 17 m of lawn made the street 68 % green). Green the user drew there is.
const outerLawn = (s) => s.type === "green" && s.source !== "user";
export function streetParts(profile) {
  const segs = profile.segments;
  let a = 0, b = segs.length;
  while (a < b && outerLawn(segs[a])) a++;
  while (b > a && outerLawn(segs[b - 1])) b--;
  return a < b ? segs.slice(a, b) : segs;
}

export const shares = (profile) => shareOut(streetParts(profile));
function shareOut(segments) {
  const total = segments.reduce((a, s) => a + s.width, 0) || 1;
  const m = Object.fromEntries(SHARE_GROUPS.map((g) => [g.key, 0]));
  for (const s of segments) {
    const to = [SHARE_OF[s.type] || "ostatni"].flat();
    for (const k of to) m[k] += s.width / to.length;
  }
  return SHARE_GROUPS.map((g) => ({ ...g, m: +m[g.key].toFixed(2), pct: (100 * m[g.key]) / total }));
}

// What a design changes in the shares, in metres: the groups that gained first, the biggest change first. "Other" (walls,
// empty places) says nothing to anyone. Of the whole profile, the lawn at its end too: a roadway taken back for it is a gain.
export function balance(before, after) {
  const was = Object.fromEntries(shareOut(before.segments).map((g) => [g.key, g.m]));
  return shareOut(after.segments).map((g) => ({ key: g.key, label: g.label, color: g.color, d: +(g.m - was[g.key]).toFixed(2) }))
    .filter((g) => g.key !== "ostatni" && Math.abs(g.d) >= 0.05).sort((a, b) => b.d - a.d);
}

// How much of the street lets the rain in (Magdalena, 13. 11. 2026): permeable (green, swales, trenches,
// a grass or gravel tram bed, an unpaved surface), partly permeable (permeable paving, grass pavers), sealed (asphalt,
// paving, concrete, tram panels), water, and the rest (walls, unknown). By the part's surface; what lies under it does
// not count.
export const SURFACE_GROUPS = [
  { key: "propustne", label: t("shares.permeable"), color: "#7fb04a" },
  { key: "castecne", label: t("shares.partlyPermeable"), color: "#b8c98a" },
  { key: "nepropustne", label: t("shares.impermeable"), color: "#7c7a74" },
  { key: "water", label: t("shares.waterSurface"), color: "#7fa9cf" },
  { key: "jine", label: t("shares.other"), color: "#dcd8cd" },
];
// A retention pond holds water back, it does not soak it away (Fable): with water. "Voda a ostatní" read like the
// palette's rainwater group (Bára): water and the rest apart.
const GREEN = new Set(["green", "tree_row", "front_garden", "swale", "infiltration_trench"]);
const WATER = new Set(["water", "retention_basin"]), OTHER = new Set(["wall", "unknown"]);
function surfaceOf(s) {
  if (GREEN.has(s.type)) return "propustne";
  if (WATER.has(s.type)) return "water";
  if (OTHER.has(s.type)) return "jine";
  if (s.type === "railway") return "castecne"; // a gravel bed lets the rain through
  if (s.type === "tramway") return ["grass", "gravel"].includes(s.bed) ? "propustne" : "nepropustne";
  if (LOOSE[s.permeable]) return "propustne";
  if (s.permeable) return "castecne";
  return "nepropustne";
}
export function surfaces(profile) {
  const segments = streetParts(profile), total = segments.reduce((a, s) => a + s.width, 0) || 1;
  const m = Object.fromEntries(SURFACE_GROUPS.map((g) => [g.key, 0]));
  for (const s of segments) m[surfaceOf(s)] += s.width;
  return SURFACE_GROUPS.map((g) => ({ ...g, m: +m[g.key].toFixed(2), pct: (100 * m[g.key]) / total }));
}
