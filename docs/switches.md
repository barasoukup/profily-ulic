# Vypínače aplikace

Vygenerováno z registru `app/public/flags.js` (`node tools/build_switches_doc.mjs`, hlídá `tests/flags.test.js`); neupravovat ručně.
Nový vypínač se přidává do `flags.js` se záznamem: `id`, druh, výchozí hodnota, popis, datum (první commit, který ho jmenuje) a měření nebo zpráva (`null`, když není).

## Opravy (výchozí zapnuto) (185)

Zapnuté opravy a pravidla odhadu; vypíná je `?off=<id>` (víc jich čárkou), kde je v tabulce jiný zápis, ten.

| Vypínač | Výchozí | Co dělá | Od | Měření nebo zpráva |
|---|---|---|---|---|
| `?off=accessroad` | zapnuto | Obslužná komunikace na široké ploše (parkoviště) má jen rozumnou šířku (nejvýš 5,5 m, ulička parkoviště 6 m), zbytek jsou stání nebo zpevněná plocha. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=adjoining` | zapnuto | Přidružená plocha technické mapy (krajnice, žlab, pás vedle silnice) je zpevněná plocha vedle vozovky, ne vozovka (Smolná: 9 m, na snímku 6,2 m). Vozovkou zůstane, když ji má po obou stranách (mostní závěr) nebo leží pod osou ulice. | 2027-01-02 | `docs/profile-derivation.md` |
| `?off=advisory` | zapnuto | Ochranný cyklopruh podle OSM (cycleway:*:lane=advisory) a po obou stranách obousměrné vozovky, kde se mezi ně nevejdou dva jízdní pruhy, jeden pruh pro oba směry uprostřed (Utrecht, Maliesingel). | 2026-12-08 | `docs/profile-derivation.md` |
| `?off=advisoryshare` | zapnuto | Dva ochranné cyklopruhy po stranách dvou jízdních pruhů (středová čára na ortofotu), které se nevejdou v plné šířce, si rozdělí zbylé místo (aspoň 1,2 m každý) místo toho, aby jeden zmizel (Vídeň, Hardtgasse). | 2026-12-12 | `docs/profile-derivation.md` |
| `?ai=0` | zapnuto | Obruby vozovky odhadu čte natrénovaný model (ai-kerbs.js). | 2026-11-19 | – |
| `?aiareas=0` | zapnuto | Model rozhoduje i chodník, zeleň a ostatní mezi obrubou a domem. | 2026-11-19 | `evaluation/holdout` |
| `?off=alleys` | zapnuto | Ústí uličky je křižovatka (plocha uličky jen pro ulici, do které ústí). | 2026-11-24 | `evaluation/usa/REPORT.md` |
| `?off=alleyshapes` | zapnuto | Ústí uliček podle obrysů ploch uliček podél ulice (ALLEY_REACH, ALLEY_MOUTH). | 2026-11-25 | – |
| `?off=allhouses` | zapnuto | Vzhled domu čte všechny budovy OSM, i bez podlaží a výšky. | 2026-11-25 | `evaluation/archive/all-buildings/REPORT.md` |
| `?off=attic` | zapnuto | Slovinsko: horní podlaží katastru ve střeše (obytné podkroví). | 2026-11-24 | `evaluation/slovenia/ab/REPORT.md` |
| `?off=axisbeside` | zapnuto | Vozovka bez vlastní osy bere jednosměrnou osu OSM do 1,5 m vedle sebe, ne cestu řezu. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=axisdir` | zapnuto | Vozovka obousměrné ulice, ve které žádná osa OSM neleží, bere směr řezané cesty tak, jak je v OSM nakreslená; dřív se počítalo, že vede ve směru řezu, a pruhy a strany se u opačně kreslených cest prohodily (Brno, Lidická). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=axisfix` | zapnuto | Opravy osy OSM v každém městě (jedno pravidlo všude). | 2026-11-25 | `evaluation/archive/unification/AUDIT.md` |
| `?off=axismedian` | zapnuto | Dlážděný pás pod osou mezi dvěma vozovkami je střední pás, jeho osa je střed ulice (test osy). | 2026-11-25 | `evaluation/archive/unification/AUDIT.md` |
| `?axisroad=0` | zapnuto | Vlastní vozovka ulice, kterou osa neprotíná (Lippard Avenue). | 2026-11-26 | `evaluation/axisroad-check/REPORT.md` |
| `?off=bareland` | zapnuto | Nezpevněný písek z mapy povrchů (BGT onbegroeid terreindeel „onverhard“ s druhem „zand“) je zeleň jako vedle silnice, ne zpevněná plocha (Binnenhof, trávník se stromky mezi stáním a chodníkem; oprava návštěvníka 17. 12. 2026). | 2026-12-17 | `docs/countries/NL.md` |
| `?off=baybeside` | zapnuto | Stání v zálivu z OSM (parking=street_side) se neubírá ze změřené vozovky hlavní ulice, když by vedle něj zbyly pruhy pod 3 m a bez něj mají nejvýš 4 m: leží za obrubou (Brno, Úvoz: pruh BUS 2,8 m, na snímku 4 m). | 2027-01-02 | `docs/profile-derivation.md` |
| `?off=baybike` | zapnuto | Cyklopruh, pro který bylo málo místa, se zkusí znovu, když pruh ustoupil stání z registru. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=baylanes` | zapnuto | Stání z evidence parkovacích míst (Melbourne, Paříž) stojí u řezu doopravdy: když se vedle pruhů podle OSM nevejde, ubere se pruh, ne stání (La Trobe Street). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=baysplit` | zapnuto | Záliv zastávky u obruby nebrání rozdělit jediný široký pruh obousměrné ulice na dva (Praha, Bubenečská). | 2026-12-12 | `docs/orthophoto.md` |
| `?off=baysurface` | zapnuto | Zastávkový záliv na vlastním povrchu (beton nebo dlažba vedle asfaltu pruhů), ve kterém model ukončil vozovku (aspoň 1,2 m za obrubou modelu směrem k pruhům): záliv sahá až na konec toho povrchu, nejvýš 4 m od pruhu, a šířku mu dá chodník nebo plocha vedle (Trenčín, Hodžova: záliv 1,65 → 3,35 m, na ortofotu asi 3,5 m; u 200 zastávek pěti slovenských měst 4 řezy jinak, všechny blíž ortofotu). | 2026-12-07 | `docs/profile-derivation.md` |
| `?off=bedshift` | zapnuto | Jediné samostatné těleso a jediné dvě koleje vedle něj patří k sobě až do 2,5 m (dřív 1,25 m). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=bedtracks` | zapnuto | Tramvajové těleso od 4,5 m, ve kterém leží dvě koleje, má dvě koleje (dřív až nad 5 m). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=beside` | zapnuto | Pravidlo „za pasportem“: chodník, zeleň a plochy odhadnuté vedle ploch mapy (besidePassport). | 2026-11-16 | `evaluation/archive/unification/AUDIT.md` |
| `?off=bikedouble` | zapnuto | Stezka vedle cesty z OSM (cycleway:<strana>=lane) nedělá ještě cyklopruh ve vozovce. | 2026-11-22 | `evaluation/france/REVIEW.md` |
| `?off=bikeno` | zapnuto | Když OSM říká zároveň cycleway=lane a cycleway:both=no, platí cyklopruh (Praha, Vrbenského). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=bikeramp` | zapnuto | Rampa bez údaje o kolech, která se připojuje k obousměrné ulici, nezruší její cyklopruh u té obruby (Brno, Hlinky). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=bikeroom` | zapnuto | Cyklopruh z OSM, na který chybí kousek místa, se zúží až na 1,2 m a jízdní pruhy mu ustoupí nejvýš o 0,3 m každý; u kolejí stačí 1,2 m mezi tramvají a obrubou (Kolín, Třídvorská; Praha, Bubenské nábřeží). Dřív beze slova zmizel. | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=biketrack` | zapnuto | Cesta OSM jen pro kola (highway=cycleway, foot=no) je v ploše chodníku cyklostezka, i když její čára leží do 1 m vedle plochy (Ostrava, Havlíčkovo nábřeží). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=bikewalk` | zapnuto | Cyklopruh z OSM, na který ve změřené vozovce není místo, leží v širokém chodníku hned za obrubou, když v něm zbude aspoň 2 m (Ostrava, Matiční: mapa počítá jeho dlažbu k chodníku). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=bothways` | zapnuto | Obousměrné vozovce, které stání z modelu nebo čáry z ortofota ubraly pruhy, zůstanou oba směry (krajní pruhy si směr nechají, jediný pruh je pro oba směry). Dřív zbyly vždy první pruhy, tedy jeden směr (Neapol, Corso Secondigliano; Porto, Fernão de Magalhães). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=bridgedeck` | zapnuto | Odhad končí na hraně mostovky. | 2026-11-27 | `evaluation/archive/bridge-water/edge/REPORT.md` |
| `?off=bridgewater` | zapnuto | Voda pod mostem a za krajním chodníkem mostu. | 2026-11-26 | `evaluation/archive/bridge-water/REPORT.md` |
| `?off=brnocycle` | zapnuto | Brno: cyklopruh, který má město mezi realizovanými opatřeními, platí i proti „žádný“ v OSM (Údolní, Tvrdého); jiný údaj OSM má dál přednost. | 2026-12-26 | `docs/countries/CZ.md` |
| `?off=busaxes` | zapnuto | Buspruh z bus:lanes cesty jedné vozovky v ploše vozovky se dvěma jednosměrnými cestami (Manchester Street, Christchurch). | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=busbay` | zapnuto | Zastávkový záliv autobusu u obruby jako pruh BUS: ze značky OSM bus_bay=both\|left\|right na ulici, nebo z čar na ortofotu u zastávky z OSM (úzký kus za čárou u obruby, kus širší než pruh nebo pruh o 1,2 m širší než ostatní; Trenčín, Hodžova, hlášení uživatele 6. 12. 2026). | 2026-12-07 | `docs/profile-derivation.md` |
| `?off=busduo` | zapnuto | Vozovka jen pro autobusy je druhá polovina ulice (bulvár v Paříži). | 2026-11-23 | `evaluation/france/ab/boulevards/REPORT.md` |
| `?off=busleft` | zapnuto | Pruh BUS z lanes:bus\|psv u jednosměrky je tam, kde se jezdí vlevo, od levé obruby. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=busroad` | zapnuto | Vlastní vozovka služební cesty jen pro veřejnou dopravu má pruhy a směr té cesty, ne ulice vedle (Praha, Roztylská). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=busshoulder` | zapnuto | Buspruh z krajnice, kterou omezení šířky pruhu nechalo u obruby. | 2026-11-23 | `evaluation/france/ab/boulevards/REPORT.md` |
| `?off=buswaybus` | zapnuto | Ulice jen pro autobusy (highway=busway, nebo bez aut s povolenou veřejnou dopravou) má v profilu jen z tagů OSM pruh pro autobusy, ne pro auta (Sevilla, Calle Resolana). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=buswaysides` | zapnuto | Autobusová ulice (highway=busway) bez mapy povrchů se odhaduje z ortofota a OSM i s okolím jako jiné ulice (Kodaň, Rantzausgade). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=buswaystreet` | zapnuto | Řez na busway mezi dvěma jednosměrnými vozovkami jedné ulice patří ulici; v jedné vozovce s cestou pro auta a buswayí jsou buspruhy jen na straně buswaye (Van Ness Avenue). | 2026-12-01 | `docs/countries/US.md` |
| `?off=contradir` | zapnuto | Protisměrná stezka nebo pruh pro kola jede proti autům: cycleway:<strana>:oneway=yes\|-1 platí po směru kreslení cesty; obecné cycleway=track\|lane s vlastním protisměrem vlevo je na obou stranách (Kodaň, Bremerholm); pás stezky z mapy bez směru na protisměrné straně jednosměrky dostane protisměr (Roudnice n. L., Budovatelů). | 2026-12-08 | `docs/profile-derivation.md` |
| `?off=countedlanes` | zapnuto | Vedle aut z modelu stačí pruhům 2,5 m (jinak 2,75 m), když OSM počítá dva pruhy a víc (Marseille, Avenue de la Corse: 5,4 m mezi auty, jeden pruh a krajnice místo dvou pruhů). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=cyclebase` | zapnuto | Cyklopruh z OSM pod základní šířkou (hranu mu posunula čára z ortofota) si vezme šířku z přilehlého pruhu širšího než 3 m (Riccarton Road v Christchurchi). | 2026-12-02 | – |
| `?off=dcarterials` | zapnuto | Washington: tepny podle inventáře DDOT a ostrůvky vedle nich. | 2026-11-25 | `evaluation/usa/arterials/REPORT.md` |
| `?off=ddotfit` | zapnuto | Washington: inventář DDOT se věří jen tam, kde se vejde do změřené šířky. | 2026-11-27 | `evaluation/usa/ddot-fit/REPORT.md` |
| `?off=ddotside` | zapnuto | Washington: jediné stání z inventáře DDOT bez strany jde k druhé obrubě, když u první leží jiná cesta ulice (L Street NW). | 2026-12-01 | `docs/countries/US.md` |
| `?off=deadtram` | zapnuto | Tramvajové koleje mimo provoz (OSM railway=disused, disused=tram) se kreslí jen do povrchu tam, kde leží, s popiskem „koleje mimo provoz“; díly ulice nemění (Krakov, Królewska). | 2026-12-26 | `docs/osm.md` |
| `?off=demarks` | zapnuto | Čáry na vozovce z mapy Berlína (Fahrbahnmarkierung_Linie 2014) jako druhá vrstva: zpřesní čáry ortofota, když každá z nich má v mapě protějšek do 0,5 m (čáry navíc jen podle složení vozovky z OSM); kde ortofoto žádné nenajde, projdou stejnými kontrolami jako čáry ortofota. | 2026-12-10 | `docs/orthophoto.md` |
| `?off=demedian` | zapnuto | Dělicí pás Berlína (Trennstreifen) podle materiálu z mapy (15 = zeleň, jinak dělicí pás); u „jiného materiálu“ rozhodne ortofoto nebo trávník OSM. Dřív zpevněná plocha (Müllerstraße: trávník s keři 5,2 m). | 2026-12-10 | `docs/profile-derivation.md` |
| `?off=dualbarrier` | zapnuto | Střední pás mezi dvěma jednosměrnými vozovkami (dualroad) dostane odhadnuté svodidlo jen na rychlé silnici (motorway, trunk nebo rychlost od 70 km/h); ve městě je to spíš ostrůvek nebo zeleň (Bára 2. 12. 2026). Vypnuto: svodidlo všude. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=duallanes` | zapnuto | Vozovka dělené ulice, která je užší, než potřebují dva pruhy z OSM, se rozšíří (dřív až od tří pruhů), i ta druhá (Aarhus, Hasle Ringvej: 4,2 m pro dva pruhy). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=dualroad` | zapnuto | Dvě jednosměrné vozovky nakreslené jako jedna plocha (Panónska cesta): pruhy kolem os, mezi nimi střední pás se svodidlem. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=endcut` | zapnuto | Řez přesně na konci nebo v ohybu cesty se odhaduje z ortofota a OSM jako jinde; dřív se cesta v řezu nenašla a zbyl profil jen z tagů (Vilnius, Žirmūnai). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=estimatedir` | zapnuto | Profil jen z tagů OSM má strany a směry podle toho, kudy cesta v řezu vede; dřív vyšla cesta kreslená proti řezu zrcadlově (Kodaň, Rantzausgade; Sevilla, Calle Resolana). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=evenpair` | zapnuto | Tramvajový pás s dvěma kolejemi, který hrana vozovky rozřízla na díly, kam se tramvaj nevejde, má dvě stejné koleje (Gdaňsk, Aleja Grunwaldzka 5,33 a 1,40 m; Vídeň, Schottenring). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=floorsh` | zapnuto | Počet podlaží z výšky přes sdílenou funkci (floors.js); vypnuto: starý výpočet výška / 3,5. | 2026-11-27 | `evaluation/archive/floors-height/REPORT.md` |
| `?off=furtherroads` | zapnuto | Odhad kreslí i třetí a další jednosměrnou vozovku téže ulice (Katovice, Chorzowska: místní vozovka a dvě hlavní). Dřív jen jednu další, ostatní byly zpevněná plocha. | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=gapfacade` | zapnuto | Řez mezerou mezi dvěma domy končí na jejich uliční čáře, ne za posledním chodníkem (Zvolen, Jozefa Kozáčeka): mezera do 8 m (průchod, ulička), do 20 m, když jí vede cesta z OSM (boční ulice; vjezd k domu ne). Širší mezera bez cesty je zahrada mezi vilami. | 2026-12-04 | `docs/profile-derivation.md` |
| `?off=gapsortho` | zapnuto | Mezery mezi vozovkami mapy povrchů podle ortofota (Toronto, Boston, sdílené). | 2026-11-27 | `evaluation/canada/losses/FIXES.md` |
| `?off=gapswide` | zapnuto | Mezera nad 10 m mezi vozovkami s jiným jménem jsou dvě ulice. | 2026-11-27 | `evaluation/canada/losses/FIXES.md` |
| `?off=gardenbeyond` | zapnuto | Trávník vedle ulice bez mapy povrchů se ukáže až k zahradě, jejíž hranici zná jen katastr (Michalovce, Športová; Zlín, U Hřiště); dřív profil končil u ulice (Bára). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=grbroads` | zapnuto | Vlámská mapa (GRB): pás, ve kterém leží osa další jednosměrné vozovky ulice, je vozovka, ne zpevněná plocha (Antverpy, Groenendaallaan: protější čtyři pruhy). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=greenfence` | zapnuto | Zeleň za ulicí, přes kterou v dosahu vede plot nebo zeď (technická mapa, OSM barrier): profil jde přes zeleň k plotu a okraj je plot, ne zeleň (Praha, Jičínská u vodárny). | 2026-12-13 | `docs/profile-derivation.md` |
| `?off=hatching` | zapnuto | Šrafy (pruhy mezi plnými čarami) v pruzích z ortofota. | 2026-11-27 | `evaluation/orthophoto/REPORT.md` |
| `?off=hedgeroad` | zapnuto | Plot nebo živý plot, za kterým ještě vede vozovka téže ulice (stejné jméno v OSM), není okraj ulice: profil jde dál k domům (Hintham u Den Boschu). | 2026-12-17 | `docs/profile-derivation.md` |
| `?off=indoorway` | zapnuto | Cesta uvnitř budovy nebo na střeše (indoor, service ve vyšším podlaží bez mostu: layer, u uličky parkoviště i level) není ulice řezu. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=islandpath` | zapnuto | Pás mezi dvěma vozovkami, kterým OSM vede stezku pro cyklisty, zůstane stezkou, není to dělicí pás (Praha, Roztylská). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=islandtram` | zapnuto | Zpevněný pruh mezi vozovkami se dvěma kolejemi je tramvajové těleso, ne dělicí pás. | 2026-12-08 | – |
| `?off=kerbbays` | zapnuto | Zálivy stání v obrubách mapy povrchů (Toronto, New York, Boston). | 2026-11-25 | `evaluation/canada/REPORT.md` |
| `?off=kerblane` | zapnuto | Když čáry z ortofota nechají o jeden pruh méně, než počítá OSM, a u jedné obruby zbude krajnice od 1,7 m, je to ten chybějící pruh (odhadnutá obruba byla o půl metru blíž); do 2,5 m mu dají širší pruhy. Dvě stejně široké krajnice u obou obrub: zůstanou pruhy podle pravidel (Værløse, Fiskebækvej: 2,2 + 3,6 + 4,1 + 2,8 m pro čtyři pruhy). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=kerbout` | zapnuto | Odhadnutá obruba ustoupí, když pruhy z OSM nevycházejí na 2,5 m a odhadnutý chodník vedle je širší než 3 m (Colombo Street v Christchurchi). | 2026-12-02 | – |
| `?off=kerbrow` | zapnuto | Řada aut, kterou model vidí na obou stranách obruby z mapy povrchů (nejvýš 2 m za ní), stojí napůl na chodníku, když na něm zbude aspoň 0,9 m; dřív se zahodila (Haag, Van Halewijnlaan; oprava návštěvníka 15. 12. 2026). | 2026-12-16 | `docs/parking.md` |
| `?off=kerbtrack` | zapnuto | Cyklostezka OSM nejvýš 1,5 m uvnitř krajního pruhu, za jehož obrubou je zpevněná plocha aspoň 1,5 m, je ta plocha (Barcelona, Ronda del Guinardó). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=kerbwalk` | zapnuto | Cyklostezka OSM nejvýš 1,5 m uvnitř krajního pruhu, za jehož obrubou je odhadnutý chodník, ve kterém vedle ní zbude aspoň 1,5 m, je pás chodníku u obruby (Lisabon, Fontes Pereira de Melo). Dřív jen zpevněná plocha (kerbtrack). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=lanecount` | zapnuto | Obousměrka se dělí od 4,0 m, kde je počet pruhů známý a u vozovky je stání. | 2026-11-24 | `evaluation/usa/REPORT.md` |
| `?off=laneless` | zapnuto | Vozovka, ze které čáry ortofota udělaly samé krajnice, si nechá pruhy podle pravidel (Espoo, Karvasmäentie: druhá vozovka dělené silnice byla bez pruhu). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=lanepair` | zapnuto | Vyhrazené cyklopruhy po obou stranách obousměrné ulice bez počtu pruhů v OSM, kde se mezi ně nevejdou dva jízdní pruhy, zůstanou oba a uprostřed je jeden pruh pro oba směry (Eindhoven, Hoogstraat). Dřív jeden nebo oba zmizely. | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=lanesbywidth` | zapnuto | Hlavní silnice bez počtu pruhů v OSM: počet pruhů podle šířky vozovky (asi 4 m na pruh), ne jeden nebo dva roztažené s krajnicí; kruhové objezdy ne. Test se schovanými pruhy (193 vozovek, kde OSM pruhy počítá): přesně 71 % proti 30 % dosud. | 2026-12-01 | `docs/profile-derivation.md` |
| `?off=lanesfit` | zapnuto | Odhadnuté obruby (z ortofota nebo modelu) se rozestoupí, když mezi nimi nevycházejí pruhy z lanes=N po 2,75 m a stání či cyklopruhy z OSM; kam to limity dovolí (fasáda, chodník, bez okrajů pěších ploch), k dosahu OSM nebo k obrubě modelu (Eisenhowerstraße ve Welsu, Kent Terrace ve Wellingtonu). | 2026-12-02 | – |
| `?off=lanesparkfirst` | zapnuto | Počet pruhů podle šířky na silnici tertiary: nejdřív se odečte místo na neznačené stání (2 m u každé obruby, kde ho zákonný odhad zkouší), pruhy se počítají ze zbytku (Fable 2. 12. 2026: Nezvalova, Picton Street, Dalton Street). | 2026-12-02 | `docs/profile-derivation.md` |
| `?off=lanespread` | zapnuto | Když čára z ortofota posune vnější hranici skupiny jízdních pruhů (třeba k parkování), posun si pruhy rozdělí poměrně, místo aby ho celý vzal pruh vedle (Vídeň, Czartoryskigasse). | 2026-12-12 | `docs/orthophoto.md` |
| `?off=lanetrack` | zapnuto | Samostatná cyklostezka OSM přes odhadnutý pruh na kraji vozovky se vyřízne na kraj, krajnice a pruhy (do 3 m) ustoupí (Berlín, Müllerstraße: levá vozovka měla místo chráněného cyklopruhu dva pruhy po 4 m). | 2026-12-10 | `docs/profile-derivation.md` |
| `?off=lawlanes` | zapnuto | Zákonné stání čeká na pruhy a auta modelu (lawKerbs, layLaw). | 2026-11-25 | `evaluation/archive/unification/measure2/REPORT.md` |
| `?off=lawnaround` | zapnuto | Široký trávník vedle ulice se ukáže až k plotu, zdi, lesu, poli, zahradě, vodě nebo hřišti v dosahu řezu, s mapou povrchů i bez ní; bez nich profil končí tam, kde trávník začíná, a okraj je zeleň; u lesa a pole platí plot jen do 5 m (Bára). | 2027-01-01 | `docs/profile-derivation.md` |
| `?lawparking=0` | zapnuto | Zákonný odhad stání (podle zákona o provozu státu). | 2026-11-17 | – |
| `?off=levelroads` | zapnuto | Obrubu z ortofota a modelu omezí i souběžná silnice jiné úrovně, která je na snímku vidět (Auckland, Nelson Street: rampa a místní vozovka pod ní splynuly do 22 m s pěti pruhy místo čtyř). Nikdy ne uvnitř vlastních pruhů ulice. | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=linepieces` | zapnuto | Vozovka z čar technické mapy je jen ten kus plochy, kterým vede osa silnice; kus, který přetekl mezerou v čarách na dvůr vedle, vozovka není (Rožnov pod Radhoštěm, Jasanová: 12,9 m). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=livingwidth` | zapnuto | Obytná zóna (living_street) s šířkou z OSM (width) aspoň o 1 m menší než vozovka: pruh zóny podle width, zbytek po stranách dlažba, ne chodník (Bára 4. 12. 2026, Barcelona, Consell de Cent). | 2026-12-04 | `docs/profile-derivation.md` |
| `?off=looseground` | zapnuto | Sypké povrchy podle mapy povrchů: mlat a štěrk, písek, kůra (Nizozemsko, Hamburk, Helsinky) místo běžné dlažby; nizozemský písek, který ortofoto ukazuje holý (světlý, bez zeleně), je písek místo zeleně (Bára 17. 12. 2026). | 2026-12-17 | `docs/countries/NL.md` |
| `?off=mapfill` | zapnuto | Doplnění kolem mapy povrchů: zeleň, chodníky a stání z modelu za koncem mapy. | 2026-11-24 | `evaluation/archive/mapfill-cz/REPORT.md` |
| `?off=mapgaps` | zapnuto | Mezery mezi vozovkami mapy povrchů (Toronto, Boston). | 2026-11-25 | `evaluation/canada/REPORT.md` |
| `?off=medianpark` | zapnuto | Stání, které má OSM u jednosměrné vozovky na straně středního pásu nebo trati, se kreslí i u odhadnutého pásu (Brusel, Avenue de Jette). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=mediantrack` | zapnuto | Cyklostezka OSM vedená odhadnutým středním pásem se do něj vyřízne (Barcelona, Eduard Maristany). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=mediantree` | zapnuto | Strom na dělicím pásu (od 0,9 m) stojí na něm, dřív se vynechal. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=modelproof` | zapnuto | Obruby modelu do 3 m od sebe neplatí, když je mezi oběma hranami na snímku (3–8 m) jeden povrch: vezmou se hrany (Bern, Flugplatzstrasse: 2,4 m, na snímku 4,8 m). | 2027-01-01 | `docs/orthophoto.md` |
| `?off=narrowlane` | zapnuto | Zbytek vozovky pod 1,5 m není jízdní pruh: u kolejí, po kterých se v tom směru jinak nejede, se jede po nich (tramvaj v pruhu), jinak je od 1 m krajnice a užší se přidá k sousedovi (Brno, Merhautova; Berlín, Julie-Wolfthorn-Straße). | 2026-12-08 | `docs/profile-derivation.md` |
| `?off=narrowmodel` | zapnuto | Vozovka z modelu užší než 4 m na obousměrné ulici, kde OSM počítá dva pruhy a víc a obruby z ortofota jsou od sebe aspoň 5 m, neplatí: vezmou se obruby z ortofota (Ferrara, Via Bacchelli: 3,8 m, na snímku asi 9 m). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=nearaxis` | zapnuto | Cesta, kterou řez protíná víckrát (smyčka), má osu v průsečíku nejblíž středu řezu, ne v prvním (Braga: profil vyšel prázdný). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=nzkerbpark` | zapnuto | Nový Zéland: odhad stání z modelu nedává auta na obrubu (stání na chodníku je zakázáno, Road User Rule 6.14); jen ta v jízdní dráze. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=nzlowfloors` | zapnuto | Nový Zéland: dům bez známých podlaží a výšky mimo centra měst (CBD) je nízký, 1 podlaží při velké stopě (hala, obchod), jinak 2; dřív 4 až 5 podlaží z výchozích hodnot vysokých vzhledů. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=oldhouse` | zapnuto | Starý dům, pro který pravidlo státu nevybralo vzhled, má vzhled svého státu (countries/<ISO>.js oldHouse: Haussmann ve Francii, cihlový v Nizozemsku, středomořský na jihu, americký cihlový v Americe), středoevropský činžák jen ve střední Evropě; jinde prostý omítaný (Bára 4. 12. 2026: La Samaritaine v Paříži). Vypnuto: středoevropský činžák všude. | 2026-12-04 | `docs/buildings.md` |
| `?off=oldmap` | zapnuto | Pole nebo les mapy tam, kde odhad našel domy a chodníky, jde za odhad (mapa ještě nepřekreslená). | 2026-11-23 | `docs/profile-derivation.md` |
| `?off=onelanespeed` | zapnuto | Značka rychlosti i u ulice s jediným jízdním pruhem: chybějící maxspeed:lanes se nepočítá jako hodnota jednoho pruhu. | 2026-12-08 | `docs/profile-derivation.md` |
| `?off=onewaydir` | zapnuto | Vozovka jednosměrné ulice, ve které žádná osa OSM neleží, má směr té cesty, když řez neprotíná silnici opačným směrem; dřív měla směr řezu (Vídeň, Vorgartenstraße). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=opposite` | zapnuto | Výběr místa řezu mezi křižovatkami: nejbližší volné místo, ne obslužná cesta. | 2026-11-25 | – |
| `?off=osmhouses` | zapnuto | Budovy z OSM doplňují plochy mapy tam, kde mapa budovy nemá. | 2026-11-27 | `docs/osm.md` |
| `?off=osmpedarea` | zapnuto | Pěší plocha z OSM (highway=pedestrian jako plocha, chodník jako plocha, dlážděné náměstí) je v odhadu chodník a omezuje vozovku; ulice obytná zóna se s ní neslévá do jednoho pruhu. | 2026-12-02 | `docs/orthophoto.md` |
| `?off=osmsides` | zapnuto | Odhad jen z OSM (když selže ortofoto i mapa povrchů) skládá každou stranu podle jejích značek (chodník, cyklostezka, stání a cyklopruh: sidewalk:right, parking:right, cycleway:right, i =separate) a sahá až k prvnímu domu z OSM v dosahu řezu (mezera chodník a zpevněná plocha); dřív jen chodník ze sidewalk=* a pruhy, konce otevřené (Bára 4. 12. 2026, Vídeň, Praterstraße u Tegetthoffova sloupu: dva pruhy a nic víc). | 2026-12-04 | – |
| `?off=osmwalk` | zapnuto | Chodník z OSM za obrubou před domem nad trávníkem mapy. | 2026-11-16 | `docs/profile-derivation.md` |
| `?off=otherstreet` | zapnuto | Upozornění „řez vede křižovatkou“ u jiné ulice šikmo v profilu. | 2026-11-25 | `docs/decisions.md` |
| `?off=palace` | zapnuto | Palác a zámek (OSM building=palace, castle) jako vlastní vzhled: kamenné průčelí, podlaží 5,6 m, vysoká okna, břidlicová střecha; dřív malý dům se sedlovou střechou (Louvre v Rue de Rivoli, Bára 7. 12. 2026). | 2026-12-07 | `docs/buildings.md` |
| `?off=parcelend` | zapnuto | Profil skončí, kde řez opustí parcely ulice a plot v mapě není. Plochy ulice (vozovka, chodník, stání, cyklostezka) a co leží mezi nimi a vozovkou zůstanou celé, pás zeleně do 4 m u vozovky taky; zeleň se odřízne jen na zahradě nebo pozemku domu; voda do 3 m za hranicí profil neukončí. Parcely ulice: Česko RÚIAN (silnice, ostatní komunikace, dopravní plocha, zeleň), Německo ALKIS (Straßenverkehr, Weg, Platz; Hamburk, Dolní Sasko, Severní Porýní-Vestfálsko), bez druhu (parcely, na kterých leží plochy ulice) Slovensko ÚGKK, Berlín, Braniborsko, Francie, Španělsko, Nizozemsko, Washington; New York MapPLUTO s druhem. Praha, Vilová: předzahrádka vily na vlastní parcele. | 2026-12-13 | `docs/profile-derivation.md` |
| `?off=parcelgreen` | zapnuto | Kde pod vozovkou v řezu neleží žádná parcela (katastr veřejné ulice nezapisuje: Francie, Španělsko, New York), je parcela za plochami ulice cizí pozemek i se zelení (předzahrádka): profil na její hranici skončí. Pozná se z řezu, platí ve všech státech. Montreuil, Avenue de la République. | 2026-12-15 | `docs/profile-derivation.md` |
| `?off=parcelhouse` | zapnuto | Kde katastr nemá druh pozemku (Slovensko, Berlín, Braniborsko, Francie, Španělsko, Nizozemsko, Washington), je parcela s domem (aspoň 2 m domu podél řezu) pozemek domu: zeleň na ní se odřízne jako zahrada. | 2026-12-13 | `docs/profile-derivation.md` |
| `?off=parcelplot` | zapnuto | Zeleň na cizí parcele, která podél ulice měří nejvýš 40 m a na které nebo u které stojí malý dům (rodinný nebo řadový: dotýkající se budovy OSM dohromady do 1200 m², žádná bytový dům ani přes 3 podlaží), je pozemek domu (předzahrádka), ne veřejný pás zeleně: profil na její hranici skončí. Zeleň u panelových domů a pás u dráhy zůstanou. Ve všech státech s parcelami, s druhem pozemku i bez. | 2026-12-15 | `docs/profile-derivation.md` |
| `?off=parkbay` | zapnuto | Plocha parkoviště podél ulice do 7,5 m hloubky a aspoň 20 m délky (záliv kolmého stání) je stání ulice, ne samostatné parkoviště (Michalovce, Okružná; Fable 2. 12. 2026). | 2026-12-02 | `docs/parking.md` |
| `?off=parkedtrack` | zapnuto | Cyklostezka OSM ve stání u obruby nebo do 1,5 m za ním leží mezi stáním a chodníkem; šířku jí dá odhadnutý chodník, kterému zbude aspoň 1,5 m (Wellington, Molesworth Street). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=parkrows` | zapnuto | Plocha parkoviště se dělí na řady stání (5 m) a uličky (6 m), podle uliček parking_aisle z OSM, jinak se střídají (Christchurch, Lipsko). | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=parkshare` | zapnuto | Oprava stání z modelu u zákonného pruhu. | 2026-11-24 | `evaluation/archive/unification/slovakia-parking/REPORT.md` |
| `?off=parkstrip` | zapnuto | Zpevněný pás odhadu široký 2,0–2,8 m mezi obrubou vozovky a chodníkem nebo stezkou je podélné stání (německé Parkstreifen, Lüchower Straße), ve městě a kde zákon státu stání u obruby připouští. | 2026-12-04 | `docs/parking.md` |
| `?off=parktrack` | zapnuto | Pás parkování z mapy povrchů (nejvýš 4 m), kterým vede samostatná cyklostezka OSM (highway=cycleway) a do 2 m od ní není jiný cyklistický pás, je ta stezka i s odstupem (Washington, L Street: chráněný cyklopruh u severní obruby; hlášení návštěvníka 14. 12. 2026). | 2026-12-14 | `docs/profile-derivation.md` |
| `?off=pathinwalk` | zapnuto | V ploše chodníku přes 8 m, kde vede chodník a vedle něj společná stezka z OSM, je stezka vlastní část se šířkou z OSM (jinak 4 m); dřív rozhodla první cesta (Auckland, Hamer Street). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=pathjoin` | zapnuto | Cyklostezka, která se k ulici připojuje nebo ji kříží v bodě její osy, odsune kliknutý řez o 6 m jako přechod (Amsterdam, Prinses Irenestraat: řez vedl podél stezky, pásy 7,7 m). | 2026-12-09 | `docs/profile-derivation.md` |
| `?off=pathsides` | zapnuto | Řez stezkou, chodníkem nebo schody, kde není mapa povrchů, ukazuje i okolí: domy, zeleň a cesty vedle; dřív jen samotnou stezku (Bára). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=peakbus` | zapnuto | Stání u obruby, které je podle OSM v některých hodinách pruhem BUS (lanes:psv\|bus:<směr>:conditional), má popisek „Parkování, ve špičce BUS“ a hodiny v datech řezu. Washington, 16th Street NW. | 2026-12-15 | `docs/profile-derivation.md` |
| `?off=pedzone` | zapnuto | Pěší zóna je chodník (kreslí se s lidmi a stromy jako chodník). | 2026-11-17 | – |
| `?off=pedzonelane` | zapnuto | Pruh v pěší zóně (highway=pedestrian) se jmenuje Pěší zóna a kreslí se v něm lidé, ne auto (Fable 2. 12. 2026, Brno, Květinářská). | 2026-12-02 | `docs/decisions.md` |
| `?off=pedzonetrees` | zapnuto | Stromy v pěší zóně (highway=pedestrian) stojí i v pruzích a krajnicích odhadu, z nichž se pak stane chodník zóny; dřív se zahodily (Bára 4. 12. 2026, Brusel, boulevard Anspach). | 2026-12-04 | `docs/profile-derivation.md` |
| `?off=photolanes` | zapnuto | Vedle cyklopruhu nebo pruhu BUS čáry z ortofota nepřidají pruh nad počet, který uvádí OSM: kus navíc bývá šrafování nebo záliv (Praha, Ocelkova a Za Viaduktem). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=platformarea` | zapnuto | Nástupiště zastávky mapované jako plocha (highway=platform) je díl nástupiště, ne zeleň; zbytky vedle něj se k němu přidají. | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=platformbelow` | zapnuto | Nástupiště s layer nebo level pod nulou je pod zemí, i když nemá tunnel. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=plotgarden` | zapnuto | Soukromý pozemek domu z mapy povrchů (erf z BGT) na konci profilu u malého domu (půdorys do 150 m²), široký aspoň 3 m, je předzahrádka; užší a u bytových domů zůstává zpevněná plocha (Amersfoort, Vermeerstraat; opravy návštěvníků 15. 12. 2026). | 2026-12-16 | `docs/countries/NL.md` |
| `?off=railbike` | zapnuto | Značený cyklopruh u kolejí, kde mezi kolejemi a obrubou nebo stáním zbývá méně než 3 m: zbytek je cyklopruh a auta jedou po kolejích (Brno, Údolní). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=railing` | zapnuto | Zábradlí mostu na okraji ulice na mostě. | 2026-11-27 | `evaluation/archive/bridge-water/edge/REPORT.md` |
| `?off=raillanes` | zapnuto | Vozovka vedle samostatného tramvajového pásu nemá pruhy, které OSM označuje jako pruhy s kolejemi, kam auta nesmějí (railway:lanes, access:lanes); dřív byly navíc vedle pásu jako pruh BUS (Brno, Křenová a Lidická). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=railplace` | zapnuto | Koleje a tramvaj se kreslí tam, kde v pruhu leží, ne v jeho středu (pruh zčásti z kolejí a zčásti z volného místa). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=railway` | zapnuto | Železniční kolej z OSM vedle ulice jako štěrkové lože. | 2026-11-27 | `docs/rail.md` |
| `?reach=0` | zapnuto | Strana, kterou uživatel natáhl, pokračuje za poslední cestu nebo chodník. | 2026-11-27 | – |
| `?off=refpair` | zapnuto | Druhá polovina dělené ulice se pozná i pod jiným jménem, když má stejné číslo silnice (ref) a třídu a jede opačně (Brusel, Avenue Franklin Roosevelt a Chaussée de La Hulpe, obojí R22). Dřív jen stejné jméno, protější vozovka byla zpevněná plocha. | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=ridgeoutside` | zapnuto | Činžovní dům se sedlovou střechou: hřeben za okrajem obrázku, v pruhu taškový svah s vikýřem (štít zakrývá soused) a sklon 33°; dřív štít s hřebenem 3 m od fasády a volským okem, s nímž dům vypadal 6 m hluboký (Bára 2. 12. 2026). | 2026-12-02 | `docs/illustrations.md` |
| `?off=roadinwalk` | zapnuto | Plocha „chodník“, jejímž vnitřkem vede řezaná ulice bez vlastní vozovky, je u ní vozovka v šířce pruhů z OSM, zbytek zůstane chodníkem (Plzeň, Kaplířova v technické mapě ČÚZK). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=roadtracks` | zapnuto | Cyklostezky z OSM ve vozovce mapy povrchů (Toronto, New York, Boston). | 2026-11-25 | `evaluation/canada/REPORT.md` |
| `?off=roofwalk` | zapnuto | Chodník, který OSM vede jako vlastní cestu 1–5 m uvnitř obrysu prvního domu (obrys střechy s přesahem nad chodníkem; Adelaide Road ve Wellingtonu, chodník 0,35 m místo 3 m): fasáda je až půl chodníku za jeho čarou a úsek pod obrysem je chodník. Ne u podloubí a průchodů z OSM. | 2026-12-07 | `docs/profile-derivation.md` |
| `?off=roomylane` | zapnuto | Vozovka se dvěma a více pruhy, kde i při běžném stropu zbývá krajnice: pruhy 3,75 m (medián čar na ortofotu v takových ulicích), zbytek krajnice, ne pruhy 4–4,5 m (Varšava, Marszałkowska). | 2026-12-17 | `docs/profile-derivation.md` |
| `?off=rowfloors` | zapnuto | Dům v zahraničí, o kterém OSM neví nic (bez podlaží, výšky, roku, střechy, druhu): 2 podlaží pod okapem v řídké zástavbě, jinak 3, a střecha nad nimi, ne 5 (house-looks.js unknownFloors). | 2026-11-30 | `evaluation/row-houses/REPORT.md` |
| `?off=ruianhouses` | zapnuto | Budovy odhadu z RÚIAN, z OSM jen tam, kde RÚIAN žádnou nemá. | 2026-11-23 | `docs/profile-derivation.md` |
| `?off=segwide` | zapnuto | Dělená stezka (segregated=yes) bez šířky v pásu širším než 6 m: část pro kola 2 m (jednosměrná) nebo 2,5 m, zbytek chodník; dřív půlka celého pásu (Havířov, tř. Osvobození: 7 + 7 m). | 2026-12-09 | `docs/profile-derivation.md` |
| `?off=separation` | zapnuto | Oddělovač cyklopruhu z OSM (cycleway:*:separation): sloupek, zebra, zebra se sloupkem, nízký obrubník, truhlík, směrovací deska, sloupek (bollard) nebo betonové a ocelové svodidlo na okraji cyklopruhu u jízdního pruhu; čáry, odstup a stání nic (Bára 7. 12. 2026). | 2026-12-07 | `docs/illustrations.md` |
| `?off=servicelanes` | zapnuto | Obslužná silnice, které OSM dává dva a více pruhů (highway=service, lanes) a vozovka jim šířkou odpovídá, má pruhy, ne obslužnou komunikaci 5,5 m (Praha, Fajtlova). | 2027-01-02 | `docs/profile-derivation.md` |
| `?off=serviceroads` | zapnuto | Obslužné cesty u řezu jako křižovatky. | 2026-11-25 | `evaluation/archive/unification/AUDIT.md` |
| `?off=shelterpaved` | zapnuto | Úsek odhadu mezi obrubou a chodníkem (nebo domem), ve kterém stojí přístřešek zastávky z OSM (do 5 m od řezu podél ulice), je zpevněná plocha, i když je snímek podél ulice zelený (Trenčín, Hodžova; hlášení uživatele 6. 12. 2026). | 2026-12-07 | `docs/profile-derivation.md` |
| `?off=shoulderlane` | zapnuto | Když čáry z ortofota nechají z více pruhů obousměrné vozovky jediný a vedle něj krajnici širokou jako pruh (od 2,5 m), je ta krajnice druhý pruh se změřenou šířkou; je-li širší než pruh, zůstanou pruhy podle pravidel (Milán, Longanesi: pruh 3,1 a krajnice 3,8 m). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=slipbike` | zapnuto | Dvě jednosměrné cesty OSM stejným směrem v jedné vozovce (ulice a její odbočovací větev): cyklopruh jedné z nich na straně druhé leží mezi nimi, zbytek šířky je šrafovaný ostrůvek (Praha, nábřeží Kapitána Jaroše). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=slivers` | zapnuto | Pás pod 0,7 m (chodník, stromořadí, zeleň) mezi dvěma díly se připojí k sousedovi, který dává smysl (Karangahape Road). | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=stoopfit` | zapnuto | Schody před americkým domem (brownstone, řadový dům) nechají na chodníku aspoň 1,5 m volných: užší stupně (nejméně 18 cm), a když se ani tak nevejdou, schodiště otočené podél fasády (Bára 2. 12. 2026: v New Yorku zasahovaly skoro přes celý chodník). | 2026-12-02 | `docs/house-types-north-america.md` |
| `?off=stopfar` | zapnuto | Zastávka z OSM do 50 m podél ulice (dřív 15 m): krajnici z ortofota u její obruby, širokou jako záliv (2,5–4 m), kreslí jako zastávkový záliv; pruhy zůstávají, jak je ortofoto přečetlo (Praha, Bubenečská: zastávkový pruh přes 50 m). | 2026-12-12 | `docs/orthophoto.md` |
| `?off=streetaround` | zapnuto | Ulice bez mapy povrchů končí na straně bez domu u poslední části ulice, je-li za ní podle ortofota zeleň, okraj se kreslí jako zeleň; trávník až k lesu, poli nebo vodě se ukáže. Dřív okraj bez zeleně a 2 m plochy navíc (Bára). | 2027-01-01 | `docs/profile-derivation.md` |
| `?off=taggedwalk` | zapnuto | Úzký pás od obruby k domu, ve kterém model žádný chodník nevidí, ale OSM ho na té straně má, je chodník, ne zeleň (Lublaň, Dunajska cesta). | 2026-12-26 | `docs/profile-derivation.md` |
| `?off=tallnew` | zapnuto | Dům s 8 a více podlažími bez známého roku stavby je novější dům (podle pravidla domů s plochou střechou: poválečný, panelový, moderní), ne činžák: činžák 19. století má nejvýš 6 podlaží, s vestavbou v podkroví 7 (Bára 4. 12. 2026, Vídeň, Praterstraße). Vzorek: 15 z 613 domů na konci řezu, 7podlažní vídeňské (29,5–30,5 m) zůstávají činžáky. | 2026-12-04 | `evaluation/tallnew-count.mjs` |
| `?off=trackaxis` | zapnuto | Cyklostezka z OSM přes osu mapy povrchů. | 2026-11-27 | `evaluation/canada/losses/FIXES.md` |
| `?off=trackgap` | zapnuto | Cyklostezka z OSM do 0,6 m od obruby k ní dosedá: pruh „chodníku“ 0,35 m mezi obrubou a cyklostezkou se nekreslí (Wellington, Adelaide Road). | 2026-12-02 | `docs/countries/NZ.md` |
| `?off=trackreach` | zapnuto | Řez neskončí na širokém trávníku, když má ulice v OSM na té straně cyklostezku (cycleway:<strana>=track) a ta leží za ním v dosahu řezu (Bohumín, Šunychelská). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=tracksign` | zapnuto | Plocha „cyklostezka“ z mapy povrchů je společná stezka, když ji tak značí OSM (foot=designated, segregated=no), a chodník, když je cesta OSM jen pro chodce; má-li mapa plochu cyklostezky a chodníku hned vedle sebe, platí mapa (Plzeň, Šafaříkovy sady; Praha, K Hrnčířům). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=trambranch` | zapnuto | Odbočující koleje u přímé dvojkolejky se nepočítají (dřív se slily do jedné). | 2026-12-08 | – |
| `?off=tramhalves` | zapnuto | Vozovky po obou stranách tramvajového tělesa dostanou jen pruhy svého směru a značky vnější strany. | 2026-12-08 | – |
| `?off=tramlanecount` | zapnuto | Vedle kolejí ve vozovce se nekreslí víc pruhů směru, než počítá OSM (lanes:forward / backward). | 2026-12-08 | – |
| `?off=tramleft` | zapnuto | Kde se jezdí vlevo, jezdí vlevo i tramvaje na dvoukolejném tělese. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=trampairaxis` | zapnuto | Jedna osa mapy uprostřed dvoukolejky (Ostrava) znamená obě koleje z OSM. | 2026-12-08 | – |
| `?off=tramsnap` | zapnuto | Koleje tramvaje bez změřených os se přitáhnou k tělesu. | 2026-11-18 | `evaluation/germany/tramsnap/REPORT.md` |
| `?trim=0` | zapnuto | Kde pasport města má vozovku pod středem řezu, vozovky, které DTM jen hádá kolem ní, se ořežou (overlay.js). | 2026-11-26 | – |
| `?off=tunnelroads` | zapnuto | Silnice a cesty v tunelu pod ulicí se do řezu nepočítají. | 2026-12-08 | – |
| `?off=tunneltracks` | zapnuto | Koleje v tunelu pod ulicí se nekreslí. | 2026-11-25 | `evaluation/canada/review/results/score.md` |
| `?off=undertrack` | zapnuto | Dráha v obrázku technické mapy ČÚZK se ptá na typ plochy: metro pod ulicí se v něm kreslí přes její vozovku a chodníky (Praha, Wilsonova u Muzea: vozovka 1,65 m místo asi 13 m). | 2027-01-02 | `docs/countries/CZ.md` |
| `?off=unknownhouse` | zapnuto | Konec řezu bez domu v OSM přebírá údaje nejbližšího domu do 25 m (v sevřeném městě činžák jako sousedé, v zahradní čtvrti rodinný dům); dům, o kterém nic nevíme (ani soused, ani registr), se kreslí jako drobný dvoupatrový rodinný dům, ne pětipatrový činžák (Bára 4. 12. 2026; St. Pölten, Waldstraße; Villach, Kaigasse). | 2026-12-04 | `docs/buildings.md` |
| `?off=usparkroads` | zapnuto | USA: odhad stání u obruby i na třídách tertiary, secondary, primary (praxe a pravidla NYC). | 2026-12-01 | `docs/countries/US.md` |
| `?off=viaduct` | zapnuto | Klik na dálnici na estakádě, pod níž vede souběžná ulice, patří ulici, a pruhy cesty nad ní se do její vozovky nepočítají (Melbourne, Footscray Road pod West Gate Tunnel). | 2026-12-25 | `docs/profile-derivation.md` |
| `?off=walkinhalf` | zapnuto | Vozovka vedle tramvajového pásu uprostřed ulice, kterou mapa povrchů kreslí až k domům a ve které OSM vede chodník: pruhy, které OSM v tom směru počítá mimo koleje, leží u pásu, zbytek je chodník (Brno, Křenová; dřív celá chodník). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=walktree` | zapnuto | Strom na úzkém jediném chodníku stojí na něm a nenahradí ho stromořadím. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?off=wayslanes` | zapnuto | Vedle kolejí nejvýš tolik jízdních pruhů, kolik jich počítají jednosměrné cesty OSM ve vozovce; dřív jen podle šířky (Praha, nábřeží Kapitána Jaroše). | 2026-12-31 | `docs/profile-derivation.md` |
| `?off=widepath` | zapnuto | Zpevněná plocha z mapy povrchů, kterou vede jediná stezka OSM: cyklostezka přes 6 m a společná stezka přes 8 m má jen šířku z OSM (jinak 2–2,5 a 4 m), zbytek je chodník (Milán, Via Dezza: stezka 15,5 m). | 2026-12-22 | `docs/profile-derivation.md` |
| `?off=yardlanes` | zapnuto | Plocha vozovky, kterou v řezu neprochází žádná silnice z OSM, je zpevněná plocha, ne ulice s pruhy, když vlastní vozovka ulice leží jinde a všechny její pruhy se do ní vejdou (Brno, Těžební: dvůr u garáží dostal tři pruhy ulice). | 2027-01-02 | `docs/profile-derivation.md` |
| `?off=zones` | zapnuto | Lidé a vozidla v pruzích obytné, sdílené zóny a cyklistické ulice, jednolitá plocha sdíleného prostoru. | 2026-11-29 | `evaluation/zones/REPORT.md` |

## Zdroje dat (67)

Zdroj dat nebo mapa povrchů města; `?<id>=0` ho vynechá, u vypnutých `?<id>=1` zapne.

| Vypínač | Výchozí | Co dělá | Od | Měření nebo zpráva |
|---|---|---|---|---|
| `?aachen=0` | zapnuto | Mapa povrchů Cách (WFS města). | 2026-11-17 | `evaluation/germany/ab/REPORT.md` |
| `?aarbyg=0` | zapnuto | Budovy Aarhusu z BBR (CC BY 4.0). | 2026-11-23 | `evaluation/denmark/buildings-ab/REPORT.md` |
| `?agea=0` | zapnuto | Itálie, San Marino, Vatikán: ortofoto AGEA 2022–2024 (CC BY 4.0, dlaždice do úrovně 18, asi 45 cm) tam, kde město nemá vlastní; ?agea=1 přednostně před ortofoty měst, ?agea=none Itálie bez ortofota (srovnání). | 2026-12-18 | `evaluation/italy/agea/REPORT.md` |
| `?av=0` | zapnuto | Švýcarsko: plochy z úředního vyměřování (Amtliche Vermessung). | 2026-11-17 | `evaluation/switzerland/ab/REPORT.md` |
| `?avcanton=0` | zapnuto | Švýcarsko: plochy přímo ze služeb kantonů (Curych, Basilej-město, Uri), když geodienste.ch odmítne (mimo Švýcarsko a sousedy). | 2026-12-26 | `docs/countries/CH.md` |
| `?bag=0` | zapnuto | Nizozemsko: budovy BAG a 3D BAG. | 2026-11-20 | `evaluation/netherlands/ab/BUILDINGS.md` |
| `?bdtopo=0` | zapnuto | Francie: budovy BD TOPO (podlaží, výška). | 2026-11-22 | – |
| `?berlin=0` | zapnuto | Mapa povrchů Berlína. | 2026-11-17 | `evaluation/germany/ab/REPORT.md` |
| `?bgt=0` | zapnuto | Nizozemsko: mapa povrchů BGT (PDOK). | 2026-11-20 | `evaluation/netherlands/ab/REPORT.md` |
| `?bo2026=1` | vypnuto | Boloňa: ortofoto 2026 z dlaždic města (Comune di Bologna, ODbL, úroveň 20, asi 10 cm) místo snímku 2023 z WMS regionu (?bo2026=1; soudce 3 lepší : 4 horší, proto vypnuté; mapa ho ukazuje). | 2026-12-18 | `evaluation/italy/bologna-2026/REPORT.md` |
| `?bologna=1` | vypnuto | Mapa povrchů Boloně (plochy silnic jsou celé uliční prostory). | 2026-11-23 | `evaluation/italy/ab/REPORT.md` |
| `?bolognahouses=0` | zapnuto | Výšky budov Boloně. | 2026-11-23 | `evaluation/italy/ab/REPORT.md` |
| `?bordeaux=1` | vypnuto | Mapa povrchů Bordeaux (dp_usage_s). | 2026-12-27 | `evaluation/new-surface-maps/REPORT.md` |
| `?boston=0` | zapnuto | Mapa povrchů Bostonu (dlaždice z Street Edges a Sidewalk Inventory). | 2026-11-26 | `evaluation/usa/boston/REPORT.md` |
| `?bostonhouse=0` | zapnuto | Budovy Bostonu s podlažími. | 2026-11-26 | `evaluation/usa/boston/REPORT.md` |
| `?cama=0` | zapnuto | Washington: domy z CAMA (podlaží, rok). | 2026-11-25 | `evaluation/north-america-art/cama` |
| `?cambridge=0` | zapnuto | Mapa povrchů Cambridge (MA). | 2026-11-26 | `evaluation/usa/boston/REPORT.md` |
| `?catastro=0` | zapnuto | Španělsko: budovy z katastru. | 2026-11-23 | – |
| `?chchpark=0` | zapnuto | Christchurch: stání na ulici z otevřených dat Christchurch City Council (jako parking tagy ulice). | 2026-12-02 | `evaluation/new-zealand/REPORT.md` |
| `?dc=0` | zapnuto | Washington: mapa povrchů Planimetrics 2023. | 2026-11-25 | `evaluation/usa/fresh/REPORT.md` |
| `?ddot=0` | zapnuto | Washington: inventář DDOT Roadway SubBlock (pruhy, stání, cyklopruhy). | 2026-11-27 | `evaluation/usa/REPORT.md` |
| `?dls=0` | zapnuto | Kypr: budovy z DLS s podlažími. | 2026-11-23 | `evaluation/cyprus/REPORT.md` |
| `?edges=0` | zapnuto | Čáry map povrchů jako kandidáti obrub (Belgie GRB a PICC, Slovensko). | 2026-11-16 | `evaluation/belgium/ab/REPORT.md` |
| `?erfurt=1` | vypnuto | Mapa povrchů Erfurtu (Stadtgrundkarte). | 2026-12-27 | `evaluation/new-surface-maps/REPORT.md` |
| `?espoo=0` | zapnuto | Mapa povrchů Espoo (InfStreet). | 2026-12-27 | `evaluation/new-surface-maps/REPORT.md` |
| `?etak=0` | zapnuto | Estonsko: budovy ETAK s výškou. | 2026-11-23 | `evaluation/estonia/REPORT.md` |
| `?foral=0` | zapnuto | Baskicko a Navarra: budovy z foralních katastrů (?foral=1 všechny čtyři, ?foral=nc,gi jmenované). | 2026-11-23 | `evaluation/spain/foral-ab/REPORT.md` |
| `?grpk=0` | zapnuto | Litva: obrysy budov GRPK, které ukončují řez u fasády. | 2026-11-24 | `evaluation/lithuania/REPORT.md` |
| `?gurs=0` | zapnuto | Slovinsko: budovy z katastru GURS. | 2026-11-23 | `evaluation/slovenia/ab/REPORT.md` |
| `?hamburg=0` | zapnuto | Mapa povrchů Hamburku. | 2026-11-17 | `evaluation/germany/ab/REPORT.md` |
| `?helsinki=0` | zapnuto | Mapa povrchů Helsinek (YLRE). | 2026-11-23 | `evaluation/finland/ab3/REPORT.md` |
| `?hkibuild=0` | zapnuto | Helsinky: budovy z registru města. | 2026-11-23 | `evaluation/finland/buildings-ab/REPORT.md` |
| `?hkihouses=0` | zapnuto | Helsinky: obrysy budov registru. | 2026-11-24 | `evaluation/finland/buildings-ab/REPORT.md` |
| `?kbhbyg=0` | zapnuto | Kodaň: budovy Københavns Kommune (stáří, podlaží). | 2026-11-23 | `evaluation/denmark/buildings-ab/REPORT.md` |
| `?kbhkant=0` | zapnuto | Kodaň: okraje vozovek GeoDanmark (vejkant) jako kandidáti obrub. | 2026-11-23 | `evaluation/denmark/ab/REPORT.md` |
| `?kbhpark=0` | zapnuto | Kodaň: parkovací plochy města. | 2026-11-23 | `evaluation/denmark/ab/REPORT.md` |
| `?krakow=1` | vypnuto | Kraków: mapa povrchů MSIP (pravidla města chtějí písemný souhlas správce). | 2026-11-21 | `evaluation/archive/licences/REPORT.md` |
| `?lombardia=0` | zapnuto | Lombardie: mapa povrchů (DBT). | 2026-11-24 | `evaluation/italy/lombardia/REPORT.md` |
| `?mapillary=0` | zapnuto | Fotka z ulice z Mapillary tam, kde Mapy.com nemají panoramata (mimo Česko); tlačítko jen u řezu, kde je fotka do 40 m (Bára 4. 12. 2026). | 2026-12-04 | – |
| `?melbourne=0` | zapnuto | Mapa povrchů Melbourne (Road segments, with surface type, City of Melbourne, CC BY 4.0). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?melbournecafe=0` | zapnuto | Melbourne: zahrádky kaváren u domu podle sčítání míst k sezení (CLUE). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?melbournefloors=0` | zapnuto | Melbourne: podlaží, rok a užití domů ze sčítání budov (CLUE) před výškou. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?melbournehouse=0` | zapnuto | Podlaží domů Melbourne z výšek 2023 Building Footprints. | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?melbournepark=0` | zapnuto | Melbourne: stání na ulici z evidence parkovacích míst (On-street Parking Bays). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?melbournepoints=0` | zapnuto | Melbourne: stromy a mobiliář města (Urban Forest, Street furniture). | 2026-12-17 | `evaluation/australia/REPORT.md` |
| `?nyc=0` | zapnuto | Mapa povrchů New Yorku (NYC Planimetric Database). | 2026-11-26 | `evaluation/usa/nyc/REPORT.md` |
| `?nychouse=0` | zapnuto | Budovy New Yorku z obrysů téže služby. | 2026-11-26 | `evaluation/usa/nyc/REPORT.md` |
| `?paris=0` | zapnuto | Paříž: mapa povrchů (Plan de voirie, ODbL). | 2026-11-22 | `evaluation/france/ab/REPORT.md` |
| `?parisparking=0` | zapnuto | Paříž: stání z evidence parkovacích míst. | 2026-11-23 | `evaluation/france/ab/boulevards/REPORT.md` |
| `?passport=0` | zapnuto | Slovensko: pasporty měst (Bratislava, Žilina, Banská Bystrica). | 2026-11-16 | `evaluation/slovakia/ab/REPORT.md` |
| `?ryhti=0` | zapnuto | Finsko: budovy z registru Ryhti. | 2026-11-23 | `evaluation/finland/buildings-ab/REPORT.md` |
| `?salzburg=0` | zapnuto | Salcburk: zákaz zastavení a stání z katastru značek. | 2026-11-16 | – |
| `?sf=0` | zapnuto | Mapa povrchů San Franciska (DataSF a SFMTA). | 2026-11-26 | `evaluation/usa/sf/REPORT.md` |
| `?sfcurb=0` | zapnuto | San Francisco: stání z digitální obruby SFMTA. | 2026-11-26 | `evaluation/usa/sf/REPORT.md` |
| `?sfhouse=0` | zapnuto | San Francisco: podlaží z výšek obrysů budov. | 2026-11-26 | `evaluation/usa/sf/REPORT.md` |
| `?symbols=0` | zapnuto | Bratislava: symboly druhů ploch technické mapy. | 2026-11-16 | `evaluation/slovakia/ab/REPORT.md` |
| `?tallinn=0` | zapnuto | Mapa povrchů Tallinnu. | 2026-11-23 | `evaluation/estonia/ab/REPORT.md` |
| `?tampere=1` | vypnuto | Mapa povrchů Tampere (locus). | 2026-12-27 | `evaluation/new-surface-maps/REPORT.md` |
| `?toronto=0` | zapnuto | Mapa povrchů Toronta (OGL – Toronto). | 2026-11-25 | `evaluation/canada/REPORT.md` |
| `?torontohouse=0` | zapnuto | Domy Toronta z mapy. | 2026-11-25 | `evaluation/canada/REPORT.md` |
| `?turku=0` | zapnuto | Mapa povrchů Turku a Kaariny (Katualueet). | 2026-12-27 | `evaluation/new-surface-maps/REPORT.md` |
| `?vilnius=1` | vypnuto | Vilnius: topografické plochy 1 : 500 (licence neuvedená). | 2026-11-24 | `evaluation/lithuania/REPORT.md` |
| `?wbn=0` | zapnuto | Flandry: Wegenbouwkundige Noodzaak (WBN) z GRB. | 2026-11-24 | `evaluation/belgium/ab-wbn/REPORT.md` |
| `?wcckerb=0` | zapnuto | Wellington: čáry obrubníků Wellington City Council (Kerb) jako kandidáti obrub. | 2026-12-01 | `evaluation/new-zealand/REPORT.md` |
| `?wien=0` | zapnuto | Vídeň: Flächen-Mehrzweckkarte (FMZK). | 2026-11-16 | `evaluation/austria/ab/REPORT.md` |
| `?zaragoza=0` | zapnuto | Zaragoza: mapa povrchů (dlažby 2017). | 2026-11-23 | `evaluation/spain/ab/REPORT.md` |
| `?zbgis=0` | zapnuto | Slovensko: plochy a šířky ze ZBGIS. | 2026-11-16 | `evaluation/slovakia/REPORT.md` |

