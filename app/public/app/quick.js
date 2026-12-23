// The quick edits of a design, one click each (Bára 23. 12. 2026: what the visitors do most, "just learn to do it well by
// itself"): parking to cycle lanes, parking to trees, a tram of two tracks. Each takes the parts of a street and returns
// the new ones, or null where it cannot be done well; the street always keeps its width. No page here.
import { TYPES } from "../types.js";
import { CAR_SPACE, HOLE, axisIndex, bounds, giveBack, isTravel, widen } from "./room.js";

const r2 = (x) => +x.toFixed(2);
const copy = (segs) => segs.map((s) => ({ ...s, ...(s.items && { items: s.items.map((it) => ({ ...it })) }) }));
const part = (type, width, more) => ({ type, width: r2(width), source: "user", items: [], ...more });
// An empty place the edit itself left, to be filled at its end; the
// visitor's own empty places are not (they may give room to a new part, the button then says so, palette.js).
const OWN = Symbol("left by the edit");
const isWalk = (s) => s?.type === "sidewalk" || s?.type === "sidewalk_bikes";
const RIDES = new Set(["cycle_track", "cycle_lane", "advisory_cycle_lane", "shared_path", "bus_bike"]);

// A street can have several roadways with sidewalks or water between them: the roadway a part belongs to, as the indexes
// of its first and last part.
const APART = new Set(["sidewalk", "sidewalk_bikes", "shared_path", "water", "wall", "railway"]);
function roadwayOf(segs, i) {
  let a = i, b = i;
  while (a > 0 && !APART.has(segs[a - 1].type)) a--;
  while (b < segs.length - 1 && !APART.has(segs[b + 1].type)) b++;
  return [a, b];
}
// Where a part lies in its roadway: beyond all its lanes ("left", "right"), "between" them, or null in one without lanes
// (a car park and its aisle).
function placeOf(segs, i) {
  const [a, b] = roadwayOf(segs, i), l = segs.slice(a, i).some(isTravel), r = segs.slice(i + 1, b + 1).some(isTravel);
  return l && r ? "between" : l ? "right" : r ? "left" : null;
}
const isSide = (place) => place === "left" || place === "right";
// The parts from the lanes of part i's roadway outwards on a side, as far as the next roadway; `edge`: there is none, so
// it is the side of the whole street.
function outwards(segs, i, side) {
  const [a, b] = roadwayOf(segs, i), lanes = segs.map((s, k) => (k >= a && k <= b && isTravel(s) ? k : -1)).filter((k) => k >= 0);
  const beyond = side === "left" ? segs.slice(0, lanes[0]).reverse() : segs.slice(lanes.at(-1) + 1), next = beyond.findIndex(isTravel);
  return { parts: next < 0 ? beyond : beyond.slice(0, next), edge: next < 0 };
}
const hasRide = (segs, i, side) => outwards(segs, i, side).parts.some((s) => RIDES.has(s.type));
// The lamps of a part that goes stand on in the sidewalk or greenery beside it, by its edge.
function keepLamps(segs, i, gone) {
  const lamps = (gone.items || []).filter((it) => it.kind === "lamp");
  if (!lamps.length) return;
  for (const [k, f] of [[i + 1, 0.1], [i - 1, 0.9]]) {
    const to = segs[k];
    if (!to || !(isWalk(to) || ["green", "tree_row", "median"].includes(to.type))) continue;
    to.items = [...(to.items || []), ...lamps.map((it) => ({ ...it, f }))];
    return;
  }
}
// Puts parts in place of the part i.
function replace(segs, i, parts) {
  const [gone] = segs.splice(i, 1, ...parts);
  keepLamps(segs, i + parts.length - 1, gone);
}
// The parking an edit is about: the selected one, else all that `test` takes.
const chosen = (segs, sel, test) => {
  const ok = (s, i) => s.type === "parking" && test(s, i);
  if (segs[sel]?.type === "parking") return ok(segs[sel], sel) ? [segs[sel]] : [];
  return segs.filter(ok);
};

