# Nový Zéland (NZ): zdroje pro Profily ulic

Průzkum z 1. 12. 2026. Cíl: zjistit, jestli jde Nový Zéland přidat do statické aplikace na GitHub Pages (bez serveru a proxy): ortofoto v prohlížeči, mapa povrchů (obruby, chodníky, vozovka), hledání adres, budovy, normy šířek a dopravní značky.

Značení: **ověřeno** = proběhl HTTP dotaz (nebo prohlížení výsledku) v tomto průzkumu, výsledek jsem viděl; **neověřeno** = z vyhledávání nebo dokumentace bez vlastního dotazu, nebo stránka nešla načíst.

Rozsah: přibližně 40 HTTP dotazů (curl, hlavička `Origin: https://streetspace.eu`, `User-Agent: profily-ulic`, pauza 1 s), 3 volání WebFetch (dvě stránky vrátily prázdný obsah, jedna 403) a 8 vyhledávání. Overpass ani Nominatim nepoužity. Žádný účet, žádný kontakt, žádný klíč. Jediný „klíč“, který jsem poslal, byl řetězec `test` v parametru `?api=` u jednoho dotazu na LINZ (test, ne klíč; odpověď stejná jako bez parametru). Osobní údaje v dotazech nebyly.

Výchozí stav: v `docs/states-survey/` ani v `evaluation/` nebyl NZ dosud zkoumán (ověřeno vyhledáním v adresáři `docs/states-survey/` a `evaluation/`, nic o NZ).

## 1. Ortofoto (rozhodující)

### 1a. LINZ Basemaps, letecké snímky (XYZ, EPSG:3857)

Šablona: `https://basemaps.linz.govt.nz/v1/tiles/aerial/EPSG:3857/{z}/{x}/{y}.webp` (bez `?api=`).

- Dlaždice Auckland CBD, z18 (x 258330, y 159971): HTTP 200, `image/webp`, 256×256, `access-control-allow-origin: *`. **ověřeno**
- Stejná dlaždice z20 (Auckland, x 1033323, y 639886): HTTP 200, `access-control-allow-origin: *`, vidět vozovka, vodorovné značení, kužely a vozidlo; ostrost odpovídá zhruba 10–12 cm na pixel (odhad z vizuálu, neměřeno). **ověřeno** (dlaždice viděna), rozlišení **neověřeno** přesně.
- Preflight `OPTIONS` s `Origin` na z18 vrací 200 a `access-control-allow-origin: *`. **ověřeno**
- Vodoznak: na viděných dlaždicích (Auckland z18, z20) žádný. **ověřeno vizuálně** (2 dlaždice).
- **Klíč je v praxi potřeba**, ale ne všude stejně:
  - Auckland z21 (x 2066646, y 1279773): HTTP 400, tělo `{"status":400,"message":"API Key Invalid: missing"}`. **ověřeno**
  - Wellington z20 (x 1033360, y 656545): HTTP 400, stejné tělo `API Key Invalid: missing`. **ověřeno**
  - Šablona `WebMercatorQuad` (místo `EPSG:3857`) bez klíče: HTTP 400, stejné tělo. **ověřeno**
  - Chování není jednotné (z18 a z20 Auckland bez klíče prošly, z21 a Wellington z20 ne). Příčina **neověřeno**; možná limit podle úrovně nebo oblasti. Pro produkci tedy s klíčem počítat.
- Christchurch z21 (x 2054254, y 1330811): HTTP 400 (tělo odpovědi nečteno, zkouška z20 nebyla provedena). **ověřeno** jen stavový kód.
- Klíč (vyhledávání, **neověřeno** přímo, dokumentace LINZ):
  - Standardní klíč se vydává automaticky, bez registrace; je v URL mapy na basemaps.linz.govt.nz (zkopírovat z plné WMTS URL v menu). Platnost **90 dní**. Limit 1 000 požadavků za minutu a 1 000 000 za měsíc.
  - Vývojářský přístup (bez expirace, neomezený v rámci rozumného použití, lze omezit na web) přes e-mail `basemaps@linz.govt.nz`. Neodesílal jsem.
  - Klíč by byl v JS kódu viditelný (v URL dlaždic). Podmínky použití (Terms of Use) nebyly přečteny (neověřeno), jen to, že LINZ může přístup odebrat při zneužití.
