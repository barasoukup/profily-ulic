// The section of a street around a cut and where to cut it along its length, for the street's typical cut (typical.js;
// Bára 15. 12. 2026: "a typical cut of the street, one real cut", moved here from the street database, lib/osm-arms.mjs
// of 9. 12. 2026, where it was first worked out). Pure: OSM elements with geometry [{lat, lon}], no frame of the cut.

const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
function frameAt(origin) {
  const kx = R * Math.cos(rad(origin.lat)) * (Math.PI / 180), ky = R * (Math.PI / 180);
  return {
    toXY: (p) => [(p.lon - origin.lon) * kx, (p.lat - origin.lat) * ky],
    toLatLon: ([x, y]) => ({ lat: origin.lat + y / ky, lon: origin.lon + x / kx }),
  };
}
const bearingOf = ([x0, y0], [x1, y1]) => ((Math.atan2(x1 - x0, y1 - y0) * 180) / Math.PI + 360) % 360;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const key = (p) => `${p.lat.toFixed(7)},${p.lon.toFixed(7)}`;

// One street under two spellings (an abbreviation, a diacritic, "Straße" and "Str."): the same name.
export function sameStreet(a, b) {
  const norm = (s) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/ß/g, "ss").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ł/g, "l")
    .replace(/\b(street|st|strasse|str|avenue|ave|boulevard|blvd|rue|calle|carrer|gade|vej)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
  const x = norm(a), y = norm(b);
  return Boolean(x && y && x === y);
}

// A street is cut on its carriageway: a footway or a cycle path that carries the street's name (a pavement round a
// square) counts only where the name has nothing else.
const OWN_PATHS = new Set(["footway", "cycleway", "path", "steps", "bridleway", "platform", "corridor"]);
const roadWays = (osm) => (osm?.elements || []).filter((w) => w.type === "way" && w.tags?.highway && w.geometry?.length > 1);
function streetWays(ways) {
  const named = ways.filter((w) => w.tags?.name);
  const roads = new Set(named.filter((w) => !OWN_PATHS.has(w.tags.highway)).map((w) => w.tags.name));
  return named.filter((w) => !OWN_PATHS.has(w.tags.highway) || !roads.has(w.tags.name));
}

// The nearest point on the ways, the way's bearing there.
function nearestOn(ways, approx) {
  const f = frameAt(approx);
  let best = null;
  for (const w of ways) {
    const pts = w.geometry.map((p) => f.toXY(p));
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const [a, b] = [pts[i], pts[i + 1]];
      const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
      const t = Math.max(0, Math.min(1, -(a[0] * (b[0] - a[0]) + a[1] * (b[1] - a[1])) / len2));
      const q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      const d = Math.hypot(q[0], q[1]);
      if (!best || d < best.d) best = { d, point: f.toLatLon(q), bearing: bearingOf(a, b), way: w };
    }
  }
  return best;
}

// Roads whose crossing ends a section (the database, Bára 9. 12. 2026): a carriageway of the street's own class or
// higher, so a main street runs on past its side streets, a residential one ends at the next street.
const RANK = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, unclassified: 1, residential: 1, living_street: 1, pedestrian: 1 };
const rankOf = (h) => RANK[h?.replace(/_link$/, "")] ?? 0;
const CHARACTER = ["lanes", "maxspeed", "oneway"];
// Lanes added for turning at a junction (a piece with turn:lanes that turn off) are the junction's flare, not another
// street: Prague's Milady Horákové or Plzeňská ended 40 m from a point near a junction.
const TURNS = /(^|[|;])(left|right|slight_left|slight_right|sharp_left|sharp_right|merge_to_left|merge_to_right|reverse)/;
const flare = (w) => TURNS.test(w.tags?.["turn:lanes"] || w.tags?.["turn:lanes:forward"] || w.tags?.["turn:lanes:backward"] || "");
function differs(a, b, k) {
  const x = a.tags?.[k], y = b.tags?.[k];
  if (x === undefined || y === undefined || x === y) return false;
  return !(k === "lanes" && (flare(a) || flare(b)));
}
const SIGNALS_NEAR = 20; // signals this near where a road meets the street are the junction's (m)

