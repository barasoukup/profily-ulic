# Rozhodnutí: smazané pokusy

Tady je každý pokus, který prohrál nebo zůstal navždy vypnutý a Bára 27. 11. 2026 řekla, že se z kódu maže (krok 6 plánu
`docs/code-health-plan.md`; smazáno 28. 11. 2026, větev `drop-experiments`). Kód každého pokusu je v gitu v `main` před
úklidem (commit b62f8174) a v prvním z commitů „Drop experiments“, který ho maže (`git log --grep "Drop experiments"`). Řádek: co to bylo, výsledek měření, kde je zpráva.
Zapnuté opravy s vypínačem `?off=…`, které se tím jen zbavily vypínače, jsou v druhém oddílu.

## Vypnuté pokusy (smazané)

### Odhad z ortofota a OSM (`ortho-osm.js`)

- Práh zeleně `GREEN_AREA` 0,06 místo 0,1 (7. 12. 2026, zkoušeno jen v pokusné kopii, nesloučeno): regrese Prahy a Brna
  za obrubami o 0–2 body lépe, nikde hůř; `measure_change.mjs` 42 z 673 řezů jinak, kontrolní sada 3 z 47. Na ortofotu
  posouzeno 15 změněných (ne zcela naslepo): 6 lépe, 3 hůř, 6 nerozhodnutelné. Zlepšení jsou skutečné travnaté pruhy,
  chyby jsou nápadné (zeleň na mostě v Bydhošti, na světlém dělicím pásu v Málaze, 14m zeleň přes zaparkovaná auta
  v Bratislavě). Zůstává 0,1.
- Záliv na vlastním povrchu s vnitřním pásem už od 0,5 m (7. 12. 2026, první podoba `?off=baysurface`, větev
  `worktree-agent-a47335c80205144f2`): obruba modelu se u zastávky posouvala na konec povrchu odlišného od pruhů, i když
  ležela jen 0,5 m v něm. U 200 zastávek pěti slovenských měst 8 řezů jinak: 4 lépe (zůstaly, vnitřní pás 1,2–1,8 m),
  Istebnícka v Trenčíně hůř (betonový chodník za obrubou posunutou o půl metru se stal zálivem 2,47 m a chodníku zbylo
  0,7 m), tři nové zálivy (Dlhé hony v Trenčíně, Hálkova v Žilině, Moyzesova v Košicích; vnitřní pás 0,6–0,7 m) s přesahem
  do nástupiště (Dlhé hony: záliv na ortofotu je, ale vyšel o 0,8–1,4 m širší). Práh zvednut na 1,2 m (nejmenší záliv
  `BAY_LINE_MIN`), podoba s 0,5 m smazána. Záliv celý za obrubou modelu (Dlhé hony) se tak dál nepozná: jasem ho od
  betonového chodníku nejde odlišit.
- `?off=greennear` (7. 12. 2026, smazáno před sloučením, větev `bus-bay`): zeleň nebo zpevněná plocha úseku odhadu
  (`rest`, `addNearThings`, `addBackground`, dělicí pás) podle podílu zelené jen ±5 m kolem řezu místo podél celého snímku
  (asi 40 m), po hlášení z Hodžovy v Trenčíně. Regrese Prahy a Brna, složení za obrubami (praha cuzk12 / praha ipr10 / brno
  cuzk12 / brno brno10): dnes 62 / 63 / 63 / 46 %, ±5 m se stejným prahem 0,1: 63 / 61 / 64 / 47 % (jedna sada o 2 p. b.
  hůř), s prahem 0,2–0,5 hůř všude (až 56 / 53 / 55 / 41 %). `measure_change.mjs`: 61 z 673 řezů jinak (57 se změnou dílů,
  33 o metr a víc: 11× víc zeleně, 9× míň, profil 15× delší a 9× kratší, až o 21 m), kontrolní sada 3 změny. Přínos se
  neprokázal a změna hýbe koncem profilu oběma směry, proto smazáno. Vedlejší nález: nižší práh `GREEN_AREA` s dnešním
  oknem 40 m vychází v regresi lépe (0,06: 64 / 64 / 63 / 48 %, 0,04: 66 / 64 / 63 / 50 %), viz `docs/backlog.md`.
