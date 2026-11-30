# Řady domů v zahraničí bez dat: kolik podlaží (Bára 30. 11. 2026)

## Příčina
Goethestraße 22, Doberlug-Kirchhain (`#cut=51.634482,13.564776,…`): dům z OSM bez podlaží, výšky, roku, střechy a druhu
(`building=yes`) v řadě 15 domů (blok 1437 m², vlastní půdorys 138 m², zastavěno v okolí 0,23) není „malý dům o samotě“
(`smallHouse`: nejvýš 3 spojené budovy), dostal vzhled „pitched“ (činžák) s výchozími 5 podlažími. Skutečné domy mají asi 2 NP
a podkroví. Totéž dostane každá řada domů v městečku v zahraničí.

## Vzorek a posouzení
`sample.mjs` (OSM z balíků R2, fakta jako `infoOf`, fotka Mapillary, semínko 20261130, města a vesnice kolem nich do 14 km):
domy bez podlaží, výšky, roku, střechy, druhu a panelu, které nejsou `smallHouse`. 84 domů s fotkou: AT 16, BE 16, DK 16, DE 26,
PL 10 (NL: žádný, BAG dává rok všem domům). Podíl takových domů mezi všemi: DE 83 z 514, AT 94 z 234, BE 57 z 131, DK 64 z 156,
PL 62 z 271 (před odečtením malých domů o samotě).
Dva posuzovatelé Sonnet (`BRIEF.md`, neutrální, bez znalosti odhadu aplikace) spočítali z fotky plná podlaží pod okapem,
obytné podkroví a druh domu; každý všech 84 (v obrácených pořadích). 73 domů mají oba spočítané (11 bez domu uprostřed
snímku); dvojice se liší nejvýš o 1 podlaží ve 72 z 73 případů (střední rozdíl 0,27). Pravda = průměr obou + 1 za podkroví
(aplikace počítá střešní podlaží do `n`). `analyze.mjs`, `labelled.json`.

Skutečný průměr: **3,4 podlaží** (1: 9 domů, 2: 20, 3: 15, 4: 13, 5: 13, 6: 3). Druh podle posuzovatelů: činžák 19 samostatně
(+ 12 společně s řadovým), řadový 13, samostatný 7, blok 5, jiné 7.

## Pravidlo
Hledání v `rules.mjs`: velikost vlastního půdorysu ani průměrná část bloku (`block.area / block.parts`) podlaží nepředpovídají
(průměr 3,0–3,9 napříč pásmy bez pořadí); počet částí bloku trochu (16+ částí: 4,4), nejlépe zastavěnost okolí do 80 m
(`around.built`): do 0,2 průměr 2,7, 0,2–0,25 3,5, nad 0,25 asi 4,0. Nejjednodušší pravidlo: **`around.built` ≤ 0,25 → 3
podlaží, jinak 4.** (0,25 a ne 0,2, aby ho Doberlug se 0,23 splnil; v poloviních vzorku vyšlo stejně.)

| Střední chyba v podlažích / podíl do ±1 | všechny (73) | husté město (27) | městečko, vesnice (46) | polovina A | polovina B |
|---|---|---|---|---|---|
| dnes: stále 5 | 1,75 / 41 % | 1,13 / 63 % | 2,12 / 28 % | 1,70 / 43 % | 1,81 / 39 % |
| stále 4 | 1,26 / 60 % | 0,94 / 74 % | 1,45 / 52 % | 1,27 / 59 % | 1,25 / 61 % |
| stále 3 | 1,21 / 60 % | 1,35 / 56 % | 1,12 / 63 % | 1,19 / 62 % | 1,22 / 58 % |
| **pravidlo 3 / 4** | **1,11 / 66 %** | **0,98 / 74 %** | **1,18 / 61 %** | **1,08 / 70 %** | **1,14 / 61 %** |

Husté město = do 4 km od velkého města ze seznamu a zastavěnost ≥ 0,25. Poloviny = střídavé pořadí domů (pravidlo se z
nich nevybíralo odděleně; prahy jsou kulaté a jen dva, rozdíl mezi polovinami je malý).
Poctivě: pravidlo je lepší než 5 všude, ale proti prosté čtyřce přidává jen 0,15 podlaží (hlavně v městečkách); největší zisk
dělá samo snížení z 5. **Cena:** 19 domů, které oba posuzovatelé označili čistě za činžák, mají průměr 4,7 podlaží; u nich
je chyba 5 = 0,68 (84 % do ±1), pravidla 1,16 (53 %). Skutečné činžáky v městech mají ale většinou podlaží v OSM, bez nich
zůstávají jen zbytky; v hustém městě pravidlo nezhoršuje (0,98 proti 1,13). Vzorek velkých měst je malý (27 domů).

## Zapnuto
`house-looks.js unknownFloors` (sdílené, žádná podmínka na stát), čte ho `draw/buildings/form.js` jen pro dům v zahraničí bez
centra města (`city.abroad && !city.centre`), kromě vzhledů panel a Haussmann (neměřeno). Vzhled zůstává (činžák s šikmou
střechou), mění se jen počet podlaží; známá podlaží, výška, rok, střecha a druh vždy vyhrají, malý dům o samotě se nemění.
Uložený řez bez `around` se nemění. Vypínač **`?off=rowfloors`**. Test `tests/row-house-floors.test.js`.
Česko: tato větev se čte jen u států bez RÚIAN (`city.abroad`); české město ani zbytek Česka ji nepoužívá, takže **0 změn**
v Česku (kontrolní sada: 47 řezů, 0 změn). Mění se Slovensko a ostatní státy bez registru.
Vzhled „town_house“ jsem nezaváděl: fotky neukázaly, že by vzhled bylo třeba měnit, ne jen počet podlaží.
Dál: výšky budov z německých dat LoD2 (`docs/backlog.md`).

## Oprava: podlaží pod okapem, ne s podkrovím (Bára 30. 11. 2026)
„Nemělo by to být 2 + podkroví v sedlové střeše?“ Ano: vzhled „pitched“ kreslí všech `n` podlaží jako stěnu s okny a
šikmou střechu přidá nad ně (`roofRows` je 0, střešní podlaží se kreslí jen z dat Prahy, u mansard a štítových domů).
„Pravda“ výše s +1 za podkroví proto počítala o patro víc, než se má nakreslit. Přepočet s pravdou = průměr obou
posuzovatelů bez podkroví (podlaží pod okapem; řídká zástavba medián 2, průměr 2,7, z 43 domů 15 s podkrovím; hustá medián 3,5, průměr 3,5). Medián
je pro střední chybu správné měřítko (Bára 30. 11. 2026): v řídké zástavbě 2, v husté mezi 3 a 4 (chyba 1,07 a 1,03).

| Střední chyba / do ±1 | všechny (73) | řídká ≤ 0,25 (43) | hustá (30) |
|---|---|---|---|
| stále 5 | 2,05 / 33 % | 2,44 | 1,50 |
| stále 3 | 1,18 / 62 % | 1,26 | 1,07 |
| pravidlo 3 / 4 (původní) | 1,16 / 60 % | 1,26 | 1,03 |
| **pravidlo 2 / 3** | **1,12 / 71 %** | **1,16** | **1,07** |

Nové pravidlo: **`around.built` ≤ 0,25 → 2 podlaží, jinak 3** (střecha nad nimi). Doberlug: 2 podlaží a sedlová střecha.
Tři pásma (≤ 0,2 → 2, ≤ 0,3 → 3, jinak 4) by dala 1,01, ale prahy by byly vybrané na stejném vzorku a Doberlug (0,23) by
dostal 3; nechávám dvě.
