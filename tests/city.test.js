// The Brno site is made from the Prague files (tools/city_site.mjs): every swap must still find its text.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadCities } from "./helpers/cities.js";

const read = (f) => fs.readFileSync(new URL(`../app/public/${f}`, import.meta.url), "utf8");

// Brno's codes (MTVU 5100xxx, technical-map lines 1xxxxxx) read as Prague's.
const { brnoMtvuCode, brnoLineCode } = await import("../app/public/sources.js");
test("kódy MTVU Brna na pražské", () => {
  assert.equal(brnoMtvuCode(5100710), 701); // komunikace
  assert.equal(brnoMtvuCode(5100720), 702); // chodník
  assert.equal(brnoMtvuCode(5100730), 703); // cyklostezka
  assert.equal(brnoMtvuCode(5100740), 704); // parkoviště
  assert.equal(brnoMtvuCode(5100761), 705); // tramvajová dráha
  assert.equal(brnoMtvuCode(5100610), 601); // budova
  assert.equal(brnoMtvuCode(5100555), 402); // žlab není voda
  assert.equal(brnoMtvuCode(5109999), null);
});
test("kódy linií technické mapy Brna na kódy IPR", () => {
  assert.equal(brnoLineCode(1255010), 55010); // osa kolejí MHD
  assert.equal(brnoLineCode(1271523), 71522); // svodidlo
  assert.equal(brnoLineCode(1660213), 61210); // plot drátěný
  assert.equal(brnoLineCode(1660217), 71210); // zděný plot
  assert.equal(brnoLineCode(1381214), 81214); // živý plot
  assert.equal(brnoLineCode(1542105), 42105); // hrana svahu
  assert.equal(brnoLineCode(1660800), null); // rozhraní ploch
});

// One page for the whole Czech Republic: its CSP lets the browser ask every city's servers, the former
// city sites send to it, and a point takes the city it lies in.
const { SITES } = await import("../tools/cities.mjs");
const { redirectPage } = await import("../tools/city_site.mjs");
test("jedna stránka: CSP pro servery všech měst, bez přepínače měst", () => {
  const html = read("index.html");
  const connect = html.match(/connect-src [^;]*/)[0];
  for (const c of Object.values(SITES)) for (const host of c.connect) assert.ok(connect.includes(host), host);
  assert.doesNotMatch(html, /city-toggle/);
});
// Font and Leaflet from the site itself (no Google Fonts, no unpkg), the CSP without those hosts.
test("písmo a Leaflet z vlastního webu, CSP bez Googlu a unpkg", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /googleapis|gstatic|unpkg/);
  assert.match(html, /href="fonts\/inter\.css"/);
  assert.match(html, /src="leaflet\/leaflet\.js"/);
  assert.match(html, /font-src 'self'/);
  for (const f of ["fonts/OFL.txt", "leaflet/LICENSE.txt", "leaflet/leaflet.css", "leaflet/images/layers.png"]) assert.ok(fs.existsSync(new URL(`../app/public/${f}`, import.meta.url)), f);
  for (const m of read("fonts/inter.css").matchAll(/url\(([^)]+)\)/g)) assert.ok(fs.existsSync(new URL(`../app/public/fonts/${m[1]}`, import.meta.url)), m[1]);
  assert.match(html, /IP adresy neukládáme a cookies nepoužíváme/);
});
// The credits of an export: the region of the cut, ČÚZK with the year, the DMVS standing in, the orthophoto.
test("zdroje exportu podle města a kraje řezu", async () => {
  const { creditLines, cityById } = await import("../app/public/city.js");
  const [cz, art] = creditLines(cityById("czechia"), { region: "Pardubický kraj" });
  assert.match(cz, /technická mapa © Pardubický kraj, IS DMVS ČÚZK/);
  assert.match(cz, /RÚIAN © ČÚZK, 2026/);
  assert.match(cz, /© přispěvatelé OpenStreetMap \(ODbL\)/);
  assert.match(art, /streetmix\.net/);
  assert.match(art, /creativecommons\.org\/licenses\/by-sa\/4\.0/);
  assert.doesNotMatch(art, /Bára/);
  assert.match(creditLines(cityById("olomouc"), {}, true)[0], /© kraje,/); // the region unknown
  const [praha, prahaArt] = creditLines(cityById("prague"), { ortho: true, dmvs: true, region: "Středočeský kraj" }, true);
  assert.match(praha, /MHMP, Geoportál Praha/);
  assert.match(praha, /ortofoto © ČÚZK, 2025/);
  assert.match(praha, /technická mapa © Středočeský kraj, IS DMVS ČÚZK/);
  assert.match(prahaArt, /Bára Soukupová \(MIT\)/);
  assert.doesNotMatch(creditLines(cityById("prague"))[0], /DMVS|orthophoto/);

  // Cyprus: the DLS buildings only where a house of the DLS was drawn (backlog, 26. 11. 2026).
  assert.doesNotMatch(creditLines(cityById("cyprus"), {})[0], /Department of Lands/);
  assert.match(creditLines(cityById("cyprus"), { cyDls: true })[0], /budovy © Department of Lands and Surveys/);
});
test("bývalé stránky měst přesměrují i s řezem", () => {
  assert.match(redirectPage("brno"), /location\.replace\("\.\.\/\?city=brno" \+ location\.hash\)/);
});
test("město podle polohy řezu: přídavné jméno města", async () => {
  const C = await loadCities();
  assert.equal(C.setCity("plzen").adjective, "plzeňské");
  C.setCity("prague");
});
test("stát řezu: země města, kredity a texty (hranice jsou v states.test.js)", async () => {
  const C = await loadCities();
  const sk = C.setCity("slovakia");
  assert.ok(sk.abroad && !sk.techMap && !sk.dataName);
  assert.equal(sk.country, "SK");
  assert.equal(C.setCity("brno").country, "CZ");
  assert.equal(C.setCity("czechia").country, "CZ");
  assert.equal(C.setCity("abroad").country, null);
  assert.equal(C.setCity("austria").country, "AT");
  C.setCity("slovakia");
  assert.match(C.creditLines(sk, { orthoCity: "sk" })[0], /^Data: budovy © GKÚ Bratislava \(ZBGIS, CC BY 4\.0\) · ortofoto © GKÚ Bratislava, NLC/);
  // Elsewhere abroad no data of its own to credit: the line starts with OSM.
  assert.match(C.creditLines(C.setCity("abroad"))[0], /^Data: © přispěvatelé OpenStreetMap/);
  C.setCity("prague");
});

