# Nový Zéland: zpráva (1. 12. 2026, větev `new-zealand`)

## A/B: čáry obrubníků Wellingtonu (`?wcckerb`)

Zdroj: Wellington City Council, ArcGIS `Transportation/Roads/MapServer` vrstva 1 Kerb (`kerb`, `ti` obruba ostrůvku, `eos`
okraj vozovky bez obruby; kresleno z leteckých snímků 1999–2017, 0,2–0,3 m), GeoJSON v EPSG:4326, CORS pro streetspace.eu.
Zapojení jako kodaňské okraje vozovek: kandidáti obrub odhadu (`towns/newzealand.js`, `edgesFrom: "wcc-kerb"`), jen uvnitř
Wellington City (`towns-nz.json`).

Postup (úroveň ověření 2, `docs/measuring.md`): vzorek `ab/sample.mjs` (50 náhodných bodů do 2 km od Lambton Quay, semínko
20261201, 4 kontrolní v Aucklandu), sběr v prohlížeči `ab/collect.js` (každý bod A `?wcckerb=0` a B `?wcckerb=1`, mezi nimi řez
daleko, aby B nepadl na místo A jako „znovu“), výsledky `ab/results/cuts.json`. **Bez klíče LINZ** (ortofoto aplikace nešlo):
odhad jen z OSM v obou variantách. Obrázky `ab/images.mjs` nad snímky Esri World Imagery (jen k posouzení, nejsou v repozitáři).

- Řezů s ulicí ve Wellingtonu: 28 (zbytek bodů v přístavu, parku nebo lese), čáry obrub použity ve 24, profil se změnil ve 20
  (we5 a we18 je tentýž řez, tedy 19 různých).
- Posudek okem (neslepý, posuzovala hlavní relace): **B lépe 10, A lépe 0, nerozhodně nebo obojí špatně 9**.
  - B lépe: Abel Smith St, Boulcott St, Ghuznee St, Kelburn Parade, Botanic Gardens, Glenmore St (2×), Cambridge Terrace,
    Walter St, Kent Terrace. Vozovka bez čar vycházela z OSM úzká (2 × 2,75–3,25 m), s čarami odpovídá snímku (Boulcott St
    8,5 m, Ghuznee St 8,3 m, Abel Smith St 8 m s krajnicí).
  - Nerozhodně: křižovatky (Taranaki St, Orangi Kaupapa Rd), drobné posuny do 0,3 m (Wesley Rd, Curtis St, Taranaki St),
    úzké kopcové ulice, kde B dá jeden pruh místo dvou (Mount Pleasant Rd, Orangi Kaupapa Rd).
- Kontrola: Auckland (Northwestern Motorway) beze změny; mimo Wellington se služba neptá (test `tests/newzealand.test.js`).
- **Výsledek bez ortofota: čáry obrubníků zůstávají zapnuté** (`?wcckerb=0` vypne). Zopakováno s ortofotem LINZ viz dál.

### Zopakováno s ortofotem LINZ (2. 12. 2026)

Stejný vzorek (`ab/sample.json`, 54 bodů), stejný sběr (`ab/collect.js`), tentokrát s klíčem LINZ v `config.local.js`: odhad čte
ortofoto LINZ (zdroj `nz`, `orthoCity`, poznámka „odhad z ortofota a OSM“) v 30 ze 38 řezů ve Wellingtonu, jen 8 řezů na cestách a
v parcích (Manuka Path, Southern Walkway, bezejmenné stezky) ortofoto nepoužilo. Výsledky `ab/results/cuts-linz.json` (13 bodů
leží v přístavu nebo lese a řez nevznikl, sběr u nich nechá poslední řez, který není jejich; vyřazeno podle polohy). Obrázky
`ab/images.mjs` nad ortofotem LINZ (z20, 60 × 60 m; klíč se čte z `config.local.js` a nikam nezapisuje, snímky nejsou v repozitáři).

- 41 řezů (38 Wellington, 3 Auckland) s výsledkem, **profil se změnil v 5** (bez ortofota ve 20 z 28): ortofoto dává obrubníky samo, čáry
  WCC mu je jen potvrdí.
- Posudek okem: **B lépe 1 (Glenmore St, zeleň vlevo místo prázdna), A lépe 0, nerozhodně 4** (křižovatka Orangi Kaupapa Rd, drobné
  posuny do 0,25 m na Glenmore St, Kent Terrace a Curtis St pod stromy nebo stínem).
- Zbylých 36 řezů beze změny, Auckland (3 řezy) beze změny.
- **Výsledek: čáry obrubníků zůstávají zapnuté** (`?wcckerb=0`): nikde neškodí, s ortofotem už skoro nic nemění; pro město bez ortofota
  (výpadek klíče) dál pomáhají.
- Auckland a Christchurch: všechny řezy řeknou „odhad z ortofota a OSM“ (`orthoCity: nz`) a vypadají věrohodně (Panama Street
  v Aucklandu: jednosměrka 4,5 m se stáním po obou stranách; Armagh Street v Christchurchi: dva pruhy a stání po obou stranách).

