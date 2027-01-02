# Seznam ke kontrole a vylepšení

Bára 21. 11. 2026: „vést seznam věcí na kontrolu nebo vylepšení v jednotlivých oblastech, ke kterým se pak můžeme
vrátit“. Každá položka krátce: co, kde se to ukázalo, odkaz na zprávu. Hotové škrtnout s datem, nemazat hned.
Co rozhodne Bára, je označeno **(Bára)**.

## Druhá várka chyb řezů z Databáze řešení ulic (25. 12. 2026)

Zdroj: `docs/profily-input-errors-2.md` ve větvi `merge-all` repozitáře „Street database“, 13 ulic. Přepočítáno dnešním kódem
a dnešním OSM z webu (`evaluation/live-cut.mjs … --dirs --ways`, výchozí směr řezu). Ortofoto jsem neotevíral, nic není opravené.

**Skutečné chyby řezu (5), v pořadí podle dopadu:**

- ~~**Groenendaallaan, Antverpy (51.244728, 4.422354):**~~ (opraveno 25. 12.) protější vozovka w515263382 (4 pruhy) je „jiná zpevněná plocha“ 15,9 m.
  Příčina v `towns/belgium.js`, `grbAlong` a `sideCode`: čtení jde od osy ven, za čarou `wrb` začíná „side“ a pás nad 3 m dostane
  1003, i když v něm leží osa druhé vozovky z OSM. S `?surfacemap=0` má řez oba směry (4 + 4). Nápad: pás s osou protisměrné
  jednosměrky číst jako vozovku (701); za vypínačem, změřit na belgických řezech.
- ~~**Avenue Franklin Roosevelt, Brusel (50.797080, 4.396382):**~~ (opraveno 25. 12.) protější vozovka w40151773 (2 pruhy, −10,3 m) se jmenuje jinak
  (Chaussée de La Hulpe), řez z ní má plochu 10,8 m. Pravděpodobná příčina: druhá vozovka se páruje jen se stejným jménem
  (`dualPartner` v `derive/crossings.js`; odhad z OSM jsem netrasoval). Opatrně: souběžné ulice jiného jména se spojit nesmějí.
- ~~**Avenue de la Corse, Marseille (43.289066, 5.358150, w754344787, obousměrná, `lanes=2`):**~~ (opraveno 25. 12.) jeden pruh 4 m bez směru a krajnice
  1,4. S `?ai=0` 1 + 1. Stejný druh jako „model obrub zúží vozovku pod počet pruhů“ z první várky.
- ~~**Nelson Street, Auckland (-36.852059, 174.758184, w620912262, `lanes=4` a `turn:lanes` na čtyři):**~~ (opraveno 25. 12.) pět pruhů 3,75.
  S `?ai=0` čtyři. Zase model obrub, tentokrát vozovka moc široká; počet pruhů z OSM se má držet.
- ~~**Footscray Road, Melbourne (-37.808169, 144.922225):**~~ (opraveno 25. 12.) cyklostezka w1247063693 je na estakádě (`layer=2`), v řezu být nemá.
  Chyba je jiná: řez se chytí dálnice West Gate Tunnel na mostě (`layer=3`) a její pruhy kreslí vedle pruhů ulice pod ní.

**Nejasné:** Albert Street, Melbourne (-37.809358, 144.974001): w316160748 `lanes=2`, řez jeden pruh 3,5 a stání 2,5. Bez ortofota
nerozhodnuto, zda se do dvou pruhů nepočítá stání.

**Neplatí (6):** Vogelzanglaan a Harbour Esplanade mají v řezu chodník se stezkou (`sidewalk_bikes`), databáze ho čte jako
chodník. Dynon Road, Gullestrupvej a Carsten Niebuhrs Gade: uvedená cesta řez nekříží (končí 31, 49 a 163 m od něj). Boulevard Charles
Quint: stezka v řezu je (1,8 m), při některých směrech řezu ale zmizí.

**Doplnění téhož dne** (databáze opravila svou kontrolu a poslala 5 dalších ulic; přepočítáno stejně, příčiny netrasované):

- ~~**Chorzowska, Katovice platí**~~ (opraveno 25. 12.), ale jen z původního bodu (50.266098, 19.017079): řez se chytí souběžné w199697434 (2 pruhy vpřed),
  hlavní vozovka w37834167 (3 vpřed) je správně a protější w1442802763 (2 pruhy, −15,3 m) je v ploše 13 m. Stejný projev jako
  Groenendaallaan a Roosevelt, tady při stejném jménu. Z bodu 50.265969, 19.017005 vychází řez správně.
- ~~**Hasle Ringvej, Aarhus (56.178866, 10.185107, směr 56.9):**~~ (opraveno 25. 12.) w161226645 `lanes=2`, řez jeden pruh 4,2 m; s `?ai=0` také jeden.
- ~~**Molesworth Street, Wellington (-41.276815, 174.777772, směr 3):**~~ (opraveno 25. 12.) cyklostezka w1524820922 je 3,4 m od osy
  (`cycleway:right=separate`), řez tam má stání 2 m a chodník.
- ~~**Hamer Street, Auckland (-36.83833, 174.756626, směr 42.1):**~~ (opraveno 25. 12.) stezka w1115395846 (kola i chodci) 11,8 m od osy leží v řezu
  uvnitř chodníku 10,9 m.
- Neplatí: Niestachowska, Poznaň (řez má 3 + 3) a Dąbrowského, Řešov (2 + 4), obojí jako OSM.

**Opraveno 25. 12. 2026, všech 9 potvrzených** (`docs/profile-derivation.md`, konec; testy `tests/other-carriageways.test.js`):
~~Groenendaallaan~~ (`grbroads`), ~~Franklin Roosevelt~~ (`refpair`), ~~Chorzowska~~ (`furtherroads`), ~~Avenue de la Corse~~
(`countedlanes`), ~~Nelson Street~~ (`levelroads`), ~~Hasle Ringvej~~ (`duallanes`), ~~Molesworth Street~~ (`parkedtrack`),
~~Hamer Street~~ (`pathinwalk`), ~~Footscray Road~~ (`viaduct`). Zbývá:
- Molesworth Street: vpravo je v řezu dál stání 2 m podle značky OSM (`parking:both=lane`); na ortofotu tam u stezky auta nestojí.
- Tam, kde jsou osy obou vozovek blíž, než potřebují jejich pruhy (před křižovatkou: Linec, Blumauerstraße, 4,6 m), směry a
  počty pruhů dál nesedí; `duallanes` se tam schválně neuplatní.
- ~~Kontrolní sada hlásí 2 změněné řezy ze 47 (Podbabská, Prokopa Veľkého)~~ 31. 12. 2026: uložený stav obnoven.

**59 řezů dál od `lanes` v OSM po `57f7ae8b`** (podnět databáze, 25. 12. 2026; seznam v jejím `docs/cuts-recompute-57f7.md`).
Prověřeno 26. 12. 2026:
- ~~Příčina~~: ne kód, ale vstup. Starý kód (`aeaca1a0`, `069bb57a`) nad dnešními vstupy dává totéž co dnešní u 53 z 59; 5 změnil
  `57f7ae8b` a 1 `0796136f`. Databáze přepočítávala kliknutím na střed starého řezu bez směru a cesty, a ten u dělené ulice leží
  mezi vozovkami: 12 z 20 dánských řezů pak vzalo jinou cestu OSM. Jak přepočítávat: `docs/measuring.md`.
- ~~19 z 59 jinak v Node než v prohlížeči~~: Node nad jejich nahranými odpověďmi a původním kliknutím dá totéž u 58 z 59 (AT-0109 se liší
  kreslením snímku na hraně prahu). Rozdíl dělal jiný bod kliknutí, sousední řez zobrazený těsně předtím a výpadky služeb v jejich běhu
  (všech 5 českých řezů bez mapy povrchů, 3 slovenské bez parcel a modelu): ty výsledky neplatí.
- ~~`countedlanes` Brostykkevej, `furtherroads` Sølvgade a Legnicka, `duallanes` Rødovre Parkvej~~ opraveno 26. 12. 2026.
- ~~Krajní pruh jako krajnice kolem 2 m~~ opraveno 26. 12. 2026 (`kerblane`).

**Cyklopruhy podle fotek z ulice** (podnět databáze, 26. 12. 2026): ~~NL-0034 Tolsteegsingel, NL-0107 Hoogstraat~~ opraveno (`lanepair`);
CZ-0105 Mariánské hradby dnešní kód kreslí správně; GB-0006 není řez Profilů (Británie není pokrytá).

**12 řezů proti fotkám z ulice** (podnět databáze, 26. 12. 2026; podle ní posoudila Bára na Mapillary). Přepočteno dnešním kódem a prohlédnuto na ortofotu:
- ~~Lisabon, Fontes Pereira de Melo (chybí pravá stezka)~~ opraveno (`kerbwalk`). ~~Lublaň, Dunajska (chybí levý chodník)~~ opraveno
  (`taggedwalk`); „BUS“ 1,9 m je tam zastávkový záliv (`bus_bay=right`), ne pruh.
- **Jette, Avenue Charles Woeste** (50.872084,4.334335): na ortofotu stojí auta podél středního pásu po obou stranách, řez je nemá. Příčina (26. 12. 2026):
  OSM tam stání nezná a model obrub běžel, ale auta vidí jen na 0,18–0,21 (práh 0,4); chybějící `sources.aiKerbs` jen znamená, že obruby určilo OSM.
  Spraví to údaj v OSM (`parking:left` u cest 530581494 a 22972037). ~~Údaj z OSM se u pásu zahazoval~~ opraveno (`medianpark`, vedlejší Avenue de Jette).
  Námět: model u trati bez údaje OSM. Na 49 úsecích s údajem v OSM (21 se stáním u trati, 28 bez) nad 0,4 našel 8 z 21 a žádné falešné, nad 0,2 12 z 21
  a žádné falešné; proti mluví Amiens, Avenue de l'Europe (0,5 přes trávník bez aut). Práh nesnižovat podle jedné ulice.
- ~~Brno, Údolní a Tvrdého~~ opraveno 26. 12. 2026 (`brnocycle`, `railbike`): město mělo cyklopruhy v datech, přebilo je `cycleway:both=no` z OSM.
  Údolní je od roku 2026 přeznačená (Google Street View 8/2026, ukázala Bára): stání z městských dat po obou stranách je správně,
  zastaralé jsou OSM, naše ortofoto a fotky z let 2023 a 2024. OSM v obou ulicích by stálo za opravu.
- ~~**Braga** (41.561087,-8.43186): prázdný profil~~ 31. 12. 2026 (`nearaxis`): cesta je smyčka a řez ji protíná dvakrát, osa se brala z průsečíku 35 m vedle. Dnes příjezdová cesta 7,8 m.
- **Kontrolní sada bez Dánska** (26. 12. 2026): nahrávka nemá odpovědi dnešního dánského ortofota, řezy v ní nejdou přehrát celé.
- **Bern, Erlachstrasse** (46.951938,7.431584): stání na severní straně na ortofotu je (řada začíná asi 3 m východně od řezu), v OSM není. Model v bodě řezu nejvýš 0,18, o 14 až 29 m dál 0,36 až 0,39, tedy těsně pod prahem 0,4 (26. 12. 2026). Práh se kvůli jedné ulici nemění; pomůže stání v OSM, nebo přeměřit práh na vzorku (viz i Jette).
- **Švýcarsko a Lichtenštejnsko: úřední vyměřování jen pro některé země** (26. 12. 2026): `geodienste.ch` pouští jen Švýcarsko, Německo, Rakousko, Francii a Itálii (zkouška ze 40 míst), odjinud 403. Curych, Basilej-město a Uri se odjinud berou od kantonu (hotovo 26. 12. 2026, `towns/switzerland-cantons.js`). Zbývá: ostatní kantony a Lichtenštejnsko (napsat provozovateli); ~~hláška „Zkuste kliknout znovu za chvíli“ je tam matoucí~~ (31. 12. 2026: říká, že server může být dostupný jen z některých zemí; prohlížeč zákaz od výpadku nerozezná).
- **Krakov, Królewska** (50.074051,19.911025): koleje `railway=disused` od 26. 12. 2026 v kódu (`deadtram`: jen kolejnice v povrchu a popisek, pruhy zůstávají). Zbývá: po
  nasazení aplikace postavit dlaždice Polska (workflow OSM tiles), ostatní státy při nejbližší obnově; dát vědět databázi.
- **Praha, Spálená**: řez vyšel bez technické mapy a stání IPR (služba neodpověděla); zopakovat.
- Chybí podklad: Vídeň, Florianigasse, Mons, Rue Valenciennoise (OSM i ortofoto před přestavbou),
  Klaipėda, Šilutės pl. (vpravo do 60 m v OSM žádná stezka).
- Bez chyby: Varšava, Jana Kazimierza: řez vede vjezdem, kde se nestojí (OSM `parking:both=separate`), auta stojí vedle.

**Obohacené dlaždice OSM** (Bára 26. 12. 2026: jeden společný balík s Databází řešení, „můžeš si o to obohatit Profily“): zadání
`~/Street database/.claude/worktrees/merge-countries/docs/osm-tiles.md`. Nové druhy prvků dnešní řezy nemění; co z nich Profily použijí, vždy
za vypínačem a s měřením. Kandidáti: přechody a semafory (posun řezu mimo ně, kresba), závory a zákazy vjezdu, linky autobusů a tramvají,
silnice ve stavbě, areály škol a nemocnic. Nasadit dřív aplikaci než balíky.

**Pět oprav od návštěvníků** (záznam z 21. 12. 2026, předalo sezení Statistiky; přepočteno 26. 12., na ortofotu zatím neprohlédnuto):
- ~~**Gdaňsk, Aleja Grunwaldzka** (way 236832905, 54.375368,18.617583): `tram_lane` 5,33 a `tramway` 1,40 vedle sebe, trvá i v dnešním kódu.~~ 31. 12. 2026 (`evenpair`): dvě koleje po 3,18 m.
- **Tadeusza Kościuszki** (way 173468011, 52.40331,20.93644): dnes vozovka 6,2 m a stání 5,55 m, uživatel měl 4,5 a opravil na 7,6. Porovnat s ortofotem.
- **Plac Jagielloński** (way 802622134; 53.264933,23.772854 a 53.264859,23.773523): krajnice po obou stranách jednoho pruhu 4 m, uživatel kreslí druhý pruh.
- **Generała Józefa Bema** (way 41552350, 53.270423,23.769889): zpevněná plocha u domu 11,9 m je dnes zeleň 11,6 m; uživatel: předzahrádka.
- **Praha, Olbrachtova** (way 587038361, 50.044769,14.448049): vpravo příliš široký chodník; přepočet neplatí, IPR neodpovědělo, zopakovat.

## Vstupní chyby řezů z posudků Databáze řešení ulic (22. 12. 2026)

Zdroj: `~/Street database countries-2/docs/profily-input-errors.md`. 1360 posouzených ulic (FI, ES, PT, IT, SI, EE, LT),
**129 s datovou chybou**. Rozřazení je ruční podle textu posudku modelu, ortofota se nekontrolovala.
Níže jen věci Profilů, v pořadí podle dopadu. **Ověření** = 22. 12. řez z dnešního kódu `main` a dnešního OSM na webu
(Node, `evaluation/live-cut.mjs`, výchozí směr řezu; databáze mohla mít jiný), porovnaný s cestami OSM v řezu a
s vypínači `?ai=0` (bez modelu obrub) a `?surfacemap=0` (bez městské mapy). Na ortofotu ani na místě nic ověřeno není.

- **Obousměrná ulice, v řezu jízda jen jedním směrem (26 ulic; IT 10, FI 6, PT 5, ES 3, EE 2).** Jistota příčiny u
  prvních tří příkladů vysoká.
  - Secondigliano (IT, 40.885640, 14.268222, w1063335132, `oneway=no`): oba pruhy zpět. S `?ai=0` 1 + 1.
  - Fernão de Magalhães (PT, 41.172238, -8.585638, w536714311, `lanes=4`): místo čtyř pruhů dva zpět, stání 3,2 a zeleň
    12,25. S `?ai=0` 2 + 2.
  - Bacchelli (IT, 44.850527, 11.618235, w464331784, `lanes=2`, `width=8`): model dal vozovku 3,8 m, jeden pruh bez
    směru. S `?ai=0` 1 + 1.
  - Příčina: odhad s modelem obrub (`ai-kerbs.js`); samo `?ortho=0` (čáry) nepomůže. U Secondigliano a Fernão je
    zřejmě vozovka vůči ose OSM tak, že oba pruhy padnou na jednu stranu (`dirAt` v `derive/profile-roadway.js`);
    to je odhad z kódu, řádek není trasovaný. Nápad k opravě (za vypínačem, s měřením): na `oneway=no` / `lanes` ≥ 2
    nevydat jeden směr a nezúžit vozovku pod počet pruhů.
  - **Dvě jednosměrky, řez jen jednu:** Karvasmäentie (FI, 60.221607, 24.683648, w140591839 a w140591845, ±6 m):
    jeden pruh, z druhé vozovky krajnice 2 + 2,2 m z ortofota. Model za to nemůže (`?ai=0` stejně). Příčina v kódu
    nedohledaná. Další: Viale Umbria (45.454358, 9.215764, w266139576; bod řezu leží mimo řez), Vieira da Silva
    (38.767019, -9.150842, w207764637) – ta v dnešním řezu **oba směry má**.
  - Neověřené příklady: Quintino Sella (45.063129, 7.709005, w133855813), Vana-Tartu mnt (59.392437, 24.797507,
    w1425235405), Via delle Borre (44.522655, 11.319013, w489277199), Longanesi (45.445801, 9.216084, w741191122).
    U úzkých obytných ulic bez `lanes` může být jeden pruh skutečnost.
  - **Opraveno 22. 12. 2026** (`docs/profile-derivation.md`, konec): ~~Secondigliano, Fernão~~ (`bothways`; příčina nebyla osa
    ani `dirAt`, ale ubírání pruhů při stání z modelu), ~~Bacchelli~~ (`narrowmodel`), ~~Karvasmäentie~~ (`laneless`),
    ~~Longanesi~~ (`shoulderlane`), ~~Via delle Borre~~ (jediný pruh bez falešného směru), ~~Quintino Sella~~ (oba směry už měla).
  - Zbývá: Vana-Tartu mnt: `lanes=2`, vozovka na ortofotu asi 9 m, v řezu 6 m: jeden pruh 3,3 m bez směru a krajnice 1,17 a
    1,53 m (obruby z ortofota úzké a čáry berou jen jeden pruh). Viale Umbria neověřena.
- **V řezu chybí cyklostezka nebo pruh z OSM (9 ulic).**
  - Tyynenmerenkatu (FI, 60.154560, 24.919814, w22821461): jedna ze dvou stezek chybí; s `?surfacemap=0` jsou obě. Příčina:
    městská mapa povrchů Helsinek má přednost před stezkou z OSM (ověřeno).
  - Guillem de Castro (ES, 39.474541, -0.384000, w4890124; stezka w1314717844 8 m vedle): chybí i s oběma vypínači,
    příčina nedohledaná (chyba v kódu řezu potvrzená, ne kde).
  - Ronda del Guinardó (ES, 41.414849, 2.172186, w543578062): stezka w1316973441 (17 m od bodu řezu) v řezu chybí a
    druhá má 0,9 m, OSM `width=2.5`. Příčina nedohledaná.
  - Ostatní neověřené: Forondako atea (42.862746, -2.683772, w23725923), Bilbao (41.410385, 2.193377, w237691682),
    Nordenskiöldinkatu (60.191857, 24.926770, w230003873), Vihdintie (60.208236, 24.896419, w38674842).
  - **Opraveno 22. 12. 2026:** ~~Tyynenmerenkatu~~ a levá stezka ~~Ronda del Guinardó~~ (`kerbtrack`: linie OSM padla kousek dovnitř
    pruhu, stezka je zpevněný pás za obrubou).
  - Zbývá: Guillem de Castro (stezka 2 m padne do stromů 1,1 m u obruby, pro pět pruhů po 2,75 m není místo; na ortofotu pod
    korunami), pravá stezka Guinardó 0,9 m (vyřízne se jen z úzkého zbytku, chodník vedle nedá nic). Bilbao, Forondako atea,
    Nordenskiöldinkatu a Vihdintie dnes stezku v řezu mají.
- **Nevěrohodné šířky a prvky (12 ulic).** Nejsou to jedna příčina:
  - Městská mapa: Via Dezza (IT, 45.460487, 9.161257, w273650343): „shared path“ 15,52 m; s `?surfacemap=0` 2,8 m.
  - Odhad zbytku jako krajnice: Nõmme põik (EE, 59.410445, 24.715608, w114922809): krajnice 8,39 m z obou stran,
    s oběma vypínači dál široká (viz i „Široká krajnice z odhadu“ níže).
  - Neověřené: Kai (59.443510, 24.757775, w638498963, stezka 8,75 m), Via Giovanni Conti (41.952931, 12.529469,
    w122232937, krajnice 11,25), Via Larga (45.462185, 9.193276, w274988411, krajnice 10,42), Via Guelfa (43.778768,
    11.251880, w491331618, pruh 2,05 m proti `width=5`).
  - **Opraveno 22. 12. 2026:** ~~Via Dezza~~ (`widepath`: stezka 4 m, zbytek chodník).
  - Prohlédnuto na ortofotu 22. 12.: Kai: plocha 8,75 m je široká promenáda, kterou mapa vede celou jako stezku a cesta OSM jí v řezu
    nevede; Nõmme põik: vozovka pod stromy, odhad jde 26 m od plotu k plotu, krajnice 8,39 m z obou stran jsou špatně, obecné
    pravidlo zatím není; Via Larga: řez ukazuje i boční ulici s parkováním; Via Guelfa: úzká ulice ve stínu a pod střechami.
- **Tramvajové pásy (5 ulic).** Eduard Maristany (ES, 41.420728, 2.227860, w966219701): auto pruh zpět je
  `tram_mixed` 5 m, cyklostezky w844216895 / w844216893 v řezu chybí (ověřeno ve výstupu, příčina v kódu ne).
  Viale Europa (IT, 44.511466, 11.371746, w47222274): koleje v řezu jako `tram_lane`; podle posudku jde o trať
  s `opening_date=2027` (tag jsem v dlaždicích neviděl, zahazuje-li ho jejich stavba, neověřeno). Neověřené:
  Ratamestarinkatu (60.197381, 24.940764, w60430756), Guizza (45.374763, 11.870527, w338599042), Corso Vittorio
  Emanuele II (45.067712, 7.665064, w1218598055).
  - **Opraveno 22. 12. 2026:** Eduard Maristany, jedna z obou cyklostezek (`mediantrack`: ve středním pásu). Zbývá druhá
    (osa 6,6 m od okraje, na hraně `tram_mixed`) a sám `tram_mixed` 5 m.
