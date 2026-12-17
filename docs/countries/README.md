# States, towns and sources

Overview of the files by state: one file per state (`<ISO>.md`), with status and decisions at the top and a description of sources and rules below. What states have in common is further down.

## States

- [Czechia (CZ): Prague, Brno, Jihlava, Most, Opava, Plzeň and other towns](CZ.md): deployed (Prague and Brno 9. 11. 2026, all of Czechia 10. 11. 2026, `https://streetspace.eu/profiles/`)
- [Slovakia (SK)](SK.md): branch `slovensko`, 15.–16. 11. 2026
- [Austria (AT)](AT.md): branch `austria`, 16. 11. 2026, not deployed
- [Germany (DE)](DE.md): 17. 11. 2026, not deployed
- [Switzerland and Liechtenstein (CH, LI)](CH.md): branch `switzerland`, 17. 11. 2026, not deployed
- [Netherlands (NL)](NL.md): branch `netherlands`, 20. 11. 2026, not deployed
- [Belgium and Luxembourg (BE, LU)](BE.md): branch `belgium`, 20. 11. 2026, not deployed
- [Poland (PL)](PL.md): branch `poland`, 21. 11. 2026, not deployed
- [France (FR)](FR.md): branch `france`, 22. 11. 2026, not deployed
- [Spain (ES)](ES.md): branch `spain`, 23. 11. 2026, not deployed
- [Portugal (PT)](PT.md): branch `portugal`, 23. 11. 2026, not deployed
- [Monaco (MC)](MC.md): branch `monaco`, 23. 11. 2026, not deployed
- [Cyprus (CY)](CY.md): branch `cyprus`, 23. 11. 2026, not deployed
- [Malta (MT)](MT.md): branch `malta`, 23. 11. 2026, not deployed
- [Italy (IT)](IT.md): branch `italy`, 23. 11. 2026, not deployed
- [Estonia (EE)](EE.md): branch `estonia`, 23. 11. 2026, not deployed
- [Slovenia (SI)](SI.md): branch `estonia`, 23. 11. 2026, not deployed
- [Finland (FI)](FI.md): branch `estonia`, 23. 11. 2026, not deployed
- [Denmark (DK)](DK.md): branch `estonia`, 23. 11. 2026, not deployed
- [Lithuania (LT)](LT.md): branch `estonia`, 24. 11. 2026, not deployed
- [USA (US): Washington, New York, San Francisco, Boston](US.md): branches `usa`, `na-newyork`, `na-sanfrancisco`, `na-boston`, 24.–26. 11. 2026, not deployed
- [Canada (CA): Toronto](CA.md): branch `canada`, 25. 11. 2026, not deployed
- [New Zealand (NZ)](NZ.md): branch `new-zealand`, 1. 12. 2026, not deployed
- [Australia (AU): Melbourne](AU.md): branch `australia`, 17. 12. 2026, not deployed

### One page for all of Czechia (10. 11. 2026)

- There is no town switch: the town is recognised from the place of the cut (`city.js` `cityAt`, municipality boundaries from
  RÚIAN (Czech register of territorial identification, addresses and real estate) in `app/public/towns.json`,
  `node tools/build_boundaries.mjs towns cz`). Outside our towns, "cesko" applies (the ČÚZK (Czech land survey office)
  technical map, RÚIAN, OSM, Prague street furniture and Streetmix vehicles). Data sources, illustrations and texts change
  with the town of the cut.
- Base maps: Map, Orthophoto, Technical map, OpenStreetMap; each has town layers limited to their territory.
- The old addresses `/brno/`, `/jihlava/`… redirect to `/?mesto=…`, keeping the cut in the link. Town data are in `data/brno/`, `data/plzen/`.

### States, towns and sources (rebuild, branch architecture-countries, 16. 11. 2026, not deployed)

- Plan: `docs/architecture-countries.md` (approved with changes). The structure is the same everywhere: state → town → sources.
- A state = a module `app/public/countries/<ISO>.js` (CZ, SK, AT; `default.js` for "abroad" and the default values), loaded
  statically: standards, the parking law, signs, orthophoto, illustrations of the state's towns, house look, search.
  Next to `city` there is `country` (the state module); `city.country` stays an ISO code. For deployment, a line in
  `tools/countries.mjs` (pages.yml takes its loops from it); the CSP is guarded by `tests/csp.test.js`.
- A town inherits from its state what it does not have of its own (lane orthophoto, overridden by `laneOrtho`); only a
  town's own data describe the town's properties (`roadOnPath`, `slowServer`, `ruianYear` for Prague and Brno). Sources
  have their own territory (`places.js inArea`, `AREAS`), `towns/index.js placeAt`. A source credit is a key in `credits.js`
  (fixed: a saved cut in Košice, Graz or Innsbruck is not lost, the Slovak and Austrian credits stay).