- `P.walkSatOn`, `P.walkSat`, `P.walkLight`, `P.walkYellow` (`?off=walksat`): konec chodníku tam, kde barva zesytí jako
  tráva (suchý trávník, ne zelený); světlo nebo žlutost proti stínu domu. Hold-out: +1 [−1, 2] p. b., nic. Vypnuté od
  19. 11. 2026 (`docs/backlog.md`, oddíl Chodník mezi obrubou a domem; `evaluation/ortho-osm/REPORT.md`).
- `P.walkMode`, `P.walkEdge`, `P.walkDiff`, `P.walkShadow`: konec chodníku na první změně povrchu na snímku (sloupce `Ec`).
  Znovu změřeno s RÚIAN 23. 11. 2026: nic nevyhrálo všude (`docs/backlog.md`, tamtéž).
- `P.split6`, `P.splitMin` (`splitAt`): kde chodník dosáhne stropu 6 m, hledat další hranu. Bez modelu 204 z 381 stran
  u stropu, F1 chodníku ±1 p. b.; s modelem u 4 z 229 stran, beze změny (Bára 19. 11. 2026, `docs/backlog.md`).
- `P.aiSnap`, `P.aiSnapMin`: hranice mezi úseky modelu přitažená k nejsilnější změně povrchu na snímku (±0,6 m). Bez
  zlepšení (regrese Prahy a Brna, `evaluation/ortho-osm/REPORT.md`).
- `P.aiWalkMax`, `P.expScale`: ladicí násobky bez nastavení (strop chodníku modelu, očekávaný dosah obrub): nikdy se
  nenastavily, výchozí hodnota platila vždy.
- `P.walkCap`, `P.walkCapBy`, `?chodnik=a,b,c`: strop chodníku podle třídy ulice. Strop 2,5 m zlepšil chodníky do 3,5 m
  (Brno do 1 m 31 → 59 %), ale zkrátil široké (nad 3,5 m: Brno 55 → 18 %, Praha 36 → 27 %); po třídách ulice
  regrese Praha 62 → 60 %, Brno 57 → 57 %, hold-out −1 [−2, 0] p. b. (Bára 18.–19. 11. 2026, `evaluation/ai-segmentation/`).
- `P.cars` (`carsSeen`): zaparkovaná auta podle rozptylu jasu pásu u obruby. Regrese 16. 11. 2026: přidává stání tam, kde
  žádné není (Praha 33 proti 5, Brno 52 proti 7), přesnost 56 % (stíny, stromy, střechy) – `evaluation/ortho-osm/CARS.md`,
  `evaluation/archive/ortho-osm-cars/` (skripty a štítky pokusu přesunuté do archivu).
- `P.carsColour`, `?auta=1` (`carsColoured`): auta podle barev, jen v místních ulicích. Praha obruby o málo lepší (medián
  1,00 → 0,90 m), ale Brno na ČÚZK horší (1,05 → 1,15 m) a na 10 cm IPR víc stání, než má MTVU (6 → 16); Bára 19. 11. 2026
  nechala vypnuto (`evaluation/ortho-osm/CARS.md`).
- `P.areaGreen`: trávník ze ZBGIS jen tam, kde ho potvrdí zeleň na snímku. A/B 16. 11. 2026 na 91 řezech změnilo 9,
  Štúrova nic, Mudroňova přišla o správný trávník (`evaluation/archive/unification/AUDIT.md`,
  `evaluation/slovakia/ab/REPORT.md`).
- `P.partner80`, `?partner80=1` (`partnerReach`, `partnerGap`): druhá vozovka ulice ze dvou jednosměrek až do 80 m
  (Paseo de la Casa de Campo, Madrid). Slepé A/B 43 změněných řezů ze 72, dva posuzovatelé jen z ortofota: 24 : 28, bez
  přínosu (`evaluation/archive/unification/amiens-far`). Zůstává 35 m (40 m při vystředění řezu).
- `P.edgeOn`, `?nastenu=1` (`edgeBeyond`): výchozí dosah nového řezu až k první zdi nebo plotu do 40 m (Berliner Straße,
  Lipsko). Na 70 řezech vzorku se nezměnil ani jeden, přínos nelze doložit (`evaluation/archive/railway/REPORT.md`,
  `docs/backlog.md`).

### Mapy povrchů a státy (`towns/`)

