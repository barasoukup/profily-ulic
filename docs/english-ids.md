# Anglická id v datech řezů, odkazech, adrese, úložišti a logu (Bára 28. 11. 2026)

Zadání: `docs/backlog.md`, oddíl „Angličtina v datech řezů a parametrech“. Do 28. 11. 2026 se do uloženého souboru,
odkazu, adresy, úložiště prohlížeče, logu a API lokálního serveru zapisovala česká id. Od větve `english-ids` se
zapisují **jen anglická**; stará se dál **čtou** přes jedinou převodní tabulku `app/public/legacy-ids.js` (`LEGACY`,
`newId`, `profileNow`, `cutNow`, `savedNow`, `paramsNow`), jako `locales/legacy-cs-keys.json` u textů. V kódu jsou jen
nová id; staré se objeví jen v `legacy-ids.js` a v místech, kde jde o cizí data (seznam výjimek v hlídacím testu).

Hlídá `tests/legacy-ids.test.js`: každé staré id (snímek `tests/fixtures/legacy/old-ids.json` z d06bb84f) má nový
název, který dnešní kód zná; tři soubory uložené starým kódem, starý odkaz s návrhem, starý obsah prohlížeče a staré
vypínače dají totéž co nové; žádný kód nezapisuje staré id.

## Kde se staré čte (jedna cesta pro každý vstup)

| vstup | kde se převádí |
|---|---|
| uložený soubor JSON (verze 1) | `app/files.js restore` → `savedNow`, pak `validate.js cleanProfile/cleanCut` (`profileNow`, `cutNow`) |
| poslední řez v prohlížeči (`localStorage`), řez karty při změně jazyka (`sessionStorage`) | `app/storage.js savedCut` (pole, profil, vypínače `opts`), `storedItem` (staré klíče se přestěhují) |
| odkaz `#rez=…&navrh=…&stav=…` | `share.js parseCutHash`, `designParams`, `isCutHash`; profily z odkazu `validate.js cleanProfile` |
| parametry adresy `?mesto=`, `?off=srafy`… (i `globalThis.PROFILY_*` skriptů) | `flags.js` (`paramsNow` nad celou adresou) |
| API lokálního serveru `/api/parkovani`… | `app/server.mjs` (staré cesty odpoví jako nové); nahrávky přehrávky `evaluation/replay/recording.js stamp` |
| událost logu ze staré stránky, staré řádky D1 | `logging/events.js eventNow` (Worker, `edits.mjs`, `reports.mjs`) |
| výstupy přehrávky a měření z dřívějška | `evaluation/replay/legacy-out.mjs` (čte `compare.mjs`), `evaluation/lib/score.js` (`newId("type")`) |

## Tabulky (staré → nové; kde se zapisuje)

**Druhy dílů** (`segment.type`; `types.js TYPES`, zapisuje odvození profilu `derive/`, editor, paleta):
chodnik → sidewalk, chodnik_kola → sidewalk_bikes, stezka_sdilena → shared_path, predzahradka → front_garden,
zelen → green, stromorad → tree_row, nastupiste → platform, cyklostezka → cycle_track, cyklopruh → cycle_lane,
ochranny_pruh → advisory_cycle_lane, parkovani → parking, pruh → lane, pruh_piktokoridor → sharrow_lane,
obsluzna → access_road, krajnice → shoulder, bus_cyklo → bus_bike, tramvaj_v_pruhu → tram_mixed, tramvaj_pruh → tram_lane,
tramvaj → tramway, delici → median, plocha → paved_area, zahradka → outdoor_seating, pruleh → swale,
ryha → infiltration_trench, nadrz → retention_basin, voda → water, zed → wall, nezname → unknown
(beze změny: bus, railway, shared_space).

**Zdroj dílu** (`segment.source`; `types.js SOURCES`): pasport → passport, odhad → estimate, ortofoto → orthophoto,
tsk → parking_data (beze změny dtm, osm, data, user).

**Prvky v dílu** (`segment.items[].kind`; `types.js ITEMS`, `derive/items.js`, editor): strom → tree, lampa → lamp,
lavicka → bench, stojan_kola → bike_rack, sdilena_kola → bike_share, pristresek → shelter, rozcestnik → signpost,
sloupek → bollard, sloup_trakce → overhead_pole, oznacnik → stop_post, kvetinac → planter, svodidlo → crash_barrier,
zabradli → railing, plot → fence, pristresek_zeleny → shelter_green, oporna_zed → retaining_wall, zivy_plot → hedge,
svah → slope, zahradka → outdoor_seating (taxi beze změny).

