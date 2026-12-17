// What else the City of Melbourne publishes of its streets beside the surface map (towns/australia.js; Bára 17. 12. 2026), the same API:
// - its trees and street furniture (seats, bicycle rails, bollards, planters) as points beside OSM's. ?melbournepoints=0 leaves them out.
// - the cafés with outdoor seats (the census of land use, CLUE): the place is the property's, the terrace is drawn at its facade on the
//   street of its address (an estimate). ?melbournecafe=0.
// - the buildings of the same census: the counted floors, the year and the use of a house, before the height. ?melbournefloors=0.
// Left out (evaluation/australia/REPORT.md): the lights (a grid of measured lux, and feature lighting only), the signs (a quarter of
// the speeds differ from OSM's).
import { flagsOf } from "../flags.js";
import { osmTiles, getJSON, metres, boxAround, addPoints } from "../gis.js";
import { inside } from "../places.js";
import { memory } from "./planimetrics.js";

const flag = flagsOf("PROFILY_AU");
const API = "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets";
const cached = memory();
// The census asked from this year on; of a property's records the newest counts.
const CENSUS = "census_year>=date'2025'";
export const STREET_SETS = {
  trees: { set: "trees-with-species-and-dimensions-urban-forest", geo: "geolocation", fields: ["latitude", "longitude"] },
  furniture: { set: "street-furniture-including-bollards-bicycle-rails-bins-drinking-fountains-horse-", geo: "geo_point_2d", fields: ["latitude", "longitude", "type"],
    where: "type in ('Seat','Bicycle Rails','Bollard','Floral Crate/Planter Box')" },
  cafes: { set: "cafes-and-restaurants-with-seating-capacity", geo: "location", fields: ["latitude", "longitude", "building_address", "census_year"], where: `${CENSUS} and seating_type='Seats - Outdoor' and number_of_seats>0` },
  houses: { set: "buildings-with-name-age-size-accessibility-and-bicycle-facilities", geo: "location",
    fields: ["latitude", "longitude", "census_year", "construction_year", "number_of_floors_above_ground", "predominant_space_use"], where: CENSUS },
};
export function pointsUrl(id, bbox) {
  const { set, geo, fields, where } = STREET_SETS[id], [x0, y0, x1, y1] = bbox.split(",").map(Number);
  return `${API}/${set}/exports/json?${new URLSearchParams({ where: `in_bbox(${geo}, ${y0}, ${x0}, ${y1}, ${x1})${where ? ` and ${where}` : ""}`, select: fields.join(",") })}`;
}
// The box widened to a grid of SNAP degrees (about 50 m): a cut dragged a little asks nothing new. (The portal forbids the browser's cache.)
const SNAP = 0.0005;
export const snapBox = (bbox) => bbox.split(",").map((v, i) => ((i < 2 ? Math.floor(v / SNAP + 1e-6) : Math.ceil(v / SNAP - 1e-6)) * SNAP).toFixed(4)).join(",");
// The records with a place. A cut does not wait for them longer than WAIT, nor fail with them.
const WAIT = 6000;
async function ask(id, bbox) {
  const late = new Promise((_, no) => setTimeout(() => no(new Error("timeout")), WAIT));
  try {
    const list = await cached(`${id} ${bbox}`, () => Promise.race([getJSON(pointsUrl(id, bbox), { quota: true }), late]));
    return list.map((r) => ({ ...r, x: Number(r.longitude), y: Number(r.latitude) })).filter((r) => r.x && r.y);
  } catch (err) {
    console.warn("Melbourne bez odpovědi, řez bez ní:", id, err?.message);
    return [];
  }
}

const FURNITURE = { Seat: { amenity: "bench" }, "Bicycle Rails": { amenity: "bicycle_parking" }, Bollard: { barrier: "bollard" }, "Floral Crate/Planter Box": { barrier: "planter" } };
const SOURCE = "Melbourne";

