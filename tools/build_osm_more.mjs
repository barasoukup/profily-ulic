// The additions to the OSM tiles that the street database shares with the app (Bára 26. 12. 2026: one pack for both), put into
// the folder of tiles tools/build_osm_data.sh made, from the same extract:
//   node tools/build_osm_more.mjs <extract.osm.pbf> <folder of tiles>
// Kinds of their own (osmtile.js MORE), so what draws the profiles never takes them for its streets, areas and points:
//   xn  points on the roads (crossings, signals, gates …), destinations (their kind, no name) and places with a population
//   xw  ways the tiles leave out: for bicycles away from the roads, roads being built or planned
//   xa  land use, schools, hospitals, town halls and marketplaces, waterworks, simplified to 2 m, in the tiles with a road
//   r   turn restrictions, at their via point: { from, via, to } in m
//   m   on a way that is there: more of its tags and the numbers of its routes ("12+,15-": + along the way, - against it)
// The table of routes (number → id, route, ref, name …) and the extract's date go to more.json beside the tiles (the packer
// puts them in the pack). Needs osmium. © OpenStreetMap contributors, ODbL 1.0.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { TILE } from "../app/public/osmtile.js";
import { linesOf } from "./lines.mjs";
import { enc, ringArea, tilePieces } from "./osm_areas.mjs";

const [pbf, dir] = process.argv.slice(2);
if (!pbf || !dir) { console.error("node tools/build_osm_more.mjs <extract.osm.pbf> <tiles>"); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "osm-more-"));
const osmium = (...args) => execFileSync("osmium", args, { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 }).toString();
// The lines a command writes; a command that fails fails the build.
async function* linesFrom(cmd, args) {
  const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "inherit"] }), done = new Promise((ok, no) => { child.on("close", ok); child.on("error", no); });
  yield* linesOf(child.stdout);
  const code = await done;
  if (code) throw new Error(`${cmd} ${args[0]}: ${code}`);
}
const keyOf = (x, y) => `${Math.floor(x / TILE)}_${Math.floor(y / TILE)}`;
// The tiles the box of a segment touches.
function tilesOf(a, b) {
  const [x0, y0] = keyOf(Math.min(a[0], b[0]), Math.min(a[1], b[1])).split("_").map(Number), [x1, y1] = keyOf(Math.max(a[0], b[0]), Math.max(a[1], b[1])).split("_").map(Number), out = [];
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) out.push(`${ix}_${iy}`);
  return out;
}
const pick = (t, re) => Object.fromEntries(Object.entries(t).filter(([k]) => re.test(k)));

const ROAD_POINT = (t) => /^(crossing|traffic_signals|give_way|stop|mini_roundabout)$/.test(t.highway) || t.traffic_calming
  || t.cycleway === "asl" || /^(level_crossing|crossing|tram_crossing|tram_level_crossing)$/.test(t.railway) || /^(gate|lift_gate|swing_gate|cycle_barrier|block|bollard|sliding_gate|chain|kerb)$/.test(t.barrier) || /^(lowered|flush|raised)$/.test(t.kerb);
const ROAD_POINT_KEYS = /^(crossing_ref|cycleway|highway|railway|barrier|traffic_calming|crossing|traffic_signals|direction|tactile_paving|kerb|button_operated|access|bicycle|foot|motor_vehicle)(:|$)/;
// Stations, the places vehicles stop at, squares mapped as points.
const STOP = (t) => /^(station|halt)$/.test(t.railway) || /^(station|stop_position)$/.test(t.public_transport) || t.place === "square";
const STOP_KEYS = /^(railway|highway|public_transport|station|train|subway|tram|light_rail|bus|trolleybus|place|name)$/;
// A stop or platform of today's tiles gets its name (their points and areas have none).
const PLATFORM = (t) => t.highway === "bus_stop" || t.highway === "platform" || t.railway === "platform" || t.public_transport === "platform";
// The axes of rivers and canals (the tiles have only the areas of water), and the bridges and tunnels for walking.
const RIVER = (t) => /^(river|canal)$/.test(t.waterway);
const CROSSING_WAY = (t) => /^(footway|path|steps|pedestrian)$/.test(t.highway) && [t.bridge, t.tunnel].some((v) => v && v !== "no");
const GOAL = ["shop", "amenity", "office", "craft", "tourism", "historic"];
const NO_GOAL = /^(bench|waste_basket|bicycle_parking|parking|parking_space|parking_entrance|shelter|vending_machine|recycling|waste_disposal|hunting_stand|street_lamp|post_box|telephone|clock|grit_bin|information|yes|no)$/;
const AREA = (t) => /^(residential|industrial|commercial|retail|railway|military|education|construction)$/.test(t.landuse)
  || /^(school|kindergarten|college|university|hospital|townhall|marketplace)$/.test(t.amenity) || /^(water_works|wastewater_plant)$/.test(t.man_made);
