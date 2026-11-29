// Sets of part types shared by the derivation.


export const TRAM_KINDS = new Set(["tram_mixed", "tram_lane", "tramway"]);

// Surfaces people walk on, where trees, platforms and kerb parking can be placed.
export const WALK = new Set(["sidewalk", "sidewalk_bikes", "shared_path", "paved_area"]);

// A narrow raised paved strip between two carriageways is a median / traffic island.
export const ROADWAY = new Set(["lane", "sharrow_lane", "bus", "bus_bike", "tram_mixed", "tram_lane", "tramway", "cycle_lane", "advisory_cycle_lane", "parking", "shoulder"]);

// Parts where a lamp, bench or other standing thing cannot be: vehicles drive or park there.
export const TRAFFIC = new Set(["lane", "sharrow_lane", "access_road", "shoulder", "bus", "bus_bike", "tram_mixed",
  "cycle_lane", "advisory_cycle_lane", "parking", "tramway", "tram_lane"]);
