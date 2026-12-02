# Nový Zéland (NZ)

Stav nasazení: větev `new-zealand`, 1. 12. 2026, nenasazené. Přehled všech států: [docs/countries/README.md](README.md). Pravidla od Báry platí všude, jsou v `CLAUDE.md`.

## Stav a rozhodnutí

- Bára 1. 12. 2026: začít s Novým Zélandem (průzkum `evaluation/new-zealand/SOURCES.md`). Stát `new_zealand` (NZ),
  `countries/NZ.js`, `towns/newzealand.js`, `ortho/sources/nz.js`, `oceania.js`; zprávy `evaluation/new-zealand/` (SOURCES, NORMS,
  REPORT, ab/).
- **Načítá se až na místě** jako Severní Amerika (`late.js` má oblasti: Severní Amerika a Oceánie, každá s obdélníkem, modulem
  a soubory): `states-oceania.json` (64 kB) a `towns-nz.json` (95 kB) se stáhnou až s řezem nebo mapou na Novém Zélandu,
  modul státu a zdroje taky. Proč: Nový Zéland je od Evropy stejně daleko jako Amerika a evropský návštěvník ho nepotřebuje;
  start v Evropě zůstává stejný (staticky přibyl jen malý záznam ortofota `ortho/sources/nz.js` v registru, jako u USA a Kanady).
- **Jízda vlevo** (`leftHand: true`, jako Kypr a Malta): sdílený kód už ji umí (směry pruhů v `derive/`, šipky a auta zpředu
  a zezadu, export do Streetmixu). Ověřeno testem (obousměrka `lane↑ | lane↓`, jednosměrka se stáním u levé obruby, Česko
  beze změny) a v prohlížeči (Willis Street: vlevo auto zezadu, vpravo zpředu).
- **Ortofoto LINZ Basemaps** jen s klíčem (`NZ_LINZ_KEY`: web `config.js` z proměnné repozitáře, lokálně `config.local.js`,
  testy vlastní). Bez klíče nebo s odmítnutým (LINZ vrací 400 „API Key Invalid“, proto `keyRefused: [400, 401, 403]`) odhad
  jen z OSM s poctivou hláškou a poznámkou „jen odhad z OSM“ (oprava platí i pro Dánsko). Mapa vrstvu bez klíče nemá.
  Šablona dlaždic a úrovně ověřeny s klíčem 2. 12. 2026: dlaždice `…/aerial/WebMercatorQuad/{z}/{x}/{y}.webp?api=` odpovídají 200 s CORS `*` na z20–22 ve Wellingtonu, Aucklandu
  a Christchurchi, z20 je nativní rozlišení (asi 11 cm), čte se na 20.
- **Wellington: čáry obrubníků WCC zapnuté** (`?wcckerb=0` vypne). A/B bez ortofota: B lépe 10, A 0, nerozhodně 9; zopakováno
  2. 12. 2026 s ortofotem LINZ: změnilo se jen 5 řezů z 41, B lépe 1, A 0, nerozhodně 4, zůstává zapnuté
  (`evaluation/new-zealand/REPORT.md`). Auckland a Christchurch: OSM a ortofoto (všechny řezy „odhad z ortofota a OSM“).
- **Christchurch: stání na ulici z otevřených dat města** (`towns/newzealand-parking.js`, vrstvy 10 a 11 `OpenData/Road`, CC BY 4.0,
  `?chchpark=0` vypne): strana s úsekem u řezu dostane tagy `parking:<strana>` s řazením z metrů obruby na místo (jako `wayTags`
  jiných map), bez úseku strana nic. A/B 2. 12. 2026 na 33 řezech: změna ve 20, B lépe 10, A 0, nerozhodně 10, kontroly beze změny
  (`evaluation/new-zealand/REPORT.md`).
- **Normy jen oranžově** (NZTA, Auckland Transport; čísla NZTA jen ze sekundárních výňatků, `evaluation/new-zealand/NORMS.md`),
  kde zdroj chybí, orientační základ s textem „novozélandský zdroj nenalezen“. Stání 3 m na směr (pravidla volnou šířku neuvádějí),
  na chodníku zákaz (Road User Rule 6.14).
- **Bez značek**: NZTA reprodukci dovoluje, svolení ale jmenuje soubory NZTA, které nešly stáhnout (stránka blokuje); překreslení
  na Commons jsou odvozená díla. Rozhodne Bára (`signs-NZ` zatím neexistuje, nic se nekreslí ani nenabízí).
- **Bez vlastních ilustrací** (Bára rozhodne později): neutrální vozidla `generic/`, český mobiliář, rakouské označníky; domy
  západní vzhled bez paneláků (severoamerické domy by potřebovaly kresbu `america.js`).
- OSM balík `nz` (celý výřez Geofabriku `australia-oceania/new-zealand/new-zealand`, jen R2; workflow OSM tiles umí výřezy
  `australia-oceania/`). **Před nasazením workflow OSM tiles se `states: nz`** (`docs/deployment.md`). Lokálně balík jen
  Wellingtonu, Aucklandu a Christchurch (`osmium extract`, 32 MB).

## Popis zdrojů a pravidel

- Hranice: OSM (admin_level 2 s teritoriálními vodami, jen kruh hlavních ostrovů se Stewartovým ostrovem; Chathamy, Kermadecy
  a subantarktické ostrovy ne) a území měst (Auckland admin_level 4, Wellington City a Christchurch City 6), `node tools/build_boundaries.mjs
  towns nz` (čte `data/osm/nz/new-zealand-latest.osm.pbf` osmiem, jinde `NZ_PBF=…`) a pak `states new_zealand`. Stats NZ a LINZ
  Data Service chtějí klíč.
- Hledání: Photon (`photon-nz`, obdélník státu).
- Mapa O aplikaci: tlačítko „Nový Zéland“ (`about.viewNewZealand`), třída ortofoto (`tools/build_coverage.mjs ORTHO_FULL`).
- Texty: `country.nz.*`, `app.wellingtonKerbLines` (hláška výpadku čar), patička ve všech jazycích (řádek Nového Zélandu
  anglicky v jazycích kromě češtiny), popis stránky s Novým Zélandem (jméno státu v jazyce z `Intl.DisplayNames`).
- Pořadí měst: `city.js STATE_TOWNS.NZ` (auckland, wellington, christchurch), zbytek státu `new_zealand`.
