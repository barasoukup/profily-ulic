# Austrálie (AU): Melbourne

Stav nasazení: nasazené 17. 12. 2026 (ověřeno na webu, balík OSM `au_mel` na R2). Přehled všech států: [docs/countries/README.md](README.md). Pravidla od Báry platí všude, jsou v `CLAUDE.md`.

## Stav a rozhodnutí

- Bára 17. 12. 2026: zatím jen Melbourne. Stát `australia` (AU), `countries/AU.js`, `towns/australia.js`; město `melbourne` je City of Melbourne, zbytek `closed_au`.
- Načítá se až na místě (`late.js`, `australia.js`, `states-australia.json`, `towns-au.json`).
- **Bez ortofota** (`laneOrtho: "none"`): Vicmap je placený, snímek města jen soubor 49 GB (Bára: nepoužít). Profil stojí na mapě povrchů města. Státy bez ortofota jinak nepouštíme; Bára 17. 12. 2026 dala Melbourne výjimku („Udělám výjimku“) po opravě nálezů recenze.
- Zdroje: mapa povrchů (`?melbourne=0`), půdorysy a výšky budov (`?melbournehouse=0`), registr míst k stání (`?melbournepark=0`); společný adaptér `towns/planimetrics.js`.
- Dál z dat města (`towns/melbourne-street.js`): stromy a mobiliář (`?melbournepoints=0`), zahrádky kaváren (`?melbournecafe=0`), podlaží, rok a užití domů ze sčítání (`?melbournefloors=0`); dešťová kanalizace v `site.js` NETS. Štěrk a mulč mapy jsou volné povrchy (`LOOSE`: `unpaved`, `bark`). Značky a osvětlení se nehodí (`evaluation/australia/SOURCES.md`).
- Jezdí se vlevo. Podélné stání podle pravidla 208 (3 m volné vozovky). Normy jen z přečtených originálů, většinou oranžově.
- Ilustrace vlastní nemá: neutrální tramvaj a autobus, domy podle severoamerických.
- Zpráva, zdroje a normy: `evaluation/australia/` (REPORT, SOURCES, NORMS).

## Před nasazením

Workflow OSM tiles se `states=au` (`docs/deployment.md`). Lokálně s `?osm=pack`.
