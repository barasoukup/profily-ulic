# Dlaždice OSM

Jak se OSM balí a čte (ČR, Slovensko a další státy), balíky na R2.

## Dlaždice OSM

Jedna sada dlaždic pro všechna města (`app/data/osm-tiles`, na webu `data/osm-tiles`) z výřezu Geofabrik Česká
republika:

```bash
mkdir -p data/osm && curl -fL -o data/osm/cz.osm.pbf https://download.geofabrik.de/europe/czech-republic-latest.osm.pbf
NAME=cz tools/build_osm_data.sh data/osm/cz.osm.pbf app/data/osm-tiles
```

Na Macu s QGIS přidejte před příkaz `OGR=/Applications/QGIS-final-4_2_3.app/Contents/MacOS/ogr2ogr
PROJ_DATA=…/Resources/qgis/proj GDAL_DATA=…/Resources/qgis/gdal`. Exporty ogr2ogr trvají asi 8 min, dlaždice
(`tools/build_osm_tiles.mjs`) se zapisují proudově za 1–2 min. Úsporný zápis (`app/public/osmtile.js`): jen značky,
které profil čte nebo by mohl (zóny, rychlosti, povrch, zastávky, přechody, druhy stromů, šířky, značky), chodníky
a pěšiny jen u ulic (v parcích, lesích a polích ne), bez polních cest; souřadnice jako rozdíly celých čísel (budovy
na 1 m); dlouhé cesty rozdělené po dlaždicích a v aplikaci zase spojené. Do 15. 11. 2026 asi 800 MB ve 245 000
dlaždicích.
Přesné výběry jsou ve skriptu `tools/build_osm_data.sh`: ulice, parkování, stromy, nástupiště, mobiliář, bariéry
(i obruby `barrier=kerb`), předzahrádky, budovy, zeleň, voda a plochy vozovek (`area:highway`). Overpass se nepoužívá.

**Značka `bus_bay`** (záliv zastávky na ulici, 7. 12. 2026): `tools/build_osm_tiles.mjs` ji od 7. 12. 2026 drží (`KEEP`;
export cest z `build_osm_data.sh` bere všechny značky v `other_tags`, tam se nic nemění). Dnešní dlaždice a balíky ji nemají:
platí po přestavbě dlaždic a balíků každého státu (`tools/build_osm_data.sh`, `tools/pack_osm_tiles.mjs`; na webu týdenní
obnova OSM, workflow OSM tiles). Aplikace ji čte v `derive/bus-bay.js` (`?off=busbay`).

Od 15. 11. 2026 (Bára) jsou v dlaždicích **všechny budovy**, nejen ty s výškou nebo počtem podlaží; ty bez výšky
jen do 60–90 m od silnice. V Česku zůstává hlavním zdrojem domů RÚIAN a technická mapa, OSM je tam kvůli místům
bez technické mapy (`ortho-osm.js`) a kvůli zahraničí. U budov se drží i `start_date`, `roof:shape`,
`building:material` a `building:min_level`. **Dům, který mapa nemá** (Bára 27. 11. 2026, Moravská v České Třebové: dům v OSM, v RÚIAN ne, technická mapa tam kreslila
zpevněnou plochu a profil pokračoval dvorem): kde mapa povrchů kreslí budovy a žádná z nich nepokrývá aspoň čtvrtinu budovy z OSM, kterou řez
protíná, vezme se budova z OSM (`derive.js` `withOsmBuildings`, v `classify` jako slabá budova: vyhraje nad volnou plochou, dvorem a
zelení, ne nad vozovkou, chodníkem, tramvají a stáním). Vzhled domu čte z OSM jako dosud (`buildingAt`). Úřední budova má přednost. `?off=osmdomy` vypne. **Zelené plochy** (`landuse` grass, meadow, village_green, flowerbed,
forest, orchard, recreation_ground; `leisure` park, garden; `natural` grass, grassland, scrub, wood, heath) a **voda,
zahrádky a hřbitovy** se rozřežou po dlaždicích (každá dlaždice má svůj kus, na 1 m) a drží se jen v dlaždicích, kudy
vede silnice. Pražský výřez: 88 → 116 MB (+32 %), celá ČR 0,84 → 1,39 GB (domy bez výšky 279 MB, zeleň 236 MB):
přes limit GitHub Pages 1 GB, proto se čeká na dlaždice na Cloudflare R2 (Bára 15. 11. 2026: zatím nepushovat).

**Plochy, které končí uliční prostor** (Bára 1. 1. 2027): pole, vinice, školky, hřiště, golf, mokřady, pláže, kolejiště a lomy jako zeleň (rozřezané
po dlaždicích, jen kde vede silnice), jen s druhem, bez jména. Tvar zápisu se nemění.