// The towns' passports (towns/passports.js): the page may ask their servers, a point takes its town.
test("pasporty měst: CSP, město podle polohy, převod typů", async () => {
  const { PASSPORT_HOSTS, passportAt, codes } = await import("../app/public/towns/passports.js");
  const connect = read("index.html").match(/connect-src [^;]*/)[0];
  for (const host of PASSPORT_HOSTS) assert.ok(connect.includes(host), host);
  assert.equal(await passportAt(18.1431, 49.4583), "roznov");
  assert.equal(await passportAt(16.531, 49.2985), null, "Kuřim vyřazená (Bára 26. 11. 2026)");
  // Left out after the A/B test of 26. 11. 2026: Chomutov, Šumperk (and Litoměřice, Prachatice, Roudnice);
  // Chotěboř for its licence (a demo portal's account, Bára 26. 11. 2026).
  assert.equal(await passportAt(15.672, 49.7207), null);
  assert.equal(await passportAt(13.4175, 50.4605), null);
  assert.equal(await passportAt(16.9706, 49.9653), null);
  assert.equal(await passportAt(14.42, 50.088), null);
  assert.equal(codes.roznov({ typ: "komunikace" }), 701);
  assert.equal(codes.roznov({ typ: "chodník" }), 702);
  assert.equal(codes.roznov({ typ: "schody" }), null);
});

// A passport that answers with nothing (as Jihlava's on 16. 11. 2026) leaves the box to the national DTM.
test("pasport bez ploch: plochy jen z technické mapy ČÚZK", async () => {
  const { withPassports } = await import("../app/public/towns/passports.js");
  const dtm = { features: [{ attributes: { CTVUK_KOD: 701 } }], region: "DTM" };
  const native = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ features: [] }));
  try {
    assert.deepEqual(await withPassports(async () => dtm)("16.530,49.298,16.532,49.299"), dtm);
  } finally { globalThis.fetch = native; }
});

test("slovenská města podle hranic ze ZBGIS (towns-sk.json): Šamorín ani Svätý Jur nejsou Bratislava", async () => {
  const C = await import("../app/public/city.js");
  C.loadSkTowns(JSON.parse(read("towns-sk.json")));
  // The city of a point and its illustrations (step 4b: the Slovak towns are cities, towns-sk.json).
  await loadCities();
  C.loadTowns(JSON.parse(read("towns-sk.json")));
  const skArtAt = (lat, lon) => C.cityById(C.cityAt(lat, lon)).art;
  assert.equal(skArtAt(48.1467, 17.107), "bratislava"); // Suché mýto
  assert.equal(skArtAt(48.1905, 17.0243), "bratislava"); // Dúbravka
  assert.equal(skArtAt(48.0305, 17.3100), "slovakia"); // Šamorín
  assert.equal(skArtAt(48.2525, 17.2155), "slovakia"); // Svätý Jur
  assert.equal(skArtAt(48.7206, 21.258), "kosice");
  assert.equal(C.inSkTown("nitra", 18.084, 48.309), true);
  assert.equal(C.inSkTown("neznamo", 18.084, 48.309), undefined);
});

