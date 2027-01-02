// Segment types of the street profile. Colors follow Streetmix-like ground tones.
// label: the one name of the type, in the palette, the editor and under the drawing (Bára: one name
// everywhere; under a narrow part it shrinks or is left out). raised: on the curb (15 cm above the roadway).
import { city } from "./city.js";
import { t, ucfirst } from "./i18n.js";

// A part's name: the hatched strip of a roadway (V 13) is a krajnice drawn so, named by what it is; a lane of an obytná
// or sdílená zóna by its zone (Bára 2. 12. 2026: a living street's lane is no "jízdní pruh"; zones.js, the state's livingStreet).
const ZONE_NAMES = { home: () => t("app.zoneHome"), shared: () => t("app.zoneShared"), pedestrian: () => t("app.zonePedestrian") };
const ZONE_PARTS = new Set(["lane", "sharrow_lane", "access_road"]);
export const partLabel = (s) => (s?.hatched ? t("types.hatchedArea") : s?.bay && s.type === "bus" ? t("types.busBay")
  : s?.type === "paved_area" && LOOSE[s.permeable] ? LOOSE[s.permeable].label
  : ZONE_NAMES[s?.zone] && ZONE_PARTS.has(s.type) ? ZONE_NAMES[s.zone]() : TYPES[s?.type]?.label || s?.type);
export const TYPES = {
  sidewalk: { label: t("common.sidewalk"), color: "#d6d1c4", raised: true, sprite: "people" },
  sidewalk_bikes: { label: t("types.sidewalkCyclingAllowed"), color: "#d9c9c0", raised: true, sprite: "people", withBike: true },
  shared_path: { label: t("types.sharedUsePath"), color: "#d4b8a8", raised: true, sprite: "people", withBike: true },
  front_garden: { label: t("types.frontGarden"), color: "#a7c66b", raised: true, sprite: "bush" },
  green: { label: t("common.greenery"), color: "#8fbf55", raised: true, sprite: "bush" },
  tree_row: { label: t("common.treeRow"), color: "#7fb04a", raised: true, sprite: "tree" },
  platform: { label: t("types.platform"), color: "#e0cfa0", raised: true, sprite: "people" },
  cycle_track: { label: t("types.cycleTrack"), color: "#c1786a", raised: true, sprite: "biker", directional: true },
  cycle_lane: { label: t("types.cycleLane"), color: "#b5574a", sprite: "biker", directional: true },
  advisory_cycle_lane: { label: t("types.advisoryCycleLane"), color: "#8a5a50", sprite: "biker", directional: true },
  parking: { label: t("common.parking"), color: "#7b7b78", sprite: "car" },
  lane: { label: t("types.trafficLane"), color: "#5c5c59", sprite: "car", directional: true },
  sharrow_lane: { label: ucfirst(t("profile.cycleSymbols")), color: "#5c5c59", sprite: "car", directional: true, sharrow: true },
  access_road: { label: t("types.accessRoad"), color: "#8a8780", sprite: "car" },
  shoulder: { label: t("types.hardStrip"), color: "#77756f" },
  bus: { label: t("types.busLane"), color: "#9c4038", sprite: "bus", directional: true },
  bus_bike: { label: t("types.busCycleLane"), color: "#9c4038", sprite: "bus", directional: true, bike: true },
  // Three kinds of tram (Bára): in a lane shared with cars; a reserved tram lane in the roadway, level with it
  // and marked off; a separate tram bed, raised behind curbs, of panels, gravel or grass (TRAM_BEDS).
  tram_mixed: { label: t("types.tramMixedTraffic"), color: "#736a55", sprite: "streetcar", tracks: true, directional: true },
  tram_lane: { label: t("types.tramLane"), color: "#6f6a5e", sprite: "streetcar", tracks: true, directional: true, marked: true },
  tramway: { label: t("types.segregatedTramway"), color: "#a39d8c", sprite: "streetcar", tracks: true, directional: true, raised: true, bed: true },
  // A railway on the ground beside the street (Bára 27. 11. 2026, Rudolfstraße in Linz: the track ran along the street
  // and the profile left it out): a gravel bed with a pair of rails for each track (segment.tracks, narrow gauge
  // segment.narrow). No vehicle and no overhead line: the picture is the bed only.
  railway: { label: t("common.railway"), color: "#9a948a", raised: true, rails: true },
  median: { label: t("types.centralReserve"), color: "#b4b2a9", raised: true },
  paved_area: { label: t("types.pavedArea"), color: "#cfccc2", raised: true },
  // One surface for all, level with the paving and without kerbs (Bára 29. 11. 2026, zones.js): only where the data have
  // one. Drawn with the people and vehicles of its zone (segment.zone).
  shared_space: { label: t("types.sharedSpace"), color: "#d2c7b2", raised: true, sprite: "zone" },
  outdoor_seating: { label: t("types.outdoorSeating"), color: "#d9c7a8", raised: true, sprite: "cafe" },
  // Rainwater management (Bára 12. 11. 2026, after Magdalena; Standardy hospodaření se srážkovými vodami na území
  // hl. m. Prahy, MHMP, ČVUT FSv, chap. 5.1): the surface objects as parts of their own, hdv: the standard's chapter.
  // Only in a design: the data do not tell them. What lies under a part is its "under" (HDV_UNDER).
  swale: { label: t("types.infiltrationSwale"), color: "#86b46a", raised: true, hdv: "5.1.5", water: true },
  infiltration_trench: { label: t("types.infiltrationTrench"), color: "#b8b1a2", raised: true, hdv: "5.1.6", water: true },
  retention_basin: { label: t("types.retentionBasin"), color: "#7fa9cf", raised: true, hdv: "5.1.10", water: true },
  water: { label: t("common.water"), color: "#7fa9cf" },
  wall: { label: t("types.wall"), color: "#a39e92", raised: true, wall: true },
  unknown: { label: t("types.unknown"), color: "#ebe8df", raised: true },
};