**Další nastavení dílu** (`validate.js`, `share.js SEG_KEYS`):
- těleso tramvaje `bed` (`TRAM_BEDS`): panely → panels, strk → gravel, trava → grass, asfalt → asphalt;
- objekt pod povrchem `under` (`HDV_UNDER`): ryha → trench, nadrz → tank, sachta → soakaway;
- povrch `permeable` (`SURFACES`): nezpevneny → unpaved;
- způsob stání `orient` a tabulky značky parkoviště: podelne → parallel, kolme → perpendicular, sikme → angled;
- vyhrazené stání `use` (`PARKING_USE`): ztp → disabled, zasobovani → loading, specialni → reserved;
- třída ulice `roadClass` (`derive/tags.js classGroup`, `norms.js GROUP`): dalnice → motorway, mk1–mk4 → local1–local4,
  sil1–sil3 → road1–road3.

**Značky a tabulky** (`segment.signs[]`; `signs.js SIGNS`, `PLATES`, `SIGN_CHOICES`, soubory značek států):
zona30 → zone30, cyklozona → cycle_zone, sdilena → shared_zone, ztp → disabled; tabulky kola → cyclists,
kolo → cycles_allowed, protismer → contraflow, obsluha → access_only, podelne/kolme/sikme jako stání
(klíče SIGN_CHOICES `oneway+contraflow` …). Ostatní klíče (b1, ip11a…) jsou čísla vyhlášky a zůstávají.

**Okraje profilu** (`edges.left/right`; `validate.js EDGE_KINDS`, `derive/profile-reach.js`): budova → building,
stavba → structure, zahrada → garden, zelen → green, voda → water, parkoviste → car_park, plot → fence, volno → open.

**Vzhledy domů** (`edges.leftStyle/rightStyle`; `draw/buildings/style.js BUILDING_STYLES`, `house-looks*.js`,
`countries/*.js houseLook`): sikma → pitched, sorela → socialist_realist, typovy → brick_block, povalecny → postwar,
funkce → functionalist, plocha → panel, moderni → modern, kancelar → office_block, nizky → town_house, vila → villa_house,
kostka → cube_house, novyrd → new_house, statek → village_house, mestan → burgher_house, skola → school_house,
kostel → church_house, garaz → garage_house, hala → hall, stredomori → mediterranean, kypr → cypriot, cihlovy → brick,
stit → gable, dansky → danish, drevak → wooden, hanza → hanseatic; nejstarší jména centrum, centrum-obchod → pitched,
sidliste, sidliste-lodzie → panel, rd → villa_house (dřív `OLD_STYLES`). Zbytek (haussmann, azulejo, galeria, malta,
stenstad, puukaupunki, tallinnamaja, americké) zůstává. Jména se záměrně neshodují s OSM `building=*` (villa, school…).

**Města a zbytky států** (`cut.city`, `city.id`, log, `?city=`; `city.js CITIES`, `states.json`, `towns.json`,
`towns/index.js`, `data.js`, `credit-text.js`, klíč `place.<id>` v `locales/*.json`): cesko → czechia,
slovensko → slovakia, cizina → abroad, praha → prague. Ostatní id jsou jména míst (brno, plzen, kosice, wien…) a zůstávají.
Složky ilustrací šly s nimi: `app/public/praha/` → `prague/`, `cesko/` → `czechia/`, `slovensko/` → `slovakia/`
(cesty `../czechia/…` v sadách, `emptyImg`, `DIAMOND`); jiný kód cesty k nim nesestavuje, testy existence souborů prošly.
Datové složky webu (`data/praha/opendata`, `site-praha`) jsou výstup nasazení, nepřejmenované.

**Režimy stránky** (`state.mode`, `data-mode` v `index.html`, CSS, log): stav → existing, navrh → proposal,
porovnat → compare.

**Uložený soubor a poslední řez v prohlížeči** (`app/files.js` zapisuje, `restore` čte; `app/storage.js`):
stav → existing, navrh → proposal, navrhEdited → proposalEdited, zdroje → credits; `version` 1 → 2.
Totéž `state.*` v kódu (`state.existing`, `state.existingEdited` …) a pole výstupu přehrávky (`out.existing`).

**Odkaz** (`share.js cutHash` zapisuje, `parseCutHash`/`designParams` čtou): `#rez=` → `#cut=`, `&navrh=` → `&proposal=`,
`&stav=` → `&existing=`.

**Parametry adresy** (`flags.js FLAGS`; přehled `docs/switches.md`):
- volby: mesto → city, stit → gable (hodnota cely → full), site → networks, mapa → surfacemap, orto → ortho,
  osm=balik → osm=pack;
