# Parkování

Orientace stání a odhad stání podle zákona.

## Orientace stání

Podélné, šikmé a kolmé stání se bere z OSM (`orientation` u ploch parkování, `parking:*:orientation` u ulic) nebo
z dat města. U úseků TSK se dopočítá z průměrné hloubky úseku (plocha / délka) a počtu stání (`PS_ZPS`): hloubka
od 4,9 m = kolmé, pod 3 m = podélné, jinak podle délky na stání (pod 3,4 m kolmé, 3,4–4,8 m šikmé, víc podélné).
Kde nic z toho není, odhadne se z hloubky pásu: do 3,2 m podélné, do 4,6 m šikmé, jinak kolmé.
Odhad „kolmé“ vedle vozovky užší než 5 m je šikmé: do kolmého stání se zajíždí z asi 6 m, do šikmého pod 45° ze 3,5 m
(ČSN 73 6056; Laubova, kde stromy mezi stáními kazí délku na stání).
V editoru jde orientace změnit ručně. Kolmé stání má podle ČSN 73 6056 hloubku 5,0 m, s přesahem vozidel
přes obrubník 4,5 m; užší změřený pás kolmého stání se doplní na 4,5 m z chodníku nebo zeleně za obrubníkem.

**Stání na chodníku** (`parking:<strana>=on_kerb|half_on_kerb`, ve starém schématu
`parking:lane:<strana>:<orientace>=on_kerb|half_on_kerb`): technická mapa tam kreslí chodník. `on_kerb` vyčlení
z chodníku u obruby pás celého auta (2 / 4,5 / 5 m podle orientace) na úrovni chodníku, `half_on_kerb` polovinu
z chodníku a polovinu z vozovky jako jednu část přes obrubu (auto nakloněné). Chodníku zůstane aspoň 0,5 m:
na užším se auto zúží (na celém chodníku nejméně na 1 m, polovina na chodníku na 0,3 m), jinak se nekreslí; obojí
řekne hláška u profilu, stejně jako když vozovka po polovině aut nesplní § 25 odst. 3 (3 m pro každý směr).
Pruhy se pak dělí podle zbytku vozovky (nejméně jeden). U úseku TSK, plochy MTVU 704 nebo úseku města u obruby
zůstane jejich šířka a z OSM se vezme jen poloha. Část nese `position` (v Návrhu „Poloha“, v odkazu, do Streetmixu
jako parking-lane, zvýšená u `on_kerb`), varování hlídá zbytek chodníku (min. 1,5 m) a značky jsou IP 11d až IP 11g.

## Plocha stání se schématem po stranách (Bára 2. 12. 2026)
Plocha `amenity=parking` + `parking=lane` s `parking:left|right|both:orientation` (neprávný, ale častý štítek na ploše; Wellington,
Oriental Parade) bere řazení z něj, když plocha nemá vlastní `orientation` (`derive/polygons.js osmParkingPolygons`). Dřív
se kreslilo podélné stání 2,50 m místo kolmého.

## Záliv stání podél ulice (2. 12. 2026)
Plocha `amenity=parking` bez typu nebo `parking=surface` je stání ulice, když je to pás podél ulice: do 6 m hloubky a aspoň 30 m
délky, nebo záliv kolmého či šikmého stání od 4,4 do 7,5 m hloubky a aspoň 20 m délky (`derive/polygons.js isParkingStrip`,
`?off=parkbay`; Fable 2. 12. 2026, Michalovce, Okružná: záliv 25 × 6,7 m, dřív odhad 2 m podélně a vymyšlené stání naproti).
`measure_change.mjs`: 2 řezy ze 673 (Michalovce Okružná: kolmé stání z OSM 7,8 m místo odhadu, protější vymyšlené stání pryč;
Vilnius Mečetės g.: druhý pás kolmého stání z OSM 5,35 m místo chodníku 6 m), regrese Praha a Brno beze změny.

## Pás stání za obrubou (Bára 4. 12. 2026)
Zpevněný pás odhadu široký 2,0–2,8 m, který leží mezi vozovkou (pruh, krajnice, cyklopruh) a chodníkem nebo stezkou, je podélné
stání (`derive/park-strip.js`, `?off=parkstrip`): německý Parkstreifen dlážděný jinak než asfalt, který model obrub dá za obrubu.
Jen odhad (ne zpevněná plocha mapy povrchů), ne na dálnici, silnici pro motorová vozidla a nad 60 km/h a jen ve státě, kde zákon
stání u obruby připouští (`parkGuess`). Běží v `cut-core.js` až po pruzích z ortofota, zákonném stání a autech z modelu
(dřív by se pás s vozovkou rozdělil do pruhů). Podnět: opravy uživatelů (Lüchower Straße v Dannenbergu, 4. 12.).
`measure_change.mjs`: 2 řezy ze 673 (Haag Nassauplein: stání 2,8 m u chodníku, které ortofoto ukazuje; Zvolen Jozefa Kozáčeka:
pás u špatně určeného konce B, backlog).
- Řada aut přes obrubu z mapy povrchů (16. 12. 2026, `?off=kerbrow`, `ai-kerbs.js` straddles): když model vidí auta na obou
  stranách změřené obruby (aspoň 0,6 m na každé, nejvýš 2 m za ní) a na chodníku zbude 0,9 m, stojí napůl na chodníku; dřív se
  zahodila (Haag, Van Halewijnlaan, oprava návštěvníka). Ne tam, kde stát stání na chodníku zakazuje (`parkOnKerb`). Změněných 6
  řezů z 1480 ve vzorcích a 540 nizozemských: soudce z ortofota lépe 2, stejně 3, nejisté 1, hůř 0.