// Rainwater objects under a part (segment.under; the standard's chapter): under green, a sidewalk, parking…
export const HDV_UNDER = {
  // short: in the label under the drawing (the full name in the editor). size: the default size in metres (w wide,
  // its top at top under the surface, h high; w null: the part's width less 0.3 m a side). The standard sizes them
  // by calculation, not by a fixed size; its worked example has a trench 1.5 m wide holding 0.5 m of water. The
  // defaults are a first guess to be set by the design (segment.underSize).
  trench: { label: t("types.undergroundTrench"), short: t("types.trench"), hdv: "5.1.7", size: { w: 1.5, top: 0.4, h: 1 } },
  tank: { label: t("types.undergroundRetentionTank"), short: t("types.tank"), hdv: "5.1.11", size: { w: null, top: 0.8, h: 1.5 } },
  soakaway: { label: t("types.soakaway"), short: t("types.soakaway2"), hdv: "5.1.9", size: { w: 1, top: 0.5, h: 2.5 } },
};
// The size of the object under a part (m): set in the design, else the default; never wider than the part.
export function underSize(s) {
  const d = HDV_UNDER[s.under]?.size;
  if (!d) return null;
  const own = s.underSize || {};
  const room = Math.max(0.3, s.width - 0.2);
  return { w: +Math.min(room, own.w ?? d.w ?? Math.max(0.3, s.width - 0.6)).toFixed(2), top: own.top ?? d.top, h: own.h ?? d.h };
}
// The parts that may have one; with a průleh above, a rýha under it is the standard's "průleh s podzemní rýhou" (5.1.8).
export const UNDER_TYPES = ["shared_space", "green", "tree_row", "front_garden", "median", "swale", "sidewalk", "sidewalk_bikes", "shared_path", "paved_area", "parking", "platform", "outdoor_seating"];
// The paved parts that may be permeable (segment.permeable): true for permeable paving (joints, porous paving;
// 5.1.2), "unpaved" for an unpaved surface (fine gravel, compacted earth, woodchips…: no paving at all, but the
// rain soaks in too; Bára 12. 11. 2026).
// The loose grounds (Bára 17. 12. 2026: sand and bark beside fine gravel): label: the name of a paved area of it, short: after
// another part's name, bed and dot: its drawing (draw/ground.js). What the surface maps say: an attribute LOOSE of their areas.
export const LOOSE = {
  unpaved: { label: t("types.unpavedArea"), short: t("profile.unpaved"), bed: "#cdbf9f", dot: "#8e8170" },
  sand: { label: t("types.looseSand"), short: t("profile.looseSand"), bed: "#ecd79a", dot: "#cfb470" },
  bark: { label: t("types.looseBark"), short: t("profile.looseBark"), bed: "#a5754c", dot: "#6f4a2d" },
};
export const SURFACES = { "": t("types.ordinary"), true: t("types.permeablePaving"), unpaved: t("types.unpavedFineGravelCompacted"), sand: t("types.sandSurface"), bark: t("types.barkSurface") };
// (Fable: an unpaved shoulder, access road or dividing strip could not be marked.)
export const PERMEABLE_TYPES = ["shared_space", "sidewalk", "sidewalk_bikes", "shared_path", "paved_area", "parking", "outdoor_seating", "cycle_track", "shoulder", "access_road", "median"];