- **Druhá vozovka nebo cizí silnice v řezu (6 z 28 ulic „široký řez“; zbylých 22 řez nejspíš odpovídá OSM a je to
  věc Databáze).**
  - Městská mapa: Neemiku (EE, 59.449017, 24.822248, w846675338) a Mario Azúa (ES, 41.630198, -0.910060, w41570012):
    OSM má jednu cestu s `lanes=2`, řez dvě vozovky; s `?surfacemap=0` jen jedna. Jestli tam druhá vozovka opravdu je,
    neověřeno.
  - Souběžná silnice: Kaskipuunkaari (FI, 60.180147, 24.673605, w966970657): řez bere celou Finnoontie (osy 9,5 a
    16,5 m vedle), stejně s oběma vypínači. Neověřené: Matkamiehentie (60.213996, 24.904089, w205468106, dálnice 14 m),
    Kankaankatu (60.979463, 25.609522, w42271290).
- **Skoky v počtu pruhů u křižovatek (14 ulic, smíšené, jistota nízká).** Raba (EE, 58.399455, 24.516134, w261722702):
  3 + 3 pruhy odpovídá `lanes=3` obou cest, chyba řezu to není.
- **Jen zmínka, ne naše:** 15 ulic bez řezu nahradil náčrt Databáze (Narva mnt 59.446048, 24.818489 dnes řez s oběma
  směry má; 27 ulic „no street here“ v kole ee2 vypadá na výpadek dávky, neověřeno), 13 ulic s jinou cestou je
  přichycení bodu v Databázi, 7 ulic chyb ve faktech (město, rychlost, třída), dílem i tagy OSM (např. Zeca Afonso
  `lanes=3`, `opening_date` u Viale Europa).
- ~~**Nástroj `evaluation/live-cut.mjs`**~~ 22. 12. 2026 opraveno (index jen den v mezipaměti, cesta vždy v repu) (nalezeno při ověřování): má-li v mezipaměti starý `index.json` z R2, každý řez
  skončí „dlaždice OSM 404“; spuštěný z kořene repa navíc dává mezipaměť do `~/data/live-cut-cache`.

## Odhad profilu (ortofoto a OSM, společný kód)

- **Okolí ulice (1. 1. 2027, zbytek po `lawnaround`, `streetaround`, `pathsides`):**
  - ~~Pole v dlaždicích OSM nejsou~~ 1. 1. 2027: pole a další plochy, které končí ulici, jsou ve stavbě dlaždic (`EDGE_LAND`); pole jen u ulic v obcích
    (jinak +11 % balíku; takto +4 %, Kujavsko-pomořské). Po nasazení změřit, o kolik balíky narostly (na R2 je 9,6 GB, zdarma 10 GB), a projít řezy u polí.
  - ~~Trávník až k zahradě podle katastru chyběl (Michalovce, Športová; Zlín, U Hřiště)~~ 1. 1. 2027 (`gardenbeyond`).
  - ~~Podíl prostoru ulice počítá i široký trávník~~ 1. 1. 2027: trávník za krajem ulice se nepočítá (`streetParts` v `shares.js`).
  - ~~Hláška u pěšiny o obrubách~~ 1. 1. 2027: pěšina má vlastní hlášku.
  - Toulouse, Rue de la Dalbade (43.597082, 1.442322): odhad dává dva pruhy po 1,5 m stejným směrem. Zlín, U Hřiště (49.235602, 17.649553): parkování 5,56 m.
  - ~~Lyon a Cáchy: pěšina bez okolí~~ 1. 1. 2027 (náměstí až k domům, hřbitov kolem pěšiny jako zeleň; Ženeva je náměstí správně).

- ~~Kontrolní sada (`evaluation/lib/control.mjs`) hlásí starší změny (Podbabská, Prokopa Veľkého, pak Espoo)~~ 31. 12. 2026: uložený stav obnoven, lišily se jen dva řezy z Espoo (nová mapa povrchů, záměr).
- **Obecná řešení místo pravidel na míru (Bára 15. 12. 2026: „co možná nejobecněji“, platit všude; pořadí schválené):**
  1. ~~Hranice veřejného prostoru z parcel~~ 15. 12. 2026: `parcelgreen` (vozovka bez parcely, 1 řez stejně) a `parcelplot`
     (krátká parcela u malého domu, 11 lépe : 1 hůř, Bojnická), `docs/profile-derivation.md`. Zbývá: Státy bez parcel (Rakousko, Švýcarsko, Polsko): hledání otevřeného katastru (Haiku; geodienste.ch,
     DKM jako dlaždice, ULDK po řezu).
  2. Drobné chyby v tagách OSM, každá s testem: ~~Nice `sidewalk=left` a chodník i vpravo~~ (15. 12. pokus `walktagno`
     hůř 2 : lépe 1, smazán, `docs/decisions.md`); ~~L Street samostatná stezka uvnitř vozovky zahozena~~ (už opravené); ~~`:conditional` (BUS ve špičce, jindy stání) aspoň jako poznámka~~ (15. 12. `peakbus`: popisek „Parkování, ve špičce BUS“, hodiny v datech řezu; zákazy stání v čase zatím ne); Utrecht `roof:levels`
     jako plná podlaží.
  3. Stání podle aut podél ulice (15. 12. 2026: model už průměruje ±20 m a stání přidává na všech třídách silnic; pokus
     `parkrun` s jistými auty na ±38 m smazán, lépe 17 : hůř 11, `docs/decisions.md`: stín a auta pod stromy mají stejný
     otisk; další krok jen douučení modelu se stíny jako vlastní třídou, jako u šraf). Původní záměr: model aut na pásu u obruby ±50 m místo řezu; auta na více místech = stání v jakékoli
     třídě silnice, žádné auto na 100 m = žádné. Nahradilo by `PARK_GUESS` podle třídy (Montreuil, 1st Avenue, Brusel,
     Groningen, Teplice, Zlín; kontrola naslepo 14. 12.: jeden pás na jednom místě nerozhodne). Měření + kontrola okem.
  4. ~~Šířka ze souběžných řezů (±15 m, medián: rozšíření u vjezdu, křižovatka, záliv zastávky; Purkyňova, Kaplířova,
     Bubenečská)~~ (15. 12. 2026: typický řez ulice zkoušen a týž den smazán, `docs/decisions.md`) a ~~počet pruhů jako součet `lanes` cest ve stejné vozovce (Milady Horákové)~~ (15. 12. 2026: pravidla už sčítají
     cesty, které řez ve vozovce protíná (`profile-roadway.js` lanesTotal); Holická řez neprotíná, začíná v uzlu kousek
     od něj a vozovky se slévají asi 30 m. Ortofoto čáry zahodilo kvůli kusu 8,71 m ve stínu stromu („kus není pruh ani
     krajnice“), ne kvůli počtu pruhů. Patří to k řezům v rozšíření u křižovatky, tedy k první části tohoto bodu).

- **Berlín, co dalšího má Straßenbefahrung 2014** (10. 12. 2026; legenda: gdi.berlin.de/data/strassenbefahrung/docs/
  Datenformatbeschreibung_Straßenbefahrung_2014.pdf, všechny vrstvy jsou ve WFS; data z roku 2014, okres Mitte jako pilot bez
  části atributů). Použité: plochy a od 10. 12. materiál dělicího pásu (15 = zeleň). Nevyužité:
  - ~~`be_fahrbahnmarkierunglinie`: čáry na vozovce~~ 10. 12. 2026 jako druhá vrstva vedle ortofota (`?off=demarks`,
    `docs/orthophoto.md`). Živě 8 ulic: Kreuzbergstraße lépe, Danziger a Schloßstraße posun do 0,5 m, Stuttgarter Platz zamítnuto
    (autobusové pruhy 2014). Měření přehrávkou to neumí (uložené řezy dotaz nemají): do plného měření před nasazením.
  - `cl_gehweg` atribut `gws`: Oberstreifen / Gehbahn / Unterstreifen / Nebenanlagentrennstreifen: chodník rozdělený na pás
    u domu, pochozí část a pás u obruby.
  - `bd_bordstein` typ obruby (vysoká, nízká 3 cm, sklopená): sdílený prostor, výška obrub.
  - `bk_strassenbegrenzung`: hranice veřejného uličního prostoru (fasády, ploty, živé ploty), konec profilu.
  - `ck_parkflaeche` `art_p`: 1 stavebně oddělené, 2 vyznačené na vozovce (překryv); ověřit, jak se kreslí.
  - Předměty: svodidla `bg_leitplanke`, zábradlí `bf_gelaender`, zábrany `bb_verkehrsschutzgitter`, sloupky `av_poller`,
    lavičky, stojany na kola, přístřešky, lampy, sloupy reklam.
  - `aa_verkehrszeichen` se značkami StVO (237/240/241 povinná stezka, 314/315 parkování) pro řádek značek; `al_durchfahrtshoehe`.
- **Hlášení Databáze řešení 8. 12. 2026** (podklady v `~/Street database/docs/profily-bug*.md`):
  - ~~Souběžná obslužná vozovka se stáním v řezu~~ (Bára 9. 12. 2026: zůstává, kreslíme od fasády k fasádě; Databáze si ji odřízne sama).
  - ~~Měšťanská v Hodoníně (48.856228, 17.134325; databáze ulic W-1-7)~~ 31. 12. 2026: dělená stezka podle mapy (fotka od Báry), v OSM má být segregated=yes.
  - Kaplířova u Klatovské (49.726351, 13.365622): řez v ploše křižovatky, krajnice 12,74 m; aplikace hlásí „Řez nejspíš vede
    křižovatkou“, Databáze vezme bod dál od křižovatky. Nechat.
  - ~~Řez umístěný podél stezky, která ulici kříží (Amsterdam)~~ 9. 12. 2026 (`?off=pathjoin`). Berlín, Skalitzer Straße (bod
    Databáze u stopčáry, stezka 8° od řezu) neověřeno: uložený bod se neposouvá.
  - ~~Odhad z OSM rozpůlí prostor mezi chodník a dělenou stezku (tř. Osvobození)~~ 9. 12. 2026 (`?off=segwide`).
  - ~~Dvě vozovky, levé chybí stezka (Berlín, Müllerstraße, 10. 12. 2026)~~ 10. 12. 2026 (`?off=lanetrack`): stezka OSM přes
    odhadnutý pruh na kraji vozovky. Střední pás (Trennstreifen) byl zpevněná plocha, je to trávník: `?off=demedian`.
    Levou vozovku ortofoto nepřečetlo, pruhy jsou z OSM po 4 m.

- ~~Zastávkový záliv (hlášení uživatele 6. 12. 2026, Trenčín, Hodžova): vozovka 8,2 m se dvěma pruhy po 3 m a zálivem
  autobusu vyšla jako dva pruhy po 4,1 m.~~ Hotovo 7. 12. 2026 (`?off=busbay`, `docs/profile-derivation.md` bod 5): záliv
  z čar na ortofotu u zastávky z OSM a ze značky `bus_bay`; Hodžova teď pruh 3,28, pruh 3,27, záliv 1,65 m. Zbývá:
  - dlaždice a balíky OSM značku `bus_bay` ještě nemají (`KEEP` ji drží od 7. 12., platí po přestavbě; `docs/osm.md`);
  - záliv bez čar na ortofotu a bez značky (jen zastávka a široká vozovka) se neodhaduje: zastávka sama záliv neznamená;
  - ~~vlastnost `bay` se neukládá do sdíleného odkazu, v Návrhu ji nejde nastavit; `types.busBay` v 19 jazycích anglicky.~~
    Hotovo 7. 12. 2026: odkaz i kontrola souboru `bay` drží, u pruhu BUS je zaškrtávátko „Záliv zastávky“, překlady doplněny
    (strojové, projít rodilým mluvčím);
  - ~~šířka zálivu je na Hodžově podhodnocená (1,65 m proti asi 2,7 m): obruba modelu je blíž a čára zálivu se nenašla.~~
    Hotovo 7. 12. 2026 (`?off=baysurface`, `docs/profile-derivation.md` bod 5): model ukončil vozovku 1,8 m v betonu
    zálivu, 2 m před skutečnou obrubou (na ortofotu je záliv od pruhu k obrubě asi 3,5 m, ne 2,7); čára zálivu se
    nenajde, protože bílá na světlém betonu nevyčnívá (podíl 0,14, jen ve 2 z 8 úseků), a šířku by stejně nespravila.
    Záliv teď sahá na konec vlastního povrchu: 3,35 m. Zbývá: záliv ze stejného asfaltu jako pruhy a záliv celý za
    obrubou modelu (Dlhé hony v Trenčíně: pruhy 3,87 + 3,53 m, záliv chybí) se z povrchu nepoznají.
- ~~Rozdíl živého webu a lokální verze na Hodžově (pruhy 3,27 + 4,73 m proti 4,1 + 4,1 m).~~ Vysvětleno a opraveno
  7. 12. 2026: stejný kód, obruba modelu se mezi zařízeními liší o 0,2 m (vstup modelu kreslí prohlížeč na GPU), kus za
  středovou čárou byl jednou 4,73 m (pruh, čáry platí) a jednou 4,93 m (přes 4,75 m, čáry zahozené). Se zálivem dají obě
  totéž. Obecně zůstává: tvrdé prahy šířky pruhu (2,5 a 4,75 m v `ortho/lines.js`) u kusu těsně za hranou zahodí všechny
  čáry vozovky; mimo zastávky to platí dál.
- ~~Zeleň odhadu se bere z podílu zelené podél asi 40 m ulice: zkusit podíl jen kolem řezu (±5 m).~~ Změřeno 7. 12. 2026,
  nevyšlo, smazáno (`docs/decisions.md`, `greennear`): regrese smíšená, 61 z 673 řezů jinak oběma směry.
- ~~Práh zeleně odhadu `GREEN_AREA` 0,1: s nižším prahem vychází regrese Prahy a Brna lépe, ověřit A/B mimo ně.~~ 7. 12. 2026
  zkoušeno 0,06 a zamítnuto, zůstává 0,1 (`docs/decisions.md`).

- Počet pruhů podle šířky na hlavních silnicích bez `lanes` (`?lanesbywidth=1`, 1. 12. 2026, `docs/profile-derivation.md`
  bod 5): A/B 11 : 8 neprůkazné, vypnuté. Rozhodne Bára. Před zapnutím: kruhové objezdy vynechat, zvážit práh pro úzké pruhy
  (~3 m, kde bývá méně pruhů se šrafami nebo stáním) a A/B na víc řezech (New York a Washington mají třídy většinou s `lanes`;
  1st Avenue už po `usparkroads` má 3 pruhy + BUS).

- ~~Most v odhadu jako voda: bez mapy povrchů řeže řez most podle vody pod ním (Most Kotlarski v Krakově,
  `evaluation/poland/ab/`). Most z OSM (`bridge`) má mít přednost před vodou.~~ Hotovo 26. 11. (`ortho-osm.js`,
  `?off=mostvoda`; 27 mostů: lépe 18, hůř 0; regrese beze změny; `evaluation/archive/bridge-water/REPORT.md`). Zbývá: zeleň ze
  snímku na mostě nad zelenou řekou (Turín) a ~~mezera mezi dvěma oddělenými mosty~~ (hotovo: mostovky `man_made=bridge` v dlaždicích, větev bridge-edge 27. 11., `evaluation/archive/bridge-water/edge/REPORT.md`; po nasazení
  přestavět balíky OSM). Zbývá z toho: jiná ulice na vedlejší mostovce (e-34 Bruggy, řez končí uprostřed komunikace) a
  krajní chodník užší než na ortofotu, kde je mostovka OSM nakreslená hrubě.
- ~~Úzké ulice: jeden široký pruh a chybějící stání (Belgie)~~ 31. 12. 2026 přepočteno: Koninginnestraat má stání 2,0 a pruh 3,8 m; Rue aux Choux a Rue du
  Vautour jsou `living_street`, kde se smí stát jen na vyznačených místech, zákonné stání tam nepatří.
- Strop šířky pruhu 4 m (4,5 místní) neplatí u map povrchů: Kraków kr24 pruh 4,9 m, kr31 4,62 + 4,48 m.
~~- Chodník s cyklostezkou (`segregated=yes`) se dělí přesně napůl (`derive.js sidewalkUse`). Někde to odpovídá (Most
  Kotlarski), jinde ne: šířka z OSM `width` nebo z norem státu, případně hranice podle červené barvy na ortofotu.
  Napřed ověřit na ortofotu, jak to opravdu vypadá (Bára 21. 11. 2026).~~
  (27. 11. 2026: šířka z OSM `cycleway:width` / `footway:width` (95 z 261 cest v Praze ji má), jinak napůl; z ortofota (barevný povrch) zatím ne; `?off=cyklosirka`)
- Ortofoto: rozeznat vodorovné značení od nevyježděných světlých pásů (Bára 12. 11. 2026, řez 324 v Hradci).

- Francie (měření 22. 11., 25 řezů): v odhadu často chybí chodník (10×) a přebývá stání (8×); prověřit na řezech
  `evaluation/universal` (fr-*), zda jde o úzké chodníky u fasády nebo o zákonný odhad stání.
- Chodník mezi obrubou a domem (hlášení 23. 11., regrese s domy z RÚIAN): stín domu přes chodník a stání (Spojovací)
  nebo přes vozovku (U libušské sokolovny) se bere jako chodník či obruba, suchý hnědý trávník jako chodník (Kukelská),
  podélná spára uprostřed vozovky jako obruba (Dářská). Pokusy ~~`walkSatOn`, `walkYellow`, `walkMode`, `split6`~~ (smazáno 28. 11. 2026, `docs/decisions.md`) znovu
  změřené s RÚIAN: nic nevyhrálo všude. Spíš model (`ai-kerbs`, `ai-segmentation`) než další pravidla.
~~- Silnice 230 u Mariánských Lázní (`#rez=50.037075,12.789854,37`): vozovka 6,5 m, ortofoto našlo jen jeden pruh 4,74 m
  a krajnici 1,76 m (chybí středová čára?).~~
  (27. 11. 2026: jediná nalezená čára u obruby dělala pruh 4,73 m, teď zůstanou pravidla 2 × 3,22 m, `lanes-ortho.js`, `?off=obousmerka`)
- ~~Poznámka pod nadpisem říká „domy z OSM“, i když jsou od 23. 11. v Česku z RÚIAN: nový text ve všech jazycích.~~
  (26. 11. 2026: „domy z {houses}“ podle zdroje fasád, `ortho-osm.js houseSources`: RÚIAN, GRPK s OSM, jinak OSM)

- Sjednocení, zbývající kandidáti (`evaluation/archive/unification/AUDIT.md`): `besideMax` (SK 15 m, jinde 25 m; A/B na Slovensku),
  `roadOnPath` (jen Praha; zkusit na DTM ČÚZK a mapách měst), `roadClassFromOsm` (CZ, SK; jen norma varování, výklad
  **(Bára)**), `orthoEstimate` (jen text, totéž co `laneOrtho !== "none"`).
- ~~**(Bára)** Kliky: „nesplnitelné obslužné vynechat“~~ Bára 27. 11. 2026: ano, nechat kam kliknu; hotovo (`?off=obsluznevolne`). Původní bod: Kliky (`evaluation/clicks/REPORT.md`): „nesplnitelné obslužné vynechat“ (mapy 32 : 13, naslepo 17 : 19; na obslužných cestách
  9 : 2 a 7 : 2, změřit znovu), kliknutí do 2 m od osy obslužné cesty skončí na ulici do 10 m (`nearestStreet` přirážka),
  konec cesty, kde ulice pokračuje, posouvá kliknutí o 12 m (bez něj 37 : 209 proti mapám).
- ~~Pravidlo obslužných cest (`?off=obsluzne`) v Berlíně proti jeho mapě 10 : 12, jediné město, kde nepomáhá
  (Vídeň 16 : 9, Amsterdam 11 : 4, Helsinky 13 : 7; `evaluation/archive/unification/praha/REPORT.md`).~~ (25. 11. 2026: znovu mapa 13 : 2, naslepo 6 : 8, zůstává zapnuté)
- Zákonné stání po pruzích: ~~`layLaw` nebere `pruh_piktokoridor`, `markIslands` udělá z chodníku dělicí pás, jednosměrka na dva pruhy ztratí
  zákonný pruh~~ (25. 11. 2026, `measure2/REPORT.md`). Zbývá: ~~**(Bára)** nechat `lawlanes` zapnuté (34 : 21, oficiálně 1 : 3)?~~ Bára 27. 11. 2026: nechat zapnuté.
  ~~**(Bára)** odhad stání na Slovensku (12 : 7)~~ Bára 27. 11. 2026: nechat zapnutý jako všude; model pod stromy auta nevidí (Zaragoza); slabé čáry dělí pruhy i v
  obousměrce (nl-schiedam-5) a kde se stání vejde (fr-toulouse-2); `parkFromAi` nebere piktokoridor; Belgie 2 : 5.
- ~~Uložený řez dvouvozovkové ulice se chytí jiné cesty OSM (odkaz nemá `wayId`): 10 z 226, jiný profil u 7~~ (25. 11. 2026:
  cesta je v odkazu; všech 10 se chytí své, `measure2/REPORT.md`).
- ~~Odkaz `#rez=` zaokrouhluje azimut na celé stupně~~ (25. 11. 2026: jedno desetinné místo, `share.js linkBearing`; staré odkazy
  beze změny, Worker i starší stránka desetinu berou).
- Vzhled domu ze všech budov OSM v Rakousku: druhý čerstvý vzorek 13 : 9, všechna kola 19 : 18, nerozhodně (`evaluation/archive/all-buildings/REPORT.md`); Bára 25. 11. 2026: zůstává společné pravidlo, bez výjimky. ~~Zúžit poválečný dům z tvaru bloku kolem dvora~~ (25. 11. 2026: celkem 47 : 50, AT 17 : 10, CH 9 : 14, FI 1 : 7; není v aplikaci, `yard-rule.patch`).

- Přeučit model aut a stání z ortofota se šrafami jako vlastní třídou (Bára 27. 11. 2026): model bere úzké šrafy u obruby
  za auta (Ostrava, Výškovická: stání 2,4 m na šrafách). Veto rozpoznávačem šraf auta neodliší (větev `hatch-park`:
  přísné nic nezmění, volné `?srafyvolne=1` smaže i skutečná auta v Hradci). Postup: doznačit 100–150 výřezů (Ostrava,
  Hradec, Praha, Brno; masky šraf a stání, agent + Bářina kontrola vzorku), douučit parkovací větev (`park_branch.py`,
  `export_park.py` ve větvi `ai-segmentation`, `street.onnx` 5,5 MB beze změny velikosti), A/B a regrese. Odhad 3–5 h.
  Zpráva `evaluation/orthophoto/REPORT.md`, oddíl „Šrafy a auta z modelu“. 29. 11. 2026 (větev `hatch-model`): 130 výřezů
  označeno, model přeučený (`?aimodel=street-hatch`), odložené výřezy lépe, slepé A/B 6 : 8 neprůkazné; zbývá Bářino
  rozhodnutí, regrese Prahy a Brna a prohlížeč v komplexním ověření.
  Bára 29. 11. 2026: nezapínat; soubor z webu vyndaný (model leží mimo git v `data/ai-seg/runs/hatch-2/both-int8.onnx`,
  k pokusu zkopírovat do `app/public/ai/street-hatch.onnx` a `?aimodel=street-hatch`).