// Plots nobody may enter that nothing else in the tiles tells (parking and buildings are there already).
const CLOSED = (t) => /^(private|no)$/.test(t.access) && !t.highway && !t.building && !t.parking && !/^(parking|parking_space)$/.test(t.amenity) && t.leisure !== "swimming_pool";
const WAY_MORE = /^(source:maxspeed|vehicle|motorcar|motorroad|moped|motorcycle|hgv|lane_markings|alt_name|old_name|official_name|proposed|construction|disused|informal)$/;
const NEW_WAY = /^(highway|waterway|name|ref|surface|smoothness|width|bicycle|foot|access|segregated|oneway|lit|layer|bridge|tunnel|tracktype|maxspeed|lanes|cycleway|footway|motor_vehicle)(:|$)/;
const BIKE = (t) => /^(yes|designated)$/.test(t.bicycle) || t.highway === "cycleway";

// What the tiles hold: the ways, and which tiles have a road.
const ways = new Set(), points = new Set(), roadTiles = new Set(), names = fs.readdirSync(dir).filter((f) => /^-?\d+_-?\d+\.json$/.test(f));
for (const f of names) for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
  if (line.startsWith('{"t":"n"')) points.add(JSON.parse(line).i);
  if (!line.startsWith('{"t":"w"')) continue;
  const e = JSON.parse(line);
  if (e.k?.highway || e.k?.railway) ways.add(e.i); // rails too: the numbers of the lines on them
  if (!e.k?.highway) continue;
  roadTiles.add(f.slice(0, -5));
}

const add = new Map(), count = {}; // tile → its new lines
const put = (key, el) => { if (!add.has(key)) add.set(key, []); add.get(key).push(JSON.stringify(el)); count[el.t] = (count[el.t] || 0) + 1; };

