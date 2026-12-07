# Ilustrace

Vozidla, mobiliář a ilustrace po městech (pravidla o ilustracích jsou v `CLAUDE.md`).

## Neutrální vozidla a pražské ilustrace (dříve CLAUDE.md)

-  Snímky `evaluation/archive/generic-vehicles/`.
- Pražské ilustrace: tramvaj T3, autobus SOR NB 12 v klasických bílo-červených barvách, mobiliář podle
  Olgoj Chorchoj, domy z boku ve 4 typech. 

## Paříž a Amsterdam (1. 12. 2026)

- Bára 1. 12. 2026: vlastní vozidla MHD tam, kde je aplikace v cizině nejoblíbenější (log od 16. 11.: Paříž 15 relací,
  Amsterdam 8). Kresby `evaluation/city-art-paris-amsterdam/draw.py` (1 jednotka = 1 cm, pohledy a měřítko jako ostatní
  sady: autobus 360 × 360, tramvaj 320 × 600), předlohy a známky kritika v `SOURCES.md` tamtéž, přehled `prehled.png`
  (`render.sh`).
- **Paříž** (`app/public/paris/`): autobus RATP Heuliez GX 337 ELEC v nátěru Île-de-France Mobilités. Tramvaj zůstává
  neutrální (`generic/`): pařížské tramvaje jezdí hlavně po okrajích.
- **Amsterdam** (`app/public/amsterdam/`): tramvaj GVB 15G (CAF Urbos 100, obousměrná: záď je stejné čelo s červenými
  světly) a autobus GVB VDL Citea SLF-120 Electric.
- Zapojení: Paříž a Amsterdam jsou města svých států (`city.js` `STATE_TOWNS` FR a NL, hranice obce z GISCO LAU 2024 v
  `towns-eu.json`, `node tools/build_boundaries.mjs towns eu <LAU.geojson>`); sady `paris` v `countries/FR.js` a
  `amsterdam` v `countries/NL.js`, jinak vše po státu (data, texty, normy, mobiliář). Auta zůstávají ze Streetmixu.

## Nový Zéland (2. 12. 2026)

- Bára 2. 12. 2026: lavička, lampa a autobusy tří měst. Kresby `evaluation/new-zealand/art/draw_*.py` (1 jednotka = 1 cm,
  měřítko a ukotvení jako Paříž a Amsterdam), přehled `evaluation/new-zealand/art/prehled.png`. Jízda vlevo: řidič vpravo,
  dveře vlevo. Workflow kreslířka a kritik (Sonnet, kritik porovnával s fotkami z Commons, jména fotek v hlavičkách skriptů),
  3 kola, známky posledního kola čelo / záď: Auckland 3/3, Wellington 4/3, Christchurch 3/3, lavička a lampa 4/4. Barvy
  Aucklandu (černá maska čela, stříbrný spodek) a Christchurch (tyrkysový spodek čela, šedý nosič kol) opravené ručně podle fotek.
- **Auckland** (`app/public/auckland/`): Alexander Dennis Enviro200 v barvách AT Metro (námořnická modř a stříbrná).
- **Wellington** (`app/public/wellington/`): autobus Metlink ve žluté.
- **Christchurch** (`app/public/christchurch/`): elektrický autobus Metro v tyrkysové, nosič kol vpředu.
- **Mobiliář celého státu** (`app/public/new-zealand/`): lamelová lavička podle Cuba Street ve Wellingtonu, pozinkovaný stožár
  s LED svítidlem podle Queen Street v Aucklandu; ostatní mobiliář český, označníky rakouské. Zapojení `countries/NZ.js art`
  (sady `new_zealand`, `auckland`, `wellington`, `christchurch`; NZ se načítá pozdě, proto města v `city.js LATE_ART`).
- Záď aucklandského autobusu bez fotky na Commons (podle čela a známé stavby Enviro200), neověřená.

## Cyklisté a vozidla v pruzích (6. 12. 2026)