- Zeď nebo plot za ulicí: profil v Lipsku končil 1,3 m před zdí (opraveno `?off=murkonec`); pravidlo „nový řez až
  ke zdi do 40 m“ (~~`?nastenu=1`~~) na 70 řezech nic nezměnilo, vypnuto (smazáno 28. 11. 2026, `docs/decisions.md`).
- Bulváry se zelení uprostřed: německé mapy povrchů (`towns/germany.js` STREET) mohou řez vystředěný v zeleném pásu
  odmítnout, protože pod středem není vozovka (neověřeno, nález 27. 11. 2026).
- Paneláky v zahraničí (skóre tvaru, velikosti a okolí; ~~`?off=panel2`~~, smazáno 28. 11. 2026, `docs/decisions.md`): Bára 27. 11. 2026 – raději panelák vynechat než
  ho dát, kde není.
- Kresby domů: statek má okno ve střeše jako tmavý čtvereček bez rámu; cihlový a štítový dům v 1 NP tmavou střechu
  bez okapu; druhá půlka severoamerických vzhledů neprošla kontrolou (27. 11. 2026).

- New York, 2nd Avenue u St Marks Place (`#cut=40.728295,-73.987892,29.2,22.0,22.0,1021949725`, Bára 1. 12. 2026):
  podle Street View je to cyklostezka, stání, 3 pruhy aut a pruh BUS. OSM (way 1021949725) má `lanes=3`, `lanes:bus=1`
  (jen 2 pruhy aut) a stání netaguje, aplikace proto kreslí stezka, 1,85 bez určení, 2 pruhy po 4,00, BUS, 1,85.
  Data: opravit OSM (`lanes=4`, `parking:left`). Kód: zvážit, jestli zbytek vozovky 1,85 vedle stezky v NY není stání.
  1st Avenue (`#cut=40.726634,-73.986012,29.2,22.0,22.0,1052627487`, Bára 1. 12.): složení sedí, jen stání kreslí jako
  krajnici. Důvod: odhad stání podle zákona jen na `residential` a `unclassified` (lanes.js PARK_GUESS), avenue jsou
  `primary`, OSM stání netaguje a New York nemá zdroj parkování (DC má inventář DDOT, SF curb zones). Možnosti: stání
  v OSM; data NYC (NYC Open Data, parking regulation signs); odhad i na `primary` (jen s měřením, platilo by všude).

- Paříž, rue de Rivoli (`#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122`): návštěvník 1. 12. 2026 v Opravě dat
  posunul hranice: stezka ↓ 4,51 → 5,66, stezka ↑ 5,89 → 5,19, BUS 4,75 → 4,30. Hranici mezi směry stezky dáváme do
  půlky mezi osami cyclewayí (walkways.js cycleTrack); ověřit na ortofotu, jestli to není soustavně posunuté.

- Wellington (Bára 2. 12. 2026), řezy po Arthur Street (`#cut=-41.29739122023981,174.7740291367168,-66.88494330881109,22.0,22.0,24636032`
  a tři další na SH 1, `…,-41.29736032668042,174.77427408503036,-66.76233486649939,35.0,35.0,16868570`): pěší plocha 285840922 neleží
  na řezu, je 18–42 m dál podél ulice, takže `?off=osmpedarea` je tu nezmění. Příčiny, které zůstaly: (1) obytná ulice (zóna) je jedna
  vozovka bez krajnice, proto 16 m „jízdní pruh“, když model obrub dá obrubu až k fasádě (jižní strana má šikmá/kolmá stání u
  `parking_aisle`); šířka nad asi 8 m by měla být vozovka + stání + chodník, ne jeden pruh (`derive/lanes.js` „zone“). (2) Stání z modelu
  aut (`ai-kerbs.js stallOf`): hloubka pod 4,4 m je šikmé, pod 3,2 m podélné, ač ortofoto má kolmé (4,2 m: „Parkování na chodníku 4,20“
  se šikmým obrázkem, protože auta stojí za obrubou na dlažbě parkoviště). OSM parkoviště 661279199 (`parking=surface`) a `parking_aisle`
  jsou od řezu daleko; řazení z nich nejde bez nové vazby. Nezměněno, bez měření nebezpečné.
- Zvolen, Jozefa Kozáčeka (vzorek `sample:137`, `#cut=48.577059020630884,19.12876436235237,-4.89,22,22,24467598`): špatně určený
  konec B (Bára 4. 12. 2026). Za pruhem je dlažba před budovou s přístřeškem, profil tam končí pásem 2,6 m a chodníkem 2,5 m;
  od `?off=parkstrip` je ten pás stání. ~~Opravit konec B~~ 4. 12. 2026 `?off=gapfacade`: řez mezerou do 8 m mezi domy končí
  na jejich uliční čáře (do 20 m, když mezerou vede cesta z OSM); pak znovu posoudit pás.
- Avenue de Sceaux (Antony, oprava uživatele 13. 12. 2026): stromořadí 2,79 m a chodník 0,94 m vlevo zúžené na 0,2 m,
  stání rozšířené. Z ortofota nerozhodnutelné (koruny zahrad nad okrajem ulice), spíš zkoušení editoru; ověřit fotkou z ulice.
- Úpravy uživatelů z týdenního přehledu (`node logging/weekly.mjs`, 13. 12. 2026, zatím neopravené): Trenčín Hodžova
  (zastávka: zeleň místo nástupiště, chybí pruh pro autobus; `#cut=48.896796181327595,18.059074076158442,-81.9`),
  Dorfstraße u 53.0387, 11.0616 (pruh 4 m místo 3 m, chybí chodníky), Ústí n. L. Metelkovo náměstí (vozovka 6,5 m, stání
  navíc), Utrecht Graadt van Roggenweg (zeleň je stromořadí). 198 přetažených konců bez uložené úpravy je v přehledu jako
  seznam stop.
  Soudce z ortofota (`weekly.mjs --judge`, 13. 12. 2026, 11 oprav): návštěvník má pravdu u Hodžovy (nástupiště a záliv
  zastávky nejsou v datech jako plochy, mezera se doplní zelení) a u Vilové (předzahrádka jako zpevněná plocha; opraveno
  koncem na hranici parcely), částečně u Metelkova náměstí (stání podle tagu, na fotce žádná auta) a u Utrecht Terschelling
  (mezi chodníkem a domy 4,2 m `paved_area`, na fotce zeleň se stromy: zbytková mezera se vyplní zpevněnou plochou místo
  zeleně); aplikace měla pravdu u Dorfstraße (chodníky na fotce nejsou), Avenue de Sceaux, Ferdinand Bolstraat (Amsterdam)
  a Avenida Francisco de Goya (Zaragoza); Graadt van Roggenweg nejisté (keře, nebo stromořadí).
- Úpravy návštěvníků 15.–16. 12. 2026 (D1, `detail` correction), posouzené okem na ortofotu 16. 12. 2026. Opraveno týž den: A (`plotgarden`)
  a Van Halewijnlaan (`kerbrow`); Punto Industrial zkoušeno a smazáno (`roadmin`, `docs/decisions.md`), zbytek otevřený.
  - ~~**A. Pás u fasády v Nizozemsku (BGT `erf`) jako zpevněná plocha, návštěvník ho přepsal na zeleň.**~~ (16. 12. 2026
    `plotgarden`: od 3 m u malého domu; pás 2,3 m v Dillenburgstraat zůstává dlažba.) Dillenburgstraat
    (51.6872, 5.13992; 4,48 a 2,3 m) a Vermeerstraat (52.14626, 5.39194; 5,95 m) jsou v BGT „erf“. Vermeerstraat: má pravdu,
    je to zahrada s keři. Dillenburgstraat: pás 2,3 m je ve stínu domu, nerozhodnuto (na druhé straně ulice je za živým plotem
    zahrada). Patří k nim Terschelling v Utrechtu (4,2 m). **Není to protimluv se smazaným `nlerf`:** v 10 řezech, kde soudce
    dal „hůř“ a zmizel zpevněný pás, měl pás 0,7 až 2,25 m (jednou i 3,43 m, tam ale zmizela i ulice), jediné „lépe“ mělo
    5,85 m. Návrh k pokusu za vypínačem: `erf` mezi chodníkem a domem široký aspoň asi 3 m kreslit jako předzahrádku a
    profil nechat dojít k domu (`nlerf` ho uřízl i u úzkých). Hranice 3 m je odhad z těchto pár řezů. Vzorky na to nestačí:
    v 79 + 12 nizozemských řezech `sample-more` a `sample-states` není u domu žádný takový pás přes 2,2 m, chce to cílený
    vzorek ulic s rodinnými domy.
  - Rijsenbergstraat, Gent (51.04113, 3.70393): pásy „neznámé“ 5,85 a 6,1 m u domů, návštěvník předzahrádky. Vpravo má spíš
    pravdu (oplocené pozemky s přístřešky před domem), vlevo je stín. V Belgii je to jiný případ než `erf` (zbytek bez dat).
  - Dordtsestraatweg, Rotterdam (51.88791, 4.49647): zkrácené konce, aplikace má pravdu aspoň vpravo (dlážděný chodník se
    stromy až k domům, BGT `voetpad` na obou stranách); vlevo je stín. Neopravovat.
  - Hogeweg (51.68745, 5.14118): vpravo za vozovkou pokračuje dlážděný dvůr, profil končí 0,75 m za ní; drobnost.
  - **B. „Úzká vozovka“ není jeden vzorec.** Ve třech z pěti řezů chybí v profilu řada zaparkovaných aut:
    - *Calle Punto Industrial*, Málaga (36.66159, -4.56601): návštěvník má pravdu, pruh 2,5 m je málo. Vozovka vede od
      oplocení až zhruba ke konci B (asi 6,5 m) a u oplocení stojí řada aut; profil má místo toho zpevněné plochy 1,98
      a 2,35 m a chodník u haly už v něm není.
    - *Rue André Laurent*, Montreuil (48.85082, 2.45718): návštěvník má z větší části pravdu. Vlevo stojí auta u obruby,
      vozovka i s nimi má asi 6 až 6,5 m, a „zeleň“ 2 m vpravo neexistuje (úzký chodník a hned dům nebo zeď).
    - ~~*Van Halewijnlaan*~~ (16. 12. 2026 `kerbrow`: stání na jedné straně; na druhé ne, je tam stromořadí), Haag (52.07599, 4.34622): auta stojí po obou stranách, zčásti nejspíš přes obrubu, profil stání
      nemá. Rozšířený pruh 4,89 m to jen obchází.
    - *Calle Laurel* (42.05878, -1.5958): aplikace má pravdu, mezi obrubami je asi 4,9 m (profil 5,0). Chodník 5,4 m vpravo
      je ale moc široký, za obrubou je chodník a pak předsazené vstupy a dvorky domů.
    - *Van Naeltwijckstraat*, Haag (52.07708, 4.34442): šikmé stání 4,5 m sedí, zúžení na 2 m ne; šířka pruhu je ve stínu.
    Souvisí se stáním tam, kde ho odhad ani BGT nemá (bod 3 nahoře); stání z ortofota soudce nepozná, ověřovat okem nebo
    fotkou z ulice.
  - Neposouzené drobnosti: Nobelberg (BE), Calle Mayor (Madrid), Laurens Costerplein, Avinguda de la Independència, Untzaga
    plaza, San Agustin kalea, Vierlinghstraat, De Klap, Haarstraat, Gedempte Zuiderdiep.
- Úpravy a hlášení návštěvníků 16.–17. 12. 2026 (ortofoto, OSM):
  - ~~Hintham u Den Boschu (51.70138, 5.34756): profil končil u živých plotů, souběžné vozovky, stání a chodníky za nimi chyběly~~
    (17. 12. 2026 `hedgeroad`). Zbývá: Na Chmelnicích v Plzni (49.76357, 13.34743) jde nově přes zeď a svah na parkoviště
    u bytovek, Lesní kolonie (48.92729, 14.45647) o 1,5 m za plot.
  - Varšava, Marszałkowska (52.23333, 21.00964): ortofoto z 27. 4. 2025 ukazuje 3 pruhy, OSM má od 7. 10. 2025 dva a podle
    něj kreslíme; nové rozdělení vozovky z fotky nejde zjistit. Pruhy 4 m zúžené na 3,75 m (`roomylane`), návštěvník má
    u kraje 3 m a krajnici 2,23 m. Ověřit, až bude novější snímek.
  - ~~Binnenhof (NL): pás trávníku se stromky mezi stáním a chodníkem byl zpevněná plocha~~ (17. 12. 2026 `bareland`).
    ~~Písčité hřiště celé jako zeleň (Sloetmarke, Kymmellstraat)~~ (17. 12. 2026 `looseground`: písek podle ortofota).
    Zbývá: dlážděné náměstí, které BGT vede jako písek, je teď písek (Van Galenstraat, Henri Taymansstraat), meze
    holého písku jsou z 6 řezů (při novém ortofotu zkontrolovat Binnenhof), stromořadí v písku zůstává zelené, a někde profil nově skončí u vozovky před takovou plochou (Lindehof, De Jerden, Tuinkers,
    Wagensveldstraat). Pás 0,85 m u pravé fasády Binnenhofu je ve stínu, nerozhodnuto.
- Záloha ČÚZK nad metrem (22. 12. 2026, při výpadku IPR; Olbrachtova u stanice Budějovická, 50.044769, 14.448049): obrázek DTM kreslí
  podzemní „speciální dráhu“ (úroveň −2, barva 212,189,199) přes povrch, `dmvs.js` ji čte jako dráhu a vozovka zmizí. GetFeatureInfo
  v témže místě vrací i „provozní plochu pozemní komunikace“ s úrovní 0. Návrh: u téhle barvy se ptát na typ na úrovni 0, ve víc bodech
  řezu (pod jednou růžovou plochou leží vozovka i chodník), případně okraje z čar nebo z modelu obrub.
- Opravy návštěvníků 20.–22. 12. 2026 (8, posouzené z ortofota 22. 12.):
  - ~~Aleja Grunwaldzka, Gdaňsk~~ (31. 12. 2026, `evenpair`) (`way/236832905`, 54.375368, 18.617583, −70,2°): tramvajový pás má dvě stejné koleje, profil dal 5,4 a 1,4 m,
    návštěvník má pravdu (3,6 a 3,15). Okraj vozovky z modelu obrub leží mezi kolejemi OSM (osy −3,26 a 0,37 m, okraj 0,02), jedna
    kolej je pak `tram_lane` ve vozovce, druhá zbytek `tramway`. Návrh: dvě sousední koleje dělit v půli mezi osami a dát jim stejný druh.
  - Plac Jagielloński, Krynki (`way/802622134`, 53.264933, 23.772854, kruhový objezd bez `lanes`): na 8,8 m vozovky jeden pruh 4 m a dvě krajnice
    po 2,4 m; návštěvník nakreslil dva pruhy. Krajnice na snímku nejsou, počet pruhů a směr z OSM ani ze snímku jistě nevyjde.
  - Chodník bez šířky v OSM (`way/689756579`, 52.748656, 15.244589): profil 2 m, na snímku asi 3 m, návštěvník 3,5.
  - Generała Józefa Bema, Krynki: model obrub selhal (snímek); s ním profil sedí (vozovka 7,6, zeleň, chodník). Druhý řez na Placu
    Jagiellońském také selhal, snímek je ve stínu stromů, nerozhodnuto.
  - Tadeusza Kościuszki (`way/173468011`): jeden pruh místo dvou opravil už `bothways` (22. 12.). Národní (posun o 25 cm) a Olbrachtova
    (zkrácený konec plochy) nejsou chyby.
- Oprava návštěvníka 17. 12. 2026, Polsko, Trzebownisko u Řešova (`way/755665930`, 50.078157, 22.034098): na ortofotu GUGiK má
  vozovka mezi obrubníky asi 8,4 m a chodníky 1,9 a 1,6 m, oprava (8,6; 1,6; 1,6) je tedy správně. Návštěvník dostal profil bez
  modelu obrub (stejný vychází s `?ai=0`: zeleň 14,15, chodník 6, vozovka 6,3, chodník 3,05); proč se mu model nespustil, nevíme.
  S modelem sedí celková šířka (12,2 m proti asi 11,9) a zmizí zeleň, ale vozovka je pořád úzká (6,5 m, chodníky 3,15 a 2,5):
  světlý zaprášený okraj asfaltu bere jako chodník. Z jednoho řezu pravidlo nedělat, zkusit s dalšími podobnými.
- Konec ulice na hranici parcely (`derive/parcel-edge.js`, `?off=parcelend`, 13. 12. 2026; Česko RÚIAN, Německo ALKIS
  v Hamburku, Dolním Sasku a NRW, s druhem; Berlín, Braniborsko, Slovensko, Francie, Španělsko, Nizozemsko a Washington
  bez druhu; New York MapPLUTO): hraniční řezy z měření, kde profil končí dřív, než by člověk čekal: Brno Střední (dlážděný
  vstup před domem), Praha Železničářů (dvůr se stromy za stromořadím). Bez druhu pozemku se zeleň neodřízne nikdy
  (předzahrádky panelových domů zůstanou); kde by šel druh doplnit: Braniborsko (třídy AAA, ale jedna třída na dotaz),
  Francie (MAJIC ne, otevřené není). Nenalezeno nebo nefunkční: Boston (služba nebere výřez, vrací 18 MB), Meklenbursko
  (prázdná odpověď), Hesensko (chyba serveru), Bavorsko (placené), Polsko (ULDK jen parcela pod bodem), Švýcarsko
  (geo.admin identify pod bodem), Rakousko (DKM BEV jen ke stažení, chtělo by vlastní dlaždice), Lichtenštejnsko
  (placené), Slovinsko, Belgie, Lucembursko, Itálie, Portugalsko, pobaltí a malé státy (neověřeno), Dánsko, Finsko,
  Nový Zéland (s klíčem, nezkoušeno); `evaluation/parcels/*.md`.
  Velký vzorek (`sample-more`, 13. 12. 2026): Valladolid Calle de la Salud odřízne veřejný zpevněný pás podél železnice
  (parcela drah; soudce z ortofota přes API tam vidí koleje a štěrk, tedy lépe: ověřit okem, pak škrtnout); nejisté dvory a zpevněné plochy ve Francii a Španělsku (Štrasburk Cour des Bœufs, Palma Carrer de Catany,
  Valencie Carrer de la Creu). Kdyby se ozvali uživatelé: bez druhu pozemku odříznout zpevněné plochy jen na parcele s domem.
  Dům na parcele = zahrada (`parcelhouse`, soudce z ortofota 13. 12. 2026, 20 řezů: 13 lépe, 1 hůř): Prešov Bulharská
  dostane na konci A „zahradu“ vedle stavební plochy a pásu zeleně (mění se jen popis konce); Trenčín K výstavisku nejisté.
- Mezera mezi domy širší než 8 m bez cesty z OSM (zahrada mezi vilami: Salzburg Fürstenallee, St. Pölten Waldstraße, Luzern Wesemlinring):
  konec zůstává za posledním, co OSM zná. Předzahrádku od veřejného prostoru bez plotu, zdi nebo vrstvy vlastnictví
  nerozeznáme; nápad: katastr nebo vrstvy veřejného prostranství (RÚIAN parcely, ALKIS) jako hranice.
- Pás stání za obrubou (`derive/park-strip.js`, `?off=parkstrip`, 4. 12. 2026): pravidlo nepozná dlažbu chodníku od stání;
  kdyby se ukázaly chyby, zkusit podmínku, že model aut (`ai-kerbs.js`) na pásu vidí auto.
- Odhadnuté podélné stání v oblouku průjezdní ulice (oprava uživatele 7. 12. 2026, Palackého u Metelkova náměstí
  v Teplicích, `#cut=50.648463,13.837343,20.6,22,55,23337590`): jednosměrka široká 6,7 m bez značek `parking:*` v OSM
  dostane 2 m stání z pravidla o volné šířce, na ortofotu tam žádné auto nestojí a uživatel ho prakticky zrušil(a).
  Jeden případ, pravidlo se nemění.
- ~~Ochranné cyklopruhy (recenze 8. 12. 2026): stání z OSM, směry bez dvojice, odhad z OSM, dvě rychlosti obousměrného
  pruhu.~~ Opraveno 8. 12. 2026; směry polovin sdíleného pruhu řešit netřeba (pruh užší než 5 m, na dva se nerozdělí).
- Ochranné cyklopruhy: ze změněných řezů jsou na ortofotu zkontrolované jen Trnava a Vídeň (way 4583315, v pořádku).
- Ostrava, 1. máje jižně od 28. října (w26362389, 8. 12. 2026): jižní směr má podle ortofota jeden pruh, my kreslíme dva;
  severní směr (2 pruhy) sedí. OSM má jen `lanes=2` (ve skutečnosti 3 pruhy), takže se podle něj řídit nedá; opravit v OSM,
  nebo číst čáry vedle kolejí z ortofota. Ostatní dvě ramena opravena 8. 12. 2026.
- Chodník bez značky v OSM jako „krajnice“ (opravy uživatele 9. 12. 2026, Dorfstraße v Wendlandu, K 18, 
  `#cut=53.038652544522336,11.061632978256352,-90.6,14,14,1365723986`): vozovka 7,5 m s přerušovanou čarou, OSM bez
  `sidewalk`; na Mapillary snímku (13. 8. 2025) je u obruby dlážděný chodník, odhad ho nakreslil jako krajnici 1,14 m
  a pruhy 4,0 + 3,46 m (uživatel: chodník 1,4–1,6 m, pruhy 3 + 3 m, druhý chodník 1,85 m). Kus u okraje pod `LANE_MIN`
  je podle `ortho/lanes.js` krajnice a chodník se z ortofota bez čáry obruby nepozná. Z 22 oprav v logu se krajnice
  týkají jen těchto dvou (stejné místo), jako systematickou chybu to nevidím; ověřit na vzorku německých vesnic, než se
  sáhne na pravidlo.

