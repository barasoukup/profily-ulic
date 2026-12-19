---
name: add-state
description: Postup, jak do Profilů ulic přidat další stát (po Slovensku a Rakousku, listopad 2026). Použij, když Bára chce aplikaci rozšířit na novou zemi nebo region: hranice státu, OSM a R2, ortofoto, hledání, domy, datové zdroje měst s A/B testy, normy, dopravní značky, ilustrace, sítě, kontroly a dokumentace.
---

# Přidání státu do Profilů ulic

Postup podle Slovenska (větev `slovensko`, 13.–16. 11. 2026) a Rakouska (větev `austria`, 16. 11. 2026), po přestavbě
na stát → město → zdroje (`docs/architecture-countries.md`, 16. 11. 2026). **Stát je jeden modul
`app/public/countries/<ISO>.js` + složka značek + řádek v `tools/countries.mjs`**; mimo `countries/` žádná podmínka
na stát (`country === "SK"`, `city.country || "CZ"` …). Vzorový kód:
- `app/public/countries/SK.js`, `AT.js` (normy, značky, zákon o stání, ortofoto, ilustrace měst, vzhled domů, hledání),
  `default.js` (česká pravidla pro místo mimo známé státy a výchozí hodnoty všech vlastností), `index.js` (seznam);
- `app/public/towns/slovakia.js` (pasporty, čáry map, ZBGIS), `towns/austria.js` (mapa povrchů Vídně FMZK, značky
  Salcburku): zdroje se svým územím (`AREAS`, `places.js inArea`), `towns/index.js placeAt`;
- `credits.js` (kredit každého zdroje pod klíčem), `ortho-osm.js`, `site.js` (NETS), `search/zbgis.js`, `search/wien.js`,
  `search/photon.js`.

Zprávy jsou v `evaluation/slovakia/` a `evaluation/austria/` (REPORT, NORMS, SOURCES, SIGNS, ab/).

## Pravidla, která platí po celou dobu

- **Názvy v kódu a souborech anglicky** (Bára 16. 11. 2026): `towns/austria.js`, id státu `austria`, `signs-AT/`,
  `evaluation/austria/`. Stávající české názvy dat (`cesko`, `slovensko`) zůstávají.
- **Jazyk a stát nemíchat:**
  - Jazyk rozhraní: ISO 639-1 malými písmeny (24 jazyků EU: cs, sk, en, de, fr…), týká se jen textů (`i18n.js`, `locales/<jazyk>.json`).
  - Stát řezu: ISO 3166-1 velkými (CZ, SK, AT). Řídí `city.country`, data, normy, zákony, značky a ilustrace.
  - `signs.js` nesmí číst jazyk (hlídá `tests/i18n.test.js`). Úřední názvy značek státu se proto řeší klíčem podle
    významu značky státu (`SK_TITLE`) a překladem do jazyka (ve slovenštině úřední název).
- **Začít z aktuálního `main`:** `git fetch` a větev státu založit z `origin/main`, ne ze staré lokální větve (Německo
  17. 11. 2026 vzniklo na kódu před přestavbou na státy a muselo se přenášet). Před pushem `main` znovu sloučit.
- **Nepushovat.** Vše do větve státu (např. `austria`), commitovat lokálně, do `main` ne, dokud Bára neřekne.
- **Každý nový zdroj dat má A/B test** (viz níže) a výsledek ve zprávě. Co vyjde hůř, zůstane v kódu vypnuté za
  parametrem (`?zvolen=1`, `?tm=1`), ne smazané. Každý zapojený zdroj má vypínač (`?wien=0`, `?salzburg=0`, `?pasport=0`).
- **Agenti:**
  - Pátrání po datových vrstvách na agenta s modelem Haiku (přesné zadání: co hledat, jak ověřit CORS a licenci, tabulka).
    Když se do katalogu nedostane (data.gv.at, CKAN měst), zkusit katalog nebo web search sám.
  - Rešerše norem a dokumentů na Sonnet.
  - Kreslení ilustrací přes workflow, jen když o to Bára požádá (viz bod 8).
- **Služby ohleduplně:**
  - jeden dotaz na řez a službu (memo podle bboxu), pauzy v testech;
  - User-Agent bez osobních údajů („profily-ulic“), Wikimedia chce popisný („profily-ulic (street profiles app; URL)“), jinak vrací 429;
  - Overpass ne, Nominatim na našeptávání ne;
  - nikdy e-mail ani jméno uživatele v dotazech;
  - co OSM už má (např. stromy Vídně), se znovu neptat.