// Where a point lies (towns/index.js placeAt, docs/architecture-countries.md step 4): the state, the city, the town's
// illustrations and the sources with a territory of their own that have the point.
test("placeAt: stát, město, ilustrace a zdroje s vlastním územím", async () => {
  const C = await import("../app/public/city.js");
  const { placeAt } = await import("../app/public/towns/index.js");
  await loadCities();
  C.loadSkTowns(JSON.parse(read("towns-sk.json")));
  C.loadTowns(JSON.parse(read("towns-sk.json")));
  C.loadTowns(JSON.parse(read("towns-at.json")));
  // Step 4b: the Slovak and Austrian cities by their boundaries, with their own illustrations and their state's sources.
  assert.deepEqual(placeAt(48.1467, 17.107), { country: "SK", city: "bratislava", art: "bratislava", sources: ["bratislava-pasport", "bratislava-tm"] });
  assert.deepEqual(placeAt(48.309, 18.084), { country: "SK", city: "nitra", art: "nitra", sources: ["nitra-kresba"] });
  assert.deepEqual(placeAt(48.594, 17.832), { country: "SK", city: "piestany", art: "slovakia", sources: ["piestany-kresba"] }); // no set of its own
  assert.deepEqual(placeAt(48.0305, 17.31), { country: "SK", city: "slovakia", art: "slovakia", sources: ["bratislava-tm"] }); // Šamorín: Bratislava's box, not the town
  assert.deepEqual(placeAt(48.2085, 16.3731), { country: "AT", city: "wien", art: "wien", sources: ["wien"] });
  assert.deepEqual(placeAt(48.31, 16.33), { country: "AT", city: "austria", art: "austria", sources: ["wien"] }); // Klosterneuburg: Vienna's box, not the city
  assert.deepEqual(placeAt(47.8, 13.045), { country: "AT", city: "salzburg", art: "salzburg", sources: ["salzburg"] });
  assert.deepEqual(placeAt(50.0817, 14.4176), { country: "CZ", city: "prague", art: "prague", sources: [] });
  assert.deepEqual(placeAt(47.87, 17.269), { country: null, city: "abroad", art: "czechia", sources: [] });
  // The other cities take their state's sources and texts.
  const { TOWNS } = await import("../app/public/towns/index.js");
  assert.equal(TOWNS.bratislava, TOWNS.slovakia);
  assert.equal(TOWNS.graz, TOWNS.austria);
  C.setCity("kosice");
  assert.equal(C.city.country, "SK");
  assert.equal(C.city.credit, C.cityById("slovakia").credit);
  C.setCity("prague");
});

// Paris and Amsterdam (Bára 1. 12. 2026): cities of their states by GISCO's LAU (towns-eu.json) with their own vehicles,
// the rest their state's; outside them the state's set with the neutral vehicles.
test("Paříž a Amsterdam: města podle hranic, vlastní vozidla, jinak sady státu", async () => {
  const C = await import("../app/public/city.js");
  const { placeAt, TOWNS } = await import("../app/public/towns/index.js");
  const { CITY_ART } = await import("../app/public/draw/art.js");
  await loadCities();
  C.loadTowns(JSON.parse(read("towns-eu.json")));
  assert.deepEqual(placeAt(48.8606, 2.3376), { country: "FR", city: "paris", art: "paris", sources: placeAt(48.8606, 2.3376).sources });
  assert.ok(placeAt(48.8606, 2.3376).sources.includes("paris")); // rue de Rivoli: the surface map stays
  assert.equal(placeAt(48.892, 2.236).city, "france"); // Puteaux: not Paris
  assert.equal(placeAt(52.354253, 4.890572).city, "amsterdam"); // Ferdinand Bolstraat
  assert.equal(placeAt(52.31, 4.87).city, "netherlands"); // Amstelveen
  assert.equal(TOWNS.paris, TOWNS.france);
  assert.equal(TOWNS.amsterdam, TOWNS.netherlands);
  assert.equal(CITY_ART.paris["bus-inbound"], "bus-inbound");
  assert.equal(CITY_ART.paris["streetcar-inbound"], "../generic/tram-inbound");
  assert.equal(CITY_ART.amsterdam["streetcar-outbound"], "tram-outbound");
  assert.equal(CITY_ART.amsterdam["bus-outbound"], "bus-outbound");
  assert.equal(CITY_ART.france["bus-inbound"], "../generic/bus-inbound");
  for (const f of ["paris/bus-inbound", "paris/bus-outbound", "amsterdam/bus-inbound", "amsterdam/bus-outbound", "amsterdam/tram-inbound", "amsterdam/tram-outbound"]) assert.ok(read(`${f}.svg`).startsWith("<svg"), f);
  C.setCity("paris");
  assert.equal(C.city.country, "FR");
  assert.equal(C.city.credit, C.cityById("france").credit);
  C.setCity("prague");
});