// Parking at the side of the roadway to a cycle lane, in the direction of its half of the street (so on the left of a
// one-way street a contraflow one). A side that has a way for bikes already keeps its parking, and so does parking on the
// sidewalk. Deep stalls leave room: for the other direction's lane where it has none, else for trees or the sidewalk.
export function parkingToCycleLanes(segs, sel, { leftHand = false, street = null } = {}) {
  const out = copy(segs), done = new Set();
  const fits = (s, i) => s.position !== "on_kerb" && isSide(placeOf(out, i)) && outwards(out, i, placeOf(out, i)).edge && !hasRide(out, i, placeOf(out, i));
  for (const p of chosen(out, sel, fits)) {
    const i = out.indexOf(p), side = placeOf(out, i);
    if (done.has(side)) continue;
    const lane = part("cycle_lane", p.width, { dir: (side === "right") !== !!leftHand ? "forward" : "backward" });
    replace(out, i, [lane]);
    const { min, basic } = bounds(out, lane, street), good = Math.max(basic, 2);
    if (lane.width < basic) widen(out, lane, basic - lane.width, { street, only: CAR_SPACE });
    if (lane.width < min - 0.004) return null;
    if (lane.width > good + 0.5) {
      out.splice(side === "right" ? i + 1 : i, 0, { type: HOLE, width: r2(lane.width - good), source: "user", [OWN]: true });
      lane.width = r2(good);
    }
    done.add(side);
  }
  if (!done.size) return null;
  if (done.size === 1 && !(segs[sel]?.type === "parking") && axisIndex(out, leftHand) !== null) otherLane(out, done.has("left") ? "right" : "left", leftHand, street);
  fillHoles(out, street);
  return out;
}
// The second cycle lane of a two-way street with parking on one side only, where the lanes can spare the room.
function otherLane(segs, side, leftHand, street) {
  const work = copy(segs), idx = work.map((s, i) => (isTravel(s) ? i : -1)).filter((i) => i >= 0);
  if (outwards(segs, side === "right" ? idx.at(-1) : idx[0], side).parts.some((s) => RIDES.has(s.type) || s.type === "parking")) return;
  const at = side === "right" ? idx.at(-1) + 1 : idx[0];
  const lane = part("cycle_lane", 0, { dir: (side === "right") !== !!leftHand ? "forward" : "backward" });
  work.splice(at, 0, lane);
  const want = bounds(work, lane, street).basic;
  widen(work, lane, want, { street, only: CAR_SPACE });
  if (lane.width >= want - 0.004) segs.splice(0, segs.length, ...work);
}
// What an edit left empty (only its own places, OWN): trees where they fit, else the sidewalk.
function fillHoles(segs, street) {
  for (let i = segs.length - 1; i >= 0; i--) {
    if (!segs[i][OWN]) continue;
    const w = segs[i].width;
    if (w >= 1.5) greenInPlace(segs, i, w);
    else { segs.splice(i, 1); giveBack(segs, i, w, street); }
  }
}
// Trees in the place of part i of width w: a row of up to 3.5 m, the rest of a deeper place to the sidewalk beside it; two
// rows in a wide middle. Beside a row of trees already there, greenery.
function greenInPlace(segs, i, w) {
  const side = isSide(placeOf(segs, i)), walk = [segs[i - 1], segs[i + 1]].find(isWalk);
  if ([segs[i - 1], segs[i + 1]].some((s) => s?.type === "tree_row") && w <= 3.5) return replace(segs, i, [part("green", w)]);
  if (w > 3.5 && side && walk) {
    walk.width = r2(walk.width + w - 2.5);
    walk.source = "user";
    return replace(segs, i, [part("tree_row", 2.5)]);
  }
  if (w >= 6) { const half = r2(w / 2); return replace(segs, i, [part("tree_row", half), part("tree_row", w - half)]); }
  replace(segs, i, [part("tree_row", w)]);
}

// Parking (the selected one, else all) to a row of trees.
export function parkingToTrees(segs, sel) {
  const out = copy(segs), list = chosen(out, sel, (s, i) => s.width >= 1 && placeOf(out, i));
  for (const p of list) greenInPlace(out, out.indexOf(p), p.width);
  return list.length ? out : null;
}