- **Texty:** `t("oblast.jméno")` s klíčem anglicky (`country.at.cycleLane`, `city.wien.credit`), text ve všech 24 souborech
  `app/public/locales/<jazyk>.json` (čeština v `cs.json`); nový text `node tools/i18n_add.mjs <klíč> "<česky>" "<anglicky>"`
  (ostatní jazyky dočasně anglicky, `locales/_todo.json`), hlídá `tests/i18n.test.js`. Texty města nebo státu
  (server, data, kredit, hlavička norem) jsou `city.<id>.<pole>`. Slovenské hodnoty nesmí mít česká slova.
- **Testy nesmí volat síť.** Parametry modulu státu v Node přes `globalThis.PROFILY_SK = {…}` a `globalThis.PROFILY_AT = {…}`.
  Funkce, které by se ptaly služby (např. `locateAt`), testovat se vstupem, který dotaz nevyvolá. `npm test` před každým commitem.
- **Kontroly:** po dokončení státu pustit nepřátelského recenzenta na celou větev (co je špatně, co chybí, co rozbije
  Česko) a pak kritika „co nám ve státu chybí“. Nálezy zapracovat a zapsat do zprávy.

## Šetření prostředků (Bára 16. 11. 2026)

Kolik co stálo u Rakouska:
- kresby 7 vozidel ve 3 kolech: asi 3,6 mil. tokenů (46 agentů);
- první kresby vozidel: 0,9 mil.;
- nepřátelská recenze: 0,2 mil.;
- průzkum zdrojů a norem: 0,1–0,2 mil. každý.

Kresby jsou zdaleka nejdražší. Proto:

- **Modely podle úlohy:**
  - průzkum dat a malé dotazy na Haiku;
  - rešerše norem a kreslení vozidel na Sonnet;
  - Opus jen tam, kde je potřeba úsudek: recenze, A/B posudky, složitější kód.
  - Ve workflow dát `model` každému `agent()`: kreslířka a opravy `sonnet`, kritik `sonnet`, souhrn bez agenta.
- **Kresby:**
  - Kreslit jen vozidla, která se v profilu opravdu objeví (`profile.js`):
    - tramvaj na kolejích;
    - autobus jen v pruhu BUS (`bus`, `bus_cyklo`), v obyčejném pruhu jsou auta;
    - trolejbus jen v pruhu BUS pod trolejí (OSM `trolley_wire`), nebo v pruhu jen pro MHD pod trolejí.
  - Pruh BUS může kdokoli přidat v Návrhu, proto má vlastní autobus smysl i tam, kde dnes buspruh není. Vlastní autobus
    ale jen větším městům, kde buspruhy jsou nebo se dají čekat v návrzích. Ostatním stačí obecný autobus státu
    (`slovensko/bus-*`) a trolejbus jen městům s trolejemi.
  - Jedna kreslířka na čelo i záď (jedno zadání, dva soubory).
  - Kritik nejdřív porovná s fotkami. Tři kola dodržet, ale když kolo vrátí jen kosmetické drobnosti, třetí kolo
    vynechat a říct to Báře.
  - Náhled pro Báru jedním obrázkem (`magick montage`), ne každý soubor zvlášť.
- **Kontext hlavní konverzace:**
  - Velké výsledky (JSON řezů, výpisy služeb) ukládat do souboru a číst jen souhrn, netisknout je celé.
  - Ze stránky vracet zhuštěné řádky (typ:šířka), ne celé objekty.
  - Obrázky A/B skládat do montáží po 5–7 řezech v malém rozlišení.
  - Číst jen ty, kde se profil změnil.
- **A/B:**
  - Vzorek 20–40 řezů stačí.
  - Obrázky jen pro změněné řezy, a když jich je hodně, prohlédnout reprezentativních 10–12.
  - Nesbírat znovu, co se nezměnilo: dvojice A/B se sbírá hned po sobě, protože služby kolísají.
- **Agenti:**
  - Pouštět je jen na práci, která by zahltila kontext (široké hledání, recenze celé větve).
  - Malé dotazy a úpravy dělat přímo.
  - Neduplikovat: když agent pracuje, nedělat totéž souběžně.
  - Paralelně pouštět jen nezávislé práce.
- **Prohlížeč:**
  - Kroky dávkovat (`browser_batch`).
  - Číst text a stav (`localStorage`, `#footer-data`) místo screenshotů.
  - Screenshot jen pro vizuální kontrolu a v menším měřítku.
- **Testy a regrese:**
  - `npm test` (rychlý) po každé změně.
  - Regresi Prahy a Brna (pár minut) jen po změně společného odhadu.
  - Úprava, která nemá měnit výsledky (přesun kódu do modulu státu), se ověří záchrannou sítí `evaluation/replay/`
    (nahrané odpovědi, přehrání před a po, `compare.mjs`, `tables.mjs`; postup v README tam).
- **Recenze:** jedna nepřátelská recenze na konci státu a jeden kritik „co chybí“ stačí. Ne po každém kroku.

## 1. Stát a jeho modul

