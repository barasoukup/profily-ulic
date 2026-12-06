// Who walks and rides in a profile (Bára 4. 12. 2026: one cyclist and five walkers repeated over and over). The people
// of Streetmix (CC BY-SA 4.0; app/public/streetmix/): walkers of all ages, with a stick, a walker, in a wheelchair, with
// a dog, a child or a white cane; a child on a bike and a rider of a kick scooter. The beach people
// (people-32 to -39) and Bernie stay out. Each drawing takes the next of the list from a start given by the profile, so
// no walker repeats in one profile until the list is used up and the same profile always looks the same.
export const WALKERS = [
  "people-01", "people-16", "people-22", "johnny-01", "people-23", "people-05", "people-19", "people-11", "junebug-01",
  "people-28", "people-07", "people-31", "people-12", "people-24", "people-03", "people-17", "people-21", "johnny-02",
  "people-27", "people-09", "people-26", "people-14", "junebug-02", "people-20", "people-06", "people-29", "people-08",
  "people-02", "people-13", "people-30", "people-10", "junebug-03", "people-04", "people-18", "people-15",
];
// [riding away from the viewer, towards them]: our own cyclists (generic/, evaluation/cyclists/draw.py; Bára 4. 12. 2026:
// Streetmix's have an odd pointed helmet), a man and a woman with a round helmet and without, a cargo bike with a child
// in its box; Streetmix's child on a bike (drawn only from the front) and the rider of a kick scooter stay.
const own = (name) => [`../generic/${name}-outbound`, `../generic/${name}-inbound`];
export const RIDERS = [
  own("cyclist-m-helmet"), own("cyclist-f"), own("cyclist-f-helmet"), own("cyclist-m"),
  [own("cyclist-f-helmet")[0], "people-25"], own("cargo-bike"), ["scooter-outbound", "scooter-inbound"],
];

// What drives in a traffic lane (Bára 4. 12. 2026: a van and a lorry for livelier lanes): mostly cars of Streetmix, now
// and then our own European van and lorry (generic/, evaluation/vans/draw.py; Bára 6. 12. 2026: Streetmix's looked
// American and painted), a lorry only in a traffic lane wide enough for one (LORRY_MIN; not on an access road or among
// the cycle symbols of a narrow street).
const VAN = "../generic/van", LORRY = "../generic/lorry";
export const DRIVERS = ["car", "car", VAN, "car", "car", LORRY, "car"];

// What grows in a front garden: a bush (null) or flowers of a colour.
export const BLOOMS = [null, "flowers-red", null, "flowers-yellow", null, "flowers-white", "flowers-blue"];

let walked = 0, rode = 0, drove = 0, grew = 0;
// A start of its own for each profile: its widths (the same profile, the same people).
export function castFor(segments = []) {
  let h = 0;
  for (const s of segments) h = (h * 31 + Math.round((s.width || 0) * 100) + (s.type || "").length) % 9973;
  walked = h % WALKERS.length;
  rode = h % 2; // the first cyclist is always a grown-up on a bike
  // Vehicles and flowers start by the kinds of the parts, not their widths: dragging a boundary must not turn the car
  // of another lane into a lorry (review 6. 12. 2026), nor make the design differ from the state where nothing changed.
  let k = 0;
  for (const s of segments) k = (k * 31 + (s.type || "").length) % 9973;
  drove = k % DRIVERS.length;
  grew = k % BLOOMS.length;
}
export const walker = () => WALKERS[walked++ % WALKERS.length];
export const rider = (forward) => RIDERS[rode++ % RIDERS.length][forward ? 0 : 1];
export const bloom = () => BLOOMS[grew++ % BLOOMS.length];
// The vehicle of a part of the roadway of a type, a width (cm) and a direction.
const LORRY_MIN = 325;
export function driver(forward, w, type = "lane") {
  const kind = DRIVERS[drove++ % DRIVERS.length];
  return `${kind === LORRY && (type !== "lane" || w < LORRY_MIN) ? "car" : kind}-${forward ? "outbound" : "inbound"}`;
}
export const CAST_FILES = [...WALKERS, ...new Set(RIDERS.flat()), ...[VAN, LORRY].flatMap((v) => [`${v}-inbound`, `${v}-outbound`])];