- Licence snímků (vyhledávání, **neověřeno** pro konkrétní dlaždice): LINZ uvádí, že snímky vlastní zadavatel (např. Auckland Council), licence CC BY 4.0 a citace typu „Sourced from LINZ. CC BY 4.0“ je pro webové aplikace povolená s odkazem na stránku LINZ. Povinná citace a odkaz na LINZ v mapě.
- Zdroj snímků pro Auckland: „Auckland 0.075m Urban Aerial Photos“ (2017, 2010, 2024 datasety v katalogu data.govt.nz; 2024 urban je 10 cm, ne 7,5 cm; vyhledávání, **neověřeno**). Christchurch: 0,075 m urban 2015–16, 2018, 2023 (vyhledávání, **neověřeno**). Wellington: snímky jdou přes LINZ (vyhledávání, **neověřeno**).

### 1b. LINZ Data Service (WMTS/WMS/WFS, data.linz.govt.nz)

- `https://data.linz.govt.nz/services/wfs?service=WFS&request=GetCapabilities` bez klíče: HTTP 401 (HTML chyba). **ověřeno**
- `https://data.linz.govt.nz/services/wms?service=WMS&request=GetCapabilities` bez klíče: HTTP 404 (JSON). **ověřeno**
- Závěr: služby Data Service (včetně budov a adres v LINZ) potřebují klíč. Dlaždice Basemaps v EPSG:3857 vedou k jiné službě (basemaps.linz.govt.nz).

### 1c. Městské ortofoto

- Auckland Council a Christchurch mají vlastní snímky (katalog), ale přímé služby ortofota jsem nenašel ani neověřil. **neověřeno**
- Wellington: ortofoto jde přes LINZ (vyhledávání, **neověřeno**).

### 1d. Licence (souhrn, neověřeno přímo)

- CC BY 4.0 (LINZ a Christchurch deklarují CC BY 4.0 pro většinu dat). **neověřeno** pro konkrétní snímky.
- Wellington: web portálu uvádí CC BY 3.0 NZ pro GIS data, ale katalog data.govt.nz uvádí CC BY 4.0. Konflikt. Stránka portálu (`wellington.govt.nz/.../open-data-portal-terms-and-conditions`) vrátila **403** (WebFetch), text **neověřeno**.

## 2. Povrchy (obruby, chodníky, vozovka)

### 2a. Wellington City Council (WCC), ArcGIS MapServer `Transportation/Roads`

Adresa: `https://gis.wcc.govt.nz/arcgis/rest/services/Transportation/Roads/MapServer`.

- `?f=json`: HTTP 200, `access-control-allow-origin: https://streetspace.eu`. **ověřeno**
- Vrstvy: 0 Road Name, **1 Kerb** (polyline), **2 Footpath** (polyline), 4 Road Category. **ověřeno**
- Dotaz na `1/query` v obálce 300 m nad Lambton Quay (EPSG:3857, wkid 102100): HTTP 200, CORS `streetspace.eu`, vrací 5 záznamů (limit), typy `kerb` a `ti` (ostrůvek). Pole `SOURCE` udává zdroj: „Photo 2009, 0.30m“, „photo 1999, 0.20m“, „Photo 2013, 0.30m“. **ověřeno**
- `2/query` (Footpath): HTTP 200, CORS `streetspace.eu`. Pole: `site_name`, `location`, `prim_meas` (délka v m), `side` (LHS/RHS), `rank`, `category` (např. „Commuter/Recreational Pedestrian Route“, „Business Pedestrian Route“). **Šířka chodníku v datech chybí** (jen kategorie a pořadí). **ověřeno**
- Metadata vrstvy 1: `copyrightText` prázdný, `editingInfo` None, `maxRecordCount` 2000. **ověřeno**
- Verdikt pro povrchy: obruby ano (polyline, přesnost z ortofota 0,2–0,3 m), chodník jen jako trasa, bez šíře. Vozovka (polygon) v této službě nenalezena. **neověřeno** (vrstvy 3+ nezkoumány).

### 2b. Auckland

- Auckland Council: žádná otevřená vrstva obrub nebo chodníku nenalezena (vyhledávání, **neověřeno**).
- `services6.arcgis.com/NIWVPpy3nWPIOE2J/…/Footpath_Network/FeatureServer/0` (Foot_path): HTTP 200, `access-control-allow-origin: *`, EPSG:2193. Popis: RAMM data pro chodníky, sdílené prostory a cyklostezky (typ Auckland Transport, RAMM). **Vlastník účtu není Auckland Council** (třetí strana, **neověřeno**). Dotaz na obálku 300 m nad CBD (EPSG:3857): **0 záznamů**. **ověřeno**. `copyrightText` prázdný. **ověřeno**
- Auckland Transport (AT) RAMM „carriageway“ a kerbside služby jsou na testovacím serveru `mahere-tst.at.govt.nz` (vyhledávání; výsledky označené jako chybné, **neověřeno**). Nepoužívat.
- Závěr: pro Auckland žádná ověřená povrchová data. Profil by byl jen z OSM a ortofota.