- `?tm=1` (`baTechMap`): plochy z technické mapy Bratislavy (čáry uzavřené na mřížce 10 cm, druh plochy podle značky uvnitř).
  Slepé A/B 16. 11. 2026: plochy vzácné (málo značek, mnoho otevřených čar, jedna plocha přes celý řez), ploty
  ukončovaly profil u předzahrádek (`evaluation/slovakia/ab/REPORT.md`). Čáry téže mapy (`edgesAt`, kraje) zůstávají.
  V uložených řezech se `skTm` dál uznává (kredit), kdyby je někdo měl.
- `?zvolen=1` (pasport Zvolena: komunikace z čar se šířkou, spevnené plochy): A/B 16. 11. 2026 horší, plochy leží přes
  trávníky a parkoviště, šířky čar jsou rozmezí (`evaluation/slovakia/ab/REPORT.md`). Čáry kresby Zvolena (`EDGE_SOURCES`) zůstávají.
- `?outergaps=1`, `?outerosm=1` (Boston: `outerGaps`, `osmAreasAlong`, `outerGapsByImage`): mezery za vnějším chodníkem podle domů
  a parkovišť z OSM a ortofota. Slepé A/B 52 nových tepen 18 : 16; jen z OSM 102 změněných tepen 24 : 22, nic nevyhrálo
  (Bára 26. 11. 2026, `evaluation/usa/boston/outer/REPORT.md`, `evaluation/usa/boston/outer-osm/REPORT.md`).
- `?nycsigns=1` (New York: stání podle značek NYC DOT, `signTags`, `signsIn`, EPSG:2263): slepé A/B 31 změněných nových řezů
  17 : 8 (p 0,11), univerzální měření 75 → 72 %; Bára 27. 11. 2026: „nevymýšlet výjimky, nechat NY jak je“
  (`evaluation/usa/nyc/park/REPORT.md`).
- `?sfosmpark=1` (San Francisco: orientace stání z OSM tam, kde obruba dá podélné): slepé A/B 30 nových řezů 12 : 11
  (`evaluation/usa/sf/fixes/REPORT.md`).
- `?sirka=1` (Francie: šířka vozovky z BD TOPO `largeur_de_chaussee`, `bdtopoWidths`): celé metry, A/B se nikdy neudělalo,
  proto vypnuto (`evaluation/france/`, docs/countries/FR.md).
- `?ilots=1` (Paříž: soukromé bloky Plan de voirie jako konec veřejné cesty, `parisBlocks`): slepé A/B 13 změněných řezů
  ze 60 nových nebylo průkazné (5 : 2, pokud se oba posuzovatelé shodli; každý zvlášť 5 : 2 a 6 : 4); jeden dotaz navíc na
  řez (Bára 26. 11. 2026, `evaluation/france/facade/REPORT.md`).
- `?fietsstrook=1` (Nizozemsko: `fietspad` BGT vedle vozovky při cyklopruzích z OSM je vozovka): univerzální posouzení
  20. 11. 2026 nebylo lepší (složení 53 → 52 %, šířka do 2 m 47 → 41 %; z pruhů vznikly obyčejné pruhy a z dlažby vedle
  nich střední pás), `evaluation/netherlands/ab/`.
- `?amspark=1` (Amsterdam: jednotlivá parkovací místa se způsobem stání, `amsParking`): A/B 16 řezů smíšené, stání se našlo
  tam, kde ho BGT nemá, ale mezery mezi místy rozřízly pás stání na krajnici a jedna strana o stání přišla; licence
  neuvedena (`evaluation/netherlands/ab/PARKING.md`).
- `?floorsosm=1` (výška z OSM bez `building:levels` přes `floors.js` místo výška / 3,5): slepé A/B na fotkách 11 : 8,
  p = 0,65, bez výhry (`evaluation/archive/floors-height/REPORT.md`). Výška z jiných zdrojů dál přes `floors.js`.
- `?off=roadmin` (všechny státy, 16. 12. 2026): obruby z hran ortofota blíž než 3 m od sebe nahradila nejlepší dvojice aspoň
  3 m od sebe (oprava návštěvníka, Calle Punto Industrial u Málagy: pruh 2,5 → 4 m, návštěvník 4,65–4,9). Na vzorcích se
  změnilo 16 řezů, soudce z ortofota: lépe 0, hůř 1 (Kaigasse), stejně 14, nejisté 1; většinou jen rozšířila obslužné cesty.
  Regrese Prahy a Brna beze změny. Smazáno.
