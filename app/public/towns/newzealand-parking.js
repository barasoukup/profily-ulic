// Christchurch's on-street parking (Bára 2. 12. 2026): Christchurch City Council's open data, FeatureServer OpenData/Road, layer 10
// ParkingOnStreetCasual (polylines along the kerb: the stalls' number ParkingSpaces and the line's length) and layer 11
// ParkingOnStreetRestricted (points: stalls kept for mobility, loading, goods vehicles, motorcycles). CC BY 4.0 by the council's
// catalogue; CORS for the app's origin, no key (evaluation/new-zealand/REPORT.md).
// The register lists only the kerbs the council manages, so it says where parking is and never where it is not: a side with a line
// gets OSM's parking tags (lane, orientation), a side without keeps what OSM and the estimate say. The tags go to the cut's way as a
// surface map's wayTags do (cut-core.js), so the rules and the orthophoto estimate read them as any OSM tag. A side OSM tags itself
// keeps its tags (the council's line does not outweigh the mapper's choice, a no included).
import { metres } from "../gis.js";

const CCC_ROAD = "https://gis.ccc.govt.nz/server/rest/services/OpenData/Road/FeatureServer";
// A clearway stops no one outside its hours but a lane in them, so it says nothing; a bus stop, a coach or taxi rank is no parking
// lane, so the points are the classes of stalls in a parking lane only.
const ACTIVE = "ServiceStatus='Active' AND Clearway='No'";
const KEPT_CLASSES = "('Mobility','Loading Zone','Goods Vehicles','Motorcycle')";
const query = (layer, where, fields, bbox) => `${CCC_ROAD}/${layer}/query?${new URLSearchParams({ where, geometry: bbox, geometryType: "esriGeometryEnvelope",
  inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: fields, outSR: "4326", resultRecordCount: "2000", f: "geojson" })}`;
export const casualUrl = (bbox) => query(10, ACTIVE, "ParkingSpaces", bbox);
export const restrictedUrl = (bbox) => query(11, `${ACTIVE} AND VehicleClass IN ${KEPT_CLASSES}`, "ParkingSpaces", bbox);

// More than the service gives at once (2000) is a failure, not a cut short without a word (as Wellington's kerb lines).
export const featuresOf = (json) => {
  if (json?.exceededTransferLimit || json?.properties?.exceededTransferLimit) throw new Error("Parking: over 2000 features");
  return json?.features || [];
};

// Metres of kerb a stall takes along the line: a parallel stall 5–6.5 m (the register's median 5.6), a perpendicular one about
// 2.5 m, an angled one between (in the register 7 % of the lines have 2.5–3.5 m a stall, another 10 % 4–4.5 m).
const PERPENDICULAR_BELOW = 3.3, ANGLED_BELOW = 4.2;
export const orientOf = (metresPerStall) => (metresPerStall < PERPENDICULAR_BELOW ? "perpendicular" : metresPerStall < ANGLED_BELOW ? "diagonal" : "parallel");

const ALONG = 20, NEAR = 1.5, FAR = 14, PARALLEL_COS = Math.cos((25 * Math.PI) / 180), MIN_KERB = 4;

// The way as local metres (x east, y north) round the centre, each vertex with its distance along the way.
function localWay(way, [lon0, lat0]) {
  const [kx, ky] = metres(lat0);
  const to = ([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * ky];
  const pts = way.geometry.map((g) => to([g.lon, g.lat]));
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, to };
}

// Where a point lies by the way: the distance along it, across it (positive on its left) and the way's direction there.
function placeOn(w, p) {
  let best = null;
  for (let i = 1; i < w.pts.length; i++) {
    const [ax, ay] = w.pts[i - 1], dx = w.pts[i][0] - ax, dy = w.pts[i][1] - ay, len = Math.hypot(dx, dy) || 1;
    const u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (len * len)));
    const d = Math.hypot(p[0] - ax - u * dx, p[1] - ay - u * dy);
    if (!best || d < best.d) best = { d, along: w.at[i - 1] + u * len, across: (dx * (p[1] - ay) - dy * (p[0] - ax)) / len, dir: [dx / len, dy / len] };
  }
  return best;
}
const lengthOf = (w, path) => path.slice(1).reduce((sum, q, i) => sum + Math.hypot(w.to(q)[0] - w.to(path[i])[0], w.to(q)[1] - w.to(path[i])[1]), 0);
const nearCut = (cut, pl) => pl && Math.abs(pl.along - cut.along) <= ALONG && Math.abs(pl.across) >= NEAR && Math.abs(pl.across) <= FAR;

// The kerb the register's lines give each side of the way near the cut: its length and the stalls in it (the line's stalls shared
// by the length of each piece). A piece counts when it runs along the way (within 25°), 1.5–14 m from its axis.
function addLines(w, cut, features, sides) {
  for (const f of features) {
    const g = f.geometry, paths = g?.type === "LineString" ? [g.coordinates] : g?.type === "MultiLineString" ? g.coordinates : [];
    const total = paths.reduce((sum, path) => sum + lengthOf(w, path), 0), spaces = Number(f.properties?.ParkingSpaces) || 0;
    if (!(total > 0) || !(spaces > 0)) continue;
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      const a = w.to(path[i - 1]), b = w.to(path[i]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const pl = len > 0 ? placeOn(w, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) : null;
      if (!nearCut(cut, pl) || Math.abs(((b[0] - a[0]) * pl.dir[0] + (b[1] - a[1]) * pl.dir[1]) / len) < PARALLEL_COS) continue;
      const s = sides[pl.across > 0 ? "left" : "right"];
      s.kerb += len; s.spaces += (spaces * len) / total;
    }
  }
}
function addPoints(w, cut, features, sides) {
  for (const f of features) {
    const pl = f.geometry?.type === "Point" ? placeOn(w, w.to(f.geometry.coordinates)) : null;
    if (nearCut(cut, pl)) sides[pl.across > 0 ? "left" : "right"].stalls += 1;
  }
}

// OSM's parking tags for the sides of the way where the register has stalls near the cut (none for the others). centre: the cut's
// [lon, lat]; casual and restricted: the features of the two layers.
export function parkingTags(way, centre, { casual = [], restricted = [] }) {
  if (!way?.geometry?.length) return {};
  const w = localWay(way, centre), cut = placeOn(w, [0, 0]);
  const sides = { left: { kerb: 0, spaces: 0, stalls: 0 }, right: { kerb: 0, spaces: 0, stalls: 0 } };
  addLines(w, cut, casual, sides);
  addPoints(w, cut, restricted, sides);
  const tags = {};
  for (const side of ["left", "right"]) {
    const s = sides[side], mapped = Object.keys(way.tags || {}).some((k) => new RegExp(`^parking:(lane:)?(${side}|both)\\b`).test(k));
    if (mapped) continue;
    if (s.kerb >= MIN_KERB && s.spaces > 0) Object.assign(tags, { [`parking:${side}`]: "lane", [`parking:${side}:orientation`]: orientOf(s.kerb / s.spaces) });
    else if (s.stalls) Object.assign(tags, { [`parking:${side}`]: "lane", [`parking:${side}:orientation`]: "parallel" });
  }
  return tags;
}