### 2c. Christchurch City Council (CCC), ArcGIS `OpenData`

- `https://gis.ccc.govt.nz/server/rest/services/OpenData?f=json`: HTTP 200, `access-control-allow-origin: https://streetspace.eu`. Seznam 30 FeatureServerů, mezi nimi `OpenData/Road`, `OpenData/Cycle`, `OpenData/LandDrainage`. **ověřeno**
- `OpenData/Road` vrstvy: 1 BusShelter, 2 BusStop, 3 RAMMRoadAssetsFWP (plán oprav včetně chodníků a obrub, ne inventář), 4 TsunamiEvacuationRoute, 5 RoadingContractArea, 6 RoadIntersection, **7 StreetCentreLine** (osy ulic s `RoadHierarchy`), 8 ParkingOffStreet, 9 RAMMParkingMeter, 10 ParkingOnStreetCasual, 11 ParkingOnStreetRestricted, 12 ParkingPayMyParkArea. **ověřeno**
- `StreetCentreLine` (7) dotaz v obálce 300 m nad centrem (EPSG:2193 uvnitř, 3857 na vstupu): HTTP 200, CORS `streetspace.eu`. Pole `RoadHierarchy`, `ServiceStatus`, `LeftLow`… **ověřeno**
- `OpenData/Cycle`: 0 CycleEquipment, 1 Cycleway (cyklostezky a pruhy). **ověřeno**
- Obruby, chodníky a vozovka jako plochy v OpenData nenalezeny. **ověřeno** (výpis služeb, žádná taková vrstva)
- Licence: CCC uvádí CC BY 4.0 pro data, pokud není uvedeno jinak; mapové podmínky „maps-terms“ (vyhledávání, **neověřeno** přímo). Katalog uvádí RAMM Road Assets FWP pod CC BY 4.0 (**neověřeno**).
- Pozn.: služba je v EPSG:2193 (NZTM); aplikace musí v dotazu použít `outSR=3857`.

## 3. Adresy a vyhledávání

- **Photon (komoot)**: `https://photon.komoot.io/api/?q=Queen Street, Auckland&limit=1&lang=en`: HTTP 200, `Access-Control-Allow-Origin: *`. Výsledek: Auckland Town Hall, Queen Street, Auckland, NZ, PSČ 1010. **ověřeno.** Data OSM (ODbL), stejně jako zbytek aplikace. Klíč není potřeba.
- **LINZ Addresses API** (`api.linz.govt.nz`): vyžaduje klíč (vyhledávání, **neověřeno**). Nezkoušel jsem (není potřeba, Photon funguje).
- Závěr: Photon jako ve zbytku aplikace. **ověřeno** (funkčnost a CORS).

## 4. Budovy s počtem podlaží

- LINZ Building Outlines (obrysy budov): přístup přes LINZ Data Service, který bez klíče vrací 401. **ověřeno** (služba WFS). Sám datový set jsem nenašel v této formě. Atribut „počet podlaží“ (storeys) v LINZ datech **neověřeno** (vyhledávání nic neuvedlo).
- Wellington, Christchurch, Auckland: výšky/podlaží budov přes městské služby nezkoumány. **neověřeno**
- Závěr: budovy jen z OSM, nebo až po klíči LINZ (obrysy). Počet podlaží se pravděpodobně nepodaří plošně. **neověřeno**

## 5. Normy šířek (NZ)

Pozor, všechna čísla níže jsou z vyhledávání (výsledky nebyly otevřeny, protože stránky NZTA vrátily prázdný obsah u WebFetch). Všechna **neověřena**.

- Chodník (footpath):
  - Auckland Transport, Code of Practice: minimum 1,8 m, maximum 3 m (**neověřeno**).
  - NZTA Pedestrian Network Guidance: minimum průchozí zóna (through zone) 1,8 m pro procházející chodce (**neověřeno**).
  - NZS 4404:2010 (zdroj norem pro chodníky) je placený od Standards NZ; čísla jsem nečetl (**neověřeno**).
