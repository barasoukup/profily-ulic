# Austrálie (AU): Melbourne

Stav nasazení: nasazené 17. 12. 2026 (ověřeno na webu, balík OSM `au_mel` na R2). Přehled všech států: [docs/countries/README.md](README.md). Pravidla od Báry platí všude, jsou v `CLAUDE.md`.

## Stav a rozhodnutí

- Bára 17. 12. 2026: zatím jen Melbourne. Stát `australia` (AU), `countries/AU.js`, `towns/australia.js`; město `melbourne` je City of Melbourne, zbytek `closed_au`.
- Načítá se až na místě (`late.js`, `australia.js`, `states-australia.json`, `towns-au.json`).
- **Bez ortofota** (`laneOrtho: "none"`): Vicmap je placený, snímek města jen soubor 49 GB (Bára: nepoužít). Profil stojí na mapě povrchů města. Státy bez ortofota jinak nepouštíme; Bára 17. 12. 2026 dala Melbourne výjimku („Udělám výjimku“) po opravě nálezů recenze.
- **Satelit Mapbox jako podklad mapy** (Bára 17. 12. 2026, `ortho/sources/au.js`): Static Tiles API stylu `satellite-v9` s veřejným tokenem `MAPBOX_TOKEN` (lokálně `config.local.js`, na webu proměnná repozitáře; na účtu Mapboxu omezený na adresy webu), zdarma 200 000 dlaždic 512 px měsíčně. Jen k zobrazení: podmínky Mapboxu (Product Terms 10/2026, 1.5 a 1.6) zakazují z něj odvozovat data a učit na něm AI, proto `lanes: false`, mimo řetězy a `laneOrtho` zůstává `none` (model obrub, pruhy ani měření se ho neptají). Raster Tiles API v4 vracelo novému účtu 429. Kredit: logo Mapboxu, © Mapbox, © Maxar, „Zlepšit tuto mapu“.
- Zdroje: mapa povrchů (`?melbourne=0`), půdorysy a výšky budov (`?melbournehouse=0`), registr míst k stání (`?melbournepark=0`); společný adaptér `towns/planimetrics.js`.
- Dál z dat města (`towns/melbourne-street.js`): stromy a mobiliář (`?melbournepoints=0`), zahrádky kaváren (`?melbournecafe=0`), podlaží, rok a užití domů ze sčítání (`?melbournefloors=0`); dešťová kanalizace v `site.js` NETS. Štěrk a mulč mapy jsou volné povrchy (`LOOSE`: `unpaved`, `bark`). Značky a osvětlení se nehodí (`evaluation/australia/SOURCES.md`).
- Jezdí se vlevo. Podélné stání podle pravidla 208 (3 m volné vozovky). Normy jen z přečtených originálů, většinou oranžově.
- Ilustrace vlastní nemá: neutrální tramvaj a autobus, domy podle severoamerických.
- Zpráva, zdroje a normy: `evaluation/australia/` (REPORT, SOURCES, NORMS).

## Před nasazením

Workflow OSM tiles se `states=au` (`docs/deployment.md`). Lokálně s `?osm=pack`.
