// Italy (Bára 23. 11. 2026): only orthophotos with an open licence (CC BY 4.0, evaluation/italy/SOURCES.md), each with its box: Bologna
// 2023 and Modena 2024 (Emilia-Romagna's services), Turin 2023 (the Comune's), the province of Bolzano 2023 (flown in collaboration with
// AGEA under the monitoring plan; the province's metadata license it CC BY 4.0, Bára 23. 11. 2026: use it). AGEA's own layers (the
// rest of Italy: below). All WMS in EPSG:3857 with CORS. Modena's box reaches 44.75 for the town's two northern
// exclaves (the review of 23. 11. 2026) and 10.77 for its western edge by ISTAT's border (tools/build_boundaries.mjs states). A box's `outside` is
// the territory it overlaps and does not cover (Bolzano's box reaches into Lombardy: Ponte di Legno, Valfurva; the review of 24. 11. 2026).
// Turin's credit in the wording the Geoportale del Comune di Torino requires (its "Licenze d'uso", Bára 23. 11. 2026): "Base cartografica
// realizzata da [Licenziatario], integrata con [Livelli informativi o Servizi][data] della Città di Torino reperiti sul Geoportale del
// Comune di Torino", in Italian in every language, after "ortofoto {who}".
import { inLombardy } from "../../towns/lombardy-area.js";
import { flag } from "../../flags.js";

const wms = (base, layers) => ({ type: "wms", keys: "upper", base, layers });
const open = (id, res, box, service, rest) => ({ id, chain: "it", res, blank: true, area: { box, outside: noPhoto }, service,
  map: { kind: "bbox", state: "italy", limit: "inside", bounds: "box", suffix: "&TRANSPARENT=TRUE" }, ...rest });
export const chain = { id: "it", pick: "area" };
// ?agea=none: no orthophoto at all (the trial's lower bound, evaluation/italy/agea/REPORT.md).
const noPhoto = () => flag("agea") === "none";
// AGEA (Bára 18. 12. 2026: open the rest of Italy with it, "better than nothing"): the agency's own geoportal licenses its orthophotos
// CC BY 4.0 (its legal notes, High-Value Datasets 2023/138; the regions' copies stay for institutional use). Each place is in one of
// the flights 2022–2024 (San Marino and the Vatican in 2023): tiles of Web Mercator only to level 18 (about 45 cm a pixel; finer,
// exportImage answers a chessboard), CORS for the origin asking. A year without the place answers a transparent tile: the next year
// then. After the towns' own (rank 1), which are finer: their blank image beyond their border falls to AGEA. Against the towns' own
// AGEA was 15 : 7 closer than no photo, far from them (evaluation/italy/agea/REPORT.md). ?agea=0: without it; ?agea=1: before the towns'.
const AGEA = (y) => `https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_${y}/ImageServer/tile`;
const ageaOff = () => flag("agea") === "0" || noPhoto();
const agea = (y, fallback, first) => ({ id: `it-agea${y}`, chain: "it", rank: flag("agea") === "1" ? -1 : 1, res: 0.45, blank: true, fallback, credit: "credits.orthophotoAgea",
  area: { box: [6.6, 35.4, 18.6, 47.1], outside: () => !first || ageaOff() }, service: { type: "xyz", base: AGEA(y), z: 18, px: 256 },
  map: { kind: "tiles", states: ["italy", "san_marino", "vatican"], limit: "kept", maxNativeZoom: 18 } });
// Bologna 2026 (Bára 18. 12. 2026: the swap): the Comune's own tile server (opendata.comune.bologna.it "tile-server-ortofoto-comune-
// di-bologna", ODbL, CORS *), a true orthophoto flown 2026 to level 21; tiles of level 20 read at 15 cm as 2023 (at 10 cm the same: judged 1 : 3). White beyond the
// comune (blank): Bologna 2023 then (Emilia-Romagna's WMS, CC BY 4.0, its box), then AGEA. Its map layer is kept to the comune's
// ring (states.json italy+bologna), drawn above 2023 (after it here; the chain goes by rank). Off: against 2023 the judge found it
// better 3, worse 4, same 17 of 25 changed cuts (at 10 cm 1 : 3) (evaluation/italy/bologna-2026/REPORT.md); ?bo2026=1 reads it. The map shows it.
const bo2026Off = () => flag("bo2026") !== "1" || noPhoto();
export const sources = [
  agea(2022), agea(2023, "it-agea2022"), agea(2024, "it-agea2023", true),
  open("it-bo", 0.15, [11.22, 44.42, 11.44, 44.56], wms("https://servizigis.regione.emilia-romagna.it/wms/comune_bo_2023_rgb", "Comune_BO_2023_RGB"), { credit: "credits.orthophotoComuneDiBologna" }),
  { id: "it-bo26", chain: "it", rank: -0.5, res: 0.15, blank: true, fallback: "it-bo", credit: "credits.orthophotoComuneDiBologna2026",
    area: { box: [11.22, 44.42, 11.44, 44.56], outside: bo2026Off }, service: { type: "xyz", base: "https://sitmappe.comune.bologna.it/tms/tileserver/Ortofoto2026", z: 20, px: 256, ext: ".png", xy: true },
    map: { kind: "tiles", state: "italy+bologna", limit: "kept", bounds: "rings", maxNativeZoom: 21 } },
  open("it-mo", 0.15, [10.77, 44.52, 11.03, 44.75], wms("https://servizigis.regione.emilia-romagna.it/wms/comune_mo_2024_rgb", "Comune_MO_2024_RGB"), { credit: "credits.orthophotoComuneDiModena" }),
  open("it-to", 0.1, [7.57, 44.99, 7.78, 45.15], wms("https://geomap.reteunitaria.piemonte.it/mapproxy/service", "coto_ortofoto_2023"),
    { creditWho: "© Città di Torino (CC BY 4.0): Base cartografica realizzata da Bara Soukup, integrata con Ortofoto digitale colore 2023 della Città di Torino reperiti sul Geoportale del Comune di Torino" }),
  { ...open("it-bz", 0.2, [10.38, 46.21, 12.48, 47.1], wms("https://geoservices.buergernetz.bz.it/mapproxy/wms", "p_bz-Orthoimagery:Aerial-2023-RGB"), { credit: "credits.orthophotoProvinciaAutonomaDi" }),
    area: { box: [10.38, 46.21, 12.48, 47.1], outside: (lon, lat) => noPhoto() || inLombardy(lon, lat) } },
];
