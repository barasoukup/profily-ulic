// The surface maps found on 27. 12. 2026 (evaluation/new-surface-maps/REPORT.md): Espoo, Turku, Tampere (finland-towns.js),
// Erfurt (germany.js), Bordeaux (france.js): the kinds of their surfaces, the reading of the Tekla servers' GML, the
// switches. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "../app/public/towns/finland-towns.js";
import * as F from "../app/public/towns/finland.js";
import * as G from "../app/public/towns/germany.js";
import * as B from "../app/public/towns/france.js";

test("Finsko: druhy ploch Espoo, Turku a Tampere", () => {
  assert.equal(T.espooCode({ use: "Pääkatu", part: "Ajorata", layer: "Base" }), 701);
  assert.equal(T.espooCode({ use: "Yhdistetty pyörätie ja jalkakäytävä", part: "Kevyt liikenne", layer: "Base" }), 702);
  assert.equal(T.espooCode({ use: "Pyörätie", part: "Kevyt liikenne" }), 703);
  assert.equal(T.espooCode({ use: "Erotus/Välikaista", paving: "Nurmikivi" }), 401);
  assert.equal(T.espooCode({ use: "Erotus/Välikaista", paving: "Luonnonkivi" }), 1003);
  assert.equal(T.espooCode({ use: "Pääkatu", part: "Ajorata", layer: "Above" }), null, "most není ulice pod ním");
  assert.equal(T.turkuCode("Ajorata"), 701);
  assert.equal(T.turkuCode("Silta"), null);
  assert.equal(T.tampereCode({ katuosalaji: "RAITIOTIE" }), 705);
  assert.equal(T.tampereCode({ viheralueosalaji: "NURMI" }), 401);
  assert.equal(T.tampereCode({ viheralueosalaji: "KIVITUHKA" }), 1003);
});

const ring = (x0, y0, x1, y1) => `${x0} ${y0} ${x1} ${y0} ${x1} ${y1} ${x0} ${y1} ${x0} ${y0}`;
const member = (kind, pos) => `<GIS:Katualueet><GIS:Katuosalaji>${kind}</GIS:Katuosalaji><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>${pos}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></GIS:Katualueet>`;
test("Turku: cyklopruh u vozovky je vozovka, za dělicím pásem cyklostezka", () => {
  const m = 1 / 110574, road = member("Ajorata", ring(22, 60, 22.001, 60 + 7 * m));
  const beside = member("Pyöräkaista", ring(22, 60 + 7 * m, 22.001, 60 + 9 * m)), apart = member("Pyöräkaista", ring(22, 60 + 9 * m, 22.001, 60 + 11 * m));
  assert.deepEqual(T.turkuFeatures([road, beside, apart]).features.map((f) => f.attributes.code), [701, 701, 703]);
});

test("Tekla: okruh z posList i z křivek, díra zvlášť, okno ve filtru (délka, šířka)", () => {
  const curve = `<gml:exterior><gml:Ring><gml:pos>24 60</gml:pos><gml:pos>24.1 60</gml:pos><gml:pos>24.1 60.1</gml:pos><gml:pos>24 60</gml:pos></gml:Ring></gml:exterior>`;
  const hole = `<gml:interior><gml:LinearRing><gml:posList>24.05 60.01 24.06 60.01 24.06 60.02 24.05 60.01</gml:posList></gml:LinearRing></gml:interior>`;
  const rings = T.teklaRings(`<x>${curve}${hole}</x>`);
  assert.equal(rings.length, 2);
  assert.deepEqual(rings[0][1], [24.1, 60]);
  const u = new URL(T.teklaUrl("https://kartat.espoo.fi/teklaogcweb/wfs.ashx", "GIS:InfStreet", "24.65,60.20,24.66,60.21"));
  assert.match(u.searchParams.get("filter"), /lowerCorner>24\.65 60\.20</);
  assert.equal(u.searchParams.get("bbox"), null, "server parametr bbox ignoruje");
});

test("Bordeaux a Erfurt: druhy ploch", () => {
  assert.equal(B.bordeauxCode({ nature: "CHAUSSEE", tcsp: "False" }), 701);
  assert.equal(B.bordeauxCode({ nature: "CHAUSSEE", tcsp: "True" }), 705);
  assert.equal(B.bordeauxCode({ nature: "ANNEXE_VOIRIE", ilot: "False" }), 702);
  assert.equal(B.bordeauxCode({ nature: "ANNEXE_VOIRIE", ilot: "True" }), 1003);
  assert.equal(B.bordeauxCode({ nature: "NIVEAUX_SUPERPOSES" }), null);
  assert.equal(G.erfurtCode({ FUNKTION: "Parkbucht", LAYER: "Verkehrsflaeche_Parkbucht" }), 704);
  assert.equal(G.erfurtCode({ FUNKTION: "Fahrbahn", LAYER: "Verkehrsflaeche_Fahrbahnueberdeckt_von_Bauwerk" }), null);
});

test("Erfurt, Tampere a Bordeaux jen na vyžádání, Espoo a Turku zapnuté", () => {
  assert.equal(F.fiTownAt(22.267, 60.4515), "turku");
  assert.equal(F.fiTownAt(24.656, 60.205), "espoo");
  assert.equal(F.fiTownAt(24.943, 60.169), "helsinki");
  assert.equal(F.fiTownAt(23.761, 61.498), null);
  assert.equal(G.deTownAt(11.029, 50.978), null);
  assert.equal(B.frTownAt(-0.5792, 44.8378), null);
  assert.equal(B.frTownAt(2.3545, 48.8568), "paris");
  globalThis.PROFILY_FI = { tampere: "1", turku: "0" };
  globalThis.PROFILY_DE = { erfurt: "1" };
  globalThis.PROFILY_FR = { bordeaux: "1" };
  try {
    assert.equal(F.fiTownAt(23.761, 61.498), "tampere");
    assert.equal(F.fiTownAt(22.267, 60.4515), null);
    assert.equal(G.deTownAt(11.029, 50.978), "erfurt");
    assert.equal(B.frTownAt(-0.5792, 44.8378), "bordeaux");
  } finally { delete globalThis.PROFILY_FI; delete globalThis.PROFILY_DE; delete globalThis.PROFILY_FR; }
});