- `?off=nlerf` (Nizozemsko, 13.–14. 12. 2026): „erf“ z BGT ukončilo ulici jako zahrada (oprava návštěvníka, Terschelling
  v Utrechtu). Na sample-more se změnilo 17 řezů, soudce z ortofota (Claude přes API) 14 z nich posoudil: hůř 11, lépe 1,
  stejně 1, nejisté 1. Erf je většinou úzký dlážděný pás u fasády, ne zahrada. Erf je zase dvůr, přes který profil jde
  k domu; Terschelling zůstává v backlogu.
- `?off=aiwalkno` (14. 12. 2026): strana, kde podle OSM chodník není (`sidewalk=left` na druhé straně), nedostala
  chodník ani od modelu povrchů, jen zpevněnou plochu (hlášení návštěvníka, Nice, Rue Parmentier). Změnilo se 14 řezů (12 posouzených),
  soudce z ortofota: hůř 2 (Trnava, Špačinská cesta, a Zvolen, Lučenecká cesta: chodník tam je, OSM ho jen nemá u ulice),
  lépe 1, stejně 8. OSM „bez chodníku“ často znamená chodník zakreslený zvlášť. Rue Parmentier zůstává v backlogu.
- `?off=parcelstrip` (14. 12. 2026): zpevněný pás užší než 3 m mezi hranicí parcely a domem zůstal ulici, nebyl zahradou.
  Na žádném vzorku nic nezměnil; Rue Parmentier končila zahradou jen spolu s `aiwalkno`.
- `baysonly` (14. 12. 2026, smazáno týž den): kde mapa změřila parkovací záliv u jedné obruby, parkování podle zákona se
  u druhé obruby neodhadovalo (hlášení návštěvníka, Groningen, Van Lenneplaan: u vody se neparkuje). Změnilo se 11 řezů,
  soudce z ortofota: hůř 5 (Rozvodná v Bratislavě, Švermova v Bystrici, Antona Bernoláka, Hanswijkstraat v Mechelenu,
  Jacka Kuronia: auta u druhé obruby stojí), lépe 2, stejně 4. Záliv u jedné strany neříká nic o druhé; Van Lenneplaan
  zůstává v backlogu.
- `aikeeplanes` (14. 12. 2026, smazáno týž den): auta, která model vidí u obruby, nesměla ubrat jízdní pruh, který OSM
  počítá (`lanes`; oprava návštěvníka, Zlín, třída Tomáše Bati: dodávka u obruby čtyřpruhové silnice). Změnilo se 11 řezů,
  soudce z ortofota: lépe 3, hůř 3 (Švermova v Bystrici, dvakrát Corso Palermo v Turíně: auta tam stojí, `lanes` v OSM
  počítá i pruh, kde se parkuje), stejně 2, nejisté 3. Třída Tomáše Bati zůstává v backlogu.
- `lawwalk`, `aimain`, `aitertiary` (14. 12. 2026, smazáno týž den) podle kontroly odhadnutého stání naslepo
  (`evaluation/ortho-judge/parking-check.md`: zákonný odhad vedle zeleně nebo na kraji profilu bez aut v 19 ze 40 úseků, model na
  primary/secondary/trunk v 8 ze 14). `lawwalk` (zákonné stání jen vedle chodníku): 47 změněných řezů, lépe 6, hůř 11;
  `aimain` (model nekreslí stání na primary, secondary, trunk): lépe 1, hůř 7; `aitertiary` (ani na tertiary): lépe 2, hůř 5.
  Soudce u změn auta u té obruby vidí, i kde je u úseku naslepo neviděl: stání tam většinou je, jen pás leží o kus jinde
  (obruba, šířka vozovky). Chyba je v poloze obruby, ne v tom, zda se stojí.

### Odvození profilu (`derive.js`)

- `walktagno` (15. 12. 2026, smazáno týž den): kde OSM říká, že strana chodník nemá (`sidewalk=left`), model povrchů
  nenazve dlažbu u domu chodníkem (Nice, Rue Parmentier). 12 změněných řezů: lépe 1, hůř 2, stejně 8, nejisté 1. Hůř
  na Slovensku (Špačinská cesta, Lučenecká cesta): tag `sidewalk` tam neodpovídá skutečnosti a zpevněná plocha místo
  chodníku navíc skončí na hranici parcely (plochy ulice se drží celé, zpevněná plocha ne). Tag stranu bez chodníku
  spolehlivě neurčí.