export const SOURCES = {
  dtm: { label: t("common.measuredSurfaceMap"), color: "#3b6d11" },
  passport: { label: t("common.townInventory"), color: "#2e8b84" }, // towns' passports (gis.js asPassport)
  osm: { label: t("common.addedOsm"), color: "#854f0b" },
  data: { label: t("types.cityOpenData"), color: "#2f6f8f" }, // Prague: trees of TSK, MHMP and the districts
  parking_data: { get label() { return city.parkingSource; }, color: "#0f6e56" }, // the current city's
  estimate: { label: t("common.estimate"), color: "#8f8b82" },
  orthophoto: { label: t("common.roadMarkingsOrthophoto"), color: "#c07a12" }, // lanes-ortho.js
  user: { label: t("common.editedManually"), color: "#534ab7" },
};

// Default widths (m) for newly added segments.
// Items drawn inside a segment (street furniture, barriers, slopes).
export const ITEMS = {
  tree: t("common.tree"), lamp: t("types.streetLight"), bench: t("types.bench"), bike_rack: t("types.cycleStand"), bike_share: t("types.cycleHire"),
  shelter: t("types.stopShelter"), signpost: t("types.signpostMap"), taxi: t("types.taxiRank"),
  bollard: t("types.bollard"), overhead_pole: t("types.overheadLinePole"), stop_post: t("types.stopFlag"), planter: t("types.planter"), crash_barrier: t("types.crashBarrier"), railing: t("types.railing"), fence: t("types.fenceWall"),
  shelter_green: t("types.stopShelterGreenRoof"),
  retaining_wall: t("types.retainingWall"), hedge: t("types.hedge"), slope: t("types.slopeEdge"), outdoor_seating: t("types.outdoorSeating"),
  // Streetmix's drawings for a design (Bára 4. 12. 2026): no data gives them, they are added by hand.
  parklet: t("types.parklet"), vendor: t("types.streetVendor"), food_truck: t("types.foodTruck"), utility_pole: t("types.utilityPole"), lane_divider: t("types.laneDivider"),
};

// Surfaces of a separate tram bed (segment.bed); the default is panels. Asphalt (beds used by buses) is drawn
// like the roadway.
export const TRAM_BEDS = { panels: { label: t("types.concretePanels"), color: "#b3ada0" }, gravel: { label: t("types.gravel"), color: "#9a948a" }, grass: { label: t("types.grass"), color: "#86b552" }, asphalt: { label: t("types.asphalt"), color: "#5c5c59" } };

// The heights a street lamp can be given (item.h, m; Magdalena: 6–8 m usually, 4 m in narrow streets); the picture's
// luminaire hangs at LAMP_H (m) when none is set.
export const LAMP_HEIGHTS = [4, 5, 6, 8, 10];
// The looks an item may have (it.style; none = the usual one): a historic lamp (6. 12. 2026), the separators of a cycle
// lane besides the flexible post (7. 12. 2026: a "zebra" hump, a hump with a post, a low kerb, a planter, a panel).
export const ITEM_STYLES = { lamp: ["historic"], lane_divider: ["bump", "bump_post", "kerb", "planter", "panel"] };
export const LAMP_H = 8.75;

