// Strips between the roadway and the building that the estimate leaves under what can be drawn or walked (Auckland, Karangahape
// Road, user test 2. 12. 2026: a sidewalk of 0.65 m and a tree row of 0.55 m between a cycle track and the lane): such a strip
// joins the neighbour that makes sense. ?off=slivers: left as they are.

const SLIVER = 0.7; // under this a strip is no sidewalk or tree row (m)
const SMALL = new Set(["sidewalk", "tree_row", "green", "paved_area", "unknown"]);
const WALKABLE = new Set(["sidewalk", "paved_area"]);
const GREENERY = new Set(["green", "tree_row", "unknown"]);
const BIKE_WAY = new Set(["cycle_track", "sidewalk_bikes", "shared_path"]);
// What the estimate or the tags made (a measured part and the user's own are not taken for a sliver).
const OWN = new Set([undefined, "osm", "estimate", "orthophoto"]);

const width = (x) => x.e - x.s;

// The parts from the right end to the left (s, e), the slivers joined (the list itself changes): the narrowest first, into a neighbour of the same
// kind, else a walking neighbour (a green strip may join a green one too; the wider), else a cycle track; the roadway and the ends of the profile stay.
export function mergeSlivers(parts) {
  const out = parts, stuck = new Set(); // in place: the caller reverses the same list (ctx.withItems) as it did before
  for (;;) {
    const i = out.map((_, k) => k).filter((k) => k > 0 && k < out.length - 1 && !stuck.has(out[k]) && SMALL.has(out[k].type) && OWN.has(out[k].source) && !out[k].items?.length && width(out[k]) < SLIVER - 1e-9)
      .sort((a, b) => width(out[a]) - width(out[b]))[0];
    if (i === undefined) return out;
    const x = out[i], near = [out[i - 1], out[i + 1]].filter((n) => n.source !== "user");
    const into = near.find((n) => n.type === x.type) || near.filter((n) => WALKABLE.has(n.type) || (GREENERY.has(x.type) && GREENERY.has(n.type))).sort((a, b) => width(b) - width(a))[0] || near.find((n) => BIKE_WAY.has(n.type));
    if (!into) { stuck.add(x); continue; }
    // (An item stands at a fraction of its part: the part grows, the fraction follows.)
    const s = Math.min(into.s, x.s), e = Math.max(into.e, x.e);
    if (into.items) into.items = into.items.map((it) => ({ ...it, f: (into.s + it.f * width(into) - s) / (e - s) }));
    into.s = s; into.e = e;
    out.splice(i, 1);
  }
}
