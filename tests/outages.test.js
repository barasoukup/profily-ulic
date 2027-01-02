// When a source does not answer (Bára 12. 11. 2026): the technical map of ČÚZK stands in for a city's map that
// failed, and the visitor is told what the cut lacks (sources.js national, outage; app.js cutAt). The note is a key
// (the cut keeps it so): its Czech through t().
import { test } from "node:test";
import assert from "node:assert/strict";
import { setCity } from "../app/public/city.js";
import { national, outage } from "../app/public/sources.js";
import { t } from "../app/public/i18n.js";

const ok = (value) => ({ status: "fulfilled", value });
const no = (reason = new Error("503")) => ({ status: "rejected", reason });
const dmvs = (features) => async () => ({ features, region: "Hlavní město Praha" });
const failing = async () => { throw new Error("DMVS 503"); };
const area = { attributes: { CTMTP_KOD: 701 } };

test("výpadek technické mapy města: plochy z technické mapy ČÚZK", async () => {
  setCity("prague");
  const r = await national({ features: [] }, "14.42,50.08,14.43,50.09", new Error("503"), dmvs([area]));
  assert.equal(r.features.length, 1);
  assert.ok(r.dmvs && r.fallback, "export uvede ČÚZK, aplikace řekne proč");
  assert.equal(r.region, "Hlavní město Praha");
  // ČÚZK has nothing there either, or does not answer: the city's failure stands.
  await assert.rejects(national({ features: [] }, "x", new Error("503"), dmvs([])), /503/);
  await assert.rejects(national({ features: [] }, "x", new Error("503"), failing), /^Error: 503$/);
});

test("prázdná odpověď města: ČÚZK, a když neodpoví, je to poznat", async () => {
  setCity("prague");
  assert.deepEqual(await national({ features: [area] }, "x", undefined, failing), { features: [area] }, "město má data, ČÚZK se neptá");
  const r = await national({ features: [] }, "x", undefined, dmvs([area]));
  assert.ok(r.dmvs && !r.fallback);
  assert.deepEqual(await national({ features: [] }, "x", undefined, dmvs([])), { features: [] });
  assert.ok((await national({ features: [] }, "x", undefined, failing)).dmvsFailed);
  // Pardubice read the DMVS themselves: no second try at it.
  setCity("pardubice");
  await assert.rejects(national({ features: [] }, "x", new Error("DMVS 503"), dmvs([area])), /DMVS 503/);
});

test("co řezu chybí, aplikace řekne", () => {
  setCity("prague");
  const full = ok({ features: [area] });
  assert.deepEqual(outage({ surfaces: full, lines: ok({ features: [] }), parking: ok({ features: [] }) }), { note: "", text: "", error: false });

  const down = outage({ surfaces: no(), lines: ok({ features: [] }), parking: ok({ features: [] }) });
  assert.equal(t(down.note), " · mapa povrchů neodpověděla, jen odhad");
  assert.match(down.text, /^Technická mapa \(IPR\) teď neodpovídá \(server je přetížený\), profil je jen odhad z OSM/);
  assert.ok(down.error);

  const stand = outage({ surfaces: ok({ features: [area], dmvs: true, fallback: true }), lines: ok({}), parking: ok({}) });
  assert.equal(t(stand.note), " · plochy z technické mapy ČÚZK");
  assert.match(stand.text, /plochy jsou z technické mapy ČÚZK/);
  assert.ok(stand.calm && !stand.error, "náhradní mapa je poznámka, ne chyba");

  // Lines and parking: the street would look as if it had no tram or no cars.
  const lacks = outage({ surfaces: full, lines: no(), parking: no() });
  assert.equal(t(lacks.note), " · neúplná data");
  assert.match(lacks.text, /Chybí data kolejí, plotů a svahů, parkovacích stání \(server neodpověděl\)/);
  assert.ok(lacks.calm && !lacks.error, "profil je změřený, jen neúplný");
  assert.match(outage({ surfaces: full, lines: ok({ features: [], missing: ["opendata"] }), parking: ok({}) }).text, /stromů a tříd ulic TSK/);

  // Nothing on the map is no failure; ČÚZK not answering is.
  const empty = outage({ surfaces: ok({ features: [] }), lines: ok({}), parking: ok({}) });
  assert.equal(t(empty.note), " · mimo mapu povrchů, jen odhad");
  assert.equal(empty.text, "Mapa povrchů tu nic nevrátila, profil je odhad z OSM.");
  assert.ok(!empty.error);
  const cuzk = outage({ surfaces: ok({ features: [], dmvsFailed: true }), lines: ok({}), parking: ok({}) });
  assert.equal(t(cuzk.note), " · mapa povrchů neodpověděla, jen odhad");
  assert.match(cuzk.text, /^Technická mapa ČÚZK teď neodpovídá/);
});