1. **Hranice:** `node tools/build_boundaries.mjs states <id>` (jen tento stát; bez id všechny) → `app/public/states.json`.
   - Národní služba, zjednodušeno asi na 30 m. Když je vypnutá (BEV WFS), Eurostat GISCO 1 : 1 M (`CNTR_RG_01M_2024_4326`)
     s kreditem „© EuroGeographics“.
   - **Pořadí států rozhoduje:** přesné hranice (CZ, SK) první, hrubší až za nimi, aby bod u hranice dostal ten přesný.
   - **Mapa pokrytí v O aplikaci** (Bára 19. 12. 2026: bez děr a překryvů): po nových hranicích státu nebo měst přestavět
     čistou síť států a srovnat města, postup v hlavičce `tools/build_coverage_states.py` (Python z QGIS se shapely), pak
     `node tools/build_coverage.mjs`; `tests/coverage.test.js` ohlásí stát nebo město, které srovnané není.
   - Otestovat pohraniční body (Mikulov, Hainburg, Petržalka, Mnichov) v `tests/city.test.js`.
   - `city.js cityAt` pak vrací id státu, mimo známé státy `cizina`.
2. **Modul státu `app/public/countries/<ISO>.js`:** `export default { ...base, code: "<ISO>", bounds: [lon0, lat0, lon1, lat1], … }`
   (`base` = `default.js`), zapsat do `countries/index.js` (`COUNTRIES`). Načítá se staticky, nesmí importovat `city.js`
   ani modul, který ho importuje (`rules.js`, `types.js`, `profile.js`, `derive.js`…): sdílené kusy jsou v `norms.js`
   (skupiny ulic, formát šířky), `art.js` (sady ilustrací), `places.js` (hranice, území). Kde se státy liší kódem, je
   ve státu funkce. Vlastnosti (výchozí hodnoty a popis v `default.js`):
   - zákon o stání: `freeLane`, `halfKerbNote(free, need)` (věta; při 3 m na směr `lawNote(zákon)` z `default.js`),
     `parkGuess` (odhad stání podle zákona);
   - `roadClassFromOsm` (skupina ulice z OSM `highway`); delší dosah dálnic a hlavních ulic se řídí daty řezu, ne státem;
   - normy: `limits(s, segs, i)`, `contraflow(parked)`, `tramBelt(belt, w)` (viz bod 6);
   - značky: `signs: { dir, file, plate, label, drawable }` (viz bod 7);
   - ortofoto: `bedOrtho` (tramvajové těleso), `laneOrtho` (pruhy; město ho přepíše vlastním `laneOrtho` v `city.js`);
   - `orthoEstimate` (poznámka „odhad z ortofota a OSM“), `besideMax` (jak daleko za pasportem k domům; doplnění
     za pasportem platí ve všech státech), `panorama`
     (Mapy.com), `linesMissing` (co chybí, když čáry neodpoví; `mark()`);
   - ilustrace: `art` (sady měst státu podle id města a sada zbytku státu), domy: `houseLook(style, info, office)`;
   - `search`: služby hledání, které se ptají, když mapa ukazuje stát (`"zbgis"`, `"photon"`, nový přidat jako modul v `search/` a do `search/registry.js`).
   Co stát nepřepíše, zdědí z Česka (`default.js`): `tests/countries.test.js` proto chce, aby každý stát kromě CZ výslovně
   uvedl zákon o stání, ortofoto, panorama, značky, normy a `bounds` (`validate.js` je čte pro uložené řezy), a hlídá, že
   mimo `countries/` není podmínka na stát.
   Co dnes ještě není v modulu státu a nový stát ho musí doplnit zvlášť: podkladové ortofoto v mapě (`app/basemaps.js`, vrstvy
   podle `bounds` státu), služby hledání (`search/`: modul `{ id, looksLike, find }`, jeho id v `search` státu, řádek v `search/registry.js`),
   katastr značek jako u Salcburku (`app/cut.js`), `city.abroad` (zbytek státu přes `abroad()`).
3. **Zbytek státu jako město v `city.js`:** přes `abroad(id, ISO, …)` (`centre: null`, `estateKm`, `dataShort`, `credit`,
   `rulesHead`), texty ve všech souborech jazyků (tabulky CITY). Id zůstává pro uložené řezy a log.