/**
 * The section of a street round a point: walked both ways in steps, back onto the street of the way's name (or the
 * way itself, unnamed) each time, so it follows bends, until a road of the street's class or higher meets it, signals
 * or a roundabout, the street's lanes, speed limit or one-way change (where both pieces say), the street ends, or `max`.
 * @param {{elements: object[]}} osm
 * @param {{lat: number, lon: number}} point
 * @param {object} way the cut's way (its name, its class)
 * @returns {{back: number, ahead: number, at: (m: number) => ({lat: number, lon: number, bearing: number, way: object}|undefined)}|null}
 *   at(m): the point m metres along (negative: against the way's bearing at the point), undefined beyond the section.
 */
export function streetSection(osm, point, way, { step = 10, off = 12, max = 1000, clear = 15 } = {}) {
  const all = roadWays(osm);
  const name = way?.tags?.name;
  const mine = name ? streetWays(all).filter((w) => sameStreet(w.tags.name, name)) : all.filter((w) => w.id === way?.id);
  const start = nearestOn(mine, point);
  if (!start || start.d > off) return null;
  const own = new Set(mine.flatMap((w) => w.geometry.map(key)));
  const rank = rankOf(start.way.tags?.highway) || 1;
  const others = all.filter((w) => !mine.includes(w) && rankOf(w.tags?.highway) > 0);
  const meetAt = (ws) => ws.flatMap((w) => w.geometry.filter((p) => own.has(key(p))));
  const anyMeet = meetAt(others);
  const roundabout = (w) => ["roundabout", "circular"].includes(w.tags?.junction);
  const signals = (osm?.elements || []).filter((e) => e.type === "node" && e.tags?.highway === "traffic_signals").map((e) => e.geometry?.[0] || e);
  const f0 = frameAt(start.point);
  const meets = [...meetAt(others.filter((w) => rankOf(w.tags.highway) >= rank || roundabout(w))),
    ...signals.filter((s) => anyMeet.some((q) => dist(f0.toXY(s), f0.toXY(q)) <= SIGNALS_NEAR))].map((p) => f0.toXY(p));
  const near = (p, r) => { const xy = f0.toXY(p); return meets.some((q) => dist(xy, q) <= r); };
  const sides = [-1, 1].map((sign) => {
    const out = [{ m: 0, point: start.point, bearing: start.bearing, way: start.way }];
    let at = start, walked = 0, heading = sign > 0 ? start.bearing : start.bearing + 180;
    while (walked < max) {
      const f = frameAt(at.point);
      const next = nearestOn(mine, f.toLatLon([step * Math.sin(rad(heading)), step * Math.cos(rad(heading))]));
      if (!next || next.d > off) break;
      if (CHARACTER.some((k) => differs(start.way, next.way, k))) break;
      // At the street's end the nearest point stays put.
      if (dist(f.toXY(next.point), [0, 0]) < step / 2) break;
      const turn = ((next.bearing - heading) % 360 + 540) % 360 - 180;
      heading = Math.abs(turn) > 90 ? next.bearing + 180 : next.bearing;
      at = next;
      walked += step;
      out.push({ m: walked, point: at.point, bearing: at.bearing, way: at.way });
      // A junction ends the section, not one right at the point (the walk starts away from it).
      if (walked > clear && near(at.point, step / 2 + 1)) break;
    }
    return out;
  });
  const [back, ahead] = sides;
  return {
    back: back.at(-1).m, ahead: ahead.at(-1).m,
    at(m) {
      const side = m < 0 ? back : ahead, d = Math.abs(m);
      if (d > side.at(-1).m + 1e-6) return undefined;
      const x = side.reduce((a, b) => (Math.abs(b.m - d) < Math.abs(a.m - d) ? b : a));
      return { lat: x.point.lat, lon: x.point.lon, bearing: x.bearing, way: x.way };
    },
  };
}

// Where to cut a section along its length: every `every` metres, wider apart on a long one so there are at most `most`
// cuts, none within `clear` metres of the section's ends (a cut there runs through the junction), none at the point;
// the nearest first when there are more than `most`.
export function sectionOffsets({ back, ahead }, { every = 50, most = 12, clear = 15 } = {}) {
  const span = back + ahead - 2 * clear;
  if (span <= 0) return [];
  const gap = Math.max(every, Math.ceil(span / most / 10) * 10);
  const out = [];
  for (const sign of [-1, 1]) for (let m = gap; m <= (sign < 0 ? back : ahead) - clear; m += gap) out.push(sign * m);
  return out.sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, most).sort((a, b) => a - b);
}