- Typický řez ulice (15. 12. 2026, smazán týž den): jeden skutečný řez úseku ulice (do 300 m na obě strany, řezy po 50 m,
  nejvýš 12) vybraný podle šířky vozovky obruba–obruba (±1 m) a počtu pruhů, obousměrnost podle většiny řezů; na stránce
  na pozadí s upozorněním „jinde v úseku má vozovka…“. Vzniklo z výpočtu Databáze řešení cyklodopravy, aby ho používala z
  jádra. Databáze ho zkusila na 81 místech: shoda 88 %, ve sporných ulicích jádro správně 2, její výpočet 4; o 2 chyby
  víc na Bářině sadě; slabiny: bez shody vybere nejužší (bývá odlehlý), nevyřadí řezy bez pruhů, krajnice a zálivy
  rozbijí skupinu ±1 m. Pomalejší asi 2× (2,7 s proti 1,3 s na řez), protože jádro počítá řezy jeden po druhém v jednom
  okně, kdežto Databáze tímtéž `computeCut` ve třech oknech souběžně; navíc za studena stahovalo data celého úseku najednou
  (Milady Horákové bez cache přes 100 dotazů, 75–94 s). Bára: Databáze zůstává u svého, u nás smazat. Ve `cut-core.js`
  zůstaly vstupy `aside`, `area` a `osm` (řez bez zápisu do paměti stránky, sdílené zdroje oblasti, předané OSM). Databáze si
  vzala srovnání vozovky s počtem pruhů a obousměrnost podle většiny řezů.
- `parkvote` (15. 12. 2026, smazáno týž den): odhad stání u obruby (pravidla, model z ortofota) se po dopočítání typického
  řezu doplnil nebo ubral podle řezů úseku do 100 m (víc než polovina z aspoň 3, řezy po 25 m); stání z mapy a dat zůstalo
  a zastavilo hlasování. Ze 107 řezů vzorků změnil 6, Bára okem: hůř 5. Okolní řezy mají stejné chyby odhadu jako bod
  (stín stromů, Zlín) a stání se mění po kratších úsecích, než hlasování pozná.
- `parkrun` (15. 12. 2026, smazáno týž den): model aut z ortofota měl brát jen úseky podél obruby, kde si je jistý
  (pravděpodobnost aspoň 0,7), sečtené na ±38 m (stání od 8 m jistých aut), místo průměru pravděpodobnosti na ±20 m.
  Zlín (stín stromů) a Montreuil (řada aut) vyšly správně, ale na vzorcích 173 změněných řezů, soudce na 82: lépe 17,
  hůř 11, stejně 44, nejisté 10. Hůř hlavně řady aut pod stromy (Švýcarsko, Belgie, Itálie: model si jimi není jistý,
  stejně jako stínem), strana stání v Lucemburku a auta na souběžné obslužné cestě za stromořadím. Stín a auta pod
  korunami mají v pravděpodobnostech modelu stejný otisk; rozliší je jen model douučený na stíny (backlog).
- `?off=usparkwidth` (USA: odhadnuté podélné stání 2,44 m, 8 ft podle NYC Street Design Manual, místo 2 m; i se zpětným
  pádem na 2 m, kde 8 ft nevyjde): slepé A/B 1. 12. 2026 na místních ulicích New Yorku 7 : 13 (ztrácely se celé pásy stání
  a pruh vedle se zúžil pod skutečnost), smazáno týž den (`docs/countries/US.md`, větev fix-us-lanes).

- `?treepits=1` (`treePitsAsSidewalk`, `stripLook`): úzký zelený pás mezi chodníkem a obrubou, který na ortofotu vypadá
  dlážděně (jamky stromů ve washingtonském chodníku), se připojí k chodníku. Slepé A/B 24. 11. 2026: Washington 2 : 2,
  české kontroly 0 : 1, skutečný trávník u silnice se četl jako dlažba (`evaluation/usa/REPORT.md`).
- `?otherstreet=1` (`OTHER_CUT`): profil končí u chodníku nebo zeleně před jinou ulicí, která řez kříží šikmo. Slepé A/B
  25. 11. 2026 remíza: 13 : 10 z 31 změněných řezů, Evropa 9 : 10, Washington a Toronto 4 : 0 (`evaluation/canada/review/`).
  Upozornění „řez vede křižovatkou“ zůstává, vypíná ho `?off=otherstreet`.