- **Široká krajnice z odhadu (databáze ulic 12. 12. 2026, 46 z 250 českých ulic, `profily-bug-wide-shoulders.md` v databázi).**
  Návrh databáze: krajnici ≥ 2 m dát stání, když ho má sousední řez téže cesty. Ověřeno na ortofotu 8 řezů a stání je jen
  v jednom: Roentgenova (auta za vodicí čárou nahoře). Jinak:
  - Purkyňova (Brno), Sušická (Plzeň), Hvožďanská: řez v rozšíření u křižovatky, vjezdu nebo ve dvoře, tedy umístění řezu
    a vozovka technické mapy;
  - Milady Horákové (Hradec Králové): 4–5 vyznačených pruhů, profil 4,5 + 4,5 a krajnice 5,75 po stranách. Čáry z ortofota
    se nepoužily: proč?
  - Lovosická: šrafy, krajnice je správně;
  - Bubenečská: zastávka autobusu (klikatá čára, „BUS“). Pruh zastávky ze značení zatím nečteme.
  Stání podle sousedních řezů proto nezavádět. Otevřené: počet pruhů na Milady Horákové, zastávka ze značení, řez
  u rozšíření křižovatky. Databáze by krajnici z odhadu (`source: estimate`) neměla brát jako volnou vozovku.
  Rozbor 12. 12. 2026:
  - Milady Horákové: řez je tam, kde se připojuje Holická (secondary, jednosměrná, `lanes=4`). Vozovka technické mapy
    (20,5 m) obsahuje obě, pravidla znají jen `lanes=2` Milady Horákové. Ortofoto přečetlo 4 pruhy (2,50 | 3,38 | 2,88 | 3,04)
    a kus 8,71 m ve stínu stromu, pojistka „ne víc pruhů, než mají pravidla“ to celé zahodila. Oprava: k počtu pruhů
    přičíst cesty, které řez protíná ve stejné vozovce, nebo pojistku povolit, když se vozovka slévá s jinou cestou.
  - Bubenečská: zastávkový pruh s klikatou čarou (V 11a) je dlouhý přes 50 m a bod zastávky v OSM je 66 m od řezu.
    Hledání zastávky sahá 15 m (`busStopsAcross`), prodloužení na 70 m by z krajnic u zastávek dělalo zálivy.
    Oprava: číst klikatou čáru z ortofota.
  - Purkyňova: řez 15,2 m od napojení obslužné cesty, přesně na hraně `JUNCTION_CLEARANCE` 15 m. Vozovka je tam ještě
    rozšířená do vjezdu. Oprava: po umístění porovnat šířku vozovky s místem o 10–20 m dál a řez posunout, kde je
    o hodně širší (potřebuje mapu povrchů už při umisťování).

- **Vídeň, Burgring (databáze ulic 12. 12. 2026, AT-0007, 48.20370, 16.36387):** řez hlavní vozovky (cesta 29065863)
  má dva tramvajové pásy po 8,1–8,3 m: green 1,2 | lane 2,77 | tram_lane 8,1 | lane 3,74 | lane 4,38 | tram_lane 8,29 | …
  Ring má ale samostatný tramvajový pás a vedlejší vozovku, tramvaj ve vozovce tu být nemá. Nerozebráno.

- **Okraj „uzavřený pozemek“ (databáze ulic 13. 12. 2026):** řez by měl hlásit `closed`, když za okrajem začíná
  uzavřený areál (`access` = private | no, `landuse` = industrial | military | railway, `man_made` = water_works |
  wastewater_plant | reservoir_covered). Dlaždice OSM tyhle plochy nemají (`tools/build_osm_data.sh`, jen `allotments`
  ve vrstvě water), takže by se musela přidat vrstva a přestavět dlaždice všech států. Databáze zatím používá vlastní
  zálohu `lib/edge-land.mjs`.

- **Hlášení návštěvníků 13.–14. 12. 2026 (posouzená přes API, `node logging/reports.mjs 20 --judge`):**
  - ~~*Washington, L Street NW*~~ (15. 12. 2026: od `parktrack` stezka 3,53 m u severní obruby) (`#cut=38.903736,-77.042550,-89.7,22.0,22.0,696737929`): chráněný cyklopruh s bufferem
    u severní obruby chybí. V OSM je `cycleway:left=separate` a samostatná `highway=cycleway` (1328182424) leží asi 7,7 m
    od osy, tedy uvnitř vozovky z mapy povrchů; profil ji nevezme a ukazuje 3 pruhy, parkování a chodník. Samostatná
    cyklostezka uvnitř změřené vozovky by měla být pruhem pro kola (s bufferem), ne zahozena.
  - ~~*Washington, 16th Street NW*~~ (15. 12. `peakbus`) (`…,367152826`): západní pruh je ráno autobusový (`lanes:psv:backward:conditional=1 @
    (Mo-Fr 07:00-09:30)`, `cycleway:left=share_busway`), mimo špičku se tam parkuje. Aplikace kreslí jen parkování;
    časově omezený bus pruh (a sdílení s koly) by měl být aspoň poznámkou nebo pruhem „bus / parkování“.
  - *Washington, Connecticut Ave NW* (`…,382852845`): zeleň 2,1 m mezi parkováním a chodníkem je podle návštěvníka
    mnohem užší; parkování je ve špičce zakázané (časové podmínky nemodelujeme). Šířku zeleně ověřit proti mapě povrchů.
  - *Nice, Rue Parmentier* (`#cut=43.713775,7.258069,87.4,22.0,22.0,38150954`): vpravo není chodník. OSM má
    `sidewalk=left`, `oneway=yes`, přesto profil kreslí chodník 2,95 m i vpravo; zjistit, odkud se vzal (zbytek do fasády?).
  - *Stuttgart, Mozartstraße* a *Magdeburg, Lassallestraße*: výšky domů špatně (terén nemodelujeme); *Utrecht, Bertha von
    Suttnerlaan*: `roof:levels` se zřejmě přičítá k `building:levels` jako plná podlaží (1 + 2 v podkroví nakresleno jako
    3 + střecha). Ověřit v kresbě domů.
  - Starší hlášení (listopad) přehraná současným kódem 14. 12.: opravené jsou Střelničná (2 + 2 pruhy), „wall“ místo
    vozovky (Rybova v HK, Plumlovská, „230“), nadchod Na Klaudiánce a Devětsilová. Dál platí: *Strossmayerovo nám.*
    (`#cut=50.098778,14.433932,-82.7,22.0,22.0,1070135639`: na jižní straně u tramvaje přístupová cesta 2,75 m, zásobování
    a stromořadí, které tam podle hlášení a ortofota nejsou), *Libocká* (`…,580415705`: přístupová cesta 4,05 m a k ní
    chodník 2 m, ve skutečnosti jeden pás asi 3–4 m), *V Zeleni* (`…,32915832`: chodníky 3,3 a 3,5 m, na fotce zeleň
    a předzahrádky), *Plumlovská* (`…,147370036`: jen zeleň a pruhy, chybí parkování, stromořadí a chodníky).
    Smetanovo nábř. (4 tramvajové pásy u výhybek) se v přehrávce nenačetlo, ověřit.
  - Další hlášení a opravy 14. 12. (posouzené přes API, `reports.mjs 3 --judge`, `weekly.mjs --since=2026-12-14 --judge`):
    - *Groningen, Van Lenneplaan* (`#cut=53.194114,6.569288,-4.4,22.0,22.0,772684747`): na straně B u vody se neparkuje
      (soudce: návštěvník má pravdu, auta jen na straně A u domů). OSM nemá tagy parkování; vpravo je odhad podle zákona
      (vozovka dost široká), vlevo záliv z mapy povrchů. Pokus `baysonly` (záliv u jedné obruby = žádný odhad u druhé)
      zhoršil 5 řezů z 11, smazán (`docs/decisions.md`). Zbývá zákaz stání, který data nemají (případně tag v OSM).
    - *Praha, Bryksova* (`#cut=50.102204,14.582529,-83.9,22.0,22.0,16489259`): návštěvník přepsal levý pás 18,38 m
      „chodník“ na „neznámé“ a vpravo zúžil zeleň (3,64 → 0,2 m) ve prospěch stromořadí (3,41 → 6,85 m). Soudce: zčásti
      pravda; vlevo je trávník, kolmá stání a úzká pěšina sloučené do jednoho chodníku, vpravo je zeleň pod souvislými
      korunami. Chodník 18 m je jedna plocha technické mapy ČÚZK (`dtm`), aplikace ji jen převzala; IPR v Node
      neodpovídal, ověřit s technickou mapou IPR.
    - *Zlín, třída Tomáše Bati* (`#cut=49.225224,17.687561,-85,22.0,22.0,299242070`): návštěvník přepsal parkování 2,4 m na
      jízdní pruh. Soudce nejistý (na ortofotu u obruby jedna dodávka; pruh 2,4 m na silnici I. třídy je nepravděpodobný).
      OSM má `lanes=4`; parkování nakreslil model aut z ortofota a vzal tím jeden pruh (zbylé musí mít 2,75 m). Pokus
      `aikeeplanes` (model nesmí ubrat pruh, který OSM počítá) lépe 3, hůř 3 (Corso Palermo: `lanes` počítá i pruh se
      stáním), smazán (`docs/decisions.md`).
    - ~~*Montreuil, Avenue de la République*~~ (15. 12. 2026 zahrádky `parcelgreen`; stání u západní obruby zůstává pro bod 3 nahoře) (`#cut=48.851585,2.456387`, way 48360325, `secondary`, `lanes=2`,
      `sidewalk:both=separate`): návštěvník přepsal zeleň 6,3 m na předzahrádky (5,1 m) a zúžil chodník (2,4 → 1,85 m);
      druhé hlášení: zeleň tam není a dva autobusy se nevyhnou bez najetí na chodník. Na ortofotu (oko, 15. 12.) má
      pravdu: na straně A jsou zahrádky domů za plotem, ne veřejná zeleň, a podél západní obruby stojí řada aut, kterou
      profil nemá (na `secondary` odhad podle zákona stání nekreslí, model aut ho nevzal). Profil je odhad z ortofota a OSM
      bez mapy povrchů; obruby asi sedí o 1–2 m vedle. Otevřené: zahrádky před domem poznat od veřejné zeleně (oplocení,
      `garden` v OSM) a stání u obruby na `secondary` (soudce na to nestačí, viz `parking-check.md`).

- **Kontrola Fable 14. 12. 2026 (neblokující):**
  - ~~`parktrack`: stání do 4 m se změní na stezku, i když stezka vedle už je~~ (14. 12.: jen `highway=cycleway` a ne do
    2 m od jiného cyklistického pásu, test, `docs/profile-derivation.md`; na 1480 řezech beze změny, L Street dál stezka)
  - ~~Paměť parcel: ALKIS chybu spolkne a prázdno se zapamatuje~~ (14. 12.: výsledek s nedostupnou zemí je `failed`,
    použije se jen pro ten řez a nezapamatuje se; test `tests/alkis-parcels.test.js`)
  - `germany-alkis.js`: řez se středem v Berlíně, Hamburku nebo Brémách se ptá jen městského státu, vnější strana přes
    hranici zůstane bez parcel (vědomý kompromis).
  - ~~`evaluation/ortho-judge/street-photos.mjs`: nepovedené stažení fotky se zapamatuje jako „bez fotky“.~~ (31. 12. 2026: chyba, příště se stáhne znovu)

- **Kontrola Fable 15. 12. 2026 před pushem (neblokující):**
  - ~~Typický řez přepíná globální město řezem za hranicí~~ (15. 12.: typický řez smazán)
  - ~~`peakbus` na jednosměrce označil stání u obou obrub~~ (15. 12.: jen když stání má jedna obruba, test)
  - ~~`peakbus`: hodiny, které uložený profil zahodí (`validate.js`), se na čerstvém řezu ukázaly~~ (15. 12.: jeden vzor
    `PEAK_HOURS` v `types.js` pro odvození i kontrolu)
  - `parcelgreen`: díra v katastru pod vozovkou (nebo nedostupná země ALKIS) udělá ze zeleně na cizí parcele zahradu i u
    obecního pásu; sledovat při plném měření před nasazením.
  - ~~`evaluation/ortho-judge/parking-check.mjs` čte běhy smazaného vypínače `aikeeplanes`.~~ (31. 12. 2026: v kódu vysvětleno, `-old` je dnešní kód)

- Polsko: vrstva mapy Ortofoto se ptá HighResolution, který při zátěži vrací bílé dlaždice (pruhy a model obrub mají od 18. 12. 2026 zálohu StandardResolution, mapa ne). Ověřit, jestli je na mapě bílo, případně záloha i pro vrstvu mapy. Po nasazení ověřit v logu podíl `kerb_model=no_image` v Polsku (předtím 61 %). 31. 12. 2026 (svátek): 16 dlaždic ze čtyř měst bez bílé; zkusit v pracovní den.

## Mapy povrchů a data měst

- ~~Opakované čekání na server, na který se nedá dostat~~ 31. 12. 2026 (`gis.js`): po prvním neúspěchu se 5 minut ptá jen jednou.
- **Plzeň blokuje čtení z prohlížeče (31. 12. 2026).** `ags.plzen.eu` neposílá `Access-Control-Allow-Origin`, všechny řezy ve městě jdou ze
  zálohy ČÚZK (bez plotů, stání, stromů a městského ortofota). Napsat správci (Bára). Aplikace se přitom ptá třikrát, řez se kvůli tomu
  čeká zbytečně dlouho. Kontrola zdrojů to od 31. 12. 2026 hlásí (`tools/check_sources_lib.mjs watched`).
- **Vídeň, Vorgartenstraße (databáze ulic 1. 1. 2027, 48.224326, 16.401581, cesta 422435672):** směr vozovky bez vlastní osy opravený
  (`onewaydir`), na místě neověřený: vrstvy FMZK `FMZKVERKEHR1OGD` a `FMZKVERKEHR2OGD` vracely HTTP 500. Zkontrolovat, až poběží.
- **Kontrola zdrojů 31. 12. 2026, dvakrát po sobě:** Přerov (`gis.prerov.eu`, neodpoví včas), Vídeň (`data.wien.gv.at` HTTP 500), Hamburk
  (`api.hamburg.de` HTTP 503), linie Bratislavy (`geoportal.bratislava.sk` HTTP 403). Zkusit znovu po svátcích.

- ~~Prešov: vrstvy `vw_dp_*` za tokenem~~ (Bára 25. 11. 2026: pasport vyřazený, zůstaly stromy a čáry mapy; kdyby se vrstvy vrátily, kód je v historii).
- Nizozemsko: BGT kreslí červené cyklopruhy na vozovce jako „fietspad“ (měření: 13× cyklostezka navíc). Pokus
  `?fietsstrook=1` nepomohl; zkusit jinak (barva na ortofotu, OSM `cycleway=lane` a šířka).
- Nizozemsko: Nassauplein v Haagu (střední pás přes 16 m) dostane odhad místo BGT, vozovky jsou dál než 10 m.
- Nizozemsko: parkovací místa Amsterdamu (`?amspark=1`): spojit jednotlivá místa do souvislých úseků (mezery do 1 m),
  způsob stání brát pro plochy BGT. Licence města neuvedena.
- Krakov: A/B mapy povrchů slabé (lépe 7, hůř 6), od 26. 11. 2026 vypnuto (`?krakow=1`). Přepustit A/B po vrácení
  „Ścieżky“ na chodník, kdyby přišel souhlas MSIP.
- Belgie: A/B čar GRB a PICC slabé (lépe 4, hůř 2): zapnuto.
- Flandry, plochy GRB (WBN + WGO, `evaluation/belgium/ab-wbn/REPORT.md`, lépe 10, hůř 2): zóna za obrubou je jedna,
  s OSM `cycleway=track` vzniká „chodník s koly“ místo chodníku a cyklostezky (ge1, lex1); ulice v jedné úrovni
  (obruba jen na jedné straně) dál odhadem; bulváry se souběžnými cestami (mex2) hrubě.
- Polsko: ortofoto GUGiK bez vlastního A/B (je v obou ramenech).
- ~~Paříž: u fasády často pruh „plocha“ 0,65 m (mezera mezi budovou z OSM a chodníkem Plan de voirie)~~ (26. 11. 2026:
  sdílené pravidlo proužku u fasády, `evaluation/archive/facade-strip`; BD TOPO není blíž než OSM; soukromé bloky Plan de voirie
  sedí na chodník do 0,2 m, ale slepé A/B jen 5 : 2, vypnuté `?ilots=1`, `evaluation/france/facade/REPORT.md`). Zbývá:
  ustoupená přízemí a předprostory (blok končí u chodníku, dům dál).
- ~~Paříž: široká vozovka „pruh 4 m + krajnice“, ztracený buspruh, bulvár s promenádou~~ (23. 11. částečně:
  `evaluation/france/ab/boulevards/REPORT.md`). Zbývá: krajnice u 10 z 26 bulvárů (široké vozovky bez čar na ortofotu IGN;
  zkusit pařížský PCRS 5 cm, jen soubory), řez v ústí boční ulice (Sébastopol) a na cyklostezce za koncem bulváru
  (Magenta), Quai aux Fleurs bere i nižší ulici za zdí, chybějící vrstvy mapy (ostrůvky, oddělovače, rampy). Cílené řezy:
  mosty přes Périphérique, nábřeží. Evidence stání: Rue Fromentin, Chaufourniers, Place des Alpes ztratily odhad stání
  (evidence tam nic nemá); ověřit na fotkách.
- Francie: šířky vozovek BD TOPO (`?sirka=1`) bez A/B; další města s mapou povrchů (Lyon `pvochausseetrottoir`,
  Bordeaux, Nantes, Toulouse) neprověřená.
- Španělsko: Zaragoza, vozovka jako pás kolem os OSM přesahuje přes trávu, kterou mapa nemá (zg12); A Coruña (vozovky,
  chodníky, stání 1 : 500, licence nejasná): Bára 23. 11. nechce se ptát, zatím nepoužívat; Valencie (obruby s typem okolí, vodorovné značení) zkusit znovu;
  Madrid jen obrázek (čtení barev jako `dmvs.js`?); ortofoto ICGC 25 cm 2025 v Katalánsku ostřejší než PNOA (hranice
  Katalánska); měření: chybí chodník 10×, stání 8× (`evaluation/universal`, es-*).
- Portugalsko: chybí stání (16×, často kolmé) a chodník (13×) v měření; stání EMEL Lisabon (12 tisíc úseků s orientací,
  CC BY-SA) a buspruhy Porta (CC0) jen jako statické soubory při nasazení; ortofoto Madeiry (IRIG, licence neuvedená) a
  Azor (bez CORS, jen podklad mapy); ~~Monako~~ (23. 11. přidáno), Andorra bez ortofota odložit.
- ~~Španělsko **(Bára)**: vrstva PNOA v mapě ukazuje i Melillu (snímek Airbus, licence nevyjasněná)~~ Bára 27. 11. 2026:
  vyjmout; už platí (`app.js` vynechá prstenec Melilly z vrstvy, `ES_NOT_PNOA`).
- ~~Španělsko: Catastro se ptá i v Baskicku a Navaře (recenze, nález 5)~~ (Bára 23. 11. 2026: vynecháno podle hranic NUTS 2
  GISCO, `regions-es.json`, enkláva Treviño zůstává Burgosu)
- Španělsko: foralní katastr Álavy má proti OSM soustavně o 2 podlaží víc (`evaluation/spain/foral-ab/REPORT.md`):
  ověřit na fotkách z ulice; potvrdí-li se nadhodnocení, vypnout `ar` ve `FORAL_ON`. A/B Pamplony bez OSM (Navarra
  chybí v lokálním výřezu i v balíku R2): zopakovat srovnání s OSM, až bude balík Navarry.
- ~~Španělsko: rok z katastru dává v `buildingStyle` české vzhledy „sorela“ a „typový dům“~~ (vyřešeno 23. 11. 2026 v 130f161:
  socialistické vzhledy jen v CZ, SK, PL, EE a bývalé NDR, jinde poválečný dům; hlídá `tests/house-looks.test.js`).
- ~~Španělsko **(Bára)**: Catastro je jen v patičce, ne v kreditu exportu~~ Bára 27. 11. 2026: přidat; hotovo (`esCatastro`).
- ~~Portugalsko **(Bára)**: popis dat „ortofota DGT a OSM“ neplatí na Madeiře a Azorech~~ Bára 27. 11. 2026: tam „OSM“;
  hotovo obecně (kde ortofoto státu nedosahuje, `orthoHereAt` zná i mezery PT a ES).
- ~~Kypr **(Bára)**: kredit ortofota v exportu bez roku~~ Bára 27. 11. 2026: doplnit; hotovo („…, 2019“).
- ~~Kypr: kredit budov DLS je v exportu u každého kyperského řezu; kredit britských značek se počítá ze Stavu, ne ze značek
  přidaných v Návrhu~~ (26. 11. 2026: `cyDls` jen s domem z DLS, `exportSources` bere značky Stavu i Návrhu).
- ~~Kypr: `lanes-ortho.js` „cy“: napůl chybějící dlaždice (404 u Zelené linie) dávají jas 0 místo NaN (vyplnit NaN nebo
  hlídat podíl prázdna). Malta: WMS vrací chybu jako 200 `text/xml` (hlídat content-type, hlásit výpadek); podklad mapy
  jako JPEG místo PNG (`app.js`). Kypr i Malta: `streetmix.js` neposílá `leftHandTraffic`.~~ (26. 11. 2026: průhledný
  pixel = NaN, víc než polovina neznámá = žádný obraz, „cy“ v kontrole prázdna; XML místo obrazu = výpadek (`askImage`; od 26. 11. 2026 po nepřátelské recenzi „bez snímku“, viz níže);
  podklad Malty uvnitř JPEG, u pobřeží PNG jako Slovinsko; `leftHandTraffic` z `country.leftHand`; `tests/ortho-tiles.test.js`)
- Kypr **(Bára)**: ~~chodník 2 / 2,5 m (doporučení)~~ (23. 11.: bez červené, oranžově podle třídy ulice); 3 m na směr vedle stání; ~~jednosměrka: stát jen vlevo?~~ (Bára 27. 11. 2026: ne, po obou stranách, kde se vejde – sdílené pravidlo, už platí); protisměrní
  cyklisté ~~bez tabulky~~ (23. 11.: bez značky); zóna 30 nekreslit; pěší zóna jako „povinná pěší cesta“. Sever ostrova jako samostatný stát
  (zatím nemáme). Měření: chybí chodník 9×, stání 5×.
- Malta **(Bára)**: ~~volná šířka DC15 (4,1 / 3 m), nebo 3 m na směr?~~ (23. 11.: v kódu větší z DC15 a 2,5 m na pruh);
  ~~chodník 1,2 / 1,5 m?~~ (23. 11.: 1,2 m oranžově; Table 1A přečíst jako obraz); ~~cyklo, BUS a pruhy bez
  varování, nebo britské normy (LTN 1/20)?~~ (Bára 27. 11. 2026: britské, oranžově: cyklopruh 2 m, stezka 2 / 3 m, BUS 4 m; pruhy dál bez); podélné stání 2,4 m (standard parkovišť) zatím ne; zákaz stání jako II.D6
  „No waiting“. Výškový model 2018 (1 m, CC BY 4.0) by šel na výšky domů.
- Itálie: další regiony, jak budou otevírat ortofota (Lombardie a Ligurie mají služby rozbité, Benátsko a Sardinie
  neodpovídají, Furlansko a Trento bez CORS, Apulie 2023 bez licence); plochy silnic Bologni rozdělit čarami obrub; dílčí
  nálety Emilie-Romagny 2023–26 (CC BY 4.0) zapojit podle jejich pokrytí.
  ~~**(Bára)**: chodník 0,9, nebo 1,5 m?; pruh podle kategorie silnice?; jednosměrka II.349, nebo II.348?~~ Bára 27. 11. 2026:
  chodník červeně pod 0,9, oranžově pod 1,5 m; jednosměrka II.349 (obojí už platí v `countries/IT.js`); pruh podle třídy z OSM.
