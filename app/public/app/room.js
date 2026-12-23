// Room in a street of a fixed width: how much each part can give without getting too narrow, where a new part goes and
// who makes way for it (Bára 23. 12. 2026: a new part took it all from its neighbour, a second tram track squeezed the
// first one to 0.2 m). No page here: the parts in, the parts changed in place.
import { TYPES } from "../types.js";
import { ROADWAY, isHole } from "../profile.js";
import { country, city } from "../city.js";

export const HOLE = "unknown";
const r2 = (x) => +x.toFixed(2);
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);

// [least, comfortable] width where the state's rules (countries/<ISO>.js limits) give none.
const WIDTHS = {
  sidewalk: [1.5, 2], sidewalk_bikes: [1.5, 2], shared_path: [2, 3], cycle_track: [1.5, 2], cycle_lane: [1.5, 1.5], advisory_cycle_lane: [1.25, 1.5],
  lane: [2.75, 3], sharrow_lane: [2.75, 3], access_road: [2.75, 3], bus: [3, 3.25], bus_bike: [4.25, 4.25], tram_mixed: [3, 3.25], tram_lane: [3, 3.5],
  tramway: [3, 3.5], parking: [2, 2], platform: [2, 2.5], median: [0.5, 1], green: [0.5, 1], tree_row: [1, 1.5], swale: [1, 1.5],
  infiltration_trench: [0.5, 1], retention_basin: [2, 3], paved_area: [0.5, 1], shoulder: [0.5, 0.5], outdoor_seating: [1.5, 2], shared_space: [3, 5],
};
const acrossParking = (s) => s.type === "parking" && (s.orient === "perpendicular" || s.orient === "angled");
export function bounds(segs, seg, street) {
  const [least, comfortable] = acrossParking(seg) ? [4.5, 5] : WIDTHS[seg.type] || [seg.width, seg.width];
  const rule = country.limits(seg, segs, segs.indexOf(seg), city, street);
  const min = rule?.min || least;
  return { min, basic: Math.max(min, rule?.zaklad ?? comfortable) };
}

// What a design does not move: water, walls, a railway, the gardens of the houses, and tracks that are in the street today.
const FIXED = new Set(["water", "wall", "railway", "front_garden"]);
const isFixed = (s) => FIXED.has(s.type) || (!!TYPES[s.type]?.tracks && s.source !== "user");
// The parts that can make way for something at `seg`: up to the nearest fixed part on each side, so nothing beyond it moves.
function movable(segs, seg) {
  const at = segs.indexOf(seg), out = [];
  for (const step of [-1, 1]) for (let k = at + step; segs[k] && !isFixed(segs[k]); k += step) out.push(segs[k]);
  return out;
}

// Who gives first: cars' space before greenery, greenery before people on foot and on bikes.
const GIVERS = [["parking"], ["lane", "sharrow_lane", "access_road", "bus", "bus_bike", "shoulder"], ["paved_area", "median", "outdoor_seating"],
  ["green", "tree_row", "swale", "infiltration_trench", "retention_basin"], ["sidewalk", "sidewalk_bikes", "shared_path", "cycle_track", "cycle_lane", "advisory_cycle_lane", "platform", "shared_space", "tram_mixed", "tram_lane", "tramway"]];
const CAN_GIVE = new Set(GIVERS.flat());
export const CAR_SPACE = new Set([...GIVERS[0], ...GIVERS[1]]);