- Terasa (OSM `leisure=outdoor_seating`) na vozovce, nebo na chodníku (prověřeno 7. 12. 2026, nic nezavedeno; po smazaných
  `seatpark` a `seatbay` z 2. 12.): z dat to spolehlivě rozhodnout nejde. Značky: z 92 tisíc teras na světě má klíč
  `outdoor_seating` (parklet, street, sidewalk…) asi 4 %, `surface` 2 % (taginfo); v balících Berlína a Nizozemska
  (1 243 teras) má `surface` 17, `layer` 11, `parking:*` žádná a klíč `outdoor_seating` dlaždice nenesou (`KEEP`
  v `tools/build_osm_tiles.mjs`). Mapa povrchů by řekla jen, zda plocha terasy leží nad vozovkou, ne výšku: parklet bývá
  na podiu ve výšce chodníku, takže vyvýšená kresba sedí i pro něj, a poloha teras v OSM má chybu kolem metru. V měřicích
  vzorcích není terasa v žádném z 673 řezů, pravidlo by nebylo čím změřit. Kdyby se k tomu někdo vracel: nechat v
  dlaždicích klíč `outdoor_seating` a číst jen `street` (stoly přímo na vozovce) jako terasu v úrovni vozovky.

## Vypínače `?off=…` zapnutých oprav, které se smazaly (Bára 27. 11. 2026)

Oprava zůstala zapnutá, smazal se jen vypínač a větev „jako dřív“. Vypínače, které uvádí `CLAUDE.md` nebo
`docs/profile-derivation.md` (`mapfill`, `lawlanes`, `parkshare`, `ulicky`, `otherstreet`, `mostdeska`, `zabradli`, `railway`, `osmwalk`,
`floorsh`…), zůstaly. A/B při zavedení je v komentářích commitů před smazáním (`git log -S'off=<klíč>'`) a ve zprávách
`evaluation/` (často `evaluation/archive/unification/`, `evaluation/archive/railway/`).

- `ortho-osm.js` (odhad z ortofota a OSM): `mostchodnik` (chodníky na mostě podle OSM), `embedded2` (koleje `embedded_rails=tram`
  ve vozovce), `raillimit`, `railpair`, `pairclass`, `pair` (druhá vozovka ulice ze dvou jednosměrek: kolejová cesta, stejná
  třída, vůbec), `tramway` (kolejové těleso z OSM ve středním pásu), `bedwidth` (těleso jen kolem kolejí, ne přes celý
  pás), `koruny` (koruny stromů z ortofota nejsou tráva), `osmbike` (cyklostezka z OSM za obrubou), `vyplnkonec` a
  `zachodnikem` (profil končí za poslední věcí ulice místo dosahu), `konec` (konec strany u schodů, plotu, zdi), `murkonec`
  (zeď za ulicí, Lipsko; `evaluation/archive/railway/REPORT.md`), `pieces` a `pieceMax` (kusy chodníku mezi čarami mapy
  města, strop 6 m), `aiwalk`, `aiwalkcap` (model rozhoduje chodník, zeleň, plochu před domem; hold-out chodník F1 +5 [3, 7] p. b.),
  `soubezna` (souběžná vozovka z OSM), `pozadi` (zeleň nebo dlažba za vším ostatním), `sdilena` (stezka sdílená s chodci), `besidezbgis`
  (plochy ZBGIS vedle pasportu), `fasada` (proužek dlažby u fasády vedle chodníku mapy).
- `derive.js` (odvození profilu): `bezaut` (pruh zakázaný autům), `promenade` (promenáda jako část ulice), `obsluznevolne`
  (obslužná cesta při kliku, `evaluation/clicks/REPORT.md`: mapy 32 : 13), `bocni` (stání jen vlastní ulice), `stripparking`
  (parkoviště jako pruh u obruby), `stanisirka` (šířka podélného zálivu), `raillanes` (pruhy kolejí z OSM), `dualbed` (dvě vozovky
  a těleso mezi nimi), `tramhalf`, `tramroad`, `tramwide` (šířky a počet kolejí), `stromy3` (strom v zeleném pruhu), `cyklosirka`
  (`cycleway:width`, `footway:width`), `anytram` (plocha tramvaje jako vozovka), `rucniplot` (ručně natažený dosah za plot),
  `grassbed` (těleso v trávníku jen kolem kolejí), `dvapruhy` (rozdělení dvousměrného pruhu), `stredcara` (osa podle ortofota
  v zákonném stání a u krajnic), `strop` (strop šířky pruhu), `rezkolo` (cyklostezky vyříznuté z vozovky), `stezkapodel`
  (stezka podél silnice), `bezpruhu` (pruhy z krajnic), `rezkoleje` (koleje vyříznuté z vozovky), `cesty` (odhad cest a stezek).
