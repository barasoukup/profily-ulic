# Nový Zéland (NZ)

Stav nasazení: nasazeno 2. 12. 2026 (větev `new-zealand`, 1.–2. 12. 2026; dlaždice OSM `nz` na R2 od 2. 12.). Přehled všech států: [docs/countries/README.md](README.md). Pravidla od Báry platí všude, jsou v `CLAUDE.md`.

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
- **Dopravní značky** (Bára 2. 12. 2026: z Wikimedia Commons; `app/public/signs-NZ/`, README tam, autoři a licence každého souboru
  v `evaluation/new-zealand/signs-licence.json`): 26 souborů podle kódů NZTA Traffic Control Devices Manual: rychlost R1-1 (10 až 110),
  R3-4 (zákaz vjezdu a protisměr, s R3-5.2 „kromě cyklistů“), R5-1, R5-2, R5-5, R6-10 (zákaz zastavení), R4-7 a R4-7.1 (pruh BUS), R4-9.1,
  R4-11, R4-11.1/.2, A41-1 (Motorway), A40-7 (Shared zone), R6-55 (ZTP). Bez značky: zákaz parkování (R6-70 je jen symbol součástí
  jiných značek), obecné parkoviště (R6-30 je vždy s časovým limitem, aplikace čas nezná, neznačené stání se neznačí), čelní
  jednosměrka (R3-12 stojí podél ulice, jako v Rakousku), zóna 30, obytná zóna, zákaz motorových vozidel, „kromě obsluhy“.
  - **Licence potvrzená (Bára 2. 12. 2026: „to je prostě úřední dílo a kopírovat se můžou“):** všechny soubory jsou na Commons pod šablonou `NZTA-Sign-Spec` (překreslení uživatele Fry1989 podle
    specifikací NZTA; NZTA: reprodukce nevyžaduje svolení, užití komerční i nekomerční bez souhlasu). Není to PD ani CC a nejsou to
    soubory z webu NZTA, ale překreslení; zadání přijímalo jen PD, CC0, CC BY a CC BY-SA, a těch pro tyto značky není (PD jsou jen
    neoficiální nebo jiné značky). Atribuce se nevyžaduje; patička zatím značky NZ nejmenuje (text: „traffic signs Wikimedia Commons (NZTA
    sign specifications)“, přidat při dalším překladu patičky).
- **Vlastní ilustrace** (Bára 2. 12. 2026): autobusy Aucklandu, Wellingtonu a Christchurch a novozélandská lavička a lampa
  (`docs/illustrations.md`); tramvaj neutrální `generic/`, jinak český mobiliář a rakouské označníky; domy západní vzhled bez
  paneláků (severoamerické domy by potřebovaly kresbu `america.js`).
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

## Test uživatele 2. 12. 2026 (opravy)

- `nzkerbpark`: odhad stání z modelu nedává auta na obrubu (Road User Rule 6.14); `country.parkOnKerb` (výchozí true).
- `trackgap` (sdílené): pruh pod 0,6 m mezi obrubou a cyklostezkou z OSM se nekreslí.
- `nzlowfloors`: dům bez podlaží a výšky mimo CBD je nízký (1 podlaží při stopě nad 450 m², jinak 2); `country.houseFloors`.
- Test bez sítě: `tests/newzealand-fixes.test.js`.

## Opravy z uživatelského testu 2. 12. 2026 (sdílený kód, platí ve všech státech)

- `accessroad`: obslužná komunikace na široké ploše (parkoviště) má nejvýš 5,5 m (ulička parkoviště 6 m), po stranách jsou stání (uvnitř plochy `amenity=parking` nebo u uličky), jinak zpevněná plocha (Kumutoto Lane, parkoviště u Courtenay Place, Christchurch).
- `indoorway`: cesta s `indoor` a obslužná cesta v nadzemním podlaží bez mostu (střecha parkovací budovy, Dunedin) není ulice řezu; klik vezme nejbližší venkovní. Od 7. 12. 2026 i ulička parkoviště (`service=parking_aisle`) s `level` nad 0 bez `layer` (v berlínském balíku 31 cest, samé parkovací domy a střechy); jiná obslužná cesta jen s `level` zůstává (horní patro autobusového nádraží). Měření proti `off=indoorway`: 0 z 673 řezů, kontrolní sada 0.
- `platformarea`: nástupiště mapované jako plocha (`highway=platform`) do 10 m podél řezu je díl nástupiště, přilehlé škraloupy se přidají (Karangahape Road).
- `dualroad` (všechny státy): dvě jednosměrné cesty protisměrně v jedné ploše vozovky (Panónska cesta v Bratislavě): pruhy kolem os po 3,5 m, vně krajnice od 1 m, mezi nimi střední pás (od 1 m); odhadnuté svodidlo jen na rychlé silnici (motorway, trunk, od 70 km/h; `dualbarrier`, Bára 2. 12. 2026: ve městě bývá ostrůvek nebo zeleň; Panónska cesta a Zvolen, kde svodidlo na fotce je, ho tak nemají, ale vymyšlené svodidlo je horší chyba); tvar je v `derive/dual-roadway.js`.
- `parkrows` (všechny státy): plocha parkoviště kolem uličky se dělí na řady stání (5 m) a uličky (6 m): kolem uliček `parking_aisle` z OSM, za nejvzdálenější střídavě (`derive/parking-rows.js`; Christchurch, Lipsko).
- `slivers` (všechny státy): chodník, stromořadí, zeleň nebo plocha pod 0,7 m mezi dvěma díly se připojí k sousedovi (stejný druh, jinak chodník, jinak cyklostezka); měřené díly, díly s položkami a konce profilu zůstanou (`derive/slivers.js`; Karangahape Road).
- `busaxes`: `bus:lanes` jednosměrné cesty druhé vozovky ve společném pásu vozovky značí buspruh.
- Měřeno offline nad dlaždicemi z `data/osm/nz` (bez ortofota LINZ a čar města: odhad jen z OSM), `tools/measure_change.mjs` pro změněné řezy ve vzorcích.