- Cyklopruh (kerbside, bez parkování):
  - NZTA TCD Manual Part 5 (cyklistická zařízení): absolutní minimum 1,4 m u obrubníku (jen krátké úseky, nízká rychlost), 1,2 m u měkkého okraje; doporučené rozmezí 1,5–2,0 m (**neověřeno**).
  - NZTA cycle lane guidance: doporučené minimum 1,6 m pro <50 km/h, 1,9 m pro 70 km/h, 2,5 m pro 100 km/h (**neověřeno**).
  - AT Section 13 (kerbside): 1,5 m při 50 km/h, 1,9 m při 70 km/h (**neověřeno**).
  - Zdroje se liší (1,4 / 1,5 / 1,6 m). Používat norma podle místa (AT, NZTA, města).
- Cyklopruh vedle podélného parkování (NZTA TCD Part 5, tabulka 8-10): minimum 1,8 m pro <50 km/h, 2,0 m pro 70 km/h; šířka parkovacího pruhu 1,9 m (**neověřeno**).
- Jízdní pruh (vozovka):
  - NZTA TCD Part 5: doporučená šířka pruhu alespoň 4,2 m při <50 km/h bez parkování (**neověřeno**). Hodnoty s parkováním nebyly čteny.
- Parkovací stání mimo ulici: AT Engineering Design Code (**neověřeno**).
- Závěr: čísla jsou dostupná z veřejných dokumentů NZTA a AT, ale nejsou ověřena z textu. Před použitím v kódu je nutné stáhnout a přečíst TCD Manual Part 5 a AT Code of Practice (ověřit).

## 6. Dopravní značky

- NZTA: „About traffic sign specifications“ (`nzta.govt.nz/resources/traffic-control-devices-manual/sign-specifications`). WebFetch vrátil prázdný obsah, takže text podmínek **neověřeno**.
- Wikimedia Commons: SVG značky (např. R5-5, W11-1, W16-7-FYG, R3-4) s šablonou `NZTA-Sign-Spec`. Podle popisu souborů (vyhledávání, **neověřeno**) je autorský nárok k specifikacím značek NZTA a soubory jsou ve Commons označené jako volně použitelné (kategorie „Copyrighted free use“). Podmínka: nepoužívat na reklamách na silnici. Právní posouzení neověřeno.
- Levostranný provoz: NZ jede vlevo. Obrázky značek a jejich umístění se musí zrcadlit nebo brát z NZ zdrojů (ne z ČR). Záležitost pro `countries/NZ.js` (dle pravidel repa).

## 7. Shrnutí zjištění

- Ortofoto LINZ v EPSG:3857 XYZ je technicky čitelné z prohlížeče (CORS `*`, bez vodoznaku, rozlišení kolem 10 cm na Aucklandu). **ověřeno**, kromě rozlišení a licence (CC BY 4.0, neověřeno přímo).
- Klíč je problém: bez klíče některé dlaždice dostanou 400 (Auckland z21, Wellington z20). Standardní klíč je zdarma, bez registrace, ale expiruje po 90 dnech (vyhledávání, **neověřeno**). Klíč v JS by byl veřejný; jestli je to podle podmínek LINZ povoleno, **neověřeno**.
- Kerb a chodník jsou k dispozici jen ve Wellingtonu (WCC, CORS ověřen, EPSG:3857 přímo). Christchurch má osy ulic a cyklostezky, ne obruby. Auckland nemá ověřený zdroj obrub.
- Photon funguje pro adresy (CORS `*`, ověřeno).
- Budovy s podlažími: nejsou ověřeny.
- Normy a značky: jen z vyhledávání, nutno ověřit ze zdrojů.

## Verdikt