// The terraces of the cafés: from the property's place towards the street of its address, the last wall on the way is the facade, the
// tables TABLES m before it. A place in no building, or farther than DEEP from the facade (a mall, a tower's plot), gives none.
const TABLES = 1, DEEP = 25, SAME = 8;
export function terraces(cafes, elements, lat) {
  const [kx, ky] = metres(lat), xy = (p) => [p.lon * kx, p.lat * ky], out = [];
  const streets = elements.filter((e) => e.type === "way" && e.tags?.highway && e.tags.name && e.geometry?.length > 1);
  const houses = elements.filter((e) => e.type === "area" && e.tags?.building && e.geometry?.length > 2).map((e) => [e.geometry.map(xy)]);
  const known = elements.filter((e) => e.type === "node" && e.tags?.leisure === "outdoor_seating").map((e) => xy(e.geometry[0]));
  for (const c of cafes) {
    const p = [c.x * kx, c.y * ky], address = ` ${String(c.building_address || "").toLowerCase()} `;
    let best = null;
    for (const w of streets) {
      if (!address.includes(` ${w.tags.name.toLowerCase()} `)) continue;
      const pts = w.geometry.map(xy);
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]], v = [b[0] - a[0], b[1] - a[1]], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2 || 1)));
        const q = [a[0] + u * v[0], a[1] + u * v[1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (!best || d < best.d) best = { q, d };
      }
    }
    if (!best || best.d < 1) continue;
    const at = (s) => [p[0] + ((best.q[0] - p[0]) * s) / best.d, p[1] + ((best.q[1] - p[1]) * s) / best.d];
    let wall = null;
    for (let s = 0; s < best.d; s += 0.5) if (houses.some((h) => inside(h, ...at(s)))) wall = s;
    if (wall === null || wall > DEEP) continue;
    const t = at(Math.min(wall + 0.5 + TABLES, best.d));
    if (known.some((k) => Math.hypot(k[0] - t[0], k[1] - t[1]) < SAME)) continue;
    known.push(t);
    out.push({ type: "node", id: -100000 - out.length, tags: { leisure: "outdoor_seating", source: SOURCE }, geometry: [{ lon: t[0] / kx, lat: t[1] / ky }] });
  }
  return out;
}

const on = (id) => flag(id) !== "0";
export async function streetOsm(lat, lon, radius, here) {
  if (!here) return osmTiles(lat, lon, radius);
  const box = snapBox(boxAround(lat, lon, radius));
  const [o, trees, furniture, cafes] = await Promise.all([osmTiles(lat, lon, radius),
    ...["trees", "furniture"].map((id) => (on("melbournepoints") ? ask(id, box) : [])), on("melbournecafe") ? ask("cafes", box) : []]);
  const layer = (list) => ({ features: list.map((r) => ({ attributes: r, geometry: { x: r.x, y: r.y } })) });
  addPoints(o, [layer(trees), layer(furniture)], [() => ({ natural: "tree" }), (a) => FURNITURE[a.type] || null], SOURCE, lat);
  o.elements.push(...terraces(cafes, o.elements, lat));
  return o;
}

// A house of the census as app/cut-core.js takes it; h: the height of the part under the facade (m), or null. The count is the whole
// property's: where it does not fit the part's height (a tower's count on its podium) the height decides, and OSM's building:levels, which
// knows the podium, comes before both (fromHeight; Fawkner Street: 101 floors over a podium of 3). A clinic or a school says nothing of the look.
const USES = [[/^House/, "house"], [/Apartment|Student/, "apartments"], [/^Office/, "office"], [/^Retail|^Wholesale/, "retail"], [/^Commercial Accomm/, "hotel"],
  [/^Manufacturing|^Workshop|^Storage/, "industrial"]];
const STOREY = [2.4, 6.5];
export function censusHouse(records, h, at = null) {
  // (Several properties in one footprint: of the newest records the one whose place is nearest to the facade, at [lon, lat].)
  const far = (r) => (at ? Math.hypot((r.x - at[0]) * 0.79, r.y - at[1]) : 0);
  const a = [...records].sort((p, q) => String(q.census_year).localeCompare(String(p.census_year)) || far(p) - far(q))[0];
  if (!a) return {};
  const n = Number(a.number_of_floors_above_ground), year = parseInt(a.construction_year, 10), type = USES.find(([re]) => re.test(a.predominant_space_use || ""))?.[1];
  const fits = n >= 1 && (!(h > 0) || (h / n >= STOREY[0] && h / n <= STOREY[1]));
  return { ...(fits && { cornice: n, roof: 0, total: n, fromHeight: true }), ...(year > 1800 && year < 2100 && { built: year }), ...(type && { type }) };
}
// The census's records whose place lies in the footprint (rings) under the facade.
export async function censusAt(rings) {
  if (!rings?.length || !on("melbournefloors")) return [];
  const xs = rings.flat().map((p) => p[0]), ys = rings.flat().map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => v.toFixed(5)).join(",");
  return (await ask("houses", box)).filter((r) => inside(rings, r.x, r.y));
}
