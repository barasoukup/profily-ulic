# Zóny v kresbě a sdílený prostor (29. 11. 2026)

Otázka: odpovídá kresba ulic v obytných a sdílených zónách a v cyklistických ulicích lépe tomu, jak ulice vypadá a k čemu
slouží, když jsou v jejich pruzích lidé, děti, kola a auto podle druhu zóny? A vzniká jednolitá plocha (sdílený prostor) jen
tam, kde opravdu je? Zadání Bára 29. 11. 2026 (`docs/backlog.md`, oddíl „Sdílený prostor“).

## Co se měnilo

- **Druh zóny podle státu** (`app/public/zones.js zoneOf`; vlastnosti státu `livingStreet` a `sharedZone` v `countries/*.js`,
  výchozí v `default.js`): `living_street` je obytná zóna (`home`), ve Švýcarsku, Lichtenštejnsku, Francii a Monaku sdílená
  (`shared`: Begegnungszone, zone de rencontre); Španělsko podle rychlosti (10 km/h obytná S-28, jinak sdílená S-47, jako dosud
  jeho značky). Sdílená zóna mimo `living_street`: v Česku jen značka IZ 10a v `traffic_sign`, jinde i `shared_space=yes`.
  Cyklistická ulice (`cyclestreet`, `bicycle_road`): `cycle`, s auty `cycleCars` (`motor_vehicle`/`vehicle` yes, destination…;
  u `cyclestreet` i bez zákazu, u `bicycle_road` jen výslovně).
- **Značky:** ve Švýcarsku 2.59.5 a ve Francii B52 jsou teď značkou sdílené zóny (klíč `sdilena`, dřív `ip26a` s popiskem
  „Obytná zóna“); `living_street` tam dává `sdilena`. Ostatní státy beze změny.
- **Kresba** (`app/public/draw/zones.js`): pruh zóny (`segment.zone`) a sdílený prostor: obytná zóna dítě s míčem, chodec
  s kočárkem, kolo a auto (i s obrubami a chodníky); sdílená zóna chodec s taškami, chodec, kolo a auto, bez hrajících si dětí;
  cyklistická ulice dvě kola uprostřed pruhu, auto (s kolem vedle) jen kde ho OSM pouští; chodci zůstávají na chodníku.
- **Nový druh části `shared_space`** (Sdílený prostor; `types.js`, v úrovni dlažby, bez obruby, spáry dlažby): jen kde mezi konci
  ulice (zeleň, předzahrádky, zeď) leží jen pruhy a krajnice jedné vozovky; z mapy povrchů vždy (jedna plocha od fasády
  k fasádě), z odhadu jen s OSM `sidewalk=no` (viz výsledky). Do Streetmixu jako jízdní pruh v úrovni vozovky; v paletě Návrhu
  (Auta a autobusy) s nápovědou; v kartě dílu volba „Zóna“ (i u pruhů). Texty ve 24 jazycích (`i18n_add.mjs`, strojově).
- **Ilustrace** (`app/public/streetmix/people-child-ball.svg`, `people-bags.svg`, `people-stroller.svg`): postavy Streetmixu
  `people-22`, `people-14`, `people-01` s dokresleným míčem, taškami a kočárkem. Kočárek ve Streetmixu není (ve `vendor/`
  žádný), proto dokreslený. Licence CC BY-SA 4.0 jako originály (`LICENSES-AND-SOURCES.md`).
- **Vypínač** `?off=zones` (`flags.js`): žádná zóna v pruzích ani sdílený prostor; oprava značek CH a FR zůstává.

## Vzorek a sběr

- Cíle: offline, Node přehrávka nad všemi nahrávkami (`zones-scan.json`: vzorky `ax-*` a `holdout`, 3 142 řezů; `sample`,
  `sample-states`, `sample-cz`, 673 řezů); cíl = řez, jehož Stav má díl se zónou nebo sdílený prostor
  (`evaluation/zones/targets.mjs` → `evaluation/replay/zones-targets.json`): **120 cílů v 17 státech** (obytná 60, sdílená 29,
  cyklistická s auty 26, bez aut 5; BE 30, ES 13, FR 12, CZ 11, CH 9, DE 8, PL 8, AT 7, EE 5, NL 4, další po 1–3).
- Velikost vzorku A/B: 30 z 59 cílů s fotkou Mapillary (do 30 m), rozložené po státech a druzích zóny (`lib/sample.js spread`,
  semínko 20261129).
- Kresby: přehrávka v prohlížeči nad cíli (`zt-off` s `?off=zones`, `zt-on`), PNG ze SVG stránky (`evaluation/zones/ab.mjs`).
- Kontrolní sada: 47 řezů, 0 změn; s `--switches=off=zones` taky 0 (v sadě žádná zóna není).
- Posuzovatelé: 2 slepí, Sonnet, každý ve třech dávkách po 10 (fotka + kresba 1 + kresba 2 v jednom obrázku), pořadí
  `lib/ab.js blindPairs`, otázka „Která kresba lépe odpovídá tomu, jak ulice vypadá a k čemu slouží?“. První pokus se samostatnými
  obrázky zahozen: posuzovatelé ztratili obrázky z kontextu a 13 ze 30 nehodnotili.