4. **Zdroje:** v `towns/index.js` id → `towns/<state>.js` se `sources = { osm, surfaces, lines, parking, podlaznost }`,
   `national = true` (žádný pokus o českou DMVS). Zdroj s vlastním územím (pasport, mapa města) má `area` (`places.js
   inArea`: box, případně hranice obce) a patří do `AREAS` modulu (`placeAt` ho pak vypíše, vypínače zdrojů nezná). Kredit
   zdroje = klíč v `state.cut.sources` (`app/cut.js cutAt`), řádek v `credits.js SOURCE_CREDITS` a případně jméno pro krátký
   řádek patičky (`app/view.js cutData`); `validate.js` pak klíč u uloženého řezu nechá.
   **Města státu** (krok 4b): id v `city.js STATE_TOWNS`, hranice obce v `mesta-<kód>.json` (`tools/build_boundaries.mjs towns`,
   `app/boundaries.js` je načte do `loadTowns`). Město má texty, zdroje a normy zbytku státu, ilustrace svoje.
5. **Seznam států pro nasazení:** řádek v `tools/countries.mjs` (klíč balíku OSM, výřez Geofabrik, zda balík smí na Pages).
   `pages.yml` z něj bere smyčky i klíče cache, nic dalšího se v něm neupravuje. Test `tests/csp.test.js` hlídá, že
   každý stát seznamu má modul.
6. **CSP** v `app/public/index.html` (`connect-src`, u obrázků `img-src`) doplnit o každý nový server. Test
   `tests/csp.test.js` selže, když hostitel z kódu v `connect-src` chybí.
7. **Texty, které vyjmenovávají státy, aktualizovat:**
   - „data pokrývají Česko, Slovensko a Rakousko“;
   - úvodní nápověda a popis stránky (meta);
   - patičky ve všech jazycích.
   Zkrácený řádek patičky se mění podle dat řezu (`cutData`), rozbalená patička uvádí všechny zdroje.

## 2. OSM, ortofoto, hledání, domy

- **OSM a R2 (Bára: „nezapomeň na R2 dlaždice“):** dlaždice státu jsou v balíku (`tools/build_osm_data.sh`,
  `pack_osm_tiles.mjs`; klíč státu je začátek jména souboru, `index.json` vedle).
  - **Lokálně:**
    1. výřez Geofabriku do `data/osm/<kód>.osm.pbf` (Rakousko asi 800 MB);
    2. `NAME=<kód> OGR=…/QGIS…/ogr2ogr tools/build_osm_data.sh data/osm/<kód>.osm.pbf <dir>`;
    3. `pack_osm_tiles.mjs <dir> app/data/osm-pack/<kód>-novy.posm` (Rakousko 284 MB);
    4. zkoušet s `?osm=balik`.
  - **V nasazení** stačí řádek v `tools/countries.mjs`. Dlaždice staví samostatný workflow `.github/workflows/osm-tiles.yml`
    (Bára 17. 11. 2026): matice z `node tools/countries.mjs --matrix`, každý balík vlastní job (vlastní běžec, disk a
    6 h), všechny paralelně; job `index` sestaví `index.json` z toho, co je na R2 (stát, jehož job spadl, si nechá minulý
    týden; s obdélníkem dlaždic každého balíku, aplikace otevře jen balíky u řezu) a smaže starší než dva poslední; pak
    spustí `pages.yml`, který dlaždice nestaví, jen zkopíruje balíky států s `pages: true` z R2 na Pages jako zálohu.
    Ručně jen některé: workflow_dispatch `states=de_by,at`.
  - **Velký stát** po částech (`parts` v `tools/countries.mjs`, Německo po 16 zemích z výřezů Geofabriku): každý balík
    pod 512 MB (víc Cloudflare zdarma necachuje). Lokálně celý velký stát nestavět (ogr2ogr čte výřez pro každou vrstvu,
    Německo asi 2 h): pro zkoušení jen města vzorku přes `osmium extract -c`.
  - Na Pages je limit 1 GB, velký stát jen na R2 (`pages: false`, Rakousko). Když R2 neodpoví, stát nemá zálohu: říct Báře.
- **Ortofoto:**
  - **Ortofota po oblastech** (Německo: 16 zemí, každá svou WMS): `laneOrtho: "de"` a v `lanes-ortho.js` zdroj podle
    oblasti řezu (`DE_ORTHO`, hranice `laender.json` z GISCO NUTS 1, `tools/build_boundaries.mjs laender`); u hranice i sousední
    oblast, vše v jednom časovém limitu; prázdný (bílý) snímek mimo pokrytí nepoužít. Podklad mapy: `L.GridLayer`, u
    hranice obě oblasti přes sebe jako průhledné PNG. Kredit podle oblasti (`credits.js orthoCity de-XX`).
  - **Každou službu ověřit sám:** agent u Německa 4 země nenašel. GetCapabilities, jeden GetMap v EPSG:3857, snímek
    prohlédnout v montáži (200 i s obrázkem chyby). **Licence z GetCapabilities** (`Fees`, `AccessConstraints`), kde
    chybí, dohledat; u dl-de/by-2-0 odkaz na text licence v patičce.
  - **Časové řady:** výchozí rok může být jiný snímek pod jinou licencí (Hamburg 2022 je satelit Pléiades): rok zadat.
  - **CORS jen pro ostrý web** (Šlesvicko-Holštýnsko): lokálně taková oblast nejde. **CSP** doplnit do `connect-src`
    i `img-src` (podklad mapy jsou obrázky; test `tests/germany.test.js` je hlídá).
  - **Nejvyšší úroveň dlaždic ověřit všude:** basemap.at má z20 jen ve Vídni, Grazu a Linci, jinde z19 (`at19`).
  - Národní, s otevřenou licencí a CORS (čteme pixely). Ověřit hlavičku `Access-Control-Allow-Origin` a nejvyšší úroveň dlaždic.
    basemap.at: `…/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg`, z20, v `lanes-ortho.js` s `ext: ".jpeg"`.
  - Zapojit do `lanes-ortho.js` (`SOURCES`) a do modulu státu (`laneOrtho`, případně `bedOrtho`), do podkladů mapy
    (`bounds` státu v `app/basemaps.js`) a do kreditů (`credits.js orthoCity`).
  - Ověřit vyvážení barev: slovenská mozaika byla žlutá, asfalt vypadal jako tráva.