// Takes `need` from the givers, the one with most to spare first until all have the same left (two lanes stay alike).
function level(givers, need) {
  const list = givers.filter((g) => g.spare > 0.004).sort((a, b) => b.spare - a.spare);
  const total = sum(list, (g) => g.spare), take = Math.min(need, total);
  if (take <= 0) return 0;
  let n = 1, left = (list[0].spare - take);
  while (n < list.length && left < list[n].spare) { n++; left = (sum(list.slice(0, n), (g) => g.spare) - take) / n; }
  let rest = r2(take);
  list.slice(0, n).forEach((g, i) => {
    const t = i === n - 1 ? rest : Math.min(rest, r2(g.spare - left));
    g.seg.width = r2(g.seg.width - t);
    if (t > 0 && !isHole(g.seg)) g.seg.source = "user";
    rest = r2(rest - t);
  });
  return r2(take);
}
const WALKS = GIVERS[4];
// Widens `seg` by up to `need` from the parts that can spare it: empty places first, then `first` (the part the visitor
// selected), then the givers in their order, down to their comfortable width (or with `tight` to the least one, but never
// a sidewalk). only: the types that may give; walks: whether those on foot and on bikes give too. Returns how much it got.
export function widen(segs, seg, need, { street, first = null, only = null, walks = true, tight = false } = {}) {
  const parts = movable(segs, seg).filter((s) => isHole(s) || ((!only || only.has(s.type)) && (walks || !WALKS.includes(s.type))));
  const spare = (s) => ({ seg: s, spare: isHole(s) ? s.width : Math.max(0, r2(s.width - bounds(segs, s, street)[tight && !WALKS.includes(s.type) ? "min" : "basic"])) });
  let got = 0;
  const from = (list) => { if (need - got > 0.004) got = r2(got + level(list.map(spare), r2(need - got))); };
  for (const hole of parts.filter(isHole)) from([hole]);
  if (first && parts.includes(first) && !isHole(first)) from([first]);
  for (const group of GIVERS) from(parts.filter((s) => group.includes(s.type)));
  seg.width = r2(seg.width + got);
  dropEmpty(segs);
  return got;
}
// A part the visitor widens: from the parts next to it on the right, then on the left, each down to its comfortable width,
// only then down to the least ones. So the parts beyond keep their places as long as they can. Returns how much it got.
export function widenBeside(segs, seg, need, street) {
  const at = segs.indexOf(seg), near = movable(segs, seg);
  const right = near.filter((s) => segs.indexOf(s) > at), left = near.filter((s) => segs.indexOf(s) < at);
  let got = 0;
  for (const to of ["basic", "min"]) for (const s of [...right.filter(isHole), ...right.filter((x) => !isHole(x)), ...left]) {
    const spare = isHole(s) ? s.width : CAN_GIVE.has(s.type) ? Math.max(0, r2(s.width - bounds(segs, s, street)[to])) : 0;
    const take = r2(Math.min(spare, need - got));
    if (take <= 0) continue;
    s.width = r2(s.width - take);
    got = r2(got + take);
  }
  seg.width = r2(seg.width + got);
  dropEmpty(segs);
  return got;
}
const dropEmpty = (segs) => { for (let k = segs.length - 1; k >= 0; k--) if (isHole(segs[k]) && segs[k].width < 0.01) segs.splice(k, 1); };

// A width left over at the index `at` goes to the nearest part between the fixed ones around it, so that no track or water
// moves (Fable 23. 12. 2026: the sidewalk beyond the tracks got it and the tracks shifted by a metre): what is under its comfortable width, else a sidewalk or
// greenery (without them a lane) if it is only a little; else it stays an empty place at `at`.
export function giveBack(segs, at, width, street) {
  let left = r2(width);
  const around = [];
  for (let k = at - 1; segs[k] && !isFixed(segs[k]); k--) around.push([segs[k], at - k]);
  for (let k = at; segs[k] && !isFixed(segs[k]); k++) around.push([segs[k], k - at]);
  const near = around.filter(([s]) => !isHole(s)).sort((a, b) => a[1] - b[1]).map(([s]) => s);
  for (const s of near) {
    const add = Math.min(left, r2(Math.max(0, bounds(segs, s, street).basic - s.width)));
    if (add > 0) { s.width = r2(s.width + add); s.source = "user"; left = r2(left - add); }
  }
  if (left < 0.01) return;
  const soft = left < 1 && (near.find((s) => ["sidewalk", "sidewalk_bikes", "green", "tree_row"].includes(s.type)) || near.find((s) => CAR_SPACE.has(s.type)));
  if (soft) { soft.width = r2(soft.width + left); soft.source = "user"; }
  else segs.splice(at, 0, { type: HOLE, width: left, source: "user" });
}