- ~~Itálie **(Bára)**: kredit Turína „© Città di Torino (CC BY 4.0)“ je výklad; podmínky geoportálu chtějí znění „Base
  cartografica realizzata da …, integrata con … della Città di Torino reperiti sul Geoportale del Comune di Torino“: přepsat?~~
  (Bára 23. 11. 2026: ano, kredit, mapa i patička ve znění Geoportálu)
- Itálie: italská značka zastávky (modrá čtvercová s autobusem) místo rakouského „H“; mapa povrchů Bologni (vypnutá):
  `records` končí bez varování na 500 plochách, výplň „zbytek je chodník“ rozdělit čarami obrub, než se zapne; 3,50 m pro
  pruhy s autobusy mimo vyhrazený pruh (D.M. 2001 bod 3.4.2) aplikace nepozná; ~~hranice obcí GISCO 1 : 1 M nahradit
  přesnějšími (ISTAT nebo OSM)~~ (Bára 23. 11. 2026: ISTAT, `tools/italy-border.json`); měření jen 6 řezů (`evaluation/universal/REPORT.md`), rozšířit.
- Estonsko: normy rozhodnuté (Bára 23. 11. 2026: chodník 2,0, pruh 2,75, 3 m na směr, pěší zóna 381 + 432, stání a tramvaj
  bez varování). Normy nekupujeme (Bára 23. 11. 2026: EVS 843 jen z druhé ruky). Mapa povrchů Tallinnu zapnutá (pole `kate` nevyužité, tl38 ztratil střední pás);
  plochy úklidu Tartu (`Puhastusala`) by šly stejně, A/B. Stáří ortofota
  v kreditu je „stav 11/2026“ (dlaždice míchají nálety), přesnější rok by chtěl metadata snímků.
- Slovinsko (Bára 23. 11. 2026, rozhodnuto podle doporučení): značky volně jako ve Francii (Commons PD-Slovenia-exempt;
  kresby většinou podle pravidla 2000, obrázky pravidla 2024 neověřené; rychlosti mimo 40 z české B 20a); mapa povrchů
  Lublaně není a ptát se nebudeme (zůstává odhad z ortofota a OSM); stání na obousměrce jen se středovou čárou (OSM
  `lanes` ≥ 2) podle zákona, zůstává přísné; katastr počítá obytné podkroví jako podlaží: ~~opravit podle výšky~~ (hotovo 23. 11.: H2 − H3 < 3 m ×
  podlaží + 2 m u 2–4 podlaží, správně 31 → 37 z 54, polovinu podkroví nenajde; přesněji jen s výškou okapu);
  vzhled jugoslávské moderny (Fužine, Štepanjsko naselje, Maribor Tabor, Velenje) jako nápad na později, zatím
  „povalecny“ (Bára: Jugoslávie nemá socialistické typy); rok náletu DOF025 služba nedává (kredit „stav 11/2026“);
  sítě GJI (3D trasy) na později.
- Estonsko, zbytky recenze 24. 11. 2026 (129abaf): Sõpruse pst a Ehitajate tee s mapou Tallinnu dávají deset pruhů po 4 m
  (slabina mapy, A/B 10 : 4); dotazy na Tallinn podle obdélníku města, ne podle jeho hranice; nadpis „Šířky podle estonských
  předpisů“ (`city.js`) není přesný; u odhadu stání chybí „orientačně“; ~~`ee` chybí mezi ortofoty hlídanými na prázdný snímek
  (`lanes-ortho.js`)~~ (26. 11. 2026); dotaz městu na licenci neodeslán. Bod 6: univerzální měření je přepočítané, vzorek jen 12 řezů.
- Slovinsko, zbytky recenze 24. 11. 2026 (982927a): chybí poznámka v řezu, že model obrub nedostal ortofoto (`app.js`); A/B
  s ortofotem a bez něj; pravidlo podkroví (`?off=podkrovi`) na nových domech naslepo; čísla značek proti obrázkům pravidla
  26/2024; přesná pozemní hranice GURS; čtení středové čáry z `lanes` ≥ 2 a 3 m k plné čáře ~~**(Bára)**~~ (Bára 27. 11. 2026: středovou čáru a jestli je plná číst obecně z ortofota; „3 m k plné čáře“ jako sdílená funkce pro státy, jejichž zákon to má; rozpracováno).
- Finsko, zbytky recenze 24. 11. 2026 (edfdd21): ~~proužek „plocha“ do 1,5 m u fasády přičíst k chodníku (`besidePassport`)~~
  (26. 11. 2026: `ortho-osm.js facadeStrip` pro všechny mapy povrchů, slepé A/B 12 : 1, `evaluation/archive/facade-strip`);
  obrázky prvního A/B v gitu; prodleva při psaní do hledání (`search.js`); Karesuando u Švédska (řešit se Švédskem);
  Ryhti má jen „07 veřejná budova“ (škola a kostel se nepoznají).
- Dánsko, zbytky recenze 24. 11. 2026 (f55df4b): Bornholm bez vlastních vzhledů domů (chybí fotky); plocha stání kdekoli
  v okolí vypne odhad stání na obou stranách, i ve Frederiksbergu (bod 14); ~~dlaždice ortofota 400/429 nechávají černé díry
  (`lanes-ortho.js`)~~ (26. 11. 2026: díra je NaN, 429 se po pauze zeptá jednou znovu, `askImage`); kredit ortofota ověřit po 30. 11. na nové platformě; čára `Cykelsti langs vej` jako vnější hrana
  cyklostezky nezapojená (`ortho-osm.js`); A/B kodaňských vrstev nebylo slepé; titulek a kredit jeho obrázků.
- ~~Dánské značky bez viewBox (úklid testů 28. 11. 2026, `tests/states.test.js`): 16 souborů `signs-DK/` (C19, C21, C22.1, C25.1,
  C26.2, C61, C62, D21, D22, D26, D26.2, D27, E33.1, E42, E43, E49) má jen `width` a `height`; `profile.js` `loadSign`
  čte velikost z `viewBox` (`vb[2]` hodí chybu, značka se jen zapíše do konzole „značka chybí“), takže se ty značky asi
  nenakreslí. Ověřit v prohlížeči a doplnit `viewBox` (stav je v testu jako výjimka, ať jen ubývá).~~ Opraveno 28. 11. 2026: `viewBox="0 0 šířka výška"` doplněn, výjimka v testu zrušena.
- Jih Evropy po Itálii **odložen** (Bára 23. 11. 2026): Balkán, Řecko, Slovinsko. Až se k nim vrátíme: Albánie (ortofoto
  v albánských souřadnicích, ověřit stupně), Chorvatsko (jen přes proxy, západ), ~~Slovinsko (služby GURS neodpovídaly)~~ (přidáno 23. 11. 2026 přes `ipi.eprostor.gov.si`);
  ostatní bez otevřeného ortofota (`docs/states-survey/c-vychod-balkan.md`).
- ~~Jihlava: pasport komunikací byl 16. 11. prázdný, ověřit~~ (26. 11. 2026: zase plný, 13 323 úseků).
- ~~Pasporty devíti českých měst: A/B po odstávce DMVS~~ (26. 11. 2026, `evaluation/PASSPORTS-AB.md`: zůstaly Rožnov,
  Chotěboř, Šlapanice, Kuřim, Chotěboř pak vyřazená kvůli licenci; vyřazené Chomutov, Šumperk, Litoměřice, Prachatice, Roudnice).
- ~~Pasporty Rožnova a Šlapanic: vozovka pasportu přes dvory a sousední komunikace (20–27 m)~~ (26. 11. 2026: byla to
  bílá plocha DTM bez typu a parcela silnice RÚIAN kolem úzké vozovky pasportu; `towns/overlay.js trimGuessedRoads`,
  `?orez=0`, slepé A/B Rožnov 30 : 6, Šlapanice 13 : 3, kontroly 7 : 1, zapnuté, `evaluation/archive/passports-trim`). Zbývá: široký polygon samotného
  pasportu (Rožnov č. 59, 63), úzká vozovka pasportu za chodníkem dělá z chodníku „dělicí pás“ (Chomutov, Šlapanice;
  `derive.js`). Kontroly Karviné: server `gis.karvina.cz` z Node často neodpověděl (fetch failed).
- Hlášení, která data IPR/ČÚZK potvrzují, bez fotky z ulice nerozhodnu (do seznamu připomínek pro IPR?):
  Strossmayerovo náměstí, jižní strana „nemá pruh pro auta“ (MTVU 701 3,5 m a úsek parkování TSK;
  `#rez=50.098778,14.433932,-83`); Libocká, „chodník V je užší, asi i jízdní pás“ (MTVU vozovka 4 m, zeleň, chodník 2 m;
  `#rez=50.090199,14.324922,-14`). Dřív: V Zeleni, Poncarova.
~~- Klánovická: stání z OSM (`parking=lane`) je teď podélné, ale široké 3,9 m podle hrubého polygonu OSM.~~
  (27. 11. 2026: podélné stání z OSM nejvýš 2,5 m, zbytek je vozovka, `derive.js capParallelBay`, `?off=stanisirka`)
- Hospodářská půda (MTVU 100) pod nepojmenovanou služební cestou se kreslí jako „Zpevněná plocha“ 44 m
  (`types.js typeFromMtvu`: 100 → „plocha“); pojmenovaná cesta už jde na odhad (Devětsilová).
- DTM po přechodu na JVF 1.5 (19. 11.): typy se čtou z kódu JVF (číselník z vyhl. 393/2020, `dmvs.js JVF`); kód, který
  číselník nemá, se zahodí s varováním „neznámý typ“ v konzoli. ~~Uložené řezy `evaluation/replay` nahrát znovu~~
  (26. 11. 2026: `sample-cz.json`, 56 řezů DTM, nahrávka `rec-cz`). Srovnání DMVS (`evaluation/archive/dmvs-comparison`) má ještě
  staré odpovědi.
- **Kanada (Toronto, `evaluation/canada`):** řez uprostřed The Queensway (t-48) mapu nenajde; podium s věží, komerční domy a řady se kreslí jako
  `baygable`; A/B výšek domů (`?torontohouse=0`); mapa je z 2021, cyklostezky z OSM u křižovatky ulic ukrajují i sousední (1 z 9); kosé a kolmé
  stání bez norem; předpisy obcí kolem Toronta.
- **USA (San Francisco, 26. 11. 2026, `evaluation/usa/sf`):** šířka uličního prostoru s mapou o medián 2,5 m větší než
  u posuzovatelů na snímku Esri (bez mapy 0,4 m): ověřit na místě, kdo má pravdu **(Bára)**; ~~šikmé stání: digitální obruba ho
  nepozná vždy (Indiana Street dostala podélné 2,45 m, OSM říká šikmé), zkusit brát orientaci z OSM `parking:*:orientation`~~
  (26. 11. 2026, `evaluation/usa/sf/fixes`: A/B 30 nových řezů 12 : 11, **vypnuto, `?sfosmpark=1`**; značky OSM často neplatí
  pro místo řezu); ~~úzká vozovka, ve které po vykrojení stání nezůstane pruh (Lippard Avenue)~~ (osa ve vykrojeném stání,
  vozovku přechází jen chodník: `derive.js ownRoad`, mění 1 z 290 řezů pěti měst, dalších 3 566 řezů ve 24 státech beze změny;
  **zapnuto** (Bára 27. 11. 2026), `?axisroad=0` vypne); tepny jen 8 : 4 (Fell Street, O'Shaughnessy
  Boulevard, Geary Boulevard); mapa chybí, kde uliční prostor nemá přes řez dvě obruby (3rd Street s tramvají uprostřed,
  Great Highway, obslužné cesty); data uličního prostoru 2014 a obrysů budov 2010 (posun asi 1,4 m na východ, řešeno
  pravidlem); podlaží z výšek obrysů neměřená; okolní okresy (San Mateo, Marin, Alameda) bez mapy povrchů zůstávají zavřené
  **(Bára: přidat jako odhad z OSM jako předměstí Washingtonu?)**; PCC linky F a lampa Path of Gold nezapojené **(Bára:
  PCC potřebuje tyčový sběrač místo pantografu, Path of Gold pravidlo jen pro Market Street)**; licence vrstvy obrub SFMTA
  (`MapServer/12`) bez vlastních metadat ~~**(Bára)**~~ (Bára 27. 11. 2026: licence portálu, uvádět zdroj); San Francisco Fire Code § 503 (místní šířky) nečten; ortofoto pro
  pruhy chybí (otevřené není).
- **USA (Washington, recenze a čerstvé měření 25. 11. 2026, `evaluation/usa/fresh`):** uličky mezi domy: mezera mezi polygony se
  čte jako zeleň, i kde je zpevněný dvůr, a bere soukromé dvorky za uličkou; rampy a dálnice (3 řezy, 44 : 63 %); klik v ploše
  „Intersection“ se jen ohlásí, neposune; čísla tabulek DEM 2023 a BFDG ověřit a dát s čísly stran; předpis o stání
  v Marylandu a Virginii; Photon nabízí i místa mimo metro (hláška řekne proč, jako Itálie); česká jména `?off=ulicky`,
  `pocetpruhu` jsou sdílená s `estonia`. Strana stání RPP: význam kódů `RPPSIDE` by musel říct DDOT.
- **USA (New York, 26. 11. 2026, `evaluation/usa/nyc`):** ~~licence: položky NYCmaps na ArcGIS Online mají „Limited to use
  defined by OTI“~~ (Bára 26. 11. 2026: používat; tytéž vrstvy jsou na NYC Open Data bez omezení, Admin. Code § 23-502, s kreditem
  zdroje a verze); ~~ortofoto NYS bez uvedené licence („available at no cost“)~~ (Bára 26. 11. 2026: používat s kreditem). **(Bára)** okolní okresy (Jersey City a Hudson County, Westchester, Nassau) jen s odhadem z OSM, nebo
  ne (teď ne: bez mapy povrchů, okolí Washingtonu a Toronta jen 51 %). ~~**(Bára)**~~ (Bára 27. 11. 2026: 3 m jako DC, stání jen „odhad“) stání: zákonná volná šířka v New Yorku nedoložená
  (34 RCNY § 4-08, FC 503 nepřečtené), platí 3 m aplikace. Ostatní: Bishop's Crook (`newyork/lamp-bishop-*`) nemá kde se kreslit
  (aplikace má jednu lampu nad ulicí, do 5 m sloupkovou); stání v New Yorku je skoro všude, mapa ho nemá (je to vozovka) a odhad
  ho bere jen z aut na ortofotu, které má hluboké stíny mezi vysokými domy (~~rozdělit vozovku podle OSM~~: sdílený kód to
  dělá, OSM ale stání nemá, 0 ze 75 cest měření; **stání ze značek NYC DOT** `?nycsigns=1`, 26. 11. 2026,
  `evaluation/usa/nyc/park`: A/B 31 nových řezů 17 : 8, p 0,11, univerzálně 75 → 72 %, **vypnuto**; zkusit na novém vzorku
  bez dálnic a parkway a s „smí se stát“ před nejbližší značkou); pod nadzemním metrem (Queens Boulevard v Sunnyside,
  Roosevelt Avenue) mapa ulici pod středem řezu nenajde; inventář jízdních pruhů jako DDOT New York otevřeně nemá (DOT má
  „Street Design“ jen jako příručku); domy PLUTO (druh budovy) nezapojené, stačily obrysy budov s výškou a rokem.

- **USA (Boston, 26. 11. 2026, `evaluation/usa/boston`):** ~~**(Bára)**~~ Bára 27. 11. 2026: mapu nechat zapnutou všude (bez výjimky pro tepny). Mapa Bostonu a Cambridge celkově neprůkazná (27 : 21),
  na tepnách prohrává 8 : 15: mezera mezi polygony za chodníkem je zeleň i tam, kde je parkoviště, náměstí nebo dům (Street Edges
  nemá parkoviště, budovy podkladové mapy nejsou úplné), široká mezera mezi vozovkami je dělicí pás (b-14, 21 m). ~~Zkusit: mezeru
  uvnitř řezu za vnějším chodníkem posoudit ortofotem jako odhad~~ (26. 11. 2026, `evaluation/usa/boston/outer`: domy a parkoviště
  z OSM, zbytek ortofotem MassGIS, které je bez listí; A/B 52 nových tepen 18 : 16, **vypnuto, `?outergaps=1`**); ~~zkusit
  jen konec profilu u parkoviště nebo domu z OSM bez ortofota~~ (26. 11. 2026, `evaluation/usa/boston/outer-osm`: A/B 102
  změněných nových tepen 24 : 22, p 0,88, **vypnuto, `?outerosm=1`**; konec u parkoviště 4 : 3, prodloužení přes dům z OSM
  5 : 10); dělicí pás 21 m (b-14) otevřený; parkoviště Bostonu (BTD
  MunicipalParkingLots jsou jen městská).
  Nebo mapu jen pro místní ulice (nový vzorek). Ve všech variantách nejčastěji chybí stání (mapy ho nemají; BTD má značení
  `Cartegraph_BTD_readonly` LongMarkings a ParkingMeters, nezkoumáno). ~~**(Bára)**~~ (Bára 27. 11. 2026: spolehnout se na PDDL portálu, uvádět zdroj) licence Street Edges (PDDL z položky celé
  podkladové mapy). Podlaží budov Bostonu neměřená. Somerville, Brookline, Newton bez otevřené mapy povrchů (jen odhad).
- Německo, výšky domů Severního Porýní-Vestfálska z 3D budov LoD2 (průzkum 3. 12. 2026; Bára: udělat, až bude vidět, že to
  dává smysl). Služba `https://ogc-api.nrw.de/3dg/v1/collections/building/items?bbox=lon,lat,lon,lat` (OGC API, CORS pro
  streetspace.eu, dl-de/zero-2-0, data 2025/26) vrací CityJSON 1.1 (`f=json` dává 400), pole `measuredHeight` (m); u dómu
  v Kolíně 188 budov s výškou 3–161 m na 200 m. Odpověď trvá asi 3 s bez ohledu na velikost obdélníku a má stovky kB (celé tvary
  se střechami: 100 × 100 m 187 kB), velké budovy po částech (BuildingPart) s vlastní výškou; domy by se kreslily z OSM a výška
  doplnila, až přijde. Výšku stačí přiřadit k obrysu domu z OSM (bod v polygonu). OSM má podlaží
  nebo výšku v Kolíně jen u 20–47 % budov, v Berlíně u 41–73 %. Domy jsou kulisa (složení před přesností), proto jen když
  se ukáže, že vzhled domů v NRW vadí. Druh budovy by ke stejnému dal zjednodušený ALKIS NRW (`https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht`,
  `ave:GebaeudeBauwerk`, pole `funktion`: Wohngebäude, gemischt genutzt, Gewerbe…; CORS, bez podlaží); OSM má v Kolíně jen
  `building=yes` u 58–69 % budov, v Berlíně u 21 %. Zamítnuté v témže průzkumu (OSM je už má nebo nestačí): cyklistická infrastruktura
  Berlína (`gdi.berlin.de` radverkehrsanlagen; tagy kol má v OSM 100 % hlavních ulic vzorku), podlaží Berlína
  (`gebaeude_geschosse`), cyklostezky Mnichova (`mor_wfs`), BAYSIS (jen silnice státu a okresů, bez CORS), šířky Freiburgu
  (služba zrušená); plochy ulic dalších 20 velkých měst ani LoD2 jinde jako služba nenalezeny, úřední mapa Kolína (ABK) je
  jen rastr.
- Týdenní kontrola zdrojů (8. 12. 2026): ~~Vídeň (FMZK, `ORA-04063` v databázi města)~~ (17. 12. 2026: město odepsalo
  Báře, že služba zase běží; ověřeno, vrací plochy) a Cáchy (`could not access file "$libdir/postgis-3"`) vracejí HTTP 400,
  chyba je na jejich straně; přeověřit při další kontrole.

### Nové mapy povrchů z rešerše Databáze ulic (27. 12. 2026)
~~Vyzkoušet~~ 27. 12. 2026, vše v `evaluation/new-surface-maps/REPORT.md`; celý seznam rešerše `docs/surface-map-downloads.md` v repozitáři
Databáze ulic. Zapnuté Espoo a Turku (nasazeno 28. 12. 2026), vypnuté Bordeaux (široké chodníky), Erfurt a Tampere (licence).
- ~~Před nasazením Espoo, Turku a Bordeaux: slepé A/B aspoň 30 ulic pro auta na město~~ 28. 12. 2026: Espoo 15 : 3, Turku 10 : 2 pro mapu,
  Bordeaux 17 : 10 neprůkazné (`evaluation/new-surface-maps/REPORT.md`).
- **Bordeaux: chodník 7–18 m do zeleně a volné plochy.** ANNEXE_VOIRIE je všechno mimo vozovku, kreslíme ji celou jako chodník. Bára
  28. 12. 2026: mapa vypnutá (`?bordeaux=1`). Před zapnutím omezit (třeba šířkou z ortofota nebo druhem povrchu) a znovu slepé A/B.
- Erfurt: zapnout jen s písemným souhlasem města. Tampere: zeptat se města na licenci ploch.
- ~~Vlastní dlaždice pro Lipsko a Brusel (případně Moers)~~ Bára 27. 12. 2026: ne.
- Florencie: data dobrá, ověřit licenci. Kiel: zkusit znovu, služba 27. 12. neodpovídala.

### Melbourne (17. 12. 2026, `evaluation/australia/REPORT.md`)
- ~~Volné povrchy mapy (Granitic Gravel, Crushed Rock, Mulch) převést ze zeleně na volné povrchy.~~ 17. 12. 2026
- Drummond Street: rozdrobený trávníkový střed, cyklostezka místo cyklopruhu OSM. Queensberry Street: krajnice 8,25 m u ústí uličky.
- Odstřižky 0,4–1,0 m chodníku mezi kolejí a nástupištěm (Peel Street, Bourke Street), nástupiště v Bourke Street Mall široká 7,35 a 8,9 m.
- Fotky z ulice (29 řezů, `REPORT.md`) – zbývá: Flemington Road (řez 44 m usekne vnější pás a jeho pruhy zúží), Royal Parade (stání místo šraf u cyklopruhu), Collins Street u Swanston Street (chybí cyklopruh), Exhibition Street (dělicí pás a šrafy jako krajnice 3,6 m), Victoria Street (koleje u nové zastávky moc úzké), Sims Street (odhadnuté stání bez aut).
- ~~Kdo má v prohlížeči uložený podklad Ortofoto, vidí v Melbourne šedou mapu~~ (17. 12. 2026: podklad Ortofoto je tu satelit Mapbox s tokenem `MAPBOX_TOKEN`, jen k zobrazení). Logo Mapboxu u kreditu doplněno 17. 12. 2026.
- Zahrádka kavárny je odhad místa, v profilu ale vypadá jako zahrádka zmapovaná v OSM.
- Mimo hranici města chybí druhá polovina ulice: teď je celý řez odhad, lepší by byla mapa pro jednu půlku a odhad pro druhou.
- ~~Porovnat s fotkami z ulice (Mapillary).~~ 17. 12. 2026; šířky bez ortofota nezměřil nikdo.
- Normy: VicRoads TEM a Austroads Guide to Road Design nepřečtené (403, placené), chybí pruh BUS a jízdní pruh (`evaluation/australia/NORMS.md`).