test("technická mapa jen s čarami (Středočeský kraj): hláška podle toho, co z nich vzešlo", () => {
  setCity("czechia");
  const ok = (value) => ({ status: "fulfilled", value });
  const lines = outage({ surfaces: ok({ features: [], linesOnly: true }), lines: ok({}), parking: ok({}) });
  assert.equal(t(lines.note), " · mapa povrchů tu má jen čáry, jen odhad");
  assert.match(lines.text, /^Technická mapa tu má jen čáry bez ploch \(kraj plochy do ní nedodává\)/);
  assert.ok(!lines.error, "kraj za to nemůže, žádná chyba");
  const read = outage({ surfaces: ok({ features: [area], fromLines: true }), lines: ok({}), parking: ok({}) });
  assert.equal(t(read.note), " · plochy odvozené z čar mapy povrchů");
  assert.match(read.text, /šířky jsou změřené mezi nimi/);
});

test("plochy z čar: vozovka pod středem, chodníky mezi hranicemi dopravní plochy, za plotem nic", async () => {
  const { fromLines, view } = await import("../app/public/dmvs.js");
  // Fügnerova in Kolín across (Bára 12. 11. 2026): the lines crossed from the left, in metres from the axis.
  const v = view("15.1934,50.0255,15.1944,50.0261");
  const { w, h, res } = v, cx = Math.floor(w / 2);
  const LINES = [[-7.45, "Plot"], [-5, "Hranice dopravní stavby nebo plochy"], [-3.6, "Hranice dopravní stavby nebo plochy"],
    [3.3, "Hranice dopravní stavby nebo plochy"], [4.6, "Hranice dopravní stavby nebo plochy"], [7.5, "Plot"], [11.45, "Hranice budovy"]];
  const rgba = new Uint8Array(w * h * 4);
  const col = (m) => cx + Math.round(m / res);
  for (const [m] of LINES) for (let y = 0; y < h; y++) for (const x of [col(m), col(m) + 1]) rgba[(y * w + x) * 4 + 3] = 255;
  const info = async ([x]) => ({ features: [{ properties: { objektovytypnazev: LINES.find(([m]) => Math.abs(col(m) - x) <= 3)?.[1] } }] });
  const r = await fromLines(v, { width: w, height: h, rgba }, info);
  assert.ok(r.fromLines);
  const widths = r.features.map((f) => {
    const xs = f.geometry.rings.flat().map((p) => p[0]);
    return [f.attributes.code, +(((Math.max(...xs) - Math.min(...xs)) / (v.toLonLat([w, 0])[0] - v.toLonLat([0, 0])[0])) * w * res).toFixed(1)];
  }).sort((a, b) => a[1] - b[1]);
  assert.deepEqual(widths.map(([c]) => c).sort(), [701, 702, 702]);
  assert.ok(Math.abs(widths.find(([c]) => c === 701)[1] - 6.9) < 0.4, `vozovka ${widths}`);
  assert.ok(r.features.every((f) => f.attributes.guess), "druhy ploch jsou odhad");
  // Without lines near the centre there is no roadway to read.
  assert.equal(await fromLines(v, { width: w, height: h, rgba: new Uint8Array(w * h * 4) }, info), null);
});

test("dlaždice pražských otevřených dat: chyba se ohlásí a příště se zkusí znovu, chybějící dlaždice je prázdno", async () => {
  const { prahaOpendata } = await import("../app/public/sources.js");
  const real = globalThis.fetch;
  let status = 500;
  globalThis.fetch = async () => ({ ok: status === 200, status, json: async () => ({ t: [500, 500] }) });
  try {
    const bbox = "14.4201,50.0801,14.4209,50.0809";
    await assert.rejects(prahaOpendata(bbox), /500/, "outage pak řekne, že chybí stromy a třídy ulic");
    status = 200;
    assert.equal((await prahaOpendata(bbox)).trees.length, 1, "chyba se nezapamatovala");
    status = 404;
    assert.deepEqual((await prahaOpendata("14.5101,50.0101,14.5109,50.0109")).trees, []);
  } finally {
    globalThis.fetch = real;
  }
});

