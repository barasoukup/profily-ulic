# The states of the overview map (tools/build_coverage.mjs, the About dialog) as one clean coverage (Bára 19. 12. 2026: "as a
# cartographer it grates on me"): the states' boundaries come from different sources (ČÚZK, GUGiK, GISCO, OSM…) and each was simplified
# on its own, so neighbours overlapped (Czechia and Germany 33 km²) and left slivers between them (600 holes). Here:
#   1. every boundary of states*.json noded together and polygonized: faces;
#   2. a face in one state is that state's; in two (an overlap) the state first in states.json's order; in none but closed by two
#      states or more (a sliver between neighbours, under GAP_KM2) the neighbour it shares the longest edge with; larger holes stay (Lake Constance);
#   3. the faces dissolved per state (neighbours share the very same edges) and simplified together (shapely coverage_simplify,
#      about 500 m as before), so a shared border stays one line.
# Written to tools/coverage-states.json ({ id: rings }, rounded to 0.001°), which build_coverage.mjs draws the states from.
# Needs shapely ≥ 2.1 (GEOS 3.12): QGIS's Python on Bára's computer:
#   Q=/Applications/QGIS-master-7108d05.app/Contents; PYTHONHOME=$Q/Resources \
#   PYTHONPATH=$Q/Resources/python3.12:$Q/Resources/python3.12/site-packages:$Q/Resources/python3.12/lib-dynload \
#   $Q/MacOS/python3.12 tools/build_coverage_states.py
# then node tools/build_coverage.mjs. Run again whenever states*.json change (tests/coverage.test.js checks the ids match).
# The towns and areas drawn over a state (surface maps, orthophoto towns, NUTS 3 left out) are fitted to its clean outline in a
# second run: node tools/build_coverage.mjs --overlays=<file> writes them, this tool with --overlays=<file> (the states as they are
# in tools/coverage-states.json) cuts each to its state, adds the slivers between it and the state's border (thin, under SNAP km away),
# simplifies it with the state as one coverage (the state's border kept as drawn) and writes tools/coverage-snap.json; then
# node tools/build_coverage.mjs. In short, after a change of states*.json or of a town's area:
#   python tools/build_coverage_states.py; node tools/build_coverage.mjs --overlays=/tmp/o.json;
#   python tools/build_coverage_states.py --overlays=/tmp/o.json; node tools/build_coverage.mjs
import json, os, re, sys
import shapely
from shapely.geometry import Polygon, MultiPolygon, LineString
from shapely.ops import unary_union, polygonize

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, "..", "app", "public")
FILES = ["states.json", "states-america.json", "states-oceania.json", "states-australia.json"]
GAP_KM2 = 60  # a hole between states up to this is a sliver of the sources, not a lake
ONE_KM2 = 5  # a hole within one state up to this is a crumb of its sources
TOL = 0.012  # degrees of coverage_simplify (Visvalingam–Whyte, area tol²: about as coarse as build_coverage.mjs TOL 0.005 of Douglas–Peucker)

SNAP = 0.01  # degrees (about 1 km): how far from an area a sliver along its state's border may reach
OVERLAYS = next((a[11:] for a in sys.argv if a.startswith("--overlays=")), None)


def polys(g):
    return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if isinstance(p, Polygon) and not p.is_empty]


def even_odd(rings):
    g = Polygon()
    for r in rings:
        if len(r) >= 3:
            g = g.symmetric_difference(shapely.make_valid(Polygon(r)))
    # Only the areas (a ring made valid may leave lines and points too: a collection has no boundary).
    return unary_union(polys(shapely.make_valid(g)))


def rings_of(g):
    rings = []
    for p in polys(g):
        for r in [p.exterior, *p.interiors]:
            pts = []
            for x, y in r.coords:
                q = [round(x, 3), round(y, 3)]
                if not pts or pts[-1] != q:
                    pts.append(q)
            if len(pts) >= 4:
                rings.append(pts)
    return rings


if OVERLAYS:
    clean = json.load(open(os.path.join(HERE, "coverage-states.json")))
    shape = {k: even_odd(r) for k, r in clean.items()}
    out = {}
    for o in json.load(open(OVERLAYS)):
        S, O = shape[o["state"]], even_odd(o["rings"])
        inner = S.intersection(O)
        near = O.buffer(SNAP)
        # The pieces of the state outside the area that touch it and lie (almost) all within SNAP of it: slivers along the border.
        add = [p for p in polys(S.difference(O)) if p.intersects(inner) and p.difference(near).area < 0.05 * p.area]
        fit = unary_union(polys(shapely.make_valid(unary_union([*polys(inner), *add]))))
        rest = unary_union(polys(shapely.make_valid(S.difference(fit))))
        a, _ = shapely.coverage_simplify([fit, rest], TOL / 2, simplify_boundary=False)
        out[o["key"]] = {"h": o["h"], "rings": rings_of(a)}
    json.dump(out, open(os.path.join(HERE, "coverage-snap.json"), "w"), separators=(",", ":"))
    print(f"{len(out)} areas fitted to their states")
    sys.exit(0)

states = {}
for f in FILES:
    for k, rings in json.load(open(os.path.join(PUB, f))).items():
        if re.match(r"^(land|foreign|closed)_", k) or "+" in k:
            continue
        states[k] = rings
order = list(states)


geom = {k: even_odd(r) for k, r in states.items()}
km2 = lambda g: g.area * 111.32 * 110.57 * max(0.2, __import__("math").cos(g.centroid.y * 3.14159 / 180))

# 1. faces of all the boundaries noded together
lines = unary_union([g.boundary for g in geom.values()])
faces = list(polygonize(lines))
owner = {}
idx = shapely.STRtree(list(geom.values()))
keys = list(geom)
for i, f in enumerate(faces):
    p = f.representative_point()
    hits = [keys[j] for j in idx.query(p, predicate="within")]
    if hits:
        owner[i] = min(hits, key=order.index)
# 2. faces in no state: slivers between neighbours to the neighbour of the longest shared edge
sliver = 0
for i, f in enumerate(faces):
    if i in owner or km2(f) > GAP_KM2:
        continue
    best, length, touching = None, 0, set()
    for j in idx.query(f.buffer(1e-9)):
        k = keys[j]
        L = f.boundary.intersection(geom[k].boundary).length
        if L > 0:
            touching.add(k)
        if L > length:
            best, length = k, L
    # Between two states or more (a gap between the parts of one state is a place it leaves out: Italy between Lombardy and
    # South Tyrol, towns/lombardy-area.js), unless a crumb of its sources (under ONE_KM2).
    if len(touching) >= 2 or (touching and km2(f) < ONE_KM2):
        owner[i] = best
        sliver += 1
# 3. dissolve per state, simplify as one coverage
out_geoms = []
for k in keys:
    parts = [faces[i] for i, o in owner.items() if o == k]
    out_geoms.append(unary_union(parts) if parts else Polygon())
simple = shapely.coverage_simplify(out_geoms, TOL, simplify_boundary=True)


out = {k: rings_of(g) for k, g in zip(keys, simple)}
json.dump(out, open(os.path.join(HERE, "coverage-states.json"), "w"), separators=(",", ":"))
overl = sum(1 for i in owner if len([1 for j in idx.query(faces[i].representative_point(), predicate="within")]) > 1)
print(f"{len(faces)} faces, {overl} in two states (to the first), {sliver} slivers between states filled; {len(out)} states written")