## A/B: stání na ulici v Christchurchi (`?chchpark`, 2. 12. 2026)

Zdroj: Christchurch City Council, ArcGIS FeatureServer `OpenData/Road`, vrstva 10 ParkingOnStreetCasual (úseky podél obruby:
`ParkingSpaces`, délka, `ServiceStatus`, `Clearway`; 1940 úseků) a vrstva 11 ParkingOnStreetRestricted (body míst pro invalidy,
nakládku, zboží a motorky). **CC BY 4.0** (metadata datové sady na opendata-christchurchcc.hub.arcgis.com, „CCC – Open Data“, ověřeno
2. 12. 2026), CORS pro origin aplikace, bez klíče. Registr vede jen místa, která město spravuje, říká tedy, kde stání je, nikdy kde není.

Zapojení (`towns/newzealand-parking.js`, zdroj ploch Christchurche `surfaces`): úseky vedle ulice (rovnoběžné do 25°, 1,5–14 m od osy,
do 20 m podél od řezu) dají straně cesty tagy `parking:<strana>=lane` a `:orientation` (z metrů obruby na místo: pod 3,3 m kolmé,
do 4,2 m šikmé, jinak podélné; medián registru 5,6 m), jako `wayTags` jiných map; strana, kterou OSM značí sám, tagy nedostane. Body
(mimo autobus, autobusy a taxi) dají straně podélné stání, když tam úsek není. Jen aktivní stání bez zákazu zastavení
(`Clearway='No'`). Bez čáry strana nic nedostane (odhad z ortofota a OSM rozhoduje dál). Dva dotazy na řez (vrstva 10 a 11), paměť
podle rámečku, 8 s, nedoběhlé se neukládá a řez to řekne (`app.christchurchParking`). Zásluha ve vypsaných zdrojích (`nzParking`),
patička ve všech jazycích, CSP `gis.ccc.govt.nz`, vypínač `?chchpark=0`.

Vzorek `ab-parking/sample.mjs` (semínko 20261202): 26 náhodných úseků registru (12 do 1,5 km od Cathedral Square, 14 do 8 km, úseky
se 3 a více místy) a 8 kontrolních náhodných bodů města do 6 km; sběr `ab/collect.js` (`collectNz(POINTS, "chchpark")`), výsledky
`ab-parking/results/cuts.json`, obrázky `ab/images.mjs` nad ortofotem LINZ. Nejdřív posuzovala hlavní relace okem (neslepě).

- 33 řezů s výsledkem (jeden kontrolní bod ve vodě), **profil se změnil ve 20**, ve 13 beze změny (6 úseků, kde už stání dalo ortofoto
  nebo OSM, a 7 kontrol; kontroly se nezměnily nikde, jak má být).
- Posudek: **B lépe 10, A lépe 0, nerozhodně 10.**
  - B lépe: Armagh St (dvě jízdní pruhy a stání po obou stranách místo tří pruhů), Manchester St, Peterborough St (kolmé stání 5 m),
    Melrose St, Durham St South (čtyři pruhy se zúžily na dva se stáním), Deans Avenue 4× (auta stojí u levé obruby, odhad je tam
    nechával jako krajnici).
  - Nerozhodně: stání ze strany, kde na snímku auta nejsou (Gloucester St, Kilmore St: auta jen na jedné straně), staveniště,
    pásy s cyklopruhem u obruby (Saint Asaph St), úhlové stání (Hagley Ave, A i B stejně).
- **Výsledek: zapnuté** (`?chchpark=0` vypne). Otevřené: úsek registru říká, že stání je, ne že auta stojí vždy; na místech se
  stáním jen na jedné straně nechává druhou stranu odhadu.

## Nepřátelská recenze (1. 12. 2026, celá větev)

Bez blokujících nálezů; jízda vlevo a ostatní státy beze změny. Opraveno: snímek ortofot s testovacím klíčem LINZ (s klíčem
v `config.local.js` by test spadl), test odmítnutého klíče (400) a výpadku přes `laneImage`, věty popisu stránky a řádek patičky
přeložené do 22 jazyků (dřív holé jméno státu a angličtina), `towns`/`all` v `build_boundaries.mjs` bez `nz` (chce osmium
a 400 MB výřez), čáry Wellingtonu i 30 m za hranicí města a výsledek nad 2000 čar jako výpadek, `americanCoast` jen v Americe
(`lateRegion`). Do `docs/backlog.md`: klíč a podoba dlaždic LINZ, A/B s ortofotem, měření přesnosti, normy z originálů, značky,
sjednocení hlášek výpadků, poznámka při výpadku ortofota.

## Česko a ostatní státy beze změny

- Přehrávka v Node (`evaluation/replay/node.mjs`), kód `main` proti větvi: `sample-states` 248 řezů stejně, 0 jinak;
  `sample-cz` 56 stejně, 0 jinak.
- Kontrolní sada (`evaluation/lib/control.mjs`): 47 řezů, 1 změněný (ax-ab1:100 v Amsterdamu, pole `city`), **stejně i na
  `main`**: `control.json` je starší než město Amsterdam (77f79a31), změna není z této větve.