const TRAVEL = new Set(["lane", "sharrow_lane", "access_road", "bus", "bus_bike", "tram_mixed", "tram_lane", "tramway"]);
export const isTravel = (s) => TRAVEL.has(s?.type);
const isRoad = (s) => ROADWAY.has(s.type) || s.type === "tramway";
const lastIndex = (segs, test) => segs.reduce((b, s, k) => (test(s) ? k : b), -1);
// Between the two directions of a two-way street: the index of its first part on the right half; null for a one-way
// street and for lanes without a direction.
export function axisIndex(segs, leftHand) {
  const [l, r] = leftHand ? ["forward", "backward"] : ["backward", "forward"];
  const lastL = lastIndex(segs, (s) => isTravel(s) && s.dir === l), firstR = segs.findIndex((s) => isTravel(s) && s.dir === r);
  return lastL >= 0 && firstR > lastL ? lastL + 1 : null;
}
// The middle of the roadway in metres, as the index of the part that begins behind it (streets without two directions).
function middleIndex(segs) {
  const a = segs.findIndex(isRoad), b = lastIndex(segs, isRoad);
  if (a < 0) return segs.length;
  const half = sum(segs.slice(a, b + 1), (s) => s.width) / 2;
  let k = a, x = 0;
  while (k <= b && x + segs[k].width / 2 < half) x += segs[k++].width;
  return k;
}
// The direction of something that rides at `at`: on its half of the street; a lane of a one-way street as the others.
function dirAt(segs, at, type, leftHand) {
  const dirs = new Set(segs.filter((s) => isTravel(s) && s.dir).map((s) => s.dir));
  if (TRAVEL.has(type) && !TYPES[type].tracks && dirs.size === 1) return [...dirs][0];
  const right = at >= (axisIndex(segs, leftHand) ?? middleIndex(segs));
  return right !== !!leftHand ? "forward" : "backward";
}
// Where a part goes when nothing is selected: on the right side of the street where its kind belongs.
function naturalPlace(segs, type, leftHand) {
  const road = lastIndex(segs, isRoad), lane = lastIndex(segs, (s) => isTravel(s) && s.type !== "tramway");
  if (road < 0 || ["sidewalk", "sidewalk_bikes", "front_garden", "paved_area", "outdoor_seating"].includes(type)) return segs.length;
  if (TYPES[type].tracks) { const track = lastIndex(segs, (s) => !!TYPES[s.type]?.tracks); return track >= 0 ? track + 1 : axisIndex(segs, leftHand) ?? middleIndex(segs); }
  if (type === "median") return axisIndex(segs, leftHand) ?? middleIndex(segs);
  return (TRAVEL.has(type) || /cycle_lane$/.test(type)) && lane >= 0 ? lane + 1 : road + 1;
}

// The nearest parking goes whole for `seg`; what is left of it is given back beside its place.
function takeParking(segs, seg, want, picked, street) {
  const from = (s) => Math.abs(segs.indexOf(s) - segs.indexOf(seg));
  const near = movable(segs, seg).filter((s) => s.type === "parking" && s !== picked).sort((a, b) => from(a) - from(b))[0];
  if (!near) return;
  const at = segs.indexOf(near), use = Math.min(near.width, r2(want - seg.width));
  segs.splice(at, 1);
  seg.width = r2(seg.width + use);
  if (near.width - use > 0.004) giveBack(segs, at, near.width - use, street);
}
// Puts a new part into the design and makes room for it; the street keeps its width. It goes into the selected hole,
// right of the selected part, or with nothing selected into the widest hole that is enough, else where its kind belongs.
// The room: what others have above their comfortable width; if that is too little, the least widths. Parking only
// gets narrower: it goes whole (the nearest one, before the sidewalks give anything to a lane or a track) only with
// dropParking, when the visitor said so (Bára 23. 12. 2026: they may want to keep it). Returns the part's index, or -1 (and nothing changed) when there is no room.
export function placeNew(segs, sel, part, { leftHand = false, street = null, dropParking = false } = {}) {
  const work = segs.map((s) => ({ ...s })), picked = sel === null ? null : work[sel];
  let hole = isHole(picked) ? picked : null;
  if (!picked) hole = work.filter((s) => isHole(s) && s.width >= Math.min(1, part.width)).sort((a, b) => b.width - a.width)[0] || null;
  const at = hole ? work.indexOf(hole) : picked ? sel + 1 : naturalPlace(work, part.type, leftHand);
  if (TYPES[part.type].directional) part.dir = dirAt(work, at, part.type, leftHand);
  const seg = { ...part, width: 0 };
  work.splice(at, 0, seg);
  // At least comfortable where it now lies (a cycle lane beside perpendicular parking 2 m, not 1.5).
  const want = Math.max(part.width, bounds(work, seg, street).basic);
  const least = Math.min(want, Math.max(1, WIDTHS[seg.type] ? bounds(work, seg, street).min : 0));
  const enough = () => seg.width >= least - 0.004, more = (o) => widen(work, seg, r2(want - seg.width), { street, first: picked, ...o });
  if (hole) { const w = Math.min(want, hole.width); if (w >= least) { hole.width = r2(hole.width - w); seg.width = r2(w); dropEmpty(work); } }
  const big = want >= 2.5;
  if (!enough()) more({ walks: !big });
  if (!enough() && dropParking && seg.type !== "parking") takeParking(work, seg, want, picked, street);
  if (!enough() && big) more();
  if (!enough()) more({ tight: true });
  if (!enough()) return -1;
  segs.splice(0, segs.length, ...work);
  part.width = seg.width;
  return segs.indexOf(seg);
}