- **Odhad bez technické mapy:** `ortho-osm.js` (obruby z ortofota a OSM). U státu ho ověřit na vzorku a obrázcích.
  Skupina silnice pro normy z OSM `highway` (`derive.js osmGroup`), když stát nemá vlastní třídy.
- **Hledání:**
  - Národní registr adres, je-li otevřený (`search/zbgis.js`). Jinak adresní body města (Vídeň `ADRESSENOGD`,
    `search/wien.js`).
  - Jinak **Photon od komoot** jako záloha (`search/photon.js`: jen výsledky státu, veřejný server pro rozumné použití).
  - BEV (Rakousko) chce registraci a poplatky, klíč by byl v prohlížeči vidět.
  - **Adresu řezat na její ulici:** osa ulice z grafu ulic města nebo jméno ulice předané do `nearestStreet` (adresa
    na rohu jinak padne na boční ulici).
- **Domy:**
  - Národní vrstva budov (druh užití, výška) → `podlaznost`. Druh užití převést na typ OSM: **vzhled paneláku jen
    obytným domům**.
  - Bez centra města se vzhled neodvozuje od vzdálenosti (`profile.js abroadStyle`).
  - **Paneláky nejsou všude:** v Rakousku žádné (Bára). Deska je funkcionalistický dům, po roce 1990 moderní, kanceláře
    kanceláře (`countries/AT.js houseLook`, volá ho `profile.js buildingStyle`). Ručně zvolený vzhled zůstane.

## 3. Hledání datových zdrojů (agent Haiku)

Zadání agentovi, po vrstvách:
1. **Národní mapa** (u SK ZBGIS): osy silnic se šířkou, parkoviště, tráva, budovy.
2. **Mapy povrchů a pasporty měst** (plochy vozovek, chodníků, parkovišť):
   - ArcGIS Online orgy měst;
   - T-MAPY (`/services/mapserver/common/pakom/gservice`, `ms:pk-pov`; Košice `gisplan.kosice.sk`);
   - WFS měst (Vídeň FMZK na `data.wien.gv.at/daten/geo`) a geoportály.
3. **Technické mapy měst** (čáry obrubníků, hranice druhů pozemků, ploty; značky ploch).
4. **Katastry dopravních značek** (Salcburk `verkehrszeichen` s číslem StVO).
5. **Inženýrské sítě** (linie s druhem, DN, případně výška).
6. **MHD každého většího města:** autobus, trolejbus, tramvaj, dopravce, typ vozidla a barvy (pro ilustrace).

U každé služby jeden malý dotaz (bbox asi 100 m v centru). Zjistit:
- zda odpovídá a vrací geometrie;
- pole s typem (spočítat třídy na větším bboxu, a vrstvy budov a nadstaveb zvlášť);
- CORS s hlavičkou `Origin: https://streetspace.eu`;
- licenci.

**Pozor u WFS:**
- pořadí os bboxu a souřadnic: u GeoServeru WFS 2.0 `bbox=lon,lat,lon,lat,EPSG:4326` vrací lon/lat;
- `count`;
- CQL `ILIKE` pro hledání;
- `propertyName` jen se správným jménem geometrie.

Agent nezapisuje do repozitáře, výsledek dává do scratchpadu.

**Než se zdroj zapojí, prohlédnout ho nad ortofotem:**
- čáry obarvit podle typu (skript `linedraw.mjs` ve scratchpadu) a určit, které typy sedí na obrubnících;
- u ploch zjistit všechny třídy;
- legendu hledat v dokumentech města.

## 4. Jak zdroje zapojit

