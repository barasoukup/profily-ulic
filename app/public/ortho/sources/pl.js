// Poland (Bára 21. 11. 2026): GUGiK's orthophoto map (Geoportal, PZGIK ORTO HighResolution WMS in Web Mercator, CORS for the origin
// asking; the national orthophoto, open data). On the map only for tiles over Poland, transparent where it has no photo (it has some
// up to about 1 km beyond the border, so at the border its tiles cover the Czech ones there: the hostile review).
// Under load the HighResolution service answers a white image (HTTP 200, 5 kB) in place of the photo (the log's kerb_model: 61 % of
// Poland's cuts with no image, 17.–18. 12. 2026; a second request 3 s after the first one already white, for minutes): a white image is
// no photo (`blank`), and GUGiK's StandardResolution service (25 cm, answering at the same time) is asked then (`fallback`, Bára 18. 12. 2026).
const GUGIK = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS";
export const sources = [
  { id: "pl", res: 0.1, blank: true, fallback: "pl-std", credit: "common.orthophotoGugikGeoportalGov",
    service: { type: "wms", keys: "upper", base: `${GUGIK}/HighResolution`, layers: "Raster" },
    map: { kind: "bbox", state: "poland", limit: "inside", suffix: "&TRANSPARENT=TRUE" } },
  { id: "pl-std", res: 0.125, fine: false, blank: true, credit: "common.orthophotoGugikGeoportalGov",
    service: { type: "wms", keys: "upper", base: `${GUGIK}/StandardResolution`, layers: "Raster" }, map: null },
];
