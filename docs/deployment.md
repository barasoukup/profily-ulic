# Nasazení a publikace

Nasazení na GitHub Pages, workflow, kontrola zdrojů a seznam balíků OSM, které je před nasazením nového státu nutné postavit ručně.

## Publikace na GitHub Pages

Aplikace umí běžet i bez serveru: v `public/config.js` je `STATIC = false` (data přes lokální server s cache)
a při nasazení se přepíše na `true`. Prohlížeč se pak ptá služeb IPR, měst, krajů a ČÚZK přímo (povolují CORS)
a dlaždice OSM a ostatní statická data čte jako soubory pod `data/`. Písmo Inter a Leaflet leží na webu
(`public/fonts/`, `public/leaflet/`), žádné Google Fonts ani unpkg. Bez serverové cache trvá každé načtení řezu
podle IPR 1–10 s.

Nasazení dělá `.github/workflows/pages.yml`: při každém pushi do `main`, ručně a každé pondělí. Nejdřív `npm test`,
pak vyrobí dlaždice OSM celé ČR z výřezu Geofabrik (týdenní kopie v cache Actions), hranice ZPS, dlaždice vývoje
zástavby, otevřená data Prahy, parkování v Brně a zóny v Plzni (při výpadku zdroje se použije soubor z minulého
nasazení) a pak `node tools/build_site.mjs _site` složí web: kopii aplikace do `profiles/` (do 30. 11. 2026 `profily/`), `STATIC = true`, klíč Mapy.com
(`MAPY_KEY`, tajná proměnná), `LOG_URL` a `DK_DATAFORDELER_KEY`, data měst a dlaždic (vstupy `site-*` z předchozích kroků, popsané v záhlaví
nástroje), přesměrování starých stránek měst, verze modulů, kořen domény, stránky `profily/` a `profile/` a stránky jazyků `profiles/<jazyk>/` s náhledem odkazu; vše vystaví na GitHub Pages. V `pages.yml` zůstává
jen to, co potřebuje síť, cache Actions nebo tajné hodnoty. Totéž jde sestavit lokálně: `node tools/build_site.mjs <složka>`
(jen `site-zps.json` je povinný, `--from <složka>` říká, kde jsou vstupy; hlídá `tests/build-site.test.js`). Dlaždice se do repozitáře neukládají. Jsou to data odvozená z OpenStreetMap, takže
na webu leží pod ODbL 1.0 (viz `data/README.txt` na webu a patičku aplikace).

### Hranice (`app/public/*.json`)

Hranice států, měst, krajů a německých zemí (`states.json`, `states-america.json`, `towns*.json`, `regions-*.json`, `laender.json`) stavějí
z otevřených služeb při tvorbě, ne při kliknutí, a leží v repozitáři. Jeden nástroj: `node tools/build_boundaries.mjs states [stát …]`,
`towns [cz sk at us ca]`, `regions [cz be es]`, `laender`, `all`. Každá část si nechala zaokrouhlení a zjednodušení, které měla
(výstup je bajt po bajtu stejný, ověřeno nad atrapou služeb); společné je jen opakování dotazu, kruhy GISCO NUTS a obrys sousedních ploch.
`towns us` čte `states-america.json`, proto nejdřív `states usa`.

### Kontrola zdrojů dat

**Statusová stránka** (Bára 1. 1. 2027) je ve složce `status/` a není veřejná: nenasazuje se na web ani její data nejdou na veřejné R2. Ukazuje služby,
které čtou Profily a Databáze ulic: jestli odpovídají a povolují CORS, odkdy ne, a stáří a velikost balíků OSM. Data zapisuje
`node tools/check_sources.mjs --status=status/sources.json` (`tools/sources_status.mjs`, historie 80 běhů, bez klíčů), prohlíží se přes server `status` z
`.claude/launch.json`. Ortofota, katastry a hledání adres se ptá `tools/check_sources_more.mjs` (nové ortofoto potřebuje místo v `ORTHO_AT`, hlídá test).
Seznam služeb Databáze je jen v `private/status-database.json`. Tlačítko na stránce ověří služby přímo z prohlížeče. Druhá záložka jsou statistiky (`status/stats.html`): souhrny z databáze záznamu řezů zapíše
`node logging/stats.mjs status/stats.json` (jen SELECT; bez čísel návštěv a bez e-mailů).