## Státy a pravidla

- Nový Zéland (1. 12. 2026, `docs/countries/NZ.md`, nasazeno 2. 12. 2026):
  - ~~Klíč LINZ Basemaps (`NZ_LINZ_KEY`): ověřit šablonu dlaždic a nejvyšší úroveň~~ (2. 12. 2026: vývojářský klíč, dlaždice z20–22
    odpovídají, z20 je nativní). Zvážit `.jpeg` místo `.webp` (starší Safari `createImageBitmap` webp neumí).
  - ~~A/B čar obrubníků Wellingtonu zopakovat s ortofotem~~ (2. 12. 2026: B lépe 1, A 0, nerozhodně 4; zůstávají zapnuté).
  - Univerzální měření přesnosti (skill `measure-accuracy`) zatím neproběhlo (Bára 2. 12. 2026: nasadit a změřit později).
  - Normy NZTA ověřit čtením originálů (TCD Manual část 5, Cycling Network Guidance, Road User Rule 6.9, 6.12, 6.14).
  - ~~Značky: rozhodnout, zda brát překreslení z Commons~~ (Bára 2. 12. 2026: ano, úřední dílo).
  - Patička NZ zatím nejmenuje značky z Commons (atribuce se nevyžaduje); při dalším překladu doplnit.
  - Záď aucklandského autobusu bez fotky (neověřená); hlášku stání Christchurch a texty NZ projít rodilým mluvčím (ga, mt).
  - Hlášky výpadků zdrojů měst (`dkFailed`, `nzFailed`, `ddotFailed`, `sfCurbFailed` v `app/cut-core.js`) sjednotit do jednoho
    pole zdroje s textem (recenze 1. 12. 2026).
  - Poznámka „odhad z ortofota a OSM“ zůstává i při výpadku ortofota (5xx); s chybějícím klíčem opraveno (recenze 1. 12. 2026).

- USA, pruhy (1. 12. 2026, větev fix-us-lanes, `docs/countries/US.md`):
  - L Street NW u Connecticut Avenue: chybí cyklopruh. OSM ho má jen jako `cycleway:right=lane` na `primary_link` „L Street
    Northwest“ (pravá strana té cesty míří k pruhům, ne k obrubě; na ortofotu leží u severní obruby) a jako samostatnou
    `cycleway` až západně od řezu; DDOT má `BIKELANE_CONVENTIONAL=OB` 5 ft, ale `blockTags` ho bere, jen když OSM nemá žádný
    tag `cycleway*`. Možná oprava: `cycleway:<strana>=separate` bez stezky přes řez → cyklopruh z inventáře. Změřit na DC.
  - Busway s `lanes=2` na jeden směr (Van Ness) se počítá do pruhů vozovky; vejde-li se míň pruhů, dostane BUS jen tolik,
    kolik cesty pro auta nechají. Busway uprostřed obousměrné ulice s jednou osou pro auta (ne dvě jednosměrky) se jako
    střed ulice nebere (řez zůstane na buswayi): najít příklad a rozhodnout.
  - Boston: odhad stání na třídách mění 1 z 12 bostonských řezů `sample-states`, slepé A/B jen v New Yorku. Změřit na bostonských
    tepnách (ortofoto MassGIS).
  - Na třídách New Yorku zůstává 32 ze 58 řezů s pruhem ≥ 3,9 m: OSM `lanes` málo pruhů na široké vozovce (Bainbridge
    Avenue: 1 pruh 4,00 a krajnice 3,50 po obou stranách vedle odhadnutého stání). Zkontrolovat, zda pruhy z ortofota NYS
    tu čáry hledají a proč je nenašly.
  - **Návrh zdroje stání New Yorku (nestavět bez Báry):** NYC Open Data „Parking Regulation Locations and Signs“ (`nfid-uabd`,
    SODA s CORS, denně, bez omezení užití podle Admin. Code § 23-502). Pokus `?nycsigns=1` (každá strana podle nejbližší
    značky do 40 m) je smazaný (17 : 8, p 0,11; Bára 27. 11.: „nechat NY jak je“). Teď, když odhad stání běží i na třídách,
    by stačilo užší použití: značka zákazu kdykoli („NO STANDING/STOPPING ANYTIME“, zastávka autobusu, „NO PARKING ANYTIME“)
    na straně ulice do 30 m od řezu stání na té straně ruší (`parking:<strana>=no`), nic nepřidává. Jeden dotaz v obdélníku
    řezu jako ve smazaném pokusu (souřadnice EPSG:2263), kredit NYC DOT. Měřit slepým A/B jen na řezech, kde zákaz něco změní, a na třídách.
    **(Bára)**

- Lucembursko: malý vzorek měření (12 řezů, polovina cesty a parky), u Remiche bílé ortofoto.
- Belgie: AR 1975 platí do 31. 5. 2027, pak nové kódy (federální a regionální): přečíslovat články a značky.
- Polsko: třída ulice (GP–D) se odhaduje ze skupin OSM, hlavní ulice jako Z (opatrně).
- Jednosměrka s cyklisty v protisměru po směru bez dodatkové tabulky (NL, BE).
- Španělsko (Bára 23. 11.: souhlas): volná šířka 3 m k protějšímu okraji doslova; sdílená stezka bez varování; zóna 30
  jako tabule S-30. Otevřené: Melilla má snímek Airbus pod jinou licencí. Šířka pruhu BUS, BUS + kola a tramvajového pásu bez zdroje (bez varování).
- Portugalsko **(Bára)**: chodník červeně pod 1,5 m všude (Bára 23. 11.);
  cyklostezka podle IMT/LNEC (Bára 23. 11.: 1,75 / 2 m, obousměrná 3 m); stání 3 m na směr a pěší zóna jako G5a
  (Bára 23. 11.); Code da Estrada ověřen do 2023 + Lei 24/2025 (kola v buspruhu nejasná).
- Francie: normy kromě přístupnosti jen z druhé ruky (CEREMA přes přílohu ministerstva, příručky Paříže a Lyonu;
  Bára 23. 11.: smí varovat v celé Francii). Tramvajová plošina bez zdroje. Arrêté 2007 ověřit na Légifrance (mohl být
  změněn). ~~Paneláky, licence značek~~ (Bára 23. 11.: paneláky ne, značky volně).

- Maďarsko odloženo (Bára 22. 11. 2026): bez otevřeného ortofota a mapy povrchů jen odhad z OSM a nejde změřit.
  Rozpracováno ve větvi `hungary` (`evaluation/hungary/README.md`). Vrátit se, až bude otevřené ortofoto nebo mapa
  povrchů Budapešti.
- Další státy vybírat podle otevřeného ortofota s CORS a mapy povrchů aspoň hlavního města. Průzkum 22. 11. 2026:
  `docs/states-survey/` (nejlépe Francie s Paříží, pak Španělsko, Švédsko, Kypr; Finsko a Dánsko jen s klíčem
  **(Bára)**; Slovinsko, pobaltské státy a Norsko zkusit znovu).
~~- Domy: chata nebo jiná stavba bez počtu podlaží v RÚIAN dostane výchozí 2 NP (hlášení u silnice 506338718
  v Královéhradeckém kraji: 1 NP a podkroví). Výchozí hodnota pro rekreační stavby (RÚIAN 8)? **(Bára)**~~
  (27. 11. 2026: chata bez počtu podlaží = 1 NP a podkroví (Bára), `gis.js`, `?off=chata`)
- ~~Podkroví z RÚIAN~~ Bára 27. 11. 2026: rodinný dům a chata se 2+ NP dál s posledním podlažím ve střeše (měření Prahy: 2 NP 37 %, 3 NP 70 %; `evaluation/archive/small-fixes/attic.mjs`).

- Domy / Německo (Bára 30. 11. 2026): počet podlaží domu bez dat se teď odhaduje podle zastavěnosti okolí (3 nebo 4,
  `?off=rowfloors`, `evaluation/row-houses/REPORT.md`; chyba stále asi 1,1 podlaží). Větší nápad: německá otevřená data
  budov LoD2 (výšky budov, otevřená data všech spolkových zemí) dají skutečná podlaží; ověřit licence a velikost dat po zemích.
## Hledání

- Belgie a Lucembursko jen přes Photon; národní služby (Flandry geolocation, geoportail.lu) nezapojené.
- Francie: Géoplateforme hledá i bez města; přednost blízko středu mapy je slabá (lat/lon jen naznačí).
- ~~Photon nabízí i místa v Nizozemsku, Belgii, Lucembursku, Polsku, Francii a Španělsku, kde zatím nejsou dlaždice OSM~~
  (26. 11. 2026: dlaždice mají všechny státy; místa bez profilu, např. Itálie mimo ortofota a USA mimo metra, vyřazuje `closedAt`).

## Překlady

- Množná čísla (Bára 27. 11. 2026: až po převodu na klíče, samostatný krok, změní výstup): „{n} míst“, „{n} podlaží“
  (anglicky „1 floors“; němčina a polština to obchází „Geschosse: {n}“). Tvary podle `Intl.PluralRules` jazyka,
  v JSON jako `klíč#one`, `klíč#few`, `klíč#other` nebo vnořený objekt (podle toho, co umí Weblate), test na tvary.
- Nástroj pro překladatele (Weblate nebo Crowdin, Bára 27. 11. 2026: později): soubory `locales/<jazyk>.json` jsou
  v jeho formátu (plochý JSON, čeština zdroj); do té doby `tools/i18n_export.mjs` / `i18n_import.mjs` (CSV).
- Všechny jazyky kromě češtiny strojově: projít rodilým mluvčím, nejdřív irština, maltština, lotyština (tvary měst,
  Krakov, Valonsko, Flandry).

- Finsko (Bára 23. 11. 2026, nenasazené; body 1–7 rozhodnuté podle doporučení: prahy nechat, 3 m na směr nechat, značky
  volně jako ve Francii, sídliště jako „povalecny“, Alandy s finskými pravidly, Turku 2022, Tampere až s proxy): (1) normy jen doporučení, oranžově pod nejnižší doporučenou šířkou
  (chodník 2,0, cyklopruh 1,5…; `evaluation/finland/NORMS.md` E): chceš jiné prahy?; (2) stání 3 m na směr, zákon to dává
  jen u plné čáry (§ 37 odst. 2 bod 9): ponechat?; (3) značky z přílohy zákona jako volné dílo (§ 9 zák. 404/1961 jen
  v překladu WIPO): potvrdit; dodatkové tabulky H nekreslíme; (4) betonová sídliště 60.–80. let (BES) jako „povalecny“,
  ne panelák (Ryhti `construction_method` 01 = prvek by je poznal, nepoužito); (5) Alandy s finskými pravidly (vlastní
  silniční zákon nečten); (6) Turku: bere se tosiortofoto 2022 (licence ověřená), vrstva 2025 nemá vlastní záznam
  licence; (7) Tampere má mapu povrchů bez CORS (jen přes proxy); (8) YLRE: stání jen tam, kde ho registr má (hk2),
  doplněné mezery přes dvory (hk23); registr Helsinek dává užití 151 (kanceláře) i domům se smíšeným užitím; Ryhti
  v obrysu OSM se dvorní budovou bere nejbližší bod (he7); (9) ortofoto MML přes proxy (viz Nasazení).

- Dánsko (Bára 23. 11. 2026, nenasazené; otázky): (1) ~~licence kodaňských vrstev `vejkant`, `parkering_areal`, `bygning`~~
  (Bára 24. 11. 2026: použít; zapnuté, A/B `evaluation/denmark/ab/REPORT.md`); zbývá u stání: mezery mezi plochami a
  plocha kdekoli v okolí vypne odhad stání na obou stranách (Refshalevej, Dannevirkegade); (2) před nasazením: proměnná
  repozitáře `DK_TOKEN`, workflow OSM tiles se `states: dk`; po 30. 11.
  ~~ověřit Dataforsyningen na nové platformě~~ (1. 12. 2026: Quick ortofoto zmizelo 26. 11., ortofoto přešlo na Datafordeler
  WMS s klíčem do 12/2028; GSearch Dánové 26. 11. vypnuli, náhrada Bifrost (bifrost.dataforsyningen.dk, POST /resolve a /search,
  Bearer klíč „Bifrost“ v organizaci Profily, souřadnice jen EPSG:25832) – Bára 1. 12. 2026: zatím ne, hledá Photon; osobní
  14denní klíč „profily dočasný“ smazat); (3) normy z vejregler 2019 (vydání
  31. 5. 2024 nečteno), jen oranžově; pruh 2,75 m (§ 164 vyhl. 426/2023 platí jen mezi čarami); (4) stání 3 m na směr,
  zákon je dává jen u plné čáry (§ 29 odst. 1 bod 8); (5) značky z Commons jako úřední díla (§ 9 odst. 2); zóna 30 (E 68)
  nemá kresbu se 30, nekreslí se; jednosměrka E 19 vynechána; (6) Aarhus: podlaží jen odhadem z ploch (OSM má přednost);
  (7) GetCapabilities Dataforsyningen vrací cizí přihlašovací údaje Datafordeleru (SOURCES.md 7): dát vědět
  poskytovateli?; (8) překlady strojové, sv.js cituje færdselsloven volně jako „trafiklagen“.

## Nasazení a provoz

- **Ortofoto Saska-Anhaltska nejde (zjištěno 2. 12. 2026, na webu i lokálně):** brána `geodatenportal.sachsen-anhalt.de`
  posílá dvě hlavičky `Access-Control-Allow-Origin` (`*` a adresu stránky), prohlížeč obrázek odmítne a profil je jen
  odhad z OSM. Stejně odpovídá i druhá služba `ST_LVermGeo_DOP_WMS_OpenData` (vrstva `lsa_lvermgeo_dop20_2`), celostátní
  `sgx.geodatenzentrum.de/wms_dop` vrací 403. 17. 11. fungovalo, chyba je na jejich straně. E-mail LVermGeo ST (service@lvermgeo.sachsen-anhalt.de)
  odeslán 2. 12. 2026, čeká se na odpověď; jinak vést obrázky přes vlastní Worker (nasazuje Bára).
- ~~„no_data“ v pokrytém městě (1. 12. 2026, 15:30): dvě relace v Paříži, 20 kliknutí po sobě a všechna bez dat OSM
  (`cut-core.js` findStreet: prázdné `osm.elements`), i odkaz na Rivoli. Jiní návštěvníci ve stejné minutě Paříž i Kodaň
  měli, takže nejde o výpadek, ale o jejich prohlížeč nebo síť (blokovaná doména dlaždic?). Návštěvník přitom nejspíš
  viděl hlášku jako mimo pokryté území. Rozlišit chybu načtení dlaždic od místa bez dat a ukázat srozumitelnou hlášku.
  Znovu 3. 12. 2026, 9:06: jedna relace hledala adresu v Seville a pak 19 kliknutí za 30 s bez dat, v 9:12 i León;
  Praha jí mezitím šla. Dlaždice Andalusie (`es_and`) i Kastilie a Leónu odpovídají a Sevilla v nich ulice má.
  **Příčina (3. 12. 2026, zopakováno):** `osmpack.js` PackSet: když jednou selže `index.json` na R2 (krátký výpadek sítě,
  timeout), `this.at` se přepne na zálohu na Pages (`data/osm-pack`) a zůstane tam po celou dobu stránky. Záloha má jen
  soubory CZ a SK, takže pro jiný stát žádný soubor nevyhovuje, nic neselže a `tiles()` vrátí prázdno → „no_data“.
  Česko a Slovensko dál fungují. Zpět na R2 se přepne jen po výjimce, která tu nenastane. Oprava: stát, který zálohy
  `bbox` drží, ale `files` nemá, brát jako chybu (zkusit znovu R2), a `this.at` po úspěchu nedržet natrvalo na záloze;
  test s jednou selhaným indexem R2 (`tests/`), který teď prochází prázdnem.~~ Opraveno 3. 12. 2026 (Bára: zálohu na
  Pages zrušit): data OSM jen z R2, selhaný požadavek jednou znovu, co selže i podruhé, hlásí chybu načtení.

- ~~**Zelená střecha přístřešku padá**~~ (27. 11. 2026: `greenRoof` vrácená, Bára: dokreslit)
- ~~Balík OSM `be` (0,7 GB PBF) po prvním běhu workflow změřit, případně rozdělit pod 512 MB.~~ 296 MB, stačí (26. 11. 2026).
- Balíky `pl_sl` a `pl_ds` zasahují obdélníkem do Česka (jen dotazy navíc).
- ~~Před nasazením NL, BE, LU, PL, FR, ES: workflow OSM tiles.~~ Hotovo 23. 11. 2026.
- ~~Před nasazením PT, MC, CY, MT, IT, EE, SI, FI, DK, LT: ručně spustit workflow OSM tiles se
  `states: pt,mc,cy,mt,it_c,it_i,it_ne,it_no,it_s,ee,si,fi,dk,lt` a ověřit balíky na R2.~~ Hotovo 26. 11. 2026 (106 balíků,
  9,1 GB; na R2 zůstává jen nejnovější verze).
- ~~Logování: D1 potřebuje sloupec `country` a nový Worker (`logging/README.md`; hranice poloh teď pokrývají všechny státy, tabulky kontaktního formuláře), nasadit musí Bára.~~ Nasazeno 26. 11. 2026 (bez upozornění e-mailem na zprávy z formuláře).
- ~~**Až budou dlaždice NL, BE, LU, PL, FR a ES na R2**: vrátit texty o nových státech.~~ Hotovo 23. 11. 2026: dlaždice všech 92 balíků jsou na R2 a v `index.json`, texty vrácené v `d6c8c6c`; oprava indexu (kódy o 3–4 písmenech) v `d412dda`.
- **Proxy pro ortofota s klíčem (Bára 23. 11. 2026: uděláme, ale později):** Cloudflare Worker, který drží klíč
  a dlaždice ukládá do mezipaměti; Bára založí účet a Worker. Nejdřív Finsko: celostátní ortofoto MML (0,5 m, CC BY 4.0,
  klíč osobní, podmínky: ne pro velký provoz, klíč chránit; `evaluation/finland/SOURCES.md`), pak pruhy z ortofota
  i v Tampere, Oulu a menších městech. S proxy i mapa povrchů Tampere (bez CORS). Totéž by šlo pro Švédsko (Lantmäteriet, jen po žádosti) a Dánsko, kdyby token
  nechtěla mít viditelný.

## Ilustrace domů
- ~~Monumentální stavby (Bára 7. 12. 2026, Rue de Rivoli): Louvre (OSM `building=castle`, 3 podlaží, půdorys 4,7 ha) se kreslí jako
  malý dům se sedlovou střechou a komínem, 10,5 m. Chybí vzhled paláce (kamenné průčelí, vysoká okna, mansarda nebo pavilony)
  a vyšší podlaží velkých veřejných staveb (zámek, palác, muzeum, radnice, kostel); `house-looks.js`, `floors.js`.~~ palác a zámek
  hotové 7. 12. 2026 (`palace_house`, `docs/buildings.md`); muzeum, radnice a jiné velké veřejné stavby zatím ne. 7. 12. 2026 zkoušeno: typ z `amenity=townhall` a `tourism=museum` na obecné budově nefunguje, protože OSM dlaždice (`tools/build_osm_tiles.mjs BUILDING_KEYS`) nesou u budov jen `building`, podlaží, výšku, střechu, rok a materiál; Rudá radnice v Berlíně je tam `building=public`, 4 podlaží, cihla, 1871, bez `amenity`. Cesty: přidat `amenity` a `tourism` do dlaždic (přestavba a nahrání do R2 pro všechny státy, rozhodnutí Báry), nebo brát `building=civic|government` (Rudá radnice `public` by zůstala malý dům) jako palác; neprovedeno. **Rozhodnuto (Bára 7. 12. 2026): radnice a muzea zůstávají zatím domem, dlaždice se kvůli tomu rozšiřovat nebudou.**

## Licence ke kontrole
- **Boston:** Street Edges (`basemap_IPS` 15) nejsou samostatná datová sada Analyze Boston; PDDL je z položky ArcGIS „Basemap“
  (3c77136ac2204662b9287050fefc67de). Pravidlo Massachusetts o volném pruhu při stání nenalezeno (platí 3 m jako DC). ~~**(Bára)**~~ (Bára 27. 11. 2026: nechat 3 m, „odhad“)

- ~~Ortofoto PDOK (Nizozemsko), Flandry, Valonsko, ACT Lucembursko (ortho_latest)~~: licence ověřené a v kreditech
  (`evaluation/archive/licences/REPORT.md`, kredity opravené 26. 11. 2026 ve větvi credits-fix, i GRB, Most, Jihlava, Dúbravka).
- Sítě Amsterdamu: kredit sjednocený („Creative Commons Naamsvermelding, verze neuvedena“), zeptat se datapunt@amsterdam.nl na verzi.
- ~~Mapa Krakova: potřebuje písemný souhlas MSIP (REPORT.md), rozhodnout o vypnutí~~ (Bára 26. 11. 2026: vypnutá, `?krakow=1`).
- ~~Pasport Chotěboře na demo účtu~~ (Bára 26. 11. 2026: vyřazený).
- Služby českých a slovenských měst (MTVU, UMPS, pasporty): licence nikde neuvedená, zeptat se měst (REPORT.md, Koho se zeptat).

## Nepřátelské recenze 26. 11. 2026 (větev canada)

- ~~San Francisco: výpadek vrstvy obrub SFMTA (`MapServer/56`) tiše ztratil stání a nastoupil zákonný odhad (Folsom)~~
  (26. 11. 2026: `sfCurbFailed` a hláška jako u DDOT, oříznutá odpověď je výpadek, `zonesAnswer`).
- ~~Boston: `kerbBays` bez `?off=kerbbays`~~ (26. 11. 2026, jako Toronto a New York).
- ~~New York: výpadek `Plaza_2022` nebo `Parking_Lot_2022` shodil celou mapu~~ (26. 11. 2026: nepovinné vrstvy, `optionalAnswer`;
  50 řezů měření beze změny, `evaluation/usa/nyc/same.mjs`).
- ~~Boston: chybějící `data/us-plan` na webu = tichý odhad; jedno selhané město shodilo obě; cache po selhání uložila starou
  stavbu pod klíčem týdne~~ (26. 11. 2026: `about.json` města jako značka, `mapMissing` s hláškou; stavba po městech;
  `actions/cache/save` jen po úplné stavbě, klíč `us-plan-v2`).
