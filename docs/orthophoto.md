# Ortofoto a odhad bez technické mapy

Pruhy z ortofota a záložní odhad z ortofota a OSM.

## Pruhy z ortofota (Bára 11.–12. 11. 2026)

- `app/public/lanes-ortho.js`: čáry na ortofotu přeměří pruhy a krajnice a oddělí stání z dlažby; Praha IPR 10 cm,
  Brno 2025 s posunem, Plzeň 2024, jinde ČÚZK 12,5 cm. Pravidla v `docs/profile-derivation.md` (Jak se profil skládá, bod 11),
  vyhodnocení a co nevyšlo v `evaluation/orthophoto/REPORT.md`, odkazy na zkoušení `evaluation/orthophoto/LINKS.md`.
- Krajnice z vodicí čáry může být i hodně úzká (Bára); pravidlo „krajnice od 1 m“ platí pro odhad podle pravidel.
- Posune-li čára vnější hranici skupiny jízdních pruhů (třeba hranu stání) a uvnitř skupiny žádnou čáru nevidí, pruhy si
  posun rozdělí poměrně, místo aby ho celý vzal krajní pruh (12. 12. 2026, podnět databáze ulic: Vídeň, Czartoryskigasse,
  dřív 2,2 + 2,77 m, teď 2,48 + 2,48; `?off=lanespread`). Měření: 9 řezů z 664 se změnilo, všude jen srovnané šířky pruhů.
- Zastávka z OSM se hledá do 50 m podél ulice (dřív 15 m). Zastávka dál než 15 m jen potvrzuje: krajnici, kterou čáry
  z ortofota změřily u její obruby a je široká jako záliv (2,5–4 m), kreslí jako záliv; pruhy zůstávají, jak je ortofoto
  přečetlo (12. 12. 2026, podnět databáze ulic: Praha, Bubenečská, zastávkový pruh s klikatou čarou přes 50 m, bod zastávky
  16 m od řezu; `?off=stopfar`). Záliv u obruby už nebrání rozdělit jediný široký pruh obousměrné ulice na dva
  (`?off=baysplit`). Měření: z 664 řezů jeden jiný, Trenčín, Martina Rázusa: krajnice 2,63 m je záliv s přístřeškem.
  Mapy povrchů, které záliv rozlišují (Berlín `ca_haltebereich_bus`, bratislavská Dúbravka „autobusová nika“,
  Frýdek-Místek „záliv“), ho zatím berou jako vozovku.
- Proti ručnímu značení 117 vozovek: hranice pruhů do 0,3 m 25 → 39 %, počet pruhů 52 → 52 %, lépe 32, hůře 9.
- Zároveň: lampy svítí na nejbližší vozovku (ve středovém pásu na obě strany), troleje jen nad jedním pruhem každým
  směrem, ulice na mostě končí za krajním chodníkem, `slight_right/left` jako vpravo/vlevo, výběr části profilu
  vyznačený v mapě, Plzeň: „stavba pro zpevnění povrchu“ je zpevněná plocha.

## Čáry na vozovce z mapy města jako druhá vrstva (Bára 10. 12. 2026)

- Berlín: `be_fahrbahnmarkierunglinie` Straßenbefahrung 2014 (vodicí čára 1, hranice pruhu 2, cyklistická 8, autobusové 9–10;
  ne parkovací 11, ty ohraničují stání, ne pruh; ne stopčáry a vodicí čáry křižovatek, jen čáry do 50° od směru ulice; čáry do
  0,5 m od sebe jsou jedna).
  Okres Mitte (i Wedding, Moabit) je nemá. Načítá `towns/germany.js` (`lines`), průsečíky s řezem `ortho/lanes.js marksAcross`.
- Bára: data jsou z roku 2014, proto jen jako druhá vrstva. Když ortofoto čáry najde, mapa je zpřesní, jen pokud každá čára
  z ortofota má v mapě protějšek do 0,5 m. Mapa smí mít čáry navíc, které snímek pod auty a stínem nevidí, ale jen tolik, kolik
  má vozovka profilu hranic mezi částmi podle OSM a pravidel (Stuttgarter Platz: autobusové pruhy z roku 2014, dnes tam stojí
  auta). Jinak platí ortofoto. Když je nenajde, čáry z mapy projdou stejnými kontrolami jako čáry ortofota (pruh nebo krajnice, šířky, počet
  pruhů podle pravidel); co neprojde, zahodí se. Části pak mají zdroj `passport`. Výpadek služby nic nehlásí.
- Kreuzbergstraße: cyklopruhy 1,5 → 1,83 a 1,85 m, pruhy 4,42 + 4,42 → 3,56 + 3,99 m. `?off=demarks`.

## Bez technické mapy: ortofoto a OSM (Bára 15. 11. 2026)

- Pokus `evaluation/ortho-osm/REPORT.md` (profil jen z ortofota a OSM proti MTVU, Praha a Brno): kombinace je
  lepší než samotné OSM (obruba do 0,5 m 39–49 % proti 26–35 %), ale zůstává hrubým odhadem. Rozlišení 20 cm stačí.
- Bára: použít jako záložní případ, když technická mapa chybí. `app/public/ortho-osm.js`, zapojené v `app/cut.js`, když
  `deriveProfile` vrátí odhad z OSM (`estimate`). Plochy jsou označené jako odhad. Popis v `docs/profile-derivation.md` (bod 11a).
- **Původ obrubníku** (Bára 1. 1. 2027 přes Databázi ulic): řez nese `cut.sources.estimate.kerbs = { left, right }`, kde je `edge` (hrana na
  snímku), `line` (krajní čára na snímku), `model` (přečetl ho model ze snímku), `map` (čára mapy) nebo `osm` (nikdo ho neviděl: šířka z OSM,
  nebo ho posunuly pruhy či koleje z OSM). Platí pro vozovku, na kterou se kliklo; stezky a profily z mapy povrchů pole nemají.
- **Model užší než pruh** (`?off=modelproof`): vozovka modelu do 3 m neplatí, když je mezi oběma hranami na snímku (3–8 m) jeden povrch (Bern,
  Flugplatzstrasse 2,4 → 4,8 m). Opačné pravidlo (model o 2 m a víc širší, navíc je tráva nebo jiný povrch) se zkusilo a zahodilo: koruny a
  stíny nad vozovkou vypadají stejně (Via Gandino v Boloni by měla 2,1 m, Via Aosta v Turíně končila o stín). V Brně je model jinak lepší než
  hrany: kde je o 1,5 m širší, má chybu šířky v průměru 2,8 m, hrany 4,2 m.
- Pro rozšíření do ciziny: nejdřív hledat místní mapy povrchů (NL BGT, Vídeň FMZK…), tohle je až záloha.
- Dlaždice OSM (Bára 15. 11. 2026): všechny budovy (ne jen s výškou; v ČR dál primárně RÚIAN, OSM navíc pro zahraničí),
  zeleň, voda, zahrádky, hřbitovy, obruby `barrier=kerb`, `area:highway`, u budov rok a střecha. Změřeno na celé ČR:
  1,39 GB proti dřívějším 0,84 GB (domy bez výšky 279 MB, zeleň 236 MB): na Pages (1 GB) se nevejde, proto jsou na R2
  (zabalené 281 MB). Popis v `docs/osm.md` (Dlaždice OSM).