// 1. Relations: the routes of each way, the restrictions; the points and first points of ways they need.
const rel = path.join(tmp, "rel.osm.pbf");
osmium("tags-filter", pbf, "r/type=restriction", "r/route=bicycle,bus,tram,light_rail,trolleybus", "-o", rel, "--overwrite");
const unesc = (s) => s.replace(/%([0-9a-f]+)%/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
const routes = [], routesOf = new Map(), restrictions = [], point = new Map();
for await (const line of linesFrom("osmium", ["cat", rel, "-f", "opl"])) {
  const parts = line.split(" "), kind = line[0], id = Number(parts[0].slice(1)), field = (c) => parts.find((p, i) => i && p[0] === c)?.slice(1) || "";
  if (kind === "n") { point.set(id, [Number(field("x")), Number(field("y"))]); continue; }
  if (kind === "w") continue;
  const t = Object.fromEntries(field("T").split(",").filter(Boolean).map((p) => p.split("=").map(unesc)));
  const members = field("M").split(",").filter(Boolean).map((m) => { const at = m.indexOf("@"); return { kind: m[0], id: Number(m.slice(1, at)), role: unesc(m.slice(at + 1)) }; });
  if (t.type === "restriction") {
    const of = (role) => members.filter((m) => m.role === role), rule = Object.entries(t).find(([k]) => k === "restriction" || k.startsWith("restriction:"));
    if (rule && of("from").length && of("via").length && of("to").length) restrictions.push({ id, tags: { [rule[0]]: rule[1], ...(t.except && { except: t.except }) }, from: of("from"), via: of("via"), to: of("to") });
  } else if (t.route) {
    const n = routes.push([id, ...["route", "ref", "name", "network", "cycle_highway", "state", "from", "to"].map((k) => t[k] ?? null)]) - 1;
    for (const m of members) if (m.kind === "w" && !/^(platform|stop)/.test(m.role)) {
      if (!routesOf.has(m.id)) routesOf.set(m.id, new Set());
      routesOf.get(m.id).add(`${n}${m.role === "forward" ? "+" : m.role === "backward" ? "-" : ""}`);
    }
  }
}
// The points of the ways a restriction leads over (read again: few of the ways of the routes are needed).
const viaWays = new Map(restrictions.flatMap((r) => r.via.filter((v) => v.kind === "w").map((v) => [v.id, []])));
if (viaWays.size) for await (const line of linesFrom("osmium", ["cat", rel, "-t", "way", "-f", "opl"])) {
  const id = Number(line.slice(1, line.indexOf(" ")));
  if (viaWays.has(id)) viaWays.set(id, line.slice(line.lastIndexOf(" N") + 2).split(",").map((n) => point.get(Number(n.slice(1)))).filter(Boolean));
}
for (const r of restrictions) {
  const pts = r.via.flatMap((v) => (v.kind === "n" ? [point.get(v.id)] : viaWays.get(v.id))).filter(Boolean);
  if (!pts.length) continue;
  const list = (ms) => ms.map((m) => `${m.kind}${m.id}`).join(",");
  const el = { t: "r", i: r.id, k: r.tags, g: enc([pts[0]], 1e6), m: { from: list(r.from), via: list(r.via), to: list(r.to) } };
  // Over a way: in every tile the way goes through (the street database, 26. 12. 2026), so the tiles round a place are enough.
  const keys = new Set([keyOf(...pts[0])]);
  for (let i = 0; i + 1 < pts.length; i++) for (const key of tilesOf(pts[i], pts[i + 1])) keys.add(key);
  for (const key of keys) put(key, el);
}

// 2. Points, ways and areas.
const sel = path.join(tmp, "sel.osm.pbf");
osmium("tags-filter", pbf, "w/highway", "n/highway", "n/railway", "n/barrier", "n/kerb", "n/traffic_calming", "n/place", "nwr/public_transport", "nwr/railway=platform", "w/waterway=river,canal", "n/cycleway=asl", "wr/access=private,no", ...GOAL.map((k) => `nwr/${k}`),
  "wr/landuse=residential,industrial,commercial,retail,railway,military,education,construction", "wr/man_made=water_works,wastewater_plant", "-o", sel, "--overwrite");
// A line simplified to tol metres (Douglas–Peucker), its ends kept.
function simplify(pts, tol) {
  const kx = 111320 * Math.cos((pts[0][1] * Math.PI) / 180), ky = 110574, keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = pts[a], dx = (pts[b][0] - ax) * kx, dy = (pts[b][1] - ay) * ky, len = Math.hypot(dx, dy);
    let far = -1, max = tol;
    for (let i = a + 1; i < b; i++) {
      const px = (pts[i][0] - ax) * kx, py = (pts[i][1] - ay) * ky, d = len ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
      if (d > max) { max = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const wayMore = new Map(), stopNames = new Map(); // stopNames: "n" or "w" + id → name
function addWay(id, t, coords) {
  const m = pick(t, WAY_MORE), on = routesOf.get(id);
  if (on) m.routes = [...on].join(",");
  if (ways.has(id)) { if (Object.keys(m).length) wayMore.set(id, m); return; }
  if (!(t.highway === "construction" || t.highway === "proposed" || BIKE(t) || RIVER(t) || CROSSING_WAY(t) || [...(on || [])].some((r) => routes[parseInt(r, 10)][1] === "bicycle"))) return;
  // As build_osm_tiles.mjs cuts a line: each tile the runs of segments that touch it.
  const runs = new Map();
  for (let i = 0; i < coords.length - 1; i++) {
    for (const key of tilesOf(coords[i], coords[i + 1])) {
      const r = runs.get(key) || runs.set(key, []).get(key), last = r.at(-1);
      if (last && last[1] === i) last[1] = i + 1; else r.push([i, i + 1]);
    }
  }
  for (const [key, rs] of runs) for (const [a, b] of rs) put(key, { t: "xw", i: id, k: pick(t, NEW_WAY), o: a, g: enc(coords.slice(a, b + 1), 1e6), ...(Object.keys(m).length && { m }) });
}
const goalOf = (t) => { const k = GOAL.find((g) => t[g] && !NO_GOAL.test(t[g])); return k ? { [k]: t[k] } : null; };
const metre = ([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]; // a destination to about a metre
for await (const raw of linesFrom("osmium", ["export", sel, "-f", "geojsonseq", "-u", "type_id", "-x", "print_record_separator=false"])) {
  if (!raw) continue;
  const f = JSON.parse(raw), t = f.properties, g = f.geometry, id = Number(String(f.id).slice(1));
  if (PLATFORM(t) && t.name) stopNames.set(g.type === "Point" ? `n${id}` : `w${g.type === "MultiPolygon" ? Math.floor(id / 2) : id}`, t.name);
  if (g.type === "Point") {
    if (ROAD_POINT(t)) put(keyOf(...g.coordinates), { t: "xn", i: id, k: pick(t, ROAD_POINT_KEYS), g: enc([g.coordinates], 1e6) });
    if (STOP(t) || (PLATFORM(t) && !points.has(id))) put(keyOf(...g.coordinates), { t: "xn", i: id, k: pick(t, STOP_KEYS), g: enc([g.coordinates], 1e6) });
    const goal = goalOf(t) || (t.place && t.population ? pick(t, /^(place|population|name)$/) : null);
    if (goal) { const at = metre(g.coordinates); put(keyOf(...at), { t: "xn", i: id, k: goal, g: enc([at], 1e6) }); }
  } else if (g.type === "LineString") {
    if (t.highway || RIVER(t)) addWay(id, t, g.coordinates);
  } else if (g.type === "MultiPolygon") {
    // osmium numbers an area by its way (even) or relation (odd).
    const own = Math.floor(id / 2), from = id % 2 ? "relation" : "way";
    if (from === "way" && t.highway) addWay(own, t, g.coordinates[0][0]);
    const goal = goalOf(t);
    if (goal) {
      const big = g.coordinates.map((p) => p[0]).sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0], mid = (k) => (Math.min(...big.map((p) => p[k])) + Math.max(...big.map((p) => p[k]))) / 2;
      const at = metre([mid(0), mid(1)]);
      put(keyOf(...at), { t: "xn", i: own, k: goal, g: enc([at], 1e6) });
    }
    if (!AREA(t) && !CLOSED(t)) continue;
    const k = pick(t, /^(landuse|amenity|man_made|access|military)$/);
    for (const poly of g.coordinates) {
      const rings = poly.map((r) => simplify(r, 2)).filter((r) => r.length > 3);
      if (rings.length) for (const [key, el] of tilePieces(rings, own, k, (n) => roadTiles.has(n), 5)) put(key, { ...el, t: "xa" });
    }
  }
}

for (const [id, on] of routesOf) if (ways.has(id) && !wayMore.has(id)) wayMore.set(id, { routes: [...on].join(",") }); // the rails

// 3. Into the tiles: the additions of each way on its lines, the new elements at the end.
let marked = 0;
for (const name of new Set([...names.map((f) => f.slice(0, -5)), ...add.keys()])) {
  const file = path.join(dir, `${name}.json`), old = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
  const lines = old.map((line) => {
    const e = JSON.parse(line), name = PLATFORM(e.k || {}) && !e.k.name && stopNames.get(`${e.t === "n" ? "n" : "w"}${e.i}`);
    const m = { ...(e.t === "w" && wayMore.get(e.i)), ...(name && { name }) };
    if (!Object.keys(m).length) return line;
    marked++;
    return JSON.stringify({ ...e, m });
  });
  fs.writeFileSync(file, [...lines, ...(add.get(name) || [])].join("\n") + "\n");
}
const date = osmium("fileinfo", "-g", "header.option.osmosis_replication_timestamp", pbf).trim() || osmium("fileinfo", "-e", "-g", "data.timestamp.last", pbf).trim();
fs.writeFileSync(path.join(dir, "more.json"), JSON.stringify({ date, routes: { fields: ["id", "route", "ref", "name", "network", "cycle_highway", "state", "from", "to"], rows: routes } }));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`doplňky: ${JSON.stringify(count)}, cest se značkami navíc ${wayMore.size} (${marked} kusů), tras ${routes.length}, zákazů ${restrictions.length}, data ${date}`);
