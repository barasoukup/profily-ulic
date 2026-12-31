// The lanes of a street that hold the tram's rails (OSM railway:lanes…=tram|no). Where the tracks lie on a bed of their own
// between the two halves of the roadway, those lanes are that bed: the halves have the rest (Křenová and Lidická in Brno had a
// bus lane too many beside the tracks; the street database, 31. 12. 2026). Only the lanes cars may not use: Kounicova's lane with
// rails is one of the cars' too, and the photo shows two lanes beside the bed.
const SUFFIXES = ["", ":forward", ":backward"];
// Closed to cars by the lane's access, or as the lane public transport may use beside those it may not (psv:lanes=yes|no).
const closed = (tags, suffix) => {
  const list = (k) => String(tags[`${k}:lanes${suffix}`] || "").split("|"), no = [list("access"), list("motor_vehicle")], psv = [list("psv"), list("bus")];
  return (i) => no.some((l) => l[i] === "no") || psv.some((l) => ["yes", "designated"].includes(l[i]) && l.includes("no"));
};

/** The way's tags without the lanes with rails closed to cars: their counts and their lists by lane; the same tags where it says none. */
export function withoutRailLanes(tags) {
  let out = tags;
  for (const suffix of SUFFIXES) {
    const no = closed(tags, suffix), mask = String(tags[`railway:lanes${suffix}`] || "").split("|").map((v, i) => v === "tram" && no(i)), rails = mask.filter(Boolean).length;
    if (!rails || rails === mask.length) continue;
    out = { ...out };
    for (const [k, v] of Object.entries(tags)) {
      const list = k.endsWith(`:lanes${suffix}`) ? String(v).split("|") : [];
      if (list.length === mask.length) out[k] = list.filter((_, i) => !mask[i]).join("|");
    }
    if (suffix) out[`lanes${suffix}`] = String(mask.length - rails);
    if (parseInt(out.lanes, 10) > rails) out.lanes = String(parseInt(out.lanes, 10) - rails);
  }
  return out;
}