| Druh zdroje | Jak | Pozor |
|---|---|---|
| Pasport nebo mapa povrchů města (plochy) | `SK_TOWNS` / `towns/austria.js`, třídy → MTVU kódy (701, 702, 703, 704, 705, 1003, 401, 601 …) přes `asMtvu` | **jen když má plochu ulice (701–705, 1003) pod středem řezu**, ne trávník ani dvůr; posun v délce dělit `cos(lat)`. Nadstavby (podloubí, přístřešky: FMZK 12, 13) podle plochy pod nimi (`KLASSE_SUB`). **Všechny vrstvy, nebo žádná:** když jedna neodpoví, nepoužít nic a říct to v poznámce. |
| Za pasportem až k domům | `besidePassport` (všechny státy, `besideMax`) | jen když dům, plot nebo chodník OSM stojí do 15 m (`besideMax`, většinou 25) |
| Národní šířky silnic | osa se šířkou → `orthoOsmPolys widths` | jen bez OSM `width` |
| Národní plochy (parkoviště, tráva) | do odhadu (`orthoOsmPolys areas`), **ne do ploch řezu** | v plochách řezu zablokují odhad |
| Samostatný chodník OSM | `orthoOsmPolys` přebije trávník národní mapy | — |
| Čáry technické mapy | `EDGE_SOURCES` → kandidáti obrub a konec chodníku | nemusí být uzavřené |
| Značky ploch technické mapy | `lines().symbols` → druh kousku mezi čarami | — |
| Katastr dopravních značek | `lines().atSigns` → tagy cesty (`parking:<side>:restriction`) podle strany značky, do 25 m od řezu | značky na začátku úseku (zóny, rychlosti) řez dál od nich nevidí |
| Sítě | `site.js NETS` | hloubku nemá skoro nikdo; výšky terénu ČÚZK jen v Česku |
| Hranice měst | `tools/build_boundaries.mjs towns sk` → `towns-sk.json` (okresy velkých měst, jinak obec); území zdroje `{ box, town }` přes `places.js inArea` | obdélníky braly sousední obce (Šamorín jako Bratislava) |
| Kredit | klíč zdroje v `state.cut.sources` (`app/cut.js`) a řádek v `credits.js SOURCE_CREDITS` (`creditLines` i `validate.js` ho pak znají), patičky ve všech jazycích, `LICENSES-AND-SOURCES.md` | klíč, ne hotová věta (uložený soubor a změna jazyka) |

Služba, která odpoví skutečnou 4xx nebo chybou ArcGIS se jménem špatného pole, se neopakuje (`gis.js err.refused`).

## 5. A/B test každého zdroje

1. **Vzorek:** náhodné body s pevným semínkem do 1,5–2 km od středu měst, kde zdroj je, 20–40 na město. Vzorek uložit
   (`evaluation/<state>/ab/sample.mjs`).
2. **Sběr v aplikaci** (projde všechno jako při kliknutí, včetně ortofota):
   - skript v `javascript_tool` stránky localhostu, `window.cutAt(lat, lon)`;
   - každý bod dvakrát s vypínačem (`?pasport=0`, `?wien=0`…) přes `history.replaceState`, výsledky ve `window`;
   - body předat souborem `app/public/zz-pts.json` (po testu smazat);
   - dlouhý sběr spustit jako `window.__run = (async…)()` a výsledek číst dalším voláním.
3. **Obrázky rozdílných řezů nad ortofotem:** nahoře A modře, dole B červeně.
   - Skript `evaluation/slovakia/ab/images.mjs` s `IN=`, `OUT=` (složka vedle skriptu), `LA=`, `LB=`.
   - Pro dlaždicové ortofoto `ORTHO=at` (lepení dlaždic přes ImageMagick).
   - Id řezů unikátní (obrázky se ukládají podle id).
4. **Posudky okem:** lépe A / lépe B / stejně / obojí špatně / nejde posoudit. Souhrn, zpráva `REPORT.md`, výchozí stav
   podle výsledku.
5. **Pro normy:** spočítat varování podle starých a nových pravidel (`checkRules`).

**Regrese:** každá změna společného kódu (`ortho-osm.js`, `derive.js`, `signs.js`, `rules.js`) se zkontroluje v Česku:
`node evaluation/ortho-osm/regression.mjs` proti `results/regression.txt`. Co tam výsledky zhorší, zůstane vypnuté nebo
se omezí na stát. Nové části odhadu dostanou vypínač (`P.off`, `?off=…`).

**Po každé změně `app.js` a `app/` udělat v prohlížeči řez v Česku i ve státu.** Testy je nepokrývají: nový parametr `name`
v `cutAt` zastínil pozdější `const name` a rozbil každý řez.

## 6. Normy a zákony