- Output verified unchanged with the safety net `evaluation/replay/` (369 recorded cuts from SK, AT, Prague, Brno and abroad;
  replay before and after, tables in 4 languages). Czech cuts outside Prague and Brno are to be recorded after the DMVS
  outage (digital technical map of Prague's utilities; from 19. 11.).
- Step 4b (16. 11. 2026): towns everywhere. Slovak (Bratislava, Košice, Žilina, B. Bystrica, Prešov, Nitra, Trnava,
  Trenčín, Martin, Poprad, Piešťany, Hlohovec, Zvolen) and Austrian (Vienna, Graz, Linz, Salzburg, Innsbruck) towns are
  towns like Brno, by municipality boundaries (`towns-sk.json` from ZBGIS (Slovak spatial data portal), `towns-at.json` from
  the LAU municipalities of Eurostat GISCO 2024 = Statistik Austria, `tools/build_boundaries.mjs`; the Statistik Austria
  file is no longer on open data). Texts, sources and standards come from the rest of the state, illustrations are their
  own (without a state-specific set). The log has `country` (ISO) next to `city`; D1 needs
  `ALTER TABLE events ADD COLUMN country TEXT` and a new Worker (to be deployed by the maintainer, `logging/README.md`).
  Also fixed: the Worker discarded the position of cuts east of 20° E (Košice) and west of 11° (Bregenz).

### Common to states (23. 11. 2026)

- The north of Cyprus and Italy outside the open orthophotos (also San Marino and the Vatican) get no profile, and the
  application says so (`city.js closedAt`, `states.json` `closed_*`).
- Coast: Spain, Portugal, Monaco and France apply up to 400 m beyond the GISCO boundary (quays, harbours); Gibraltar and
  Andorra stay "abroad".
- Left-hand traffic is built directly into the rules (`derive.js`); the profile is not mirrored.
- The logging Worker stores every valid position (25. 11. 2026); deployed from main on 27. 11. 2026 (with the contact form
  and the cron "17 * * * *").

### One page for all of Czechia

There is no town switch. The town is taken from the place of the cut (`city.js`: `cityAt` by municipality boundaries from
RÚIAN in `towns.json`, `node tools/build_boundaries.mjs towns cz`; `setCity`). Modules read `city` only at the time of use,
so data sources, illustrations (loaded at the first cut in the town), texts and the source credits in the export match the
place of the cut. Outside towns with their own sources, "cesko" applies (`towns/czechia.js`: the nationwide ČÚZK technical
map, houses from RÚIAN, OSM tiles, Prague street furniture and Streetmix vehicles). The former pages `/<town>/` redirect to
`/?mesto=<town>`, keeping the cut in the link (`tools/city_site.mjs`, called by `tools/build_site.mjs`; the local server
does the same).

### States, towns and sources (rebuild 16. 11. 2026)

The structure is the same everywhere: state → town → sources (`docs/architecture-countries.md`).
- A **state** is a module `countries/<ISO>.js` (`CZ.js`, `SK.js`, `AT.js`; `default.js` for a place outside known states and
  the default values of all properties): standards (`limits`, `contraflow`, `tramBelt`), the parking law (`freeLane`,
  `halfKerbNote`, `parkGuess`), signs (`signs`), orthophoto (`bedOrtho`, `laneOrtho`), illustrations of the state's towns
  (`art`, `artAt`), house look (`socialistLooks`), search services (`search`), zones (`livingStreet`, `sharedZone`,
  `cycleNames`: in general a cycle street, in Czechia a zone for cyclists, 30. 11. 2026), panorama, messages. `setCity` sets
  `country` (the state module) next to `city`; `city.country` stays an ISO code. Outside `countries/` there is no condition
  on a state.
- **Czech only in Czechia** (26. 11. 2026, "ČÚZK only Czechia"): `default.js` (abroad) has no Czech sources or properties:
  orthophoto `laneOrtho: "none"`, no Mapy.com panoramas, no signs (as in the USA and Canada), the parking note without a
  Czech paragraph; `CZ.js` has all of it. An unknown orthophoto source reads nothing (it used to fall back to ČÚZK). The ČÚZK
  layers (orthophoto, DMVS), ZBGIS and basemap.at in the map (`app.js keptInside`) do not ask for tiles beyond the state
  border (the rings of `states.json`, not just a rectangle), and the credit shows only when the view touches the state;
  town layers have the town's rings. Search asks RÚIAN first only over Czechia, elsewhere only when local services found
  nothing. Guarded by `tests/cz-only.test.js`.
- A **town** is a record in `city.js` (and a module `towns/<town>.js` if it has its own sources); what it does not have
  (orthophoto, signs, standards) it inherits from the state. The rest of a state is the town `cesko`, `slovensko`, `austria`,
  outside states `cizina` ("abroad", `towns/abroad.js`). Slovak and Austrian towns and Washington (`city.js STATE_TOWNS`:
  Bratislava, Košice … Vienna, Graz …) are towns by boundaries (`towns-sk.json`, `towns-at.json`, `towns-us.json`,
  `tools/build_boundaries.mjs towns`); texts, sources and standards come from the rest of the state, illustrations are their
  own if the state has them drawn (`countries/<ISO>.js art`), otherwise the state's.
- A **source** with its own territory (road passport, town map lines, Vienna's surface map, Salzburg's signs) has an `area`
  (a box, optionally a municipality boundary, `places.js inArea`) and its module lists it in `AREAS`.
  `towns/index.js placeAt(lat, lon)` returns the state, town, illustration set and the sources with a territory at the
  point. A source credit is a key in `state.cut.sources` and a row in `credits.js` (`creditLines` and `validate.js` follow it).

**A new state:** a module `countries/<ISO>.js` (and a line in `countries/index.js`), a signs folder, a line in
`tools/countries.mjs` (OSM, Geofabrik, Pages), the rest of the state as a town in `city.js` (`abroad`) and texts `city.<id>.*`
in `locales/<language>.json`, sources in `towns/<state>.js`, boundaries in `states.json`, hosts in the CSP (guarded by
`tests/csp.test.js`). In detail: skill `.claude/skills/add-state`. **A new town or source:** see Towns as modules below.

A change that is not meant to alter results is verified by the safety net `evaluation/replay/` (source responses recorded once
for 369 cuts in Slovakia, Austria, Prague, Brno and abroad, replayed before and after the change; tables of town, credits,
signs and state standards in four languages).

Common to states (23. 11. 2026): the north of Cyprus and Italy outside the open orthophotos (also San Marino and the Vatican)
get no profile, and the application says so (`city.js closedAt`, `states.json` `closed_*`). On the coast of Spain, Portugal,
Monaco and France the state applies up to 400 m beyond the GISCO boundary (quays, harbours; `COAST_TOLERANCE`); Gibraltar and
Andorra stay "abroad". Left-hand traffic is built directly into the rules (`derive.js`); the profile is not mirrored. The
position bounds in the logging Worker cover all states (a new Worker must be deployed by the maintainer).

### Towns as modules

Every town is one module `app/public/towns/<town>.js` (pattern `towns/jihlava.js`): data sources for a click (`osm`,
`surfaces`, `lines`, `parking`, `podlaznost`) in the same shape as IPR (Prague Institute of Planning and Development)
responses, base maps (`maps`) and orthophoto for checking cuts (`ortho`). Common functions are in `app/public/gis.js`; all
towns read OSM tiles the same way. Application texts and source credits are in `city.js`, servers for the CSP and the old
addresses in `tools/cities.mjs`. A town belongs to a state and inherits from it what it does not have of its own
(`countries/<ISO>.js`; its own lane orthophoto is overridden by `laneOrtho`); only a town's data describe its properties
(`roadOnPath`, `slowServer`, `ruianYear` for Prague and Brno). A new town: a record in `city.js` and `tools/cities.mjs`, a
module in `towns/` (and in `towns/index.js`), the credit of its sources under a key in `credits.js`, the municipality code in
`tools/build_boundaries.mjs` (then `node tools/build_boundaries.mjs towns cz`), illustrations in `app/public/<town>/`, a check
with `CITY=<town> node evaluation/sample.mjs|run_brno.mjs|render_brno.mjs` and an A/B test (below).

Town illustrations (`app/public/<town>/`, based on photos from Wikimedia Commons): trams, trolleybuses and buses of local
operators, overhead-line poles and stop posts; the street furniture is Prague's except in Brno. Own vehicles: Prague (T3,
SOR NB 12), Brno (Tatra T3 in DPMB livery, 45T and 13T, DPMB bus), Jihlava (32Tr, Citelis), Most (EVO2, SOR NB 12), Opava
(32Tr, Urbanway), Pardubice (32Tr, Urbanway), Plzeň (40T, 26Tr, SOR NS 12), Ostrava (Tango NF2, 26Tr, Urbino IV CNG) and Ústí.
Olomouc, Liberec, Hradec Králové, České Budějovice and Zlín take their data like the rest of Czechia and have only their own
vehicles (`city.js` `artTown`). Elsewhere Streetmix vehicles are drawn.