**Doplňky společné s Databází řešení** (Bára 26. 12. 2026: jeden balík pro obě, „můžeš si o to obohatit Profily“): `tools/build_osm_more.mjs`,
zapíná se `MORE=1 tools/build_osm_data.sh …` (potřebuje `osmium`); denní workflow OSM tiles je má zapnuté od nasazení této verze. Nové prvky mají vlastní druh (`osmtile.js` `MORE`), `gis.js`
je dává stranou do `osm.more`, takže z nich dnešní řez nic nečte:

| Druh | V balíku | Co to je |
|---|---|---|
| `moreway` | 4 | cesty pro kola mimo silnice, cesty s cyklotrasou, silnice ve stavbě a v plánu, lávky a podchody pro pěší, osy řek a kanálů (`waterway`) |
| `morearea` | 5 | využití území, školy, nemocnice, radnice, tržiště, vodárny a čistírny, uzavřené pozemky (`access=private/no`); zjednodušené na 2 m, jen dlaždice se silnicí |
| `morenode` | 6 | přechody, světla, stop, dej přednost, zpomalení, přejezdy, závory, obruby, box pro kola (`cycleway=asl`); stanice, místa zastavení, náměstí se jménem; cíle (jen druh, na 1 m); sídla s počtem obyvatel |
| `restriction` | 7 | zákaz odbočení v bodě „via“ (přes cestu: ve všech jejích dlaždicích, souřadnice prvního bodu); `more` = `{ from, via, to }` jako `w123` nebo `n123` |

U dnešních zastávek a nástupišť je v `more` jejich jméno. U dnešních cest (druh 0) je sedmé pole `more`: další značky a `routes` = čísla tras oddělená čárkou (`12+` po směru cesty, `15-` proti).
V hlavičce je `date` (stáří dat) a `routes` = `[posun od konce hlavičky, délka]` tabulky tras (gzip JSON `{ fields, rows }`, číslo trasy = řádek).
Id ploch a bodů bývají 0 (zmenšení `ids`). Zkouška na Lucembursku: 18,1 → 20,4 MB (+13 %), stavba o 10 s delší, 694 251 dnešních prvků
i 40 míst beze změny. Česko a celé Polsko (17 balíků, 26. 12. 2026,
lokálně v `data/osm-more/`): 1 157 → 1 297 MB (+12 %), Česko 270 → 300 MB, dnešní prvky beze změny. Zápis se nemění bez domluvy s Databází řešení.
**Pořadí nasazení: nejdřív aplikace, pak balíky** (starší aplikace nové druhy nezná).

**Tramvajové koleje mimo provoz** (Bára 26. 12. 2026: kreslit, bez tramvaje, s popiskem; Krakov, Królewska; `?off=deadtram`):
`railway=disused` s `disused=tram` nebo `disused:railway=tram` je v dlaždicích `railway=tram` s `disused=yes`, v aplikaci prvek druhu
`deadtram` (`gis.js`), takže díly ulice nemění. Kolejnice se jen zapíšou do povrchu dílu, kde leží (`deadRails`, `derive/rail-places.js`), a díl
má v popisku „koleje mimo provoz“. Projeví se až po nové stavbě dlaždic státu (workflow OSM tiles); aplikaci nasadit dřív než dlaždice,
stará by tam kreslila tramvaj.

Na webu (Bára 15. 11. 2026) jsou dlaždice každého státu (ČR, Slovensko) zabalené do jednoho souboru
(`tools/pack_osm_tiles.mjs`, formát v `app/public/osmpack.js`: slovník tagů, krátký zápis prvků, každá dlaždice
zvlášť gzip, dvouúrovňový index) a aplikace z něj čte jen potřebné kousky přes HTTP Range. Soubory leží na
Cloudflare R2 (kbelík `profily-ulic-osm`, `https://data.streetspace.eu/osm/`), jen tam. Požadavek, který selže
(výpadek sítě, chyba serveru), se jednou zopakuje; co selže i podruhé, ukáže „Data se nepodařilo načíst“, nikdy
prázdné místo. Do 3. 12. 2026 byla na Pages (`data/osm-pack/`) záloha s ČR a SK: po jediném selhání R2 na ní stránka
zůstala a každý jiný stát četla prázdný („bez dat“ v Seville a Paříži, Praha přitom šla), proto ji Bára zrušila.
`index.json` vedle nich jmenuje soubor každého státu; týdenní obnova je
nahrává pod novým jménem s datem. ČR asi 281 MB místo 1,3 GB ve 246 000 souborech, Slovensko 107 MB.
Lokálně: `node tools/pack_osm_tiles.mjs app/data/osm-tiles app/data/osm-pack/cz.posm` a aplikace s `?osm=balik`
(soubory z místního serveru) nebo `?osm=r2` (z R2); bez přepínače čte místní server dlaždice jako dřív a dlaždici, kterou nemá
(čerstvý klon bez `tools/build_osm_data.sh`, stát mimo místní výřez), vezme z balíků na R2 (2. 12. 2026).
Kontrola balíku proti dlaždicím: `node evaluation/osm_pack_check.mjs <dlaždice> <soubor nebo URL> [samples.json …] --all`.