Každé pondělí ráno (po nasazení) a ručně běží `.github/workflows/zdroje.yml`: `node tools/check_sources.mjs` udělá
v každém městě jeden řez v jeho ukázkovém bodě (`example` v `city.js`) stejnými moduly jako zveřejněná aplikace
(`STATIC = true`, dlaždice OSM a soubory `data/` z webu) a stáhne po jednom obrázku podkladových map. Vypíše
tabulku zdroj × stav: `ok`, `prázdné`, `náhrada ČÚZK` (služba města nic nevrátila, plochy jsou z technické mapy
ČÚZK), `tichá chyba` (dotaz selhal, ale zdroj pokračoval bez něj, takže by si toho návštěvník nevšiml),
`varování` (jen neúplný řetězec certifikátů serveru; prohlížeče si poradí) a `CHYBA`. Chyba, tichá chyba nebo
prázdné plochy či OSM běh shodí a GitHub pošle e-mail; tabulka je v souhrnu běhu. Je to asi sto malých dotazů
týdně, město po městě. Lokálně proti místnímu serveru: `SITE=http://localhost:5173/ node tools/check_sources.mjs`,
jen některá města: `node tools/check_sources.mjs praha brno podklad`. Mezilehlé certifikáty, které některé
servery neposílají (Frýdek-Místek), jsou v `tools/ca/`.
Plochy jsou povinné jen tam, kde je mapa povrchů (`SURFACE_MAPS` modulů, bod v ulici pro každou v `tools/check_sources_lib.mjs`
`POINTS`). Co selže, zkusí se po pauze znovu; jen pomalá služba (dvakrát vypršela) je varování, když povinné dotazy státu prošly.

## Verze modulů

Při stavbě webu (`tools/build_site.mjs`, naposled, až je `config.js` a CSP hotové) běží `versionSite` z `tools/version_modules.mjs` (jde spustit i samostatně: `node tools/version_modules.mjs <složka>`):
každý modul `*.js` a `*.mjs` (mimo `errors.js` a Leaflet) přejmenuje na `<jméno>.<10 znaků SHA-256 obsahu>.js` a do `index.html` vloží
import mapu `./x.js` → `./x.<hash>.js`; vstupní `<script type="module" src>` dostane hashované jméno sám (`src` import mapou neprochází).
Statické `import` i `import()` tedy jdou přes mapu. Dotaz `?v=` by nestačil: GitHub Pages ho ignoruje a otevřené staré stránce by
dynamickým importem (`late.js` → `america.js`, `sources.js`/`ortho.js` → `dmvs.js`, `ai-kerbs.js` → `ort`) dal nový soubor (recenze
29. 11. 2026). Takhle stará stránka po novém nasazení dostane buď přesně soubor, který znala (stejný obsah = stejné jméno), nebo 404,
nikdy směs. Zdroje se nemění, lokální server také ne. Import mapa je inline skript, její hash je v `script-src` CSP (ne `unsafe-inline`).

Id sestavení (hash import mapy) je ve stránce (`<meta name="profily-build">`) a ve `version.json` vedle ní. Když se modul nenačte
(událost `error` skriptu modulu, nezachycené odmítnutí `import()` nebo chyba, kterou moduly zachytí a předají přes `stale.js`
`reportStale`/`staleImport` funkci `profilyModuleFailed` z `errors.js`), `errors.js` se zeptá na `version.json` mimo mezipaměť:
jiné id = „Aplikace se aktualizovala, načtěte stránku znovu“, stejné id, žádná odpověď nebo stránka bez id (lokální server) =
„Část aplikace se nepodařilo načíst“ (výpadek sítě není aktualizace). Hlídá `tests/module-versions.test.js` (sestaví web do dočasné
složky), `tests/build-site.test.js` a `tests/errors.test.js`. Co verzi nemá: soubory čtené `fetch` (JSON, ilustrace, dlaždice) a `ort/*.wasm`.

Výstupní složku `build_site.mjs` smaže jen tehdy, když je prázdná nebo obsahuje značku předchozí stavby `.profily-build`; jinak skončí
chybou (překlep v cestě nesmaže cizí složku).

## Kde to běží a co obnovuje push (dříve CLAUDE.md)