- Ostatní: `jedenpruh`, `obousmerka` (`lanes-ortho.js`, pruhy z čar), `parkmedian`, `parkdir` (`ai-kerbs.js`, stání u středního
  pásu a směr stání), `jednosmerka` (`signs.js`, dvojice jednosměrných vozovek), `chata` (RÚIAN, rekreační dům bez podlaží),
  `vesnice` (malý dům o samotě je rodinný), `panel2` (zahraniční panelák jen podle tvaru; slepé A/B na fotkách 54 : 48,
  `evaluation/archive/village-houses/REPORT.md`), `firstclick` (jen první klik v oblasti se posouvá od křižovatek),
  `widereach` (delší dosah dálnic a hlavních ulic), `aipark` (stání podle aut modelu), `posunba` (posun pasportu Bratislavy).

- Mezery ve stání TSK v Praze („Zákaz stání“, `opts.zakaz`, vypnuté od 11. 11. 2026): mezery pár metrů uvnitř souvislého stání (vjezdy, popelnice, stromy; 99 ze 101 na Vinohradech uvnitř úseku TSK, medián 5,6 m), pod rozlišením profilu. Smazáno (Bára 28. 11. 2026).

## Obecná rozhodnutí o aplikaci (dříve CLAUDE.md)

Zásady profilu (platí, dokud je Bára nezmění; Bára 28. 11. 2026: nepatří do `CLAUDE.md`):
- Obytná a sdílená zóna se zatím kreslí jako jeden pruh vozovky bez krajnice. **Sdílený prostor jako vlastní druh
  části chceme** (Bára 28. 11. 2026), ale jen tam, kde opravdu je jednolitá plocha pro všechny (v jedné úrovni, bez
  obrub a dělení na chodník a vozovku); viz `docs/backlog.md`. Streetmix ho nezná, při exportu se převede na pruh.
- Pěší zóna je chodník (kreslí se s lidmi, ne s auty; pruh jen tam, kde ho technická mapa opravdu má; Bára 17. 11. 2026,
  `derive.js` `pedestrianZone`). Pruh, který tam technická mapa má, se jmenuje „Pěší zóna“ a kreslí se v něm lidé, ne auto
  (Fable 2. 12. 2026, `zones.js markZones`, `?off=pedzonelane`).
- Ulice ze dvou vozovek se řeže uprostřed (středový pás / tramvaj).
- Ignorovat ulice pod mosty a podzemní cesty (metro, tunely se záporným `layer`/`level`).
- Interní model smí obsahovat i to, co Streetmix neumí (rychlosti apod.); převod na typy Streetmixu až při exportu.
- Stav je jen k prohlížení, data se opravují po „Opravit data“; Návrh je editovatelný vždy (Bára 8. 11. 2026).
- UI: mapa + upravitelný profil, posuvný předěl (výchozí 50:50), krátké popisky, v hlavičce jen název ulice, kurzor
  křížek. Výchozí podklad „Mapa IPR“ (rychlý rastr z ArcGIS Online).

## Na příště a nápady (dříve CLAUDE.md)

- Na příště (Bára 12. 11. 2026): výšky povrchu (výškové body technické mapy, DMR 5G) i pro samotný profil: kreslit ho
  ve skutečné výšce (jedna strana ulice výš než druhá, vyvýšená cyklostezka nad vozovkou).
- Na příště (Bára 12. 11. 2026): ortofoto má rozeznat vodorovné značení od nevyježděných světlých pásů uprostřed pruhů
  (řez 324 v Hradci, ČÚZK 12,5 cm): geometrie (pás leží mezi stopami kol, světlá místa po půl pruhu) a vlastnosti
  naučené z doznačených příkladů (kontrast, ostrost, šířka, vzor čárek, barva), ověřit křížově mezi městy.
- Nápady, Bára zatím nevybrala: zóny (obytná/pěší/30) a rychlosti po pruzích z OSM, povrch,
  názvy zastávek MHD, přechody.
- Rešerše: podobné nástroje https://claude.ai/artifact/F2fMQV88XSJJQiHX2YxLb6 (3DStreet pro 3D),
  rozšíření na celou ČR https://claude.ai/artifact/4U8qC5mKb5sTwLnvfYdeWn (proveditelné, začít Brnem).