## Volby uživatele a srovnávací přepínače (9)

Jazyk, město, odkud číst OSM, sítě pod zemí a srovnávací přepínače.

| Vypínač | Výchozí | Co dělá | Od | Měření nebo zpráva |
|---|---|---|---|---|
| `?aimodel=<soubor>` | `street` | Jiný soubor modelu obrub v ai/ (srovnání menšího modelu na týchž řezech). | 2026-11-19 | `evaluation/orthophoto/REPORT.md` |
| `?city=<id>` | `podle místa řezu` | Stará adresa města (/brno/ …) otevře mapu nad ním. | 2026-11-10 | – |
| `?gable=0|1|full` | `zapnuto, uříznutý štít` | Obrys štítu u štítových domů: 0 vypne, full celý souměrný, 1 i u ostatních vzhledů. | 2026-11-23 | `evaluation/archive/regional-buildings/REPORT.md` |
| `?lang=<jazyk>` | `podle prohlížeče` | Jazyk rozhraní (cs, sk, en, de a další); platí pro tuto návštěvu (kartu) a z adresy zmizí; natrvalo se pamatuje jen volba v nabídce (Fable 1. 12. 2026). | 2026-11-12 | – |
| `?networks=1` | `vypnuto` | Zapne sítě pod zemí (Praha), dokud je uživatel nevypne. | 2026-11-12 | – |
| `?ortho=0` | `zapnuto` | Pruhy a krajnice z čar na ortofotu; vypnuto: profil z pravidel. | 2026-11-11 | – |
| `?osm=r2|pack` | `web: R2, lokálně dlaždice` | Odkud se čtou balíky OSM (R2, soubory lokálního serveru). | 2026-11-16 | `evaluation/osm-r2/REPORT.md` |
| `?surfacemap=0` | `zapnuto` | Odhad z ortofota a OSM i tam, kde odpovídá technická mapa (porovnání obou). | 2026-11-18 | – |
| `?units=m|ft` | `podle státu (USA stopy, jinde metry)` | Jednotky šířek v profilu: m metry, ft stopy (Bára 2. 12. 2026, podnět z Redditu). | 2026-12-02 | – |

## Pokusy (vypnuté, čekají na rozhodnutí) (1)

Funkce, které zatím nic nevyhrálo; v kódu je smaže krok 6 plánu, nebo zůstanou, dokud Bára nerozhodne.

| Vypínač | Výchozí | Co dělá | Od | Měření nebo zpráva |
|---|---|---|---|---|
| `?aihatch=1` | vypnuto | Model šraf (street-hatch.onnx) vedle modelu obrub: jen jeho šrafy se odečtou od šířky vozovky při počtu pruhů podle šířky (?lanesbywidth=1); obruby a stání zůstávají ze starého modelu. Běží i pod mapou povrchů, na hlavní silnici bez počtu pruhů v OSM (mapa šrafy neobsahuje). | 2026-12-01 | `docs/profile-derivation.md` |