// A tram of two tracks in a street without one. A bed of its own, in grass, where the street has the room when one lane
// each way stays; else in the lanes, with the cars; last a bed of its own in the place of the parking.
const BED = 7, BED_LEAST = 6.5;
export function addTram(segs, _sel, { leftHand = false, street = null } = {}) {
  if (segs.some((s) => TYPES[s.type]?.tracks || s.type === "railway")) return null;
  const o = { leftHand, street }, travel = (list) => list.reduce((w, s) => w + (isTravel(s) ? s.width : 0), 0);
  // The main roadway: one with both directions before a one-way one, the widest of them.
  const main = roadways(segs).filter((r) => r.parts.some(isTravel))
    .sort((x, y) => (axisIndex(y.parts, leftHand) !== null) - (axisIndex(x.parts, leftHand) !== null) || travel(y.parts) - travel(x.parts))[0];
  const done = main && (ownBed(main.parts, o, false) || inLanes(main.parts, o) || ownBed(main.parts, o, true));
  return done ? [...copy(segs.slice(0, main.at)), ...done, ...copy(segs.slice(main.at + main.parts.length))] : null;
}
function roadways(segs) {
  const out = [];
  for (let i = 0; i < segs.length; i++) if (!APART.has(segs[i].type)) {
    const [a, b] = roadwayOf(segs, i);
    out.push({ at: a, parts: segs.slice(a, b + 1) });
    i = b;
  }
  return out;
}
const directions = (leftHand) => (leftHand ? ["forward", "backward"] : ["backward", "forward"]);
function ownBed(segs, { leftHand, street }, takeMore) {
  let out = copy(segs);
  const lanes = out.filter(isTravel);
  if (lanes.some((s) => !s.dir)) return null;
  const at = axisIndex(out, leftHand) ?? out.indexOf(lanes[0]);
  // Who may go, in this order: hard surfaces and parking between the lanes, the lanes beyond one each way; with takeMore
  // the parking at the sides and the greenery between the lanes too.
  const green = (s) => ["green", "tree_row", "swale", "infiltration_trench", "retention_basin"].includes(s.type);
  const between = out.filter((s, i) => placeOf(out, i) === "between" && !isTravel(s) && !RIDES.has(s.type) && s.type !== "platform");
  const goes = [...between.filter((s) => !green(s)), ...spareLanes(out, at),
    ...(takeMore ? [...out.filter((s, i) => s.type === "parking" && isSide(placeOf(out, i))), ...between.filter(green)] : [])];
  const bed = part("tramway", 0, { bed: "grass" });
  out.splice(at, 0, bed);
  for (;;) {
    // What the parts gone so far left and what the others can spare: enough?
    const trial = copy(out), t = trial[out.indexOf(bed)];
    widen(trial, t, Math.max(0, r2(BED - t.width)), { street, only: CAR_SPACE });
    if (t.width >= BED_LEAST - 0.004) { out = trial; return twoTracks(out, t, leftHand, street); }
    const gone = goes.shift();
    if (!gone) return null;
    const i = out.indexOf(gone);
    out.splice(i, 1);
    keepLamps(out, i, gone);
    bed.width = r2(bed.width + gone.width);
  }
}
// The bed's room as two tracks, one each way, and what is over.
function twoTracks(segs, bed, leftHand, street) {
  const w = Math.min(bed.width, BED), rest = r2(bed.width - w), half = r2(w / 2);
  const [a, b] = directions(leftHand).map((dir, k) => part("tramway", k ? w - half : half, { dir, bed: "grass" }));
  segs.splice(segs.indexOf(bed), 1, a, b);
  if (rest > 0) spreadRest(segs, a, b, rest, street);
  return segs;
}
// The lanes beyond one each way, those next to the axis first.
function spareLanes(segs, at) {
  const out = [];
  for (const dir of ["forward", "backward"]) {
    const list = segs.map((s, i) => [s, Math.abs(i - at)]).filter(([s]) => isTravel(s) && s.type !== "tramway" && s.dir === dir).sort((x, y) => x[1] - y[1]).map(([s]) => s);
    out.push(...list.filter((s) => !["bus", "bus_bike"].includes(s.type)).slice(0, Math.max(0, list.length - 1)));
  }
  return out.sort((x, y) => Math.abs(segs.indexOf(x) - at) - Math.abs(segs.indexOf(y) - at));
}
// More room than the bed needs: green strips along both sides of it, or a little for whoever is narrow.
function spreadRest(segs, a, b, rest, street) {
  if (rest >= 2) {
    const half = r2(rest / 2);
    segs.splice(segs.indexOf(b) + 1, 0, part("green", rest - half));
    segs.splice(segs.indexOf(a), 0, part("green", half));
  } else if (rest >= 1) segs.splice(segs.indexOf(b) + 1, 0, part("median", rest));
  else giveBack(segs, segs.indexOf(b) + 1, rest, street);
}
// Trams in the lanes with the cars: the two lanes by the axis; a two-way lane without directions becomes two; a one-way
// street gets the other track in a lane of its own.
function inLanes(segs, { leftHand, street }) {
  const out = copy(segs), car = (s) => s && (s.type === "lane" || s.type === "sharrow_lane"), at = axisIndex(out, leftHand);
  const track = (s, dir) => part("tram_mixed", s.width, { dir, items: s.items || [], ...(s.signs && { signs: s.signs }), ...(s.zone && { zone: s.zone }), ...(s.roadClass && { roadClass: s.roadClass }) });
  let tracks;
  if (at !== null) {
    if (!car(out[at - 1]) || !car(out[at])) return null;
    tracks = [track(out[at - 1], out[at - 1].dir), track(out[at], out[at].dir)];
    out.splice(at - 1, 2, ...tracks);
  } else {
    const lanes = out.filter(isTravel), one = lanes[0], i = out.indexOf(one);
    if (!car(one)) return null;
    const [l, r] = directions(leftHand);
    if (!one.dir) {
      if (lanes.length > 1) return null;
      const w = one.width, half = r2(w / 2);
      tracks = [{ ...track(one, l), width: half }, { ...track(one, r), width: r2(w - half), items: [] }];
      out.splice(i, 1, ...tracks);
    } else {
      const shared = one.dir === l ? one : lanes.at(-1), k = out.indexOf(shared);
      if (!car(shared)) return null;
      const withCars = track(shared, shared.dir), against = part("tram_lane", 0, { dir: shared.dir === l ? r : l });
      tracks = shared.dir === l ? [withCars, against] : [against, withCars];
      out.splice(k, 1, ...tracks);
    }
  }
  for (const t of tracks) widen(out, t, Math.max(0, r2(3.25 - t.width)), { street, only: CAR_SPACE });
  return tracks.every((t) => t.width >= 3 - 0.004) ? out : null;
}