- ~~Photon v USA: obdélník od Washingtonu po Boston, limit 20 spotřebovala Filadelfie a Baltimore, San Francisco jen se středem
  mapy v něm~~ (26. 11. 2026: jeden dotaz s obdélníkem jednoho metra, `search-photon.js METROS`).
- ~~Ortofoto `askImage`: XML výjimka WMS jako výpadek, regex pustil `image/svg+xml`, 30 opakování po 429 naráz, nezahozené tělo~~
  (26. 11. 2026).
- ~~`osmpack.js PackSet`: index znovu i po timeoutu, a pro každý selhaný balík zvlášť~~ (26. 11. 2026: jen po 404, nejvýš jednou za řez).
- ~~Texty: Krakov v patičce bez „jen s ?krakow=1“; Chotěboř v PASPORTY-AB.md a `passports.js`; Kuřim jako „pasport komunikací“;
  New York „(NYC Open Data)“, ač se čte z NYCmaps~~ (26. 11. 2026).
- ~~San Francisco: varování chodníku pod 10 ft i v uličkách; citace „SFMTA, Sidewalk Widths 2014“~~ (26. 11. 2026: ulička
  6 ft, jiná obslužná bez varování, citace Better Streets Plan v datech studie AECOM). Zbývá: průmyslové ulice (8 ft) aplikace
  nepozná, dlaždice OSM nemají `landuse` (platí jim 10 ft).
- Boston: `?off=gapswide` (mezera nad 10 m mezi vozovkami s jiným jménem jsou dvě ulice) uřízne souběžnou obslužnou
  komunikaci, kterou posuzovatelé k ulici počítají (Soldiers Field Road, bdual-29, -30, -41); Boston 3 : 5, neprůkazné,
  opravy zůstaly zapnuté (`evaluation/canada/losses/FIXES.md`). Výjimka jen s vlastním měřením.

## Po nasazení (Bára 26. 11. 2026, v tomto pořadí, každé zvlášť a bez jiných změn)
- ~~Přestavba překladů: klíče jako jména (ne české věty), věty skládané z kousků (výčty míst a kreditů přes
  `Intl.ListFormat` a názvy míst), sloučit téměř shodné texty, tabulka pro lidi generovaná ze souborů (a opravy z ní zpět).
  Záchranná síť: přehrávka `evaluation/replay` ve 4 jazycích stejná před a po.~~ Hotovo 27.–28. 11. 2026 (`tools/i18n_migrate.mjs`,
  `docs/i18n-simplify.md`, `i18n_export.mjs` a `i18n_import.mjs`); zbylé drobné skupiny (7–10) hotové 7. 12. 2026.
- ~~Přejmenovat na logické anglické názvy: `pilot` → `app`, české názvy složek a souborů aplikace a nástrojů~~ (větev
  `english-names`, 27. 11. 2026: `znacky/` → `signs-CZ/`, `towns.json`, `states.json`, `towns/slovakia.js`, ilustrace, testy).
  ~~`evaluation/<česky>/` a `ZPRAVA.md` (spolu s archivací)~~ (27. 11. 2026: `evaluation/archive/`, anglické názvy,
  `REPORT.md`, `.claude/skills/measure-accuracy`, `add-state`, `LICENSES-AND-SOURCES.md`). Zbývá: id `cesko`/`slovensko`… v datech řezů (uložené řezy
  a odkazy se staršími id musí dál fungovat); ~~složky dat webu `data/vyvoj`, `parkovani`, `zony.json`~~ (27. 11. 2026: `data/built-up-age`,
  `data/brno/parking`, `data/plzen/zones.json`, nové klíče mezipaměti Actions `brno-parking-v2`, `plzen-zones-v2`).
- Úklid `.claude/worktrees/` (47 kopií, 25 GB): data, na která se odkazuje (nahrávky, balíky, cache měření), přesunout do
  git-ignorovaného `data/` hlavního repa, ověřit necommitnuté změny a sloučení větví (street-history a hungary zůstávají
  stranou), pak smazat.
- ~~Hláška „Tady jsem žádnou ulici nenašla…“ bez dlouhého výčtu míst (pokrytí ukazuje mapa v okně O aplikaci)~~ Hotovo
  27. 11. 2026: jen první dvě věty ve 24 jazycích.

## Nápady (Bára zatím nevybrala)

- **Editor a stránka podle statistik (23. 12. 2026; log od 1. 12.: 3 879 návštěv, Návrh otevřelo 815, uložená úprava je u 476):**
  - ~~Nový díl v Návrhu bere místo jen z vybraného dílu, a to je po přidání právě ten přidaný: druhá kolej na Budějovické
    zúžila první na 0,20 m a chodník předtím na 0,60 m (`placeNew`, `app/holes.js`). Ve 116 ze 476 návrhů je nový nebo
    upravený díl do 0,5 m (bez zeleně a středních pásů; část může být záměr). Brát místo ze stání a širokých pruhů.~~ Hotovo 23. 12. 2026 (`docs/editing.md`).
  - ~~Rychlé úpravy jedním klikem (stání → cyklopruh, stání → stromy, dvojkolejná tramvaj): nejčastěji se přidává cyklopruh
    a stromořadí a ubírá stání a pruh.~~ Hotovo 23. 12. 2026 (`docs/editing.md`).
  - ~~Mobil: Návrh má paletu a úchyty pod profilem, široká ulice se nevejde (Porovnat ji zmenší celou); tlačítko „celá ulice“.~~ Hotovo 23. 12. 2026 (`docs/editing.md`).
  - ~~Při výpadku IPR je hláška velká a červená a pod profilem dál stojí „podle těchto dat: IPR a OSM“, i když jsou plochy z ČÚZK.~~ Hotovo 23. 12. 2026 (`docs/countries/CZ.md`).
  - Budějovická (50.0460845, 14.4473811) ze záložní mapy ČÚZK: podélné stání 3,85 m, na ortofotu asi 2–2,5 m.

- **Brainstorming UX (tři agenti, 23. 12. 2026; nápady; prvních pět Bára schválila a jsou hotové 23. 12. 2026, o zbytku nerozhodla):**
  - ~~Odkaz s návrhem otevřít jako srovnání, s tlačítky „Upravit po svém“ a „Zkusit svou ulici“.~~ Hotovo 23. 12. 2026.
  - ~~Název a krátké „proč“ od autora v odkazu.~~ Hotovo 23. 12. 2026.
  - ~~Co návrh dává a bere, přímo u profilu i při úpravách.~~ Hotovo 23. 12. 2026.
  - ~~Na mobilu zpráva „Ubráno“ (dřív „Místo uvolnily“) dole i se Zpět, seznam dílů, když chybí názvy.~~ Hotovo 23. 12. 2026.
  - ~~Při načítání odkazu ukázat načítání, ne úvod.~~ Hotovo 23. 12. 2026.
  - Recenze Fable (23. 12. 2026) nenasazeného editoru a odkazů: nálezy opravené týž den. Zbývá: otevírání odkazu, slova autora
    a zpráva dole (`links.js`, `outcome.js`) nemají testy, jen ruční zkoušku v prohlížeči.
  - ~~Na mobilu profil při úpravách odjede (připnout ho nahoru).~~ Hotovo 23. 12. 2026.
  - Na mobilu se úchyty úzkých dílů překrývají.
  - V úzkém okně na počítači se konec B a počet podlaží vpravo dotýkají tlačítek lupy (23. 12. 2026, proklikání).
  - Ověřit: když neodpovídá IPR a dotaz na RÚIAN (ČÚZK) visí, ulice se načítá přes 35 s a hláška pořád mluví o IPR (23. 12. 2026, Budějovická).
  - Na mobilu je Zpět při úpravách mimo obrazovku (je u názvu ulice; dole se ukáže jen po přidání dílu a rychlé úpravě).
  - Sdílet přes systémovou nabídku telefonu, s obrázkem dnes a návrh. List A4 k tisku (změny, podíly, mapa, datum, QR).
  - Příklady hotových ulic na úvodní obrazovce. Přetahování dílů a z palety. Varianty A/B/C v prohlížeči.
  - Větší: cíle místo dílů („víc stínu“, „bezpečně na kole“, „zachovat parkování“) s variantami; kontrola, zda se návrh vejde po
    celé délce ulice; ulice podobné šířky jako vzor; stěna návrhů pro třídu; galerie se souhlasem a ručním schválením.
  - Ověřit: díl vybraný ve Stavu zůstane vybraný v Návrhu, cyklopruh pak přijde vedle něj a vezme z chodníku (Korunní).
  - Ověřit: agent našel mapu na největším přiblížení bez řezu (po hledání, v Porovnat); druhý postup znovu nevyšel, možná jen
    kolečko nad mapou.

- **Podnět z Redditu (r/urbanism, 2. 12. 2026):** čtenář si podíly prostoru americké ulice spočítal ručně (předprostor
  domů a schody, chodník, stání, pruhy).
  - Panel „Podíl prostoru ulice“ zviditelnit (na mobilu je hluboko pod profilem) a předprostor domu (schody, odstup,
    předzahrádka) v něm ukázat zvlášť, ne jako zeleň.
  - Stopy (přepínač v nabídce, `?units=ft`, v USA výchozí; 2. 12. 2026): profil, nadpis, panely, varování, pole šířky v
    editoru (krok po celé stopě) a výšky domů. Dál v metrech (recenze Fable 2. 12.): hláška „profil končí po {m} m“
    (`app/cut.js`), výšky lamp v editoru, poznámky odvození (`derive/parking.js`), podzemí a sítě, vzdálenosti v mapě.
    Tažení hranice skáče po 5 cm (v stopách nerovné kroky); popisky dílů zaokrouhlené na 0,1 ft nemusí dát součet „Celkem“.

- Srovnávat a přepínat normy různých států, aby byly vidět rozdíly přístupů (Bára 20. 11. 2026).
- Výšky povrchu v profilu (DMR 5G, výškové body), jedna strana ulice výš než druhá (Bára 12. 11. 2026).
- ~~Pestřejší ilustrace lidí (Bára 4. 12. 2026): cyklista je jen jeden (`biker-01`, tam a zpět) a opakuje se dokola, chodců je
  pár. Přidat další cyklisty a chodce a střídat je tak, aby se v jednom profilu neopakoval stejný.~~ Hotovo 4. 12. 2026
  (`draw/cast.js`): 35 chodců Streetmixu (děti, senioři s holí a chodítkem, vozíčkáři, se psem, s dítětem, nevidomá s holí),
  dva cyklisté, dítě na kole, koloběžka; bez plavek z pláže. Zbývá: nákladní kolo a žena na kole nejsou ve Streetmixu
  (vlastní kresba), cyklisté Streetmixu mají špičatou helmu (Bára: divná, překreslit).
- **Na týden od 7. 12. 2026, až bude dost tokenů (Bára 4. 12. 2026):**
  - ~~Vlastní cyklisté místo Streetmixu (špičatá helma): cyklista a cyklistka tam i zpět, s kulatou helmou i bez, nákladní
    kolo. Kreslení jako u vozidel (kreslířka a kritička Sonnet, tři kola, náhled jednou montáží).~~ Hotovo 6. 12. 2026 (`docs/illustrations.md`).
  - ~~Zapojit nepoužité kresby Streetmixu~~ Hotovo 6. 12. 2026 (`docs/illustrations.md`): dodávka a náklaďák v pruzích, parklet,
    stánek, food truck, sloup vedení a sloupek u cyklopruhu jako předměty Návrhu, historická lampa, betonové svodidlo, taxík,
    květiny v předzahrádkách. Zbývá: sloupy vedení (USA, Nový Zéland) a historické lampy z dat (značky
    `power=pole`, `lamp_mount` přidat do dlaždic OSM, až se budou stavět znovu; historická lampa
    podle stáří okolní zástavby?); rákosí do zeleně.
    Z recenze 6. 12. 2026: popisky výběrů (výška a vzhled lampy, materiál svodidla) opraveny; přesah nákladního kola v úzkém
    cyklopruhu a dveře taxíku k vnější polovině profilu nejsou chyby (Bára 6. 12. 2026: „jen život“).
    Bára 6. 12. 2026: dodávka, náklaďák a nové předměty Streetmixu se nehodí do stylu (malované, americké) → vlastní evropské
    a trochu realističtější kresby (`generic/van-*`, `lorry-*`, `own/`), hotovo 6. 12. 2026; auta a taxíky zůstávají.
    ~~Oddělovače cyklopruhů z dat~~ Hotovo 7. 12. 2026 (`docs/illustrations.md`): šest druhů v editoru, z OSM
    `cycleway:*:separation` (dlaždice ho už mají, klíče `cycleway:*` se drží). Zbývá: odstup (`cycleway:*:buffer`, hlavně
    USA) kreslit jako šrafovaný pás mezi cyklopruhem a pruhem.
  - Projít i ostatní kresby Streetmixu, které používáme (chodci, auta, stromy, mobiliář), a upravit ty, které působí moc
    hranatě nebo divně (Bára 4. 12. 2026). Upravené zůstávají pod CC BY-SA 4.0 jako originály (zapsat do
    `LICENSES-AND-SOURCES.md`).
    Bára 6. 12. 2026 nad přehledem (`evaluation/cyclists/streetmix-*.png`): zatím spokojená, neupravovat.
- Zóny a rychlosti po pruzích z OSM, povrch, názvy zastávek MHD, přechody.
- **Severní Amerika, druhá recenze (25. 11. 2026, `evaluation/canada/review`):** okolí Washingtonu a Toronta bez mapy 51 % (zúžit, nebo přidat ortofoto: USGS/NAIP,
  Maryland 15 cm, Ontario 16 cm, licence neprověřené); Queen Street West má tři pruhy místo čtyř (koleje OSM asi metr vedle středu vozovky mapy);
  ulička v ohybu širší než 9 m bez mapy; inventář DDOT na tepnách nezlepší počet pruhů; kostely v Americe české; ukončení profilu před jinou ulicí (`?otherstreet=1`,
  13 : 10) v Evropě nejisté.

## Sdílený prostor (Bára 28. 11. 2026)
- Nový druh části „sdílený prostor“: jen kde je opravdu jednolitá plocha pro všechny (v jedné úrovni, bez obrub, bez
  dělení na chodník a vozovku), ne v každé obytné nebo sdílené zóně. Kandidáti: OSM `living_street`/`shared_space`/
  `highway=pedestrian` s provozem, mapa povrchů s jednou plochou od fasády k fasádě bez obruby, OSM bez `sidewalk`.
  Vlastní kresba (dlažba, chodci, kola i auta), značka zóny, při exportu do Streetmixu pruh. A/B na malém vzorku.
- Bára 29. 11. 2026: rozlišovat podle značek obytnou zónu (OSM `living_street`, značka `ip26a`) a sdílenou zónu (jen podle
  `traffic_sign` IZ 10a, OSM jiný tag nemá); cyklistická ulice/zóna už značku má (`cyklozona` z `cyclestreet`/`bicycle_road`,
  `signs.js zoneSigns`), kreslí se jako vozovka s pruhem.
- Zadání (Bára 29. 11. 2026, schváleno):
  - Co `living_street` znamená, určí stát (`countries/<ISO>.js`): CZ, DE, AT, NL, BE obytná zóna; CH, FR sdílená
    (Begegnungszone, zone de rencontre). V Česku sdílená zóna jen podle `traffic_sign` IZ 10a; obecně i `shared_space=yes`.
  - Obytná zóna: v pruhu chodci (i hrající si děti, kočárek), kola a pomalé auto, **i když má obruby a chodníky**.
  - Sdílená zóna: chodci (s taškami), kola a auto; bez hrajících si dětí.
  - Cyklistická ulice: kola uprostřed pruhu, auto jen když ho OSM pouští (`motor_vehicle=yes|destination`), chodci na chodníku.
  - Jednolitá plocha (sdílený prostor bez obrub) jen kde opravdu je: mapa povrchů s jednou plochou od fasády k fasádě,
    nebo OSM `living_street` bez `sidewalk` a bez obruby v datech; jinak zůstane dělení s obrubami.
  - Při exportu do Streetmixu pruh. A/B asi 30 ulic ve více státech, vypínač, regrese.
  - Začít až po opravách z recenze přestavby (sahá na `draw/`, `derive/`, značky a překlady).
- ~~Zadání výše~~ Hotovo 29. 11. 2026 ve větvi `zones` (`evaluation/zones/REPORT.md`, `?off=zones`): slepé A/B 20 : 7 a 18 : 7.
  Bára 29. 11. 2026: sdílený prostor jen z mapy povrchů, odhad z OSM a ortofota ho nedělá (žádný z 8 míst ve vzorcích fotkou
  potvrzený, Rue Maletache v Toulouse s `sidewalk=no` má chodníky za obrubou). Lidé v pruhu zóny se kreslí vždy, i v prázdné
  ulici (kresba ukazuje, k čemu ulice slouží). Komplexní ověření (přehrávka `sample` proti kódu před
  změnou, `sample-states`, `sample-cz`) na konci série.

## Přehrávka v prohlížeči: pole `compare` není stálé (28. 11. 2026)
- ~~viz níže~~ Opraveno 28. 11. 2026: `fit.js fitPhone` dopasuje popisky v dalším snímku (`requestAnimationFrame`), přehrávka na
  snímek nečekala a prohlížeč na pozadí ho dával nahodile. `harness.js` teď snímky drží a pouští v `settle()`: dva běhy 150
  řezů 0 rozdílů (dřív 43 v `compare` na týchž řezech); proti starým během se `compare` liší jednou (vždy dopasovaný pohled).
- Při dělení `derive.js` se dva běhy nezměněného kódu v prohlížeči lišily v poli `compare` (pohled Porovnat) u 90 z 369
  řezů; ostatní pole stejná, Node přehrávka (bez `compare`) 0 rozdílů. Dřív bylo `compare` stálé (krok 1 plánu): najít,
  od kterého kroku (13a, 13b?) a proč (časování, pořadí načtení) a vrátit determinismus.

## Testy běží dvakrát déle (28. 11. 2026)
- ~~`tests/ortho-registry.test.js` (registr ortofot, 72 míst) trvá asi 13 s, celé testy 15,7 s místo asi 7 s (krok 9 chtěl čas
  nezhoršit). Zrychlit: v běžném běhu menší výběr míst, plný průchod jen na požádání (`FULL=1`).~~ Hotovo 29. 11. 2026: v běžném
  běhu PNG a časový limit (každý čte celý snímek) jen na prvním místě zdroje, 404 dál na všech 72 místech; `FULL=1` celé. Test 4 s,
  celé testy asi 8,5 s.
- ~~`tests/eval-control.test.js` a `tests/cut-core.test.js` (hradec) na vytíženém počítači občas spadnou~~ 31. 12. 2026: časový limit náhradního zdroje
  (`dmvs.js` HEDGE 1,5 s) vypršel i nad nahrávkou; přehrávka teď s dlouhými časovači čeká, až jsou nahrané odpovědi rozdané (`node-player.mjs`).

## Angličtina v datech řezů a parametrech (Bára 28. 11. 2026)
- Nové řezy a uložené soubory (JSON: `cut`, `stav`, `navrh`, typy dílů `chodnik`, `pruh`, `parkovani`…, klíče značek,
  `zdroje`, `navrhEdited`…), odkaz (`#rez=`) a parametry adresy a API (`?mesto=`, `?off=<klíč>`, `?stit=`, `?odhadstani=`…,
  `/api/parkovani`, log Workeru) anglicky.
- **Zpětná kompatibilita:** staré soubory, staré odkazy (`#rez=`, `?mesto=`), staré klíče `?off=` a zapsané řezy v logu se
  dál načtou: převodní tabulka starý → nový název při čtení (jako `legacy-cs-keys.json` u textů), zapisuje se jen nová podoba.
  Test, že každý starý název má převod a starý soubor/odkaz dá stejný profil.
- Před tím: seznam všech českých id v datech a adresách; Worker logu a D1 nasazuje Bára.
- ~~Hotovo ve větvi `english-ids` (29. 11. 2026): `app/public/legacy-ids.js`, seznam `docs/english-ids.md`, test `tests/legacy-ids.test.js`.~~ Zbývá: nasadit Worker před webem (`logging/README.md`), jednorázové skripty `evaluation/` mimo `lib/`, `replay/`, `ortho-osm/` převést, až se použijí.

## Na příště: nepřátelská recenze přestavby (Bára 28. 11. 2026, první krok 29. 11.)
- Fable zkritizuje všechno nové z přestavby 27.–28. 11. (commity `b62f8174..95de6008`): kroky 5–20 plánu úklidu
  (`docs/code-health-plan.md`), hlavně jádro řezu a přehrávku v Node (`app/cut-core.js`, `evaluation/replay/node*.mjs`,
  `cr-math.mjs`, nahraná plátna), registry (ortofota, hledání, vypínače), dělení `derive/`, `draw/`, `ortho/`, `app/`,
  stavbu webu (`tools/build_site.mjs`, `build_boundaries.mjs`, `pages.yml`), verze modulů a `towns/shared.js`.
- Až po ní další práce z backlogu (sdílený prostor, Dánsko, šrafy, zrychlení testů, angličtina v datech).

- Jazyky (Fable 30. 11. 2026, neopraveno, jde se značkami `signs.iz5aHomeZone`, `iz9aCycleZone`, `iz10aSharedZone`):
  - pt: obytná a sdílená zóna se možná pletou („Zona de coexistência“ pro obytnou); ověřit v Código da Estrada.
  - da, sv, fi, et: zákon zná jen cyklistickou ulici (cykelgade, cykelgata, pyöräkatu, jalgrattatänav), „zóna pro
    cyklisty“ je novotvar.
  - hr „Zona susreta“?
  - hu „Megosztott övezet“ bez ustáleného termínu.
  - et sdílená zóna a sdílený prostor stejně („Jagatud ruum“).

- Jazyky po revizi Fable 30. 11. 2026 (b355302d), k rodilým mluvčím:
  - mt: nejslabší jazyk;
  - doporučený cyklopruh nejednotný (it třikrát, pl, fi);
  - pruh pro autobusy (pt, ro);
  - „mapa povrchů“ jako novotvar (nl oppervlakkenkaart, da fladekort);
  - de „Planung“ vs „Entwurf“ pro Návrh;
  - fr patička ponechala „Flächen-Mehrzweckkarte“, it ji přeložila;
  - sl Vilna → Vilnius;
  - es `shares.movingCars` „Coches en circulación“ ověřit šířku v legendě grafu.