- **Rešerše** (agent Sonnet) podle prvků `rules.js` (`limits`). U každého prvku hodnota, přesné místo v předpisu a jistota.
  Placené normy (STN, RVS) jen ze sekundárních zdrojů, a **v citaci to přiznat** („RVS 03.02.13 podle NÖ Leitfaden 2024“).
- **Zapojení:** v modulu státu `limits(s, segs, i)` (minimum a základ dílu), `contraflow(parked)` (jednosměrka s cyklisty
  v protisměru) a `tramBelt(belt, w)` (tramvajový pás); co stát nemá, dědí z `default.js` (Manuál IPR C.2).
  - Kde veřejná hodnota chybí, nedávat červenou, jen orientační základ s textem „zdroj nenalezen“.
  - Hodnoty bez opory v rešerši nevymýšlet (nepřátelská recenze to u Rakouska našla).
  - Zbytkovou šířku při stání (judikatura) nevydávat za návrhovou normu.
- **Doklady:** hlavička seznamu (`rulesHead`) podle předpisů státu, zpráva `evaluation/<state>/NORMS.md`, testy.
- **Zákony do odhadu stání:**
  - CZ a SK: 3 m na směr;
  - AT: StVO § 24 odst. 3, dva volné pruhy po asi 2,6 m (`freeLane` státu, `derive.js lawLane`);
  - text hlášky podle státu, ne s cizím zákonem.

## 7. Dopravní značky

- **Sada podle předpisů státu:** `app/public/signs-SK/` nebo `signs-AT/`, z přílohy vyhlášky nebo z Wikimedia Commons
  (úřední díla: ověřit, že nejsou chráněná; AT § 7 UrhG).
  - Všem SVG doplnit `viewBox` s mezerami: bez něj nebo s čárkami se kreslí s rozměry NaN.
  - Rychlosti: šablona se vkládaným číslem (`SPEED_TEMPLATES`).
- **Mapování v modulu státu:** `signs: { dir, file(s, seg), plate(s, seg), label(x, own, label, plates), drawable(x, seg) }`;
  `signs.js signFile`, `plateFile`, `signLabel(x, country)`, `drawable` je jen volají. Co stát nemá, vrací null.
  - `keepDrawable` a `ctx.country` v `deriveSigns` takové značky zahodí dřív, než zákaz zastavení zabere poslední místo
    (jinak vytlačí zónu).
  - Návrh je nenabízí.
- **Dodatkové tabulky:** když je stát nemá nakreslené, zahodit značku s tabulkou. Samotný B 1 by zakázal vjezd úplně,
  ne „mimo dopravní obsluhy“.
- **Co stát nemá, neznačit:** Rakousko nemá čelní značku jednosměrky (Einbahnstraße je tabule podél ulice), takže se
  pod pruhem nekreslí.
- **Popisky čísly a úředními názvy státu** (`SK_TITLE` přes `t()`), číslování ověřit v platném znění. Recenze sady proti
  předpisu, CLAUDE.md.

## 5a. Univerzální měření přesnosti

Po zapojení státu (před nasazením) změřit stát stejně jako ostatní: skill `measure-accuracy` (`evaluation/universal/`).
Hodnotí složení uličního prostoru, pak šířku, posuzovatel z ortofota a fotek z ulice (Mapillary; bez fotky nefunguje).
Srovnání 17. 11. 2026: shoda složení CZ 56 %, SK 60 %, AT 57 → 58 %, DE 58 → 61 % (po zákonném odhadu stání). Při měření
ověřit, že odhad státu opravdu čte ortofoto (`sources.orthoCity`) a že nechybí stání (zákon státu: `parkGuess`,
`freeLane` nebo `lawNeed`).

## 8. Ilustrace

- **Vozidla měst:** autobus, trolejbus a tramvaj každého většího města (bus se kreslí v buspruhu, takže autobus potřebuje
  každé město s buspruhem), čelo i záď, soubory `app/public/<town>/`.
  - **Workflow s povinnými 3 koly:** kritik každé kolo vypíše i drobnosti a skutečné barvy si sám najde na fotkách
    z Commons. Bez toho kritik schválí hned v prvním kole a chyby zůstanou (Linz byl modrý místo oranžového).
    Kreslířce i kritikovi dát `model: "sonnet"` (šetření prostředků výše).
  - Kreslířky fotky nevidí, vycházejí z popisů. Výsledek ukázat Báře jako náhled (`magick` s odstraněním `<text>`).
  - Pro menší města obecný autobus státu.
- **Zapojení podle hranice města:** v modulu státu `art` (sady podle id města ze `STATE_TOWNS`, sada zbytku státu pod jeho
  id); město bez vlastní sady kreslí sadu státu (`city.js stateTown`). Česká města mají sadu v `city.js` (`art`, `artMap`).
