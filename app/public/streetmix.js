// Convert a pilot profile to Streetmix street data (schema 35, metric) for POST /api/v1/streets.
// Streetmix segments are listed left to right like ours; "outbound" points away from the viewer
// (our "forward"), "inbound" towards them.
import { TYPES } from "./types.js";
import { city, country, creditLines } from "./city.js";

const SCHEMA_VERSION = 35;
const CURB = 0.15; // sidewalk elevation (m)

const rid = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 7);
const way = (dir) => (dir === "backward" ? "inbound" : "outbound");

// Streetmix turn-lane variants for OSM turn values.
const TURN = {
  left: "left", "left;through": "left-straight", through: "straight", "through;right": "right-straight",
  right: "right", "left;right": "both", "left;through;right": "left-right-straight",
};

// Direction of the nearest driving lane, for parked cars.
function laneDir(segs, i) {
  for (let d = 1; d < segs.length; d++) {
    for (const j of [i - d, i + d]) {
      if (["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed"].includes(segs[j]?.type)) return segs[j].dir;
    }
  }
  return "forward";
}

function segment(s, i, segs, total) {
  const dir = way(s.dir);
  const side = segs.slice(0, i).reduce((a, x) => a + x.width, 0) + s.width / 2 < total / 2 ? "left" : "right";
  switch (s.type) {
    case "sidewalk": return ["sidewalk", "normal"];
    case "sidewalk_bikes": return ["sidewalk", "normal"];
    // Streetmix has no shared foot-and-cycle path: a cycle lane on sidewalk level.
    case "shared_path": return ["bike-lane", `${dir}|regular|sidewalk`];
    case "platform": return ["sidewalk", "dense"];
    case "paved_area": case "unknown": case "wall": return ["sidewalk", "empty"];
    case "outdoor_seating": return ["outdoor-dining", "occupied|sidewalk"];
    case "tree_row": return ["sidewalk-tree", "big"];
    case "green": return ["divider", "planting-strip"];
    // Streetmix has no rainwater objects: green as green, the gravel trench as a median.
    case "swale": case "retention_basin": return ["divider", "planting-strip"];
    case "infiltration_trench": return ["divider", "median"];
    case "front_garden": return ["divider", "bush"];
    case "median": return ["divider", "median"];
    case "cycle_track": return ["bike-lane", `${dir}|regular|sidewalk`];
    case "cycle_lane": return ["bike-lane", `${dir}|${s.color ? "red" : "regular"}|road`];
    case "advisory_cycle_lane": return ["bike-lane", `${dir}|regular|road`];
    case "parking": {
      const pd = way(laneDir(segs, i));
      const o = s.orient === "perpendicular" ? "sideways" : s.orient === "angled" ? `angled-front-${side}` : pd;
      return ["parking-lane", `${o}|${side}`];
    }
    case "lane":
      if (s.turn && TURN[s.turn]) return ["turn-lane", `${dir}|${TURN[s.turn]}`];
      return ["drive-lane", s.bikeDir ? `${dir}|car-with-bike` : `${dir}|car`];
    case "sharrow_lane": return ["drive-lane", `${dir}|sharrow`];
    // Streetmix has no shared space: a lane (Bára 29. 11. 2026), at the roadway's level.
    case "shared_space": return ["drive-lane", `${dir}|car`];
    case "access_road": return ["drive-lane", "inbound|car"];
    case "shoulder": return ["divider", "striped-buffer"];
    case "bus": return ["bus-lane", `${dir}|regular|typical`];
    case "bus_bike": return ["bus-lane", `${dir}|shared|typical`];
    case "tram_mixed": return ["streetcar", `${dir}|regular`];
    // The reserved lane and the separate bed both go as Streetmix's streetcar on a coloured lane; a grass bed on grass.
    case "tram_lane": case "tramway": return ["streetcar", `${dir}|${s.bed === "grass" ? "grass" : "colored"}`];
    // Streetmix has no railway beside a street: a gravel median (the beds of rails are gravel).
    case "railway": return ["divider", "median"];
    case "water": return null;
    default: return ["sidewalk", "empty"];
  }
}

// A railing item at a part's outer side (f 0: its left, 1: its right; within a quarter of the part).
const railed = (s, f) => !!s?.items?.some((it) => it.kind === "railing" && Math.abs((it.f ?? 0.5) - f) < 0.25);

function boundary(kind, info) {
  const floors = Math.max(1, Math.min(20, info?.levels || 4));
  switch (kind) {
    case "building": return { variant: floors > 4 ? "narrow" : "residential", floors, elevation: CURB };
    // A railing at the street's outer edge (a bridge's, ortho-osm.js bridgeRailings): Streetmix has no railing item, its
    // fence boundary is the nearest.
    case "structure": case "fence": case "railing": return { variant: "fence", floors: 1, elevation: CURB };
    case "water": return { variant: "waterfront", floors: 1, elevation: CURB };
    case "garden": case "green": return { variant: "grass", floors: 1, elevation: CURB };
    default: return { variant: "parking-lot", floors: 1, elevation: CURB };
  }
}

// Not offered in the app for now: streetmix.net does not accept requests from other websites
// (no CORS, github.com/streetmix/streetmix/issues/3828), so the button would fail on GitHub Pages.
// The conversion stays (and is tested) for when it does, or for a small proxy.
export function toStreetmix(profile, name, src = {}) {
  const segs = profile.segments;
  const total = segs.reduce((a, s) => a + s.width, 0);
  const segments = [];
  segs.forEach((s, i) => {
    const m = segment(s, i, segs, total);
    if (!m) return;
    segments.push({
      id: rid(),
      type: m[0],
      variantString: m[1],
      width: +s.width.toFixed(2),
      // Streetmix has no parking on the sidewalk: a parking lane, raised when the cars stand fully on it.
      elevation: (TYPES[s.type]?.raised && s.type !== "shared_space") || (s.type === "parking" && s.position === "on_kerb") ? CURB : 0,
      slope: { on: false, values: [] },
    });
  });
  const width = +segments.reduce((a, s) => a + s.width, 0).toFixed(2);
  const street = {
    schemaVersion: SCHEMA_VERSION,
    showAnalytics: false,
    width,
    units: 0,
    // The state's driving side (countries/<ISO>.js leftHand: Cyprus, Malta), so Streetmix draws the arrows that way.
    leftHandTraffic: !!country.leftHand,
    location: null,
    userUpdated: true,
    skybox: "day",
    weather: null,
    boundary: {
      left: { id: rid(), ...boundary(railed(segs[0], 0) ? "railing" : profile.edges?.left, profile.edges?.leftInfo) },
      right: { id: rid(), ...boundary(railed(segs.at(-1), 1) ? "railing" : profile.edges?.right, profile.edges?.rightInfo) },
    },
    segments,
    editCount: 0,
  };
  // The street is public and derived from the data of the cut's city and OSM: their credit goes with it in the
  // name (Streetmix has no description field), as the export's data line (city.js creditLines; src: the cut's
  // sources, the region of a national DTM, the orthophoto).
  const credit = creditLines(city, src)[0].replace(/^Data: /, "data ");
  return { name: `${name} (${credit})`, data: { street, plugins: {} }, clientUpdatedAt: new Date().toISOString() };
}