// Turn arrows on a lane (segment.turn; OSM turn:lanes values joined by ";"): the words and their names, and the
// combinations Návrh offers (a lane from the data may carry any other combination of the words).
export const TURNS = { left: t("types.left"), slight_left: t("types.slightLeft"), sharp_left: t("types.sharpLeft"), through: t("types.straight"), right: t("types.right"),
  slight_right: t("types.slightRight"), sharp_right: t("types.sharpRight"), reverse: t("types.uTurn"), merge_to_left: t("types.merge"), merge_to_right: t("types.merge") };
export const TURN_CHOICES = ["left", "left;through", "through", "through;right", "right", "left;right", "left;through;right"];
export const isTurn = (v) => typeof v === "string" && v.split(";").every((x) => x in TURNS);

export const PARKING_USE = { disabled: t("types.disabled"), loading: t("common.loading"), reserved: t("types.reserved") };
// Where parked cars stand besides the roadway (segment.position; OSM parking:<side>=on_kerb|half_on_kerb): fully on
// the sidewalk, or across the kerb, half on the sidewalk. Without it, in the roadway.
export const PARKING_POSITION = { on_kerb: t("types.onSidewalk"), half_on_kerb: t("types.halfOnSidewalk") };

export const DEFAULT_WIDTH = {
  sidewalk: 2.5, sidewalk_bikes: 2.5, shared_path: 3, front_garden: 2, green: 2, tree_row: 2, platform: 3, cycle_track: 2.5, cycle_lane: 1.5, advisory_cycle_lane: 1.5, sharrow_lane: 3.25, parking: 2,
  shared_space: 6, swale: 2, infiltration_trench: 1, retention_basin: 4, lane: 3, access_road: 3, bus: 3.5, bus_bike: 4.25, tram_mixed: 3.25, tram_lane: 3.5, tramway: 3.5, railway: 4.5, median: 1.5, paved_area: 2, outdoor_seating: 3, water: 5, wall: 0.5, unknown: 2, shoulder: 1,
};

// MTVU code (CTVUK_KOD) to segment type.
// The code of a railway track of OSM in the profile's runs (ortho-osm.js, derive.js): beside the MTVU codes.
export const RAILWAY_CODE = 9810;
// OSM railway values that are a track at ground level (not abandoned, disused or razed ones), the width of the bed for
// a track of each (m) and the distance between two parallel tracks.
export const RAIL_KINDS = { rail: [4.5, 4], light_rail: [4.5, 4], subway: [4.5, 4], narrow_gauge: [3.5, 3] };
export function typeFromMtvu(code) {
  if (code === RAILWAY_CODE) return "railway";
  if (code === 701 || code === 700) return "lane";
  if (code === 702) return "sidewalk";
  if (code === 703) return "cycle_track";
  if (code === 704) return "parking";
  if (code === 705) return "tramway";
  if (code === 300) return "front_garden";
  if (code >= 500 && code < 600) return "water";
  if (code >= 400 && code < 500) return "green";
  if (code === null || code === undefined) return "unknown";
  return "paved_area";
}

// 602 "ostatní stavby" (garages, kiosks, walls) is not a building facade; it ends the profile as a minor structure.
export const isBuilding = (code) => code === 601 || code === 604 || code === 600;
export const isMinorStructure = (code) => code === 602;

// ---------------------------------------------------------------------------------------------------------------------
// Contracts of the modules (docs/code-health-plan.md, step 10): only a description in JSDoc, no code. A file refers to
// them as `@param {import("./types.js").Segment} s`. What the tests hold to: tests/countries.test.js (a state's module),
// tests/towns.test.js (a town's module).