-  Dlaždice OSM ČR a Slovenska (Geofabrik) jsou zabalené do jednoho souboru na stát (`tools/pack_osm_tiles.mjs`,
  `app/public/osmpack.js`, čtení přes HTTP Range) na Cloudflare R2: kbelík `profily-ulic-osm` v Bářině účtu, doména
  `https://data.streetspace.eu/osm/` (DNS v Cloudflaru, Cache Rule), jen tam (záloha ČR a SK na Pages zrušena
  3. 12. 2026, viz `docs/osm.md`). Nahrává workflow přes S3 API (tajné `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, proměnná `R2_ACCOUNT_ID`).
  ČR 281 MB, SK 107 MB (Bára 15. 11. 2026, zpráva `evaluation/osm-r2/REPORT.md`). Lokálně server čte dlaždice
  `app/data/osm-tiles` jako dřív, `?osm=balik` balík z `app/data/osm-pack`, `?osm=r2` z R2.
- Naposledy nasazeno 10. 11. 2026: celá ČR (dlaždice OSM ČR, WFS krajů), nová města, značky, vrstvy, hledání,
  záznam řezů (zapisuje se, ověřeno). Nasazení Pages potřebuje delší timeout (245 000 souborů, `timeout` v pages.yml).

**Spadlé balíky OSM (7. 12. 2026):** z 12 spadlých úloh od 1. 12. jich 9 skončilo na stahování z Geofabriku (odmítnuté
spojení, u téhož stroje při všech pokusech; ostatní úlohy běhu stahovaly) a 3 na instalaci GDAL přes limit 8 minut.
Stahování teď zkusí jen třikrát po minutě a úloha `retry` spadlé balíky postaví znovu v novém běhu na čerstvých strojích,
nejvýš pětkrát, vždy po 10 minutách (Bára 31. 12. 2026; dřív dvakrát, nestačilo pro es_clm a it_c 26. a 27. 12.); instalace GDAL se při pomalém zrcadle zopakuje. Balík, který nevyjde ani tak, si nechá předchozí soubor.
Běh skončí chybou (a GitHub pošle e-mail), až když balík nevyjde ani při posledním pokusu. Žádost o obnovu seznamu balíků, kterou
GitHub občas odmítne (HTTP 500), se zopakuje a balík kvůli ní neselže.

## Před nasazením: workflow OSM tiles ručně pro nové státy

Jeden seznam místo poznámek u každého státu (dřív rozeseté v `CLAUDE.md`). Push na `main` balíky OSM nepřestavuje; po nasazení nových států spustit workflow OSM tiles ručně se `states: …` a ověřit `data.streetspace.eu/osm/index.json`.

- CH + LI: **Před nasazením spustit workflow OSM tiles ručně se `states: ch,li`** a ověřit `data.streetspace.eu/osm/index.json` (push je nepostaví, recenze Fable).
- NL: **Před nasazením spustit workflow OSM tiles ručně se `states: nl`.**
- BE + LU: **Před nasazením spustit workflow OSM tiles ručně se `states: be,lu`.**
- PL: **Před nasazením workflow OSM tiles se `states: pl`.**
- FR: **Před nasazením workflow OSM tiles se `states: fr`.**
- ES: **Před nasazením workflow OSM tiles se `states: es`.**
- PT: **Před nasazením workflow OSM tiles se `states: pt`.**
- MC: **workflow OSM tiles se `states: mc`**
- CY: **workflow OSM tiles se `states: cy`**
- MT: **workflow OSM tiles se `states: mt`**
- IT: **workflow OSM tiles se `states: it`** (Vatikán je v `it_c`)
- SM: **workflow OSM tiles se `states: sm`** (výřez openstreetmap.fr, předpona `osmfr/` v `osm-tiles.yml`, jen R2, asi 1 MB)
- EE: **workflow OSM tiles se `states: ee`**
- SI: **workflow OSM tiles se `states: si`**
- FI: **workflow OSM tiles se `states: fi`**
- DK: **workflow OSM tiles se `states: dk`**
- CA: Před nasazením workflow OSM tiles se `states: ca`
- AU: **workflow OSM tiles se `states: au`** (balík `au_mel`, výřez Melbourne z Geofabriku `australia-oceania/australia/victoria`, jen R2, asi 7 MB)
- NZ: **workflow OSM tiles se `states: nz`** (celý výřez Geofabriku `australia-oceania/new-zealand/new-zealand-latest.osm.pbf`, jen R2, odhad asi 140 MB; lokálně jen výřez Wellingtonu, Aucklandu a Christchurch). Navíc proměnná repozitáře `NZ_LINZ_KEY` (klíč LINZ Basemaps), bez ní odhad jen z OSM.
- US (Washington): **workflow OSM tiles se `states: us`**
- US (Washington): Před nasazením: R2 balík `us_dc`, nový Worker logu (Bára).
- US (New York): Před nasazením: workflow OSM tiles se `states: us` (postaví `us_dc` i `us_nyc`), licence NYCmaps a ortofota NYS (Bára).
- US (San Francisco): **workflow OSM tiles se `states: us`**
- US (Boston): Před nasazením workflow OSM tiles se `states: us` (nebo `us_bos`).
- US + CA: Severoamerické balíky po nasazení spustit ručně (`states: us,ca`).

- Balíky OSM pod 10 GB (27. 11. 2026): zmenšené při balení (`tools/osm_slim.mjs`), každý den sedmina států (`tools/countries.mjs` DAYS, `osm-index.yml`); push na main balíky nepřestavuje, změna skriptů dojde denními dávkami do týdne. viz seznam v `docs/deployment.md`
