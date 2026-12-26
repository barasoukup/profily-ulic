// Protective (advisory) cycle lanes from OSM (Bára 8. 12. 2026, Maliesingel in Utrecht: cycleway:both=lane with
// cycleway:both:lane=advisory, drawn as one marked lane and two lanes of cars). A cycle lane tagged advisory (or soft_lane)
// is a protective lane; where there is one on both sides of a two-way roadway and two lanes of cars do not fit between
// them, the middle is one lane for both directions, unless the orthophoto shows a centre line (Trnava, Ferka Urbánka;
// derive/lanes.js). ?off=advisory: read as before.
import { P as ORTHO_P } from "../ortho/settings.js";

const WIDTH = 1.5, WIDTH_MIN = 1.2;
const off = () => !!ORTHO_P.off?.has("advisory");

// The kind of a side's cycle lane: cycle its cycleway value, lane the value of cycleway:<side>:lane.
export function bikeKind(cycle, lane) {
  if (cycle === "soft_lane") return "advisory_cycle_lane";
  if (cycle !== "lane" && cycle !== "opposite_lane") return null;
  return !off() && (lane === "advisory" || lane === "soft_lane") ? "advisory_cycle_lane" : "cycle_lane";
}

// The width of each of the two protective lanes with one shared lane between them, or null where they are not such a pair
// (or two lanes of minLane fit between them, or not even one beside lanes of WIDTH_MIN).
// inner is the width left for the lanes beside the tagged parking; where not even one lane fits beside that, the parking
// does not stay and the whole width (all) decides.
// uncounted: OSM counts no lanes there. Then a pair of plain cycle lanes is such a pair too: OSM says there are two, the two lanes
// of cars are only today's default (Hoogstraat in Eindhoven, 5.9 m, drew none; Tolsteegsingel in Utrecht, 6.5 m, one; the street
// database 26. 12. 2026). ?off=lanepair: protective ones only.
export function advisoryPair(sides, inner, oneway, minLane, all = inner, uncounted = false) {
  const plain = uncounted && !ORTHO_P.off?.has("lanepair");
  if (off() || oneway || !sides.every((st) => st.bike === "advisory_cycle_lane" || (plain && st.bike === "cycle_lane"))) return null;
  const room = inner - 2 * WIDTH_MIN < minLane - 1e-6 ? all : inner;
  if (room - 2 * WIDTH >= 2 * minLane - 1e-6 || room - 2 * WIDTH_MIN < minLane - 1e-6) return null;
  return Math.min(WIDTH, (room - minLane) / 2);
}

// Two protective lanes with two lanes of cars between them (a centre line seen on the orthophoto, or two lanes that fit): where
// both do not fit at their usual widths beside lanes of minLane, they share what is left, down to WIDTH_MIN each, rather than one
// of them going (street database 11. 12. 2026: Hardtgasse in Vienna, 7.75 m between the parked cars, a centre line and a dashed
// line on each side; one lane of 1.75 m and lanes of 3 + 3 m were drawn). Null where they fit or do not share. ?off=advisoryshare.
export function advisoryShare(sides, left, oneway, widths) {
  if (off() || ORTHO_P.off?.has("advisoryshare") || oneway || !sides.every((st) => st.bike === "advisory_cycle_lane")) return null;
  if (left >= widths[0] + widths[1] - 1e-9) return null;
  const w = left / 2;
  return w >= WIDTH_MIN - 1e-9 ? w : null;
}