## Výsledky

Slepé A/B (A = bez zón, B = se zónami):

| Posuzovatel | B lépe | A lépe | obě | p (znaménkový) |
|---|---:|---:|---:|---:|
| 1 | 20 | 7 | 3 | 0,019 |
| 2 | 18 | 7 | 5 | 0,043 |

Po druzích (B : A, posuzovatel 1 / 2): obytná 9 : 5 / 10 : 1, sdílená 7 : 1 / 3 : 4, cyklistická 2 : 0 / 2 : 0, cyklistická
s auty 2 : 1 / 3 : 2. Výhry jsou ulice, kde lidé chodí po vozovce (staré město Tallinnu, Gent, Madrid, Paříž, Vídeň), prohry
hlavně ulice na fotce prázdné. Oba dali A u Oberwegu v Bernu (fotka 50 m daleko, jiná ulice), vedlejší vozovky obytné zóny v Plzni
(fotka hlavní silnice) a Rue La Noue Bras de Fer v Toulouse (cyklistická ulice plná aut). Cyklistu nakresleného přes auto oba
označili za nejasného: kolo je teď vedle auta (jen kresba, znovu neposuzováno).

Jednolitá plocha vznikla nejdřív u 11 cílů, fotku mají 3:
- Rue Maletache (Toulouse, odhad, OSM `sidewalk=no`): **ne**, oba posuzovatelé i kontrola okem vidí úzké chodníky za obrubou
  (panorama 27 m od řezu, na rohu).
- Oberweg (Bern, úřední vyměřování): fotka je z jiného místa (tramvajová třída), nejde posoudit.
- Pappelweg (Bern, úřední vyměřování): stavba, 1× ne, 1× nejde.
Zbylých 8 fotku nemá (Mapillary ani do 50 m; panoramata Mapy.com na localhostu klíč odmítnou). Odhad se proto zpřísnil: dřív
stačilo, že OSM chodník neuvádí, teď musí říct `sidewalk=no`. Ve vzorcích zbývá 8 sdílených prostorů: CZ 3 (MTVU, technická
mapa), CH 3 (vyměřování), FR 2 (odhad s `sidewalk=no`, i Rue Maletache). Fotkou potvrzený není žádný.

Celá síť nahrávek v Node (3 142 řezů): proti kódu před změnou jinak 111 řezů, všechny se zónou (pole `zone`, sdílený prostor);
s `?off=zones` jinak 18, jen značka sdílené zóny v CH, LI a FR. Přehrávka v prohlížeči nad `sample` s novým kódem doběhla
(369 řezů, 0 chyb, 6 řezů se zónou) a v porovnávaných polích se shoduje s Node během. Regrese Prahy a Brna beze změny.
Ručně na localhostu: obytná zóna v Praze (Farní: Stav, Návrh, změna na sdílený prostor, export PNG), Begegnungszone v Bernu
(Pappelweg, 2.59.5), zone de rencontre v Paříži (Rue Perrée, B52), Fahrradstraße v Mnichově (Sparkassenstraße), woonerf
ve Schiedamu (Walvisstraat).

## Rozhodnutí

Zóny v kresbě zapnuté (`?off=zones` vypne): oba posuzovatelé dali přednost kresbě se zónami (p 0,02 a 0,04). Sdílený prostor
zapnutý jen v přísné podobě; o tom, zda ho nechat bez ověření fotkou, rozhodne Bára.

## Co zůstává

- Komplexní ověření na konci série (Bára, `docs/measuring.md`): přehrávka v prohlížeči nad `sample` (a `sample-states`,
  `sample-cz`) proti kódu před změnou; běh nového kódu `zn-br-s` je hotový, srovnávací běh starého kódu ne. Kresba se mění
  i mimo zóny jen v kartě Návrhu (nová volba „Zóna“ u každého pruhu).
- Sdílený prostor ověřit na fotkách (Mapy.com v Česku, Street View): 8 míst výše.
- Prázdné ulice: lidé v pruhu zóny se kreslí vždy; u ulic na fotce prázdných posuzovatelé dávali přednost kresbě bez nich.
- Překlady nových textů jsou strojové; Nizozemsko má ve vzorcích jen 4 zóny, Německo 8.

## Opakování

    node evaluation/replay/node.mjs zones-scan zn-scan-new --jobs=8
    node evaluation/zones/targets.mjs zones-scan:zn-scan-new sample:<běh> sample-states:<běh> sample-cz:<běh>
    http://localhost:<port>/?replay=play&run=zt-on&sample=zones-targets&lang=cs&osm=balik   (a zt-off s &off=zones)
    node evaluation/zones/ab.mjs prepare zt-off zt-on 30
    node evaluation/zones/ab.mjs tally
    node evaluation/lib/control.mjs --switches=off=zones