/**
 * A part of the street profile (the one of `deriveProfile().segments`, of the saved JSON and of the editor). The ids
 * of the types are Czech (TYPES above); what the data do not know is left out.
 * @typedef {object} Segment
 * @property {string} type id of the type, a key of TYPES ("sidewalk", "lane", "parking", "tramway"…)
 * @property {number} width width across the street (m)
 * @property {string} [source] where the width comes from, a key of SOURCES ("dtm", "osm", "estimate", "orthophoto", "user"…)
 * @property {number} [wayId] the road of OSM whose axis lies in the part's roadway (a part of a roadway; missing: not known)
 * @property {"forward"|"backward"} [dir] direction of a lane (by the direction of the cut's street)
 * @property {Array<{ kind: string, [k: string]: any }>} [items] street furniture and barriers in the part (ITEMS)
 * @property {string} [orient] parking: "parallel", "perpendicular" or "angled"
 * @property {string} [position] parking: "on_kerb" or "half_on_kerb" (PARKING_POSITION)
 * @property {string} [use] parking: "disabled", "loading" or "reserved" (PARKING_USE)
 * @property {string} [peakBus] parking: a bus lane at these hours (OSM's conditional, "Mo-Fr 07:00-09:30"; derive/peak-bus.js)
 * @property {string} [turn] turn lane: OSM turn:lanes value ("left;through"; TURNS)
 * @property {string} [roadClass] the street's class of the city (TSK, MK I…) or of OSM, for the width rules
 * @property {string} [bed] bed of a separate tram track (TRAM_BEDS)
 * @property {boolean} [withBus] a tram track the buses use too
 * @property {boolean} [hatched] a hatched strip of the roadway (krajnice drawn so)
 * @property {boolean} [bay] a bus lane that is a stop's bay (derive/bus-bay.js): named so, without the bus lane's sign
 * @property {boolean|string} [permeable] permeable surface (SURFACES)
 * @property {string} [zone] a lane or a shared space in a zone: "home", "shared", "cycle", "cycleCars" (zones.js)
 */

/**
 * A profile as deriveProfile returns it (and the app keeps it).
 * @typedef {object} Profile
 * @property {Segment[]} segments from the left facade to the right one, as the viewer looks along the street
 * @property {{ left: string, right: string }} edges what ends each side: "building", "open", a fence…
 * @property {Array<any>} runs the pieces of the cut as read from the data (the map's polygons, OSM, the orthophoto)
 * @property {number} axisT offset of the street's axis from the cut's centre (m)
 * @property {boolean} [estimate] the profile is an estimate from OSM (no map of surfaces under the cut)
 * @property {string} [notice] what the viewer is told about the data
 */

/**
 * The one object deriveProfile takes: where the cut lies, the data read there, and what the app has decided.
 * @typedef {object} DeriveArgs
 * @property {[number, number]} center the cut's centre in the local frame (m)
 * @property {[number, number]} dir unit vector of the street's direction
 * @property {number} half half of the cut's length (m)
 * @property {Array<any>} polys the surface map's polygons (esriPolygons, mtvuPolygons)
 * @property {any} osm the OSM data of the place ({ ways, nodes… }, towns' `sources.osm`)
 * @property {any} frame the local frame (localFrame: metres around the cut)
 * @property {any} [way] the OSM way the cut crosses
 * @property {Array<any>} [tracks] the tram tracks (trackLines)
 * @property {Array<any>} [parking] the parking sections (`sources.parking`)
 * @property {Array<any>} [lines] the lines of the technical map (techLines)
 * @property {{ left?: number, right?: number }} [reach] how far the profile goes on each side (m)
 * @property {boolean} [inZps] whether a paid parking zone is known at the cut
 * @property {Object<string, number>} [itemReach] reach of the street furniture (m) by kind
 * @property {any} [ortho] the orthophoto's reading of the tram bed
 * @property {((s: number, e: number) => number)|null} [hatchAt] metres of hatching the hatch model sees between two t (lanesbywidth)
 * @property {Array<{rings: number[][][], bbox: number[], street: boolean, garden: boolean}>} [parcels] the cadastre's parcels in the cut's frame, whose street edge ends the profile (derive/parcel-edge.js)
 * @property {any} [lanesImage] the orthophoto's reading of the lanes (lanes-ortho.js)
 * @property {boolean} [roadOnPath] the road's polygon lies on a path (a town's property)
 * @property {boolean} [noParkGuess] no parking estimated by the law (the measured profile, Monaco)
 * @property {Array<any>} [lawAt] where the law's parking was laid
 * @property {any} [kerbParking] parking by the kerbs
 * @property {boolean} [osmParkGive] OSM's parking may narrow the lanes
 */