| zdroj | licence | CORS | 3857 | rozlišení | klíč | použitelné |
|---|---|---|---|---|---|---|
| LINZ Basemaps aerial XYZ (`/v1/tiles/aerial/EPSG:3857`) | CC BY 4.0 (neověřeno přímo) | ano, `*` (ověřeno) | ano (ověřeno) | cca 10 cm (vizuálně, z20; zdroj 7,5 cm v Aucklandu, neověřeno) | **ano, v praxi**: bez klíče z18 a z20 Auckland prošly, z21 a Wellington z20 vrátily 400 (ověřeno); standardní klíč zdarma, expiruje 90 dní (neověřeno) | **ano, po klíči** (Bára získá klíč) |
| LINZ Data Service WMS/WFS | CC BY 4.0 (neověřeno) | ano u 401 (ověřeno) | neověřeno | neověřeno | ano (401 bez klíče, ověřeno) | ne bez klíče; budovy a adresy jen s klíčem |
| WCC Roads MapServer: Kerb, Footpath (Wellington) | CC BY 3.0 NZ nebo 4.0 (konflikt, neověřeno) | ano, `streetspace.eu` (ověřeno) | ano, wkid 102100 (ověřeno) | obruby 0,2–0,3 m podle zdroje (ověřeno, z pole SOURCE) | ne | **ano** (obruby; chodník bez šíře) |
| CCC OpenData Road (StreetCentreLine, ParkingOnStreet…) | CC BY 4.0 (neověřeno) | ano, `streetspace.eu` (ověřeno) | ne, EPSG:2193 (ověřeno), `outSR=3857` | n/a (osy) | ne | částečně (osy, bez obrub) |
| CCC OpenData Cycle (Cycleway) | CC BY 4.0 (neověřeno) | ano (ověřeno, výpis služeb) | ne, 2193 (předpoklad) | n/a | ne | částečně (cyklostezky) |
| AT Footpath_Network (třetí strana, Auckland) | neověřeno | ano, `*` (ověřeno) | ne, 2193 | n/a | ne | **ne**: vlastník neověřen, 0 záznamů v CBD |
| Photon (komoot) | ODbL (OSM) | ano, `*` (ověřeno) | ano (ověřeno) | n/a | ne | **ano** (adresy) |
| Normy NZTA/AT (šířky) | veřejné dokumenty | – | – | – | – | **ano jako zdroj**, čísla neověřena |
| Wikimedia Commons (značky NZTA) | „copyrighted free use“ (neověřeno) | – | – | SVG | – | **ano s ověřením** |

## Doporučení

**Přidat teď: ne.** Ortofoto je technicky dostupné (CORS, 3857, bez vodoznaku, cca 10 cm), ale zdroj vyžaduje klíč LINZ, který musí založit Bára (nebo se zeptat `basemaps@linz.govt.nz` na vývojářský klíč bez expirace). Klíč by byl v kódu veřejný; podmínky LINZ to musí potvrdit, než se to nasadí. Bez klíče by se dlaždice nenačítaly ve všech městech. Povrchová data jsou jen ve Wellingtonu.

**Pořadí, až bude klíč:**
1. **Wellington**: nejlepší povrchová data (obruby a chodníky v EPSG:3857 s CORS, bez klíče). Ortofoto z LINZ (klíč).
2. **Christchurch**: ulice a cyklostezky (ne obruby). Ortofoto z LINZ (klíč), CC BY 4.0.
3. **Auckland**: nejostřejší snímky (7,5 cm, zdroj Auckland Council), ale bez povrchových dat. Profil jen z OSM a ortofota (menší hodnota).

**Co musí Bára udělat (sama, ne agent):**
- Založit nebo získat standardní klíč LINZ Basemaps (zdarma, z menu na basemaps.linz.govt.nz), nebo požádat o vývojářský klíč (`basemaps@linz.govt.nz`). Klíč nevkládat do repozitáře; na web by se musel dostat z proměnné repozitáře (jako `DK_TOKEN`), což je veřejné v prohlížeči. Rozhodnutí, zda to LINZ podmínkami dovoluje.
- Přečíst Terms of Use LINZ Basemaps a licenci Wellington (CC BY 3.0 NZ vs 4.0, neověřeno).
- Rozhodnout, zda pro NZ použít AT/NZTA normy (které se liší).

**Co zkontrolovat dřív než kódovat:** stáhnout NZTA TCD Manual Part 5 a AT Code of Practice (čísla šířek), ověřit licenci značek ve Wikimedia Commons, zjistit, jestli WCC má vrstvu vozovky (polygon) a šířku chodníku.

**Dál neřešit:** Overpass a Nominatim se nepoužívají. Auckland nemá povrchová data a Christchurch obruby nemá.

Poznámka k pravidlům projektu: NZ by byl nový stát (`countries/NZ.js`, skill `add-state`, měření `measure-accuracy`). Zdroj mapy povrchů (`ortho-osm.js`) by se musel regresovat proti MTVU Prahy a Brna (`evaluation/ortho-osm/regression.mjs`) u každé změny odhadu z ortofota, pokud by se měnil sdílený kód.

## Klíč LINZ Basemaps (1. 12. 2026, z dokumentace LINZ, neověřeno požadavkem)

- Standardní klíč z basemaps.linz.govt.nz platí 90 dní (limit 1 000 dlaždic za minutu, 1 000 000 za měsíc).
- **Vývojářský klíč nevyprší** a je bez limitu, určený „pro veřejné webové a mobilní aplikace s velkým provozem“;
  žádá se e-mailem na basemaps@linz.govt.nz, zdarma. Klíče LDS (LINZ Data Service) a Basemaps jsou oddělené.
