// (From 2. 12. 2026 the switch is a parameter: collectNz(POINTS, "chchpark") for Christchurch's on-street parking; the far-away cut
// of an Auckland point is Wellington's, of any other point Auckland's.)
// Run in the app's page (http://localhost:<port>/?osm=pack) as collectNz(POINTS) with POINTS = sample.json: each point cut twice in
// the same place (after a cut far away), A without Wellington's kerb lines (?wcckerb=0), B with them (?wcckerb=1); the profiles kept in window.__nz (the cut,
// its sources and note, the parts with their widths and sources), then copied to results/cuts.json.
window.collectNz = async function (POINTS, flag = "wcckerb") {
  const read = () => JSON.parse(localStorage.getItem("streetdesign-pilot") || "{}");
  const one = (s) => ({ name: s.cut?.name, lat: s.cut?.lat, lon: s.cut?.lon, bearing: s.cut?.bearing, span: s.cut?.span, sources: s.cut?.sources,
    note: s.cut?.note, segments: (s.existing?.segments || []).map((x) => [x.type + (x.dir ? (x.dir === "forward" ? "↑" : "↓") : ""), +x.width.toFixed(2), x.source || ""]) });
  const rows = (window.__nz = []);
  for (const p of POINTS) {
    const row = { id: p.id, town: p.town, lat: p.lat, lon: p.lon };
    for (const [k, q] of [["A", `?osm=pack&${flag}=0`], ["B", `?osm=pack&${flag}=1`]]) {
      history.replaceState(null, "", q);
      localStorage.removeItem("streetdesign-pilot");
      // A cut far away first: a click within 200 m of the cut shown lands where it is (cut-core.js AGAIN_M), so B would not be
      // placed as A was.
      await window.cutAt(p.town === "auckland" ? -41.2839 : -36.8485, p.town === "auckland" ? 174.7763 : 174.7633).catch(() => {});
      try { await window.cutAt(p.lat, p.lon); row[k] = one(read()); } catch (e) { row[k] = { error: String(e) }; }
    }
    rows.push(row);
  }
  history.replaceState(null, "", "?osm=pack");
  return rows.length;
};
