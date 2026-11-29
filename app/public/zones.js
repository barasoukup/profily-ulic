// Zones in the drawing and the shared space (Bára 29. 11. 2026, docs/backlog.md "Sdílený prostor"): what kind of zone a
// street is, who is drawn in its lanes (zone of a part: "home" an obytná zóna, "shared" a sdílená zóna, "cycle" a
// cycle street without cars, "cycleCars" one cars may use), and a single surface for all (type shared_space) only where
// the data really have one: the surface map's one roadway from facade to facade, or a living street OSM gives no
// sidewalk and whose estimate found no kerb. ?off=zones turns both off.
import { countryOf } from "./countries/index.js";
import { P as ORTHO_P } from "./ortho/settings.js";

const OK = new Set(["yes", "destination", "permissive", "designated"]);
const BAN = new Set(["no", "private", "agricultural", "forestry", "delivery"]);

// Cars in a cycle street: where OSM lets them in (motor_vehicle or vehicle yes or destination); in a cycle street of the
// Dutch or Belgian kind (cyclestreet, cars are guests) also where nothing bans them. A German Fahrradstraße
// (bicycle_road) bans them unless the sign says otherwise.
function cycleCars(tags) {
  const said = ["motor_vehicle", "motorcar", "vehicle"].map((k) => tags[k]).find((v) => v !== undefined);
  if (said !== undefined) return OK.has(said);
  if (BAN.has(tags.access)) return false;
  return tags.cyclestreet === "yes" && tags.bicycle_road !== "yes";
}

// The zone of a street by its tags and the state (ISO): what living_street means is the state's (countries/<ISO>.js
// livingStreet), the shared zone besides it the state's tags (sharedZone). A pedestrian zone is none of these (its
// people are on the sidewalk it is drawn as).
export function zoneOf(tags = {}, code = null) {
  const c = countryOf(code);
  if (tags.highway === "living_street") return typeof c.livingStreet === "function" ? c.livingStreet(tags) : c.livingStreet;
  if (tags.highway === "pedestrian") return null;
  if (tags.cyclestreet === "yes" || tags.bicycle_road === "yes") return cycleCars(tags) ? "cycleCars" : "cycle";
  return c.sharedZone(tags) ? "shared" : null;
}
export const ZONES = ["home", "shared", "cycle", "cycleCars"];

// The parts a zone's people and vehicles are drawn in.
export const ZONE_LANES = new Set(["pruh", "pruh_piktokoridor", "obsluzna", "shared_space"]);
// What may lie at the street's ends besides its one surface (not a sidewalk: that is a kerb).
const OUTER = new Set(["zelen", "predzahradka", "stromorad", "zed", "voda", "nezname", "zahradka"]);
const BODY = new Set(["pruh", "pruh_piktokoridor", "obsluzna", "krajnice"]);
// OSM says the street has no sidewalk (sidewalk or sidewalk:both no or none). A missing tag is no proof: in the A/B of
// 29. 11. 2026 the estimate's shared space of a street without the tag had sidewalks behind kerbs on the photo (Rue
// Maletache in Toulouse), the model had only not found the kerb.
const noSidewalk = (tags) => ["no", "none"].includes(tags.sidewalk) || ["no", "none"].includes(tags["sidewalk:both"]);

// The street's lanes get its zone: each lane by its own roadway's tags (tagsOf(i)), the clicked way's elsewhere.
// Then a living street or a shared zone with one surface becomes a shared_space. measured: the profile is the
// surface map's (not the estimate's). Returns the number of parts with a zone.
export function markZones(profile, tags = {}, { code = null, tagsOf = () => tags, measured = false } = {}) {
  if (ORTHO_P.off?.has("zones")) return 0;
  const segs = profile.segments;
  let n = 0;
  segs.forEach((s, i) => {
    if (!ZONE_LANES.has(s.type) || s.type === "shared_space") return;
    const z = zoneOf(tagsOf(i), code);
    if (z) { s.zone = z; n++; }
  });
  const z = zoneOf(tags, code);
  if (z === "home" || z === "shared") sharedSurface(segs, z, { estimate: !measured, noSidewalk: noSidewalk(tags) });
  return n;
}

// One surface from facade to facade: between the ends (green, a wall, front gardens) nothing but the roadway's lanes and
// shoulders. The estimate's roadway only where OSM says the street has no sidewalk (and the model found no kerb, else
// there would be one in the profile). The lanes become one part of their width, with their furniture.
function sharedSurface(segs, zone, { estimate, noSidewalk }) {
  if (estimate && !noSidewalk) return false;
  let a = 0, b = segs.length - 1;
  while (a <= b && OUTER.has(segs[a].type)) a++;
  while (b >= a && OUTER.has(segs[b].type)) b--;
  if (a > b) return false;
  const body = segs.slice(a, b + 1);
  if (!body.every((s) => BODY.has(s.type)) || !body.some((s) => s.type !== "krajnice")) return false;
  const width = body.reduce((w, s) => w + s.width, 0);
  let at = 0;
  const items = body.flatMap((s) => { const out = (s.items || []).map((it) => ({ ...it, f: +((at + it.f * s.width) / width).toFixed(3) })); at += s.width; return out; });
  segs.splice(a, body.length, { type: "shared_space", width: +width.toFixed(2), source: body[0].source, zone, ...(items.length && { items }) });
  return true;
}