test("kusy z čar vedle vozovky: chodník podle OSM nebo v zástavbě, jinak zeleň", async () => {
  const { linePieces } = await import("../app/public/derive.js");
  // The cut runs along y (normal [1, 0]: left is +x); a piece is a box at its offset.
  const box = (x, code, extra = {}) => ({ code, bbox: [x - 0.5, -5, x + 0.5, 5], fromLines: true, ...extra });
  const road = box(0, 701), left1 = box(5, 702), left2 = box(8, 702), right1 = box(-5, 702);
  const house = { code: 601, bbox: [12, -5, 20, 5] };
  const kinds = (tags, polys = [road, left1, left2, right1]) => linePieces(polys, tags, [0, 0], [1, 0]).map((p) => p.code);
  // A road in the fields (Kolín 24): verges.
  assert.deepEqual(kinds({ maxspeed: "90" }), [701, 401, 401, 401]);
  // Built up on the left only: the nearest piece there a sidewalk.
  assert.deepEqual(kinds({}, [road, left1, left2, right1, house]), [701, 702, 401, 401, 601]);
  // OSM decides: sidewalk=right, or both, or none.
  assert.deepEqual(kinds({ sidewalk: "right" }, [road, left1, left2, right1, house]), [701, 401, 401, 702, 601]);
  assert.deepEqual(kinds({ sidewalk: "both", maxspeed: "90" }), [701, 702, 401, 702]);
  assert.deepEqual(kinds({ "sidewalk:left": "no", "sidewalk:right": "separate" }, [road, left1, right1, house]), [701, 401, 702, 601]);
});

test("kusy z čar podle barvy ortofota: tráva je zeleň, dlažba chodník (za zeleným pruhem taky)", async () => {
  const { linePieces } = await import("../app/public/derive.js");
  // The cut along x (normal [1, 0], left +x); pieces 2 m wide.
  const piece = (x, code) => ({ code, fromLines: true, bbox: [x - 1, -10, x + 1, 10], rings: [[[x - 1, -10], [x + 1, -10], [x + 1, 10], [x - 1, 10], [x - 1, -10]]] });
  const road = piece(0, 701), grass = piece(4, 702), paving = piece(7, 702);
  const house = { code: 601, bbox: [12, -5, 20, 5] };
  // The orthophoto on the cut's grid: green from 3 to 5 m (Mladá Boleslav č. 17: a grass strip before the sidewalk).
  // Grass green there, or dry and yellow (ČÚZK's summer images), grey paving elsewhere.
  const image = (grass) => {
    const res = 0.1, t0 = -12, nt = 240, nu = 400, G = new Float32Array(nt * nu), Y = new Float32Array(nt * nu), D = new Float32Array(nt * nu), L = new Float32Array(nt * nu);
    for (let j = 0; j < nu; j++) for (let i = 0; i < nt; i++) {
      const t = t0 + (i + 0.5) * res, k = j * nt + i;
      // A dappled piece alternates its brightness by ±spread (its 5th value), row by row.
      const [g, y, d, l, sd = 0] = t > 3 && t < 5 ? grass : [1, 8, -4, 180];
      [G[k], Y[k], D[k], L[k]] = [g, y, d, l + (j % 2 ? sd : -sd)];
    }
    return { t0, res, nt, nu, G, Y, D, L };
  };
  const st = image([12, 18, 8, 110]);
  const kinds = (tags, image) => linePieces([road, grass, paving, house], tags, [0, 0], [1, 0], image).map((p) => p.code);
  assert.deepEqual(kinds({}, st), [701, 401, 702, 601], "zelený pruh a za ním chodník");
  assert.deepEqual(kinds({}, null), [701, 702, 401, 601], "bez ortofota nejbližší kus");
  // Paving between the boundaries of a transport area is a sidewalk even where OSM has none (Revoluční, 90 km/h).
  assert.deepEqual(kinds({ sidewalk: "no", maxspeed: "90" }, st), [701, 401, 702, 601]);
  // Deep shade (Revoluční) and dappled shade on a verge (Kolín, Osecká) are unclear: the nearest-piece rule.
  assert.deepEqual(kinds({ maxspeed: "90" }, image([2, -1, 4, 81, 10])), [701, 401, 702, 601]);
  assert.deepEqual(kinds({ maxspeed: "90" }, image([3, 14, -5, 125, 42])), [701, 401, 702, 601]);
  assert.deepEqual(kinds({}, image([4, 25, -10, 140])), [701, 401, 702, 601], "suchá tráva");
  // Red paving tells nothing by its colour: the nearest piece, as without the image.
  assert.deepEqual(kinds({}, image([-40, 70, -80, 130])), [701, 702, 702, 601]);
});

test("kusy z čar: OSM sidewalk:left/right podle směru ulice, i po Otočit", async () => {
  const { linePieces } = await import("../app/public/derive.js");
  const box = (x, code) => ({ code, fromLines: true, bbox: [x - 0.5, -5, x + 0.5, 5] });
  const polys = [box(0, 701), box(5, 702), box(-5, 702)];
  const tags = { "sidewalk:left": "yes", "sidewalk:right": "no" };
  // The way along the cut: OSM's left is the cut's left (+x).
  assert.deepEqual(linePieces(polys, tags, [0, 0], [1, 0], null, true).map((p) => p.code), [701, 702, 401]);
  // Against it (Otočit): OSM's left is the cut's right.
  assert.deepEqual(linePieces(polys, tags, [0, 0], [1, 0], null, false).map((p) => p.code), [701, 401, 702]);
});