- Bára 4. 12. 2026: cyklisté Streetmixu mají špičatou helmu, překreslit. Vlastní kresby `app/public/generic/cyclist-*.svg`
  (muž a žena, s kulatou helmou i bez, tam i zpět) a `cargo-bike-*.svg` (nákladní kolo s bednou vpředu a dítětem), skript
  `evaluation/cyclists/draw.py` (1 jednotka = 1 cm, výřez 80 × 180 jako cyklisté Streetmixu, nákladní kolo 100 × 180), přehled
  `evaluation/cyclists/prehled.png` (`render.sh`). Kreslířka Sonnet, tři kola s kritikou. Pořadí jezdců v `draw/cast.js RIDERS`;
  dítě na kole a koloběžka zůstávají ze Streetmixu, cyklisté Streetmixu (`biker-01`, `biker-02`) se už nekreslí.
- Dodávka a náklaďák v jízdních pruzích, od 6. 12. 2026 vlastní evropské (`app/public/generic/van-*`, `lorry-*`; Bára:
  Streetmixu vypadaly americky a malovaně): dodávka typu Sprinter/Transit, náklaďák s kabinou nad motorem a skříní, evropské
  SPZ, zezadu reflexní pruhy ECE 70; skript `evaluation/vans/draw.py`, přehled `evaluation/vans/prehled.png`, čtyři kola
  s kritikou. Pořadí (`draw/cast.js DRIVERS`): většinou auto, občas
  dodávka, náklaďák jen v jízdním pruhu od 3,25 m (ne na obslužné cestě ani v pruhu s piktogramy kol). Vozidla a květiny se řídí druhy dílů, ne šířkami: tažení hranice je nemění. Zaparkovaná auta a zóny beze změny.
- Další kresby Streetmixu (6. 12. 2026, `draw/items.js`, `types.js ITEMS`): jako předměty Návrhu parklet, stánek, food truck,
  dřevěný sloup vedení a sloupek u cyklopruhu (žádná data je nedávají: značky `power=pole` a `cycleway:separation` nejsou v
  dlaždicích OSM); historická lampa jako volba u lampy (`style: "historic"`); betonové svodidlo (`concrete`) z OSM
  `barrier=jersey_barrier` i jako volba u svodidla; u stanoviště taxi stojí ve stání taxík s otevřenými dveřmi; v předzahrádkách
  se střídá keř a květiny (`draw/cast.js BLOOMS`).
- Tytéž předměty od 6. 12. 2026 ve vlastních, trochu realističtějších kresbách (Bára: Streetmixu jsou moc malované)
  v `app/public/own/` pod jmény Streetmixu (`draw/art.js OWN_FILES`): food truck je naše dodávka s okénkem, stánek, sloup
  vedení, historická lampa, betonové svodidlo, sloupek, parklet a květiny. Skript `evaluation/street-items/draw.py` (food
  truck staví z `generic/van-inbound.svg`), přehled `evaluation/street-items/prehled.png`. Taxíky a auta zůstávají ze
  Streetmixu, kopie nahrazených kreseb Streetmixu jsou smazané.
- Oddělovače cyklopruhů (Bára 7. 12. 2026): předmět „Oddělovač cyklopruhu“ (`lane_divider`) má kromě sloupku vzhled
  (`style`, `types.js ITEM_STYLES`): zebra (pryžový práh), zebra se sloupkem, nízký obrubník, truhlík, směrovací deska;
  kresby `app/public/own/separator-*.svg` (skript `evaluation/separators/draw.py`, přehled `prehled-asfalt.png`). Z OSM
  (`cycleway:<strana>:separation`, `derive/lanes.js separatorItem`, vypínač `?off=separation`) se oddělovač postaví na okraj
  cyklopruhu u jízdního pruhu; betonová zábrana a svodidlo jsou svodidlo, `bollard` sloupek (bollard), čáry, odstup
  (`buffer`) a stání nic. Značek je zatím málo (taginfo 7. 12. 2026: asi 6 000 cest na světě, v Česku žádná).
- Víc cyklistů vedle sebe (Bára 7. 12. 2026, Rue de Rivoli): v cyklopruhu nebo na stezce od 2,3 m dva, od 3,8 m tři
  (`draw/build.js drawSegmentSprites`); bez směru (obousměrná stezka) jedou vlevo k divákovi, vpravo od něj.
- V podloubí (OSM `covered=arcade`, `draw/buildings/walls.js drawArcade`) jde chodec, kde je oblouk aspoň 2 m vysoký
  (Bára 7. 12. 2026, Rue de Rivoli).