/**
 * A source of a town: the data it answers to a click (towns/<town>.js `sources`). Every function returns a promise; an
 * answer is an ArcGIS-like `{ features: [] }` with the flags the town's module adds (see towns/abroad.js: the empty one).
 * @typedef {object} Source
 * @property {(lat: number, lon: number, radius: number) => Promise<any>} osm the OSM data around a point
 * @property {(bbox: any, tags?: any, way?: any) => Promise<any>} surfaces the map of surfaces under the cut
 * @property {(bbox?: any) => Promise<any>} lines the lines and points of the technical map (tracks, fences, kerbs…)
 * @property {(...args: any[]) => Promise<any>} parking the parking places and sections
 * @property {(...args: any[]) => Promise<any>} podlaznost the floors and years of the houses
 */

/**
 * A town module (towns/<town>.js, registered in towns/index.js TOWNS under the id of the town or of the state's rest).
 * @typedef {object} Town
 * @property {Source} sources the data it asks on a click
 * @property {string[]} SURFACE_MAPS its own maps of surfaces for the map of the coverage ("all", ids of AREAS, "-NUTS3" to leave out; tools/build_coverage.mjs)
 * @property {null|{ service: string, datum?: number }} ortho its own orthophoto service for the lanes (null: the state's)
 * @property {boolean} [national] true: no fallback to the national map of ČÚZK (DMVS)
 * @property {Object<string, { box: [number, number, number, number], town?: string }>} [AREAS] where its own sources answer, by their ids
 * @property {(deps: object) => any} [maps] the base maps of the town (jihlava.js and the other Czech towns)
 */

/**
 * A state's module (countries/<ISO>.js; countries/default.js lists every field and what it does).
 * @typedef {object} Country
 * @property {string|null} code ISO 3166-1 alpha-2, null for a place in no state the app knows
 * @property {[number, number, number, number]|null} bounds [lon0, lat0, lon1, lat1]
 * @property {(s: Segment, segs: Segment[], i: number) => ({ min: number, zaklad: number, why: string }|null)} limits the width rules (rules.js)
 * @property {(belt: Segment[], width: number) => Array<{ level: string, text: string }>} tramBelt warnings of a tram belt
 * @property {() => ({ lo: number, base: number, why: string }|null)} contraflow width of a one-way street with contraflow cyclists
 * @property {{ dir: string, file: Function, plate: Function, label: Function, drawable: Function }} signs the traffic signs of the state (signs.js)
 * @property {string|null} bedOrtho orthophoto of a tram bed (ortho.js)
 * @property {string} laneOrtho orthophoto of the lanes (lanes-ortho.js), "none" for none
 * @property {boolean} parkGuess parking estimated by the law
 * @property {number} freeLane the free lane the law leaves beside parked cars (m per direction)
 * @property {Set<string>} [parkGuessRoads] the OSM highway classes the parking estimate runs on (else residential, unclassified)
 * @property {(info: any, look: string) => (number|undefined)} houseFloors the floors of a house of no known floors, by its look
 * @property {boolean} parkOnKerb the model's parking estimate may put cars on the kerb (false: only in the roadway)
 * @property {boolean} panorama Mapy.com panoramas
 * @property {"m" | "ft"} units the widths in the profile: metres or feet
 * @property {object} art the state's illustrations by city id
 * @property {boolean|((city: any) => boolean)} socialistLooks
 * @property {string[]} search the search services besides RÚIAN
 * @property {string|((tags: object) => string|null)} livingStreet what OSM's living_street is (zones.js)
 * @property {(tags: object) => boolean} sharedZone a shared zone besides living_street (zones.js)
 * @property {() => ({ cycle: string, cycleCars: string })} cycleNames the names of the cycle zone kinds (the Zone menu, the sign)
 */

// The hours of a bus lane at peak a parking strip keeps (derive/peak-bus.js, validate.js): a short plain text.
export const PEAK_HOURS = /^[\w :,;.\-+]{1,60}$/;