test("mimo Česko se technické mapy ČÚZK neptá a neříká, že neodpovídá", async () => {
  setCity("slovakia");
  // Without the towns' passports (?passport=0): no request leaves the test.
  globalThis.PROFILY_SK = { passport: "0", zbgis: "0", edges: "0" };
  const { sources } = await import("../app/public/towns/slovakia.js");
  const s = await sources.surfaces("17.1,48.14,17.11,48.15");
  delete globalThis.PROFILY_SK;
  // The national DTM is not tried (sources.js national): nothing to fail.
  assert.deepEqual(await national(s, "x", undefined, failing), s);
  const r = outage({ surfaces: ok(s), lines: ok(await sources.lines()), parking: ok(await sources.parking()) });
  assert.equal(t(r.note), " · odhad z ortofota a OSM");
  assert.match(r.text, /^Mapu povrchů tu zatím nemáme/);
  assert.equal(r.error, false);
  setCity("prague");
});

test("domy na Slovensku: druh a výška ze ZBGIS", async () => {
  const { zbgisBuilding } = await import("../app/public/towns/slovakia.js");
  // Suché mýto 6, Bratislava (identify 15. 11. 2026).
  const b = zbgisBuilding({ results: [{ layerId: 41, attributes: { "Typ, účel využitia budovy": "Administratívna budova", "Výška nad povrchom (m)": "27,8", "Plocha (m²)": "633,9888" } }] });
  assert.deepEqual([b.cornice, b.fromHeight, b.area, b.kind, b.house], [8, true, 634, undefined, undefined]);
  assert.equal(zbgisBuilding({ results: [{ layerId: 41, attributes: { "Typ, účel využitia budovy": "Sklad", "Výška nad povrchom (m)": "9" } }] }).kind, 3);
  assert.ok(zbgisBuilding({ results: [{ layerId: 41, attributes: { "Typ, účel využitia budovy": "Rodinný dom", "Výška nad povrchom (m)": "7,5" } }] }).house);
  assert.deepEqual(zbgisBuilding({ results: [] }), {});
});

test("domy ZBGIS: vzhled paneláku jen bytovým domům, jiné užití jako kanceláře", async () => {
  const { zbgisType } = await import("../app/public/towns/slovakia.js");
  assert.equal(zbgisType("Bytový dom"), "apartments");
  assert.equal(zbgisType("Administratívna budova"), "office");
  assert.equal(zbgisType("Hotel"), "commercial");
  assert.equal(zbgisType("Rodinný dom"), undefined);
  assert.equal(zbgisType("Sklad"), undefined);
  assert.equal(zbgisType("Neznámy"), undefined);
});

test("the Swiss survey, refused in most countries, gives no advice to click again", () => {
  const ok = (value) => ({ status: "fulfilled", value }), rest = { lines: ok({ features: [] }), parking: ok({ features: [] }) };
  const down = (flags) => outage({ surfaces: ok({ features: [], abroad: true, ...flags }), ...rest }, "x");
  assert.match(down({ chFailed: true }).text, /některých zemí/);
  assert.doesNotMatch(down({ chFailed: true }).text, /znovu/);
  assert.match(down({ plFailed: true }).text, /znovu/);
});

// IPR down (2. 1. 2027): its retries take 5.5 s; the national map is asked at the first failure, not after them.
test("the national map is asked while the city's retries go on, once, and the city's answer wins", async () => {
  const { withNational, events } = await import("../app/public/sources.js");
  let asked = 0;
  const area = { attributes: { CTVUK_KOD: 701 }, geometry: { rings: [] } }, read = async () => { asked++; return { features: [area] }; };
  const run = async (fail, settle) => {
    asked = 0;
    let done;
    const p = withNational(new Promise((ok, no) => { done = { ok, no }; }), "x", read);
    for (let i = 0; i < fail; i++) events.dispatchEvent(new CustomEvent("retry", { detail: {} }));
    const before = asked;
    settle(done);
    return [before, await p, asked];
  };
  const [before, r, all] = await run(2, (d) => d.no(new Error("down")));
  assert.deepEqual([before, all, r.fallback], [1, 1, true]);
  assert.deepEqual(await run(1, (d) => d.ok({ features: [area, area] })), [1, { features: [area, area] }, 1]);
  assert.deepEqual((await run(0, (d) => d.ok({ features: [area] })))[2], 0);
  events.dispatchEvent(new CustomEvent("retry", { detail: {} })); // a later retry of another request asks nothing
  assert.equal(asked, 0);
});