- ~~Paříž, rue de Rivoli~~ (hotovo 1. 12. 2026: dvě jednosměrné stezky OSM v jedné ploše mapy se dělí, `derive/walkways.js cycleTrack`; pruh „Couloir bus“ z mapy Paříže je pruh BUS jako český, Bára 1. 12. 2026; krátký řez u Place du Palais Royal je v pořádku) (Bára 30. 11. 2026, https://streetspace.eu/profiles/#cut=48.862526,2.336081,-64.5,22.0,22.0,192222122):
  - vychází jedna jednosměrná „stezka pro cyklisty ↑“ 10,45 m vedle jediného jízdního pruhu 4,75 m;
  - ve skutečnosti jsou tam cyklopruhy v obou směrech (po roce 2020) a nejspíš i pruh pro bus a taxi;
  - plocha cyklistů z Plan de voirie se asi slila do jedné, směr podle OSM;
  - řez má jen 22 m, chybí jižní strana s podloubím.
  - Prověřit, jak se dělí plochy kol z mapy Paříže, a přidat do A/B Paříže.
## Uživatelské testování živého webu (Fable, 1. 12. 2026)
Celá zpráva: `evaluation/user-testing/2026-12-01-fable.md` (2 vážné, 10 středních, 24 drobností; ~35 řezů, počítač i mobil).
- ~~Pražská otevřená data na webu chyběla (`data/praha/opendata` 404 od 28. 11.: `build_site.mjs` kopíroval `site-prague`)~~ opraveno 1. 12. 2026, hlídá `tests/build-site.test.js`.
- ~~Rozbalené „zdroje, licence a soukromí“ v patičce vytlačí aplikaci z okna (main i mapa výšky 0, text přes profil); i z `#sources`.~~ opraveno 1. 12. 2026 (vlastní posuvník, řádek na zdroj).
- ~~Sdílený odkaz dá trochu jiný Stav než klik (Korunní 22,89 → 22,84 m), příjemce návrhu vidí varování o šířce; zaokrouhlení polohy a azimutu v `#cut=`?~~ opraveno 1. 12. 2026: odkaz nese polohu a azimut přesně (větev fix-cut-links).
- ~~Hledání jen ve státě, kde je mapa, a neřekne to; našeptávač chvíli ukazuje výsledky předchozího dotazu a Enter vybere starý.~~ opraveno 1. 12. 2026 (viz níže jedno slovo).
- ~~Vrstvy „u řezu“ jsou po obnovení stránky nebo přepnutí jazyka zaškrtnuté, ale prázdné, dokud se neklikne nový řez.~~ opraveno 1. 12. 2026 (`cutLayers`).
- ~~Hledání „Ostrožná, Opava“ udělá řez na Popské~~ (opraveno 1. 12. 2026); ~~klik do pole, řeky nebo kolejiště tiše udělá řez 100–300 m daleko~~ (1. 12. 2026: klik dál než 60 m od ulice řez nedělá a řekne to; ve vzorku `sample-states` tím 22 z 248 náhodných bodů zůstane bez řezu).
- ~~Nepokrytý stát (Londýn): hláška radí kliknout na silnici a vpravo zůstane starý profil pod novou adresou.~~ opraveno 1. 12. 2026.
- ~~Sdílený odkaz nese `?lang=` a příjemci natrvalo přepíše jazyk~~ (opraveno 1. 12. 2026: `?lang=` platí pro návštěvu); ~~texty o zdroji dat si u jednoho profilu odporují (New York, Kolín)~~ opraveno 1. 12. 2026 (`cut.sources.estimate`).
- ~~Ručně zadaná poloha s jiným azimutem (Mirošovice, Paříž), „ulice 156236047“, Zpět přeskočí řezy klikem, klik při malém přiblížení, konec řezu za fasádou bez vysvětlení, řez z odkazu na mobilu pod polem hledání~~ opraveno 1. 12. 2026.
- ~~Hledání v jiném státě funguje jen u dotazu o dvou a více slovech („Schönhauser Allee Berlin“ z Vídně ano, samotné „Berlin“ dá Berliner Hof ve Vídni), aby se Photon neptal dvakrát při každém psaní.~~ opraveno 7. 12. 2026: jedno slovo, které žádný místní výsledek nemá celé, se zeptá Photonu ve všech státech (jen města).
- Holé „links“ pod úzkým pruhem v němčině (nález 18) zůstává, kde není místo na „Richtung: links“; střed Schönhauser Allee (nadzemní U2) je „Befestigte Fläche“.
- Popisek podlaží „5 + 1 NP“ přes roh domu a značku A na mobilu u Dlouhé (nález 16) neověřeno.
- (1. 12. 2026, nálezy 27, 35, 36 z uživatelského testování, neopraveno)
  - Nález 27, „Pobocze“ v Amsterdamu (Bloemstraat): není chodník, je to typ `hardStrip` (pl „Pobocze“, cs krajnice) z `capWideLanes` (`derive/adjust.js`):
    pruh nad stropem šířky ulice (4,5 m) se rozdělí na pruh a dvě krajnice po 2,38 m, označené „odhad“. Podle návrhu je to záměr, jen uživatel čekal chodník.
  - Nález 27, Starokolínská (Kolín): „Chodník 9,65 m“ je odhad z ortofota a RÚIAN u pravé strany (zelená 0,40 + chodník 9,65 m až k domům);
    pravděpodobně předprostor nebo parkoviště přečtené jako chodník. Oprava patří do `ortho-osm.js`, musela by projít `evaluation/ortho-osm/regression.mjs`;
    nezkoušeno. Díl 0,13 m „zpevněná plocha“ u kolejiště je zbytek odhadu. Milán (Via Giovanni Masera, chodníky 4,50 a 7,05 m): neověřeno, stejná příčina je pravděpodobná.
  - Nález 35: při startu se načte kolem 250 modulů ES (bez bundleru) a 35 ilustrací Streetmixu (`draw/art.js loadSprites`), sada státu až při řezu v něm, takže „všechny sady najednou“
    neplatí; 365 požadavků je moduly + ilustrace. Doladit by šlo bundlerem nebo `modulepreload`, mimo rozsah (kreslení patří jinam).
  - Nález 36: bílé spáry mezi dlaždicemi: známá chyba Leafletu 1.9.4 při zlomkovém přiblížení (Chrome). Obvyklá oprava `mix-blend-mode: plus-lighter` na `img.leaflet-tile` (31. 12. 2026: `leaflet/leaflet.css` pravidlo `plus-lighter` ve skutečnosti má od začátku; ověřit, jestli spáry ještě jsou vidět.)
    by zesvětlila průhledné vrstvy (čáry technické mapy nad ortofotem), proto nenasazena; vhodná je jen pro neprůhledné podklady (třída vrstvy v `basemaps.js`).

- Kontrolní sada (1. 12. 2026): řez `ax-ab1:100` (Amsterdam) se liší ve „city“ proti uloženému stavu už bez dnešních změn; zjistit proč, případně obnovit výchozí stav sady.
- ~~Načítání (1. 12. 2026): po nasazení GitHub Pages pár minut vracel 503 na náhodné moduly (france.js, SK.js) a jediný nenačtený modul shodí celou aplikaci („Aplikaci se nepodařilo spustit“).~~ (1. 12. 2026: `errors.js` stránku před spuštěním jednou sama načte znovu, nejvýš jednou za minutu; pak hláška s tlačítkem „Načíst znovu“, které už pojistka po 8 s nesmaže)

## Uživatelské testování (Fable, 2. 12. 2026, jen localhost)
Celá zpráva s odkazy: `evaluation/user-testing/2026-12-02-fable.md` (19 nálezů; Nový Zéland a změny 1.–2. 12.).
- ~~Počet pruhů podle šířky dává na tertiary s neznačeným stáním 3–4 pruhy (4 z 8 ulic); vynechat tertiary, nebo odečíst stání (nález 1).~~ 2. 12. 2026: na tertiary se nejdřív odečte místo na stání (`?off=lanesparkfirst`); Smith Street v Dunedinu má pruhy z čar ortofota, to je jiná věc.
- ~~`country.nz.notFound`: „2.50 m m“ a chybějící oddělovač (nález 2).~~ 2. 12. 2026 (jednotka jednou; oddělovač je tučný popisek a šedý důvod, jako ve všech státech).
- ~~Klik mimo pokrytí: posunout mapu O aplikaci, aby byla značka vidět (nález 3).~~ 2. 12. 2026 (`about.js markPlace`).
- ~~Christchurch: při přetečení se zužují jízdní pruhy pod 2,5 m místo stání nebo cyklopruhu; Riccarton Road krajnice místo cyklopruhu (nález 4).~~ 7. 12. 2026 znovu otevřeno v prohlížeči: Victoria Street má pruhy 2,50 m (stání 2,00, cyklopruh 1,75), Colombo Street 2,75 m, Riccarton Road bus a kolo 4,22 m a jízdní pruh 3,50 m, krajnice není; opravily to pozdější změny (`lanesparkfirst` aj.), bez nové úpravy.
- ~~`osmpedarea` slije pěší plochu se sousední společnou stezkou (Oriental Parade, Quay Street) (nález 5).~~ 2. 12. 2026 zkoušeno a smazáno: stezka jen ve své šířce a zbytek chodník (`pathwidth`) neodpovídalo ortofotu (Oriental Parade je celá jedna promenáda, Vídeň u Dunajského kanálu jeden pás 6,45 m, jinde nerozhodnutelné; Bára: široká cyklostezka na Podolském nábřeží by se zúžila). Původní problém zůstává: pěší plocha z OSM se slije se stezkou v jednu stezku, což u sdílených promenád sedí.
- NZ: krajnice místo neznačeného stání (6; 2. 12. 2026: `nzparkroads` zapnuto, ale v odhadu z ortofota stání vrátí model, když na snímku nevidí auta; zkouška `shoulderpark`, krajnice ≥ 1,8 m u obruby zůstane stáním, změnila 9 řezů z 668 a na ortofotu byla horší u křižovatek: Levice vjezd do kruhového objezdu, Košice Rastislavova s odbočovacími pruhy; lepší jen Trenčín; smazáno. Chtělo by to poznat křižovatku a přechod, pak zkusit znovu), domy bez podlažnosti 4–5patrové (7), Nelson posezení stlačí šikmé stání (8), stání napůl na chodníku v NZ (12), nástupiště jako zeleň (13), chodník 0,35 m (14), Manchester Street dvě stezky a bez bus pruhu (15), pruh s piktogramy kol a norma (17).
- Terasy (OSM `leisure=outdoor_seating`, 2. 12. 2026): řezy přes terasy v Berlíně (Charlottenstraße), New Yorku (Bayard Street, Humboldt Street) a Nelsonu ukazují terasu tam, kde ji OSM má, i v pásu stání (parklet). `seatpark` a `seatbay` (stání má před terasou přednost, terasa v řadě stání je stání) smazány, protože šly proti tomu (Nelson má v místě řezu slunečníky). ~~Otevřené: terasa u pruhu se kreslí vyvýšeně; zda stojí na vozovce (parklet), nebo na chodníku u obruby, data neříkají.~~ Prověřeno 7. 12. 2026, zůstává vyvýšená a bez pravidla: značky OSM to spolehlivě neřeknou (`outdoor_seating=parklet/street/sidewalk` má jen asi 4 % ploch a dlaždice ten klíč nenesou, `surface` 2 %, `parking:*` žádná), parklet navíc bývá na podiu ve výšce chodníku; v měřicích vzorcích není terasa v žádném z 673 řezů (`docs/decisions.md`, Obecná rozhodnutí).
- Obecně: účelové cesty a parkoviště jako příjezdová cesta přes celou šířku (9; 7. 12. 2026 v prohlížeči: Christchurch má řady kolmého stání 6 m s uličkou 10,9 m a Kumutoto Lane 10 m, od `parkrows` už ne jeden díl přes šířku, parkoviště u Courtenay Place profil nedá; zůstává, že parkoviště je „ulice“ a profil jím vede), ~~`indoor=yes` dá profil (10)~~ (opraveno už 2. 12. 2026 vypínačem `indoorway`: cesta z odkazu, 981474797, je ulička střešního parkoviště Meridian Mall s `layer=3`, `level=4`, bez `indoor`; 7. 12. 2026 doplněna ulička parkoviště v patře jen s `level` bez `layer`, v Berlíně 31 cest; dlaždice `indoor`, `layer` i `level` nesou, přestavba není potřeba).
- ~~Amsterdam Rokin bez BGT (16), přístupný název hledání s RÚIAN a ZBGIS i u Photonu (18), pěší zóna bez názvu zóny (19), R3-4 „No vehicles“ a pruh „vlevo a rovně“ jako odbočovací (17).~~ 2. 12. 2026: Rokin má ve středu řezu v BGT chodník (záměr z recenze), hláška teď říká, že mapa povrchů tu pod řezem ulici nemá (`noStreet`); hledání jen „Hledat adresu nebo ulici“; pruh pěší zóny „Pěší zóna“ (`?off=pedzonelane`); R3-4 „Zákaz vjezdu“; odbočovací pruh jen bez šipky rovně (`norms.js turnOnly`, všechny státy).
- ~~Lokální `app/data/brno/parking` má stará id (`zasobovani`): přestavět lokálně (`node tools/build_parking_brno.mjs`), web ho staví při nasazení (11).~~ přestavěno 2. 12. 2026.

## Kontrola oprav (Fable, 2. 12. 2026)
Zpráva: `evaluation/user-testing/2026-12-02-fable-check.md`. Smazány `lanelast` a `nzparkroads` (bez účinku na fotkách).
- Wels, Eisenhowerstraße: ~~3 pruhy po 2,27 m~~ (7. 12. 2026 pruhy 2,52 / 3,00 / 2,73 m, stání 2,00, cyklopruh 1,95; opraveno pozdějšími změnami); Kent Terrace (Wellington): vozovka v odhadu užší než na fotce (obruby moc dovnitř).
- ~~Michalovce, Okružná: odhad dá podélné stání na obou stranách, na fotce vpravo kolmý záliv a vlevo nic.~~ Opraveno už
  2. 12. 2026 opravou `?off=parkbay` (`docs/parking.md`), položka jen zůstala neškrtnutá; ověřeno 7. 12. 2026 proti
  ortofotu ZBGIS: dnes chodník 1,9, kolmé stání 7,8 (plocha `amenity=parking` z OSM, na ortofotu záliv s auty asi 7 m od
  obruby), cyklopruh 2,0, pruhy 3,22 a 3,47, cyklopruh 1,5, zeleň 4, chodník 2 m; na druhé straně žádné stání, jak je na
  snímku. S `?off=parkbay` se vrátí nález (podélné stání 2 m na obou stranách). OSM se u řezu od prosince 2025 neměnilo.
  Drobnost: cyklopruhy jsou ze značky `cycleway=lane` (OSM 30. 11. 2025), na ortofotu jejich čáry nejsou vidět.
- ~~Bratislava, Panónska cesta: chybí střední svodidlo mezi vozovkami, 6 pruhů v jedné vozovce.~~ 2. 12. 2026 `?off=dualroad`: střední pás se svodidlem, Zvolen a Südosttangente (Vídeň) se změnily taky.
- ~~`accessroad`: několik řad stání a uliček je jeden díl kolmého stání 19–20 m (Christchurch, Lipsko); rozdělit po řadách (hloubka 5 m, ulička 6 m).~~ 2. 12. 2026 `?off=parkrows` (Lipsko ověřeno v záznamu; Christchurch není v žádném vzorku).
- ~~Adelaide Road (nález 14; 7. 12. 2026 beze změny: chodník 0,35 m + 1,50 m cyklopruh; OSM má na Adelaide Road `cycleway:left=separate` a `sidewalk=left`, samostatná cesta v dlaždicích u řezu chybí; Mapillary snímek z 5. 8. 2017 ukazuje chodník asi 3 m a žádnou stezku, ale je starší než údaj v OSM; příčina: `estimate.js` dělá z `cycleway=separate` vždy stezku 2 m, i když samostatná cesta v řezu není; oprava by byla změna odvození za vypínačem s měřením, jeden řez to nestojí, vrátit se, až takových bude víc, Bára 7. 12. 2026: nechat v backlogu): levý chodník 0,35 m je mezi domem a stezkou; na fotce chodník asi 3 m a žádná stezka (stezka z OSM nejspíš na druhé straně).~~ 7. 12. 2026 opraveno `?off=roofwalk`, příčina byla jiná: cesta má v dlaždicích `cycleway=share_busway` (ne `separate`), řez jde odhadem z ortofota a OSM (`estimate.js` se tu nepoužije) a cyklostezky jsou v OSM jako dvě vlastní jednosměrné cesty (Newtown to City Cycleway), na ortofotu LINZ jsou vidět po obou stranách za oddělovači; stezka je tedy správně a fotka z roku 2017 je starší. Chybný je obrys domu z OSM, který sahá asi 3 m nad chodník (cesta chodníku z OSM leží 1,7 m uvnitř obrysu), takže profil končil 0,35 m za stezkou. Nově: chodník z OSM 1–5 m uvnitř obrysu prvního domu posune fasádu půl chodníku za svou čáru; Adelaide Road chodník 3,30 m (ortofoto asi 3,5 m). `measure_change`: 0 z 673 řezů, kontrolní sada 0, regrese Prahy a Brna beze změny; vzorky nemají žádný řez z Nového Zélandu, při plném měření projít novozélandské řezy s domem u chodníku (jak často pravidlo zabere a zda správně).
- ~~Karangahape Road: zbytky chodníku 0,65 a stromořadí 0,55 m na druhé straně nástupiště.~~ 2. 12. 2026 obecně `?off=slivers` (pás pod 0,7 m se připojí k sousedovi); řez samotný není v záznamu, ověřit v prohlížeči.

### Itálie (18. 12. 2026)
- Mapy povrchů regionů (`evaluation/italy/surfaces-survey-2026-12-18.md`): Sardinie DBGT 10K má vozovky i chodníky (WFS, CORS `*`), ale 1 : 10 000; zkusit A/B. Ověřit: Friuli CTRN 1 : 2000, Marche DBGT (AC_VEI, AC_PED), Florencie (záznam INSPIRE s chodníky), Benátsko (`idt2-geoserver.regione.veneto.it` neodpověděl ani za 75 s), Janov a Padova (DBT obcí).
- Univerzální měření přesnosti mimo města s vlastním ortofotem (AGEA 45 cm).
- ~~Zahraniční texty San Marina a Vatikánu (věta o zákoně) jen anglicky v 22 jazycích.~~ Přeloženo 18. 12. 2026 (strojově).

## Zdroje: výpadky a sjednocení s Databází (1. 1. 2027)
- Brno: městské ortofoto 2025 chce od 30. 12. 2026 přihlášení (ArcGIS 499), Plzeň nepovoluje CORS; obě města nemají za ortofoto náhradu (ČÚZK).
- Ústí: parkovací zóny hlásí chybu dotazu (ArcGIS 400), zjistit, jestli se změnily názvy polí.
- Databáze navrhuje převzít od Profilů: záloha polského snímku, výjimka Melilly, rakouská úroveň 20 se zálohou 19, ortofota EE, SI, PT, NZ. Nejdřív změřit: úroveň 19 proti 20 v CH, NL, LU a Massachusetts, Slovensko export proti dlaždicím, krajské technické mapy 17 proti 79 typům ploch. Rozhodne Bára.
- **Model čte vozovku širší, než je** (Databáze 1. 1. 2027, ověřeno na snímku): Altenbergrain v Bernu (46.9530,7.4460) 6,0 m, hrany na snímku 4,9 m; K Mejtku v Třebotově (49.970476,14.285693) 6,4 m, hrany 3,25 m, vedle suchá tráva barvou blízká asfaltu. Pravidlo z barev je zkušené a zahozené (`docs/orthophoto.md`, Model užší než pruh); pomohlo by doučit model na úzkých cestách v trávě. Nápad Databáze (1. 1. 2027, rozhodne Bára): uložit do řezu i šířku podle hran, kde se s modelem rozchází, a ukázat rozmezí; nejdřív změřit v Brně, jak často skutečná šířka v rozmezí leží. ~~Flugplatzstrasse~~ a ~~původ obrubníku v řezu~~ hotové 1. 1. 2027.
- ~~**Přidružená plocha technické mapy je u nás vozovka**~~ (Databáze 1. 1. 2027) → opraveno 2. 1. 2027 (`derive/adjoining.js`, `?off=adjoining`): zpevněná plocha vedle vozovky; vozovkou zůstává, když ji má po obou stranách nebo leží pod osou. Služby povrch plochy neuvádějí, štěrková krajnice je proto také „zpevněná“.
- ~~**Stání v zálivu (`parking:*=street_side`) se ubírá ze změřené vozovky**~~ (Databáze 1. 1. 2027) → 2. 1. 2027 (`derive/lanes.js` `baysBeside`, `?off=baybeside`) jen na hlavních ulicích a jen když to ukáže šířka pruhů. Obecně to neplatí: v Berlíně, Hamburku, Cáchách a Amsterdamu mapa záliv do vozovky zahrnuje (4 ze 7 míst na snímku). Zbývá: místní ulice, kde šířka nic neřekne.
- ~~**Wilsonova v Praze ze záložní mapy ČÚZK má vozovku jen 1,65 m**~~ (Databáze 2. 1. 2027) → opraveno 2. 1. 2027: metro pod ulicí se v obrázku kreslí přes ni (`dmvs.js` `asksType`, `?off=undertrack`), vozovka 12,5 m. Zbývá přání Databáze: údaj „šířka nejistá“, když vlastní vozovka vyjde užší než její pruhy.
- **Obslužná silnice s pruhy v OSM má jen 5,5 m** (Databáze 2. 1. 2027; Fajtlova v Praze, 50.094847,14.293443, way 475157693, highway=service, lanes=3): mapa ČÚZK má vozovku asi 11 m a na snímku jsou tři pruhy, strop pro obslužné cesty (`accessroad`, `profile-roadway.js` `accessParts`) z ní nechá 5,5 m a zbytek je zpevněná plocha. Návrh: cesta highway=service s lanes ≥ 2 je vozovka s pruhy, ne obslužná plocha; změřit na uložených řezech.
- **Seznam nefunkčních zdrojů z kontroly zdrojů** (Bára 2. 1. 2027: při dlouhém výpadku si marné volání ušetřit, zkoušet ho jen v kontrole): kontrola by zdroje označené jako nefunkční zkoušela třeba každou hodinu a zveřejnila jejich seznam, aplikace by je vynechala a šla rovnou na náhradu. Až poběží kontrola zdrojů s klíčem. Pomůže hlavně u serveru, který mlčí (čeká se až 25 s); odmítnuté spojení od 2. 1. 2027 skoro nezdržuje (`sources.js` `withNational`).
- **Ostrava, stezka užší než na snímku** (Databáze 1. 1. 2027, jejich CZ-0243): 2,76 m, na snímku asi 4 m; hranice plochy v datech města je asi o 1 m vedle. Nápad: nejistota, když se `cycleway:width` z OSM do plochy nevejde (`derive/walkways.js`).
- **Štěpánkovice: chodník z WFS kraje jednou přijde a jednou ne** (49.96351,18.03667; Databáze 1. 1. 2027): při dotazu do 120 a 150 m od středu ano, do 45, 60 a 90 m ne. Zjistit, zda ho vynechá server, nebo čtení odpovědi (`dtmwfs.js` `wfsAreas`).