- **Bez vlastních kreseb** (Bára u Německa: „obrázky jsou nejdražší“): převzít ilustrace podobného státu, kde sedí
  značka (rakouský označník s kulatým H je i německá Z 224), vozidla Streetmixu. Kreslit až na pokyn.
- **Mobiliář:**
  - Nejdřív zjistit, co město skutečně převzalo (Bratislava má pražskou lavičku).
  - Označníky se značkou státu i v kresbách přístřešků: Rakousko „H“ v `austria/`, Vídeň s tabulkou Wiener Linien jen u tramvaje.
  - Nábytek z jiné složky přes `"../cesko/…"`.

## 9. Dokumentace a předání

- **Dokumentace státu:** `docs/countries/<ISO>.md` (zdroje, co je zapnuté a vypnuté a proč, licence, rozhodnutí Báry; nahoře stav a rozhodnutí, dole popis) a jeden řádek ve „Kde co najdeš“ v `CLAUDE.md`; před nasazením přidat stát do seznamu OSM balíků v `docs/deployment.md`.
- **Dokumentace a licence:** `docs/` (témata podle `app/README.md`), `LICENSES-AND-SOURCES.md`, patičky ve všech jazycích.
- **Zprávy** v `evaluation/<state>/` a commit po každém kroku.
- **Báře krátce:**
  - co je hotové a výsledky A/B;
  - co zůstalo otevřené (licence měst, města bez dat, rodilý mluvčí, R2 bez zálohy na Pages, nasazení).

## Chyby, na které jsme narazili (zkontrolovat i u dalšího státu)

- **Testování v prohlížeči:**
  - Nadpis se po obnovení stránky bral z uloženého stavu: testovat vždy nový řez (`localStorage.removeItem("streetdesign-pilot")`).
  - Prohlížeč drží staré moduly: `fetch(…, { cache: "reload" })` pro změněné soubory a reload.
- **Odhad profilu:**
  - Ulice ze dvou jednosměrných vozovek: odhad musí mít obě (`partnerOf`).
  - Velký dům, jehož druhá strana je mimo čtené okno, se ztratil (`crossT(…, Infinity)`).
  - `lanes-ortho.js` spadl, když se všechny kousky slily.
  - Koleje zakreslené v OSM i jako silnice nejsou druhá vozovka.
- **Dotazy na služby:**
  - Dotaz se špatným polem (4xx) se opakoval a hláška jmenovala špatný server.
  - „400 Unable to complete operation“ pod zátěží se opakovat má.
- **Plochy a data měst:**
  - Plochy pasportu nebo národní mapy v plochách řezu blokovaly odhad.
  - Neuzavřené čáry technické mapy: plochy se slévají.
  - Pasport se širokými zpevněnými plochami (Zvolen) vyšel hůř: proto A/B u každého zdroje.
  - Mapa povrchů s třídou „Gehweg, Radweg“ dávala cyklostezku 10 m přes park: mapovat podle obsahu, ne podle jména.
- **Stání:**
  - Ruční detekce aut na ortofotu přidává stání, kde žádné není.
  - Stání podle zákona bez zón placeného stání vychází skoro všude.
  - Vrstva „rezidentského parkování“ (Bratislava) byla jen 71 pilotních úseků, ne hranice zón: ověřit pokrytí dřív, než
    se zóny použijí.
- **Texty, CSP a nasazení:**
  - Klíč `t()`, který v `locales/cs.json` není, neprojde testem.
  - Hromadná náhrada textu změnila i hodnoty slovenštiny na české slovo („v Rakousku“).
  - Chybějící host v CSP se projeví až v prohlížeči.
  - Týdenní cache nasazení bez nového státu.
- **Švýcarsko (17. 11. 2026):**
  - Národní mapa povrchů po kantonech (úřední vyměřování přes geodienste.ch) má i „ostatní zpevněnou plochu“: pod mosty,
    na nábřeží a molech udělala z celého řezu jednu plochu. Rozhoduje plocha **přímo pod středem** řezu a jen druhy ulice.
  - Služba s „fair use“ (geodienste.ch 10 dotazů WFS za minutu): v A/B a měření pauza 7 s mezi řezy.
  - Dlaždice WMTS mohou být `{z}/{x}/{y}` (swisstopo), ne `{z}/{y}/{x}` jako ArcGIS: `xy: true` v `lanes-ortho.js`.
  - Cyklický import: `credits.js` nesmí importovat modul z `towns/` (ten importuje `city.js`, který importuje `credits.js`).
  - Prohlížeč pane skrytý = časovače stránky zpomalené; dlouhý sběr počítat s dvojnásobným časem.
  - Limit 5 dev serverů na složku: když ho obsadí jiné konverzace, server pustit na pozadí a otevřít `navigate` na port.
- **Kód v `app/cut.js`:** nový parametr funkce se srazil s pozdější `const` stejného jména (TDZ) a rozbil každý řez.