- zdroje: pasport → passport, symboly → symbols, hrany → edges, bolognadomy → bolognahouses, parisstani → parisparking;
- opravy s vlastním vypínačem: aiplochy → aiareas, dosah → reach, odhadstani → lawparking, orez → trim;
- `?off=`: buskrajnice → busshoulder, kolodvakrat → bikedouble, mostdeska → bridgedeck, mostvoda → bridgewater,
  obsluzne → serviceroads, osafix → axisfix, osaroad → axismedian, osmdomy → osmhouses, pesizona → pedzone,
  pocetpruhu → lanecount, podkrovi → attic, protejsi → opposite, ruiandomy → ruianhouses, srafy → hatching,
  staramapa → oldmap, ulicky → alleys, ulickysve → alleyshapes, vsedomy → allhouses, zabradli → railing.
Staré stránky měst (`/brno/` …) posílají na `?city=` (`tools/city_site.mjs`, `app/server.mjs`).

**API lokálního serveru** (`app/server.mjs`, `sources.js`): /api/parkovani → /api/parking, /api/podlaznost → /api/floors,
/api/linie → /api/lines, /api/body → /api/points (/api/osm, /api/mtvu beze změny). Jména diskové mezipaměti serveru
(`parkovani2`, `podlaznost3`…) zůstávají, ať se nemusí stahovat znovu.

**Úložiště prohlížeče** (`app/storage.js storedItem` přestěhuje starý klíč při prvním čtení):
`streetdesign-pilot-bez-orto` → `streetdesign-pilot-no-ortho`, `profily-rezim` → `profily-mode`,
`profily-site` → `profily-networks`, `profily-napoveda` → `profily-help`, `profily-znacky` → `profily-signs`
(hodnoty ano/ne → yes/no). Beze změny: `streetdesign-pilot`, `profily-tab`, `profily-lang`, `streetdesign-split`,
`streetdesign-basemap-cr`, `streetdesign-datalayers`.

**Log** (`app/public/log.js`, `app/logging.js`, `app/cut.js`, `app/dialogs.js` zapisují; `logging/worker.js` +
`events.js` čtou): druhy rez → cut, ulozeni → save, sdileni → share, navrh → proposal, porovnat → compare,
oprava → correction, hledani → search, upravy → edits, hlaseni → report, bez_ulice → no_street (export zůstává);
podrobnosti klik → click, posun → move, odkaz → link, oprava → correction, navrh → proposal, bez_ulice → no_street,
bez_dat → no_data, adresa → address, ulice → street, misto → place; úpravy `{pred, po}` → `{before, after}`; hlášení
`{co, vypocet, stav, opraveno}` → `{topics, computed, existing, corrected}`, kategorie šířky → widths, pruhy → lanes,
chodník → sidewalk, parkování → parking, tramvaj → tram, cyklisté → cyclists, zeleň a stromy → greenery, domy → buildings,
značky → signs, jiné → other. Sloupce D1 beze změny; nasazení `logging/README.md` (nejdřív Worker, pak web).

**Export JSON** je uložený soubor výše. Export do Streetmixu (`streetmix.js`) se nemění (převádí na typy Streetmixu).

## Co zůstalo česky a proč
- Jména míst jako id měst (brno, plzen, budejovice…): vlastní jména, ne česká slova (jako wien, kosice).
- Názvy funkcí a proměnných v kódu (`sources.parkovani`, `podlaznost`, `linie`, `zaklad` v normách…): nejsou data, nic je
  neukládá; hlídací test je nepočítá.
- Cizí data: názvy typů JVF DTM (`dmvs.js`), vrstvy WFS krajů (`zed`), druhy pasportů T-MAPY (`cyklostezka`), pole služeb
  Jihlavy (`stav`, `pristresek`, `lavicka`), pole RÚIAN (`ulice`), jméno obce v hledání (`praha`), české slovo kreditů
  (`ortofoto`). Výjimky jsou vyjmenované v `tests/legacy-ids.test.js` (ALLOWED).
- Vnitřní značky jednoho výpočtu, které se nikam neukládají (`why: "mapa"` u obrub, třídy modelu `vozovka`, `chodník`…).
- Kódy posuzovatelů měření (`stani`, `pruh`, `chodnik` v `evaluation/lib/score.js`, BRIEF.md): jsou v uložených
  odpovědích posuzovatelů; aplikace na ně převádí své (nové) typy.
- Jednorázové skripty v `evaluation/` mimo `lib/`, `replay/` a `ortho-osm/`: porovnávají typy ve starých uložených
  výstupech; při dalším použití je převést (nebo číst výstupy přes `evaluation/replay/legacy-out.mjs`).
- Třídy a id v HTML a CSS (`#stav-cta`, `.src-odhad`): rozhraní, ne data.
