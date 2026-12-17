# E: Austrálie, otevřené povrchy ulic (průzkum 17. 12. 2026)

Cíl: najít vektorová data, ze kterých jde přečíst řez ulicí (vozovka, chodník, obruba, cyklopruh, stání, střed). Jen čtení, žádný účet, žádný Overpass. Každý zdroj níže byl ověřen dotazem na službu (typ geometrie, vzorek v centru, CORS `Access-Control-Allow-Origin: *`, počty), licence je citovaná ze zdroje nebo „nenalezena“. Ověřeno = dotazem potvrzeno, neověřeno = nezjištěno.

Hlavní zjištění: **Melbourne** má jednu vrstvu s povrchy celého města (vozovka, chodník, obruba, střední pás, tramvaj, zeleň), pod CC BY a bez klíče. **Hobart** má chodník, vozovku a obrubu z jednoho zdroje. Ostatní města mají jen chodníky, jen obrubu, nebo nic.

| Město / zdroj | Vrstva a geometrie | Vozovka | Chodník | Obruba | Licence (zdroj) | Aktualizace | Pokrytí | CORS / klíč | Stav |
|---|---|---|---|---|---|---|---|---|---|
| **City of Melbourne** | `road-segments-with-surface-type`: Polygon / MultiPolygon, 61 424 prvků (Road Carriageway 7 534, Road Footway 13 438, Road Kerb 20 477, Road Median 3 636, Road Nature Strip 1 742, Road Tram Formation 663) | ano | ano | ano (polygon obruby) | CC BY (metadata ODS, licence URL níže) | 2026-09-10 | celé město | `*`, bez klíče | **ověřeno** |
| City of Melbourne | `footpaths`: Polygon / MultiPolygon, 12 222 prvků | ne | ano | ne | CC BY | 2023-02-26 (data 2022-12-14) | celé město | `*`, bez klíče | **ověřeno** |
| City of Melbourne | `road-corridors`: Polygon, 4 177 prvků (segmenty veřejné komunikace a uličky) | částečně (koridor) | ne | ne | CC BY | 2021-09-30 | celé město | `*`, bez klíče | **ověřeno** |
| City of Melbourne | `2023-building-footprints`: Polygon / MultiPolygon, 41 701 prvků | – | – | – | CC BY | 2024-04-10 | celé město | `*`, bez klíče | **ověřeno** (bonus) |
| City of Melbourne | `on-street-parking-bays`: Point, 29 053 prvků | stání jen jako bod | – | – | CC BY | 2022-03-01 (ODS upozorňuje na možné přerušení) | celé město | `*`, bez klíče | **ověřeno**, bod ne polygon |
| **City of Hobart** | ArcGIS `Base_Road_Assets`, vrstva 3 „Footpath Surface“: Polygon, 4 122 prvků (např. „Concrete Footpath“) | ne | ano | ne | item bez licence, nenalezena | editace 2026-12-17 | extent Hobartu | `*`, bez klíče | **ověřeno** (licence ne) |
| City of Hobart | vrstva 4 „Road Surface“: Polygon, 1 955 prvků | ano | ne | ne | totéž | totéž | totéž | `*` | **ověřeno** |
| City of Hobart | vrstva 0 „Kerb and Channel“: Polyline, 3 782 prvků | ne | ne | ano (čára) | totéž | totéž | totéž | `*` | **ověřeno** |
| City of Hobart | `Road_Kerb_Use` (jiný item, stejný účet HCCGISEB): Polyline | ne | ne | ne (použití obruby) | item uvádí CC BY 4.0 („This work is licensed under … Creative Commons Attribution 4.0 International“) | 2026-12-17 | Hobart | `*` | **ověřeno** (licence ano jen u tohoto itemu) |
| **ACT (Canberra, ACTmapi)** | `ACTGOV_ROAD_EDGES`: Polyline, 41 903 prvků (okraje silnic) | ano (hrana vozovky, čára) | ne | částečně (hrana) | item: „Creative Commons By Attribution 4.0 (Australian Capital Territory)“ | 2026-02 (poslední editace 1771890816000 ms) | celé ACT | `*`, bez klíče | **ověřeno** (hrany) |
| ACT | `ACTGOV_ROAD_RESERVES`: Polygon, 47 277 prvků (rezervy silnic) | obsahuje | obsahuje | ne | licence jen u itemu ROAD_EDGES | 2026-12 | celé ACT | `*` | **ověřeno**, nerozlišené |
| **Adelaide (Adelaide_Council_Footpaths)** | Polygon, 2 957 prvků, pole Surface_Ar, Material, Utilisatio | ne | ano | ne | item bez licence | 2023-10-24 | centrum Adelaide (extent 138,6 °E, −34,92 °) | `*`, bez klíče | **ověřeno** geometrie; vlastník **neověřen** (item od `ennovativeArcGis`, ne město) |
| **Port Adelaide Enfield** (`Footpaths`, PAEPublisher1) | Polygon, 12 017 prvků, SurfaceTypeDesc (např. COMPOSITE, CONCRETE REINFORCED) | ne | ano | ne | item bez licence | 2026-06 (edit 1782440299000 ms, datum přibližné) | severní Adelaide (138,48–138,67 °E, −34,89 až −34,77 °) | `*`, bez klíče | **ověřeno** geometrie; licence **nenalezena** |
| **Perth area** (`INF_PTH_FOOTPATHS_PV`, služba bez popisu) | Polygon, 6 297 prvků, ASSET_OWNER, MATERIAL | ne | ano | ne | nenalezena | 2026-12 | oblast Perthu (≈115,8 °E, −31,8 °) | `*`, bez klíče | **ověřeno** geometrie; vlastník a licence **neověřeny** |
| Moorabool Shire (VIC) | `KerbChannel`: Polyline, 3 073 prvků (obruba, kanál) | ne | ne | ano (čára) | item bez licence | 2026-03 | venkovský okres (143,9–144,5 °E, −37,8 až −37,5 °) | `*`, bez klíče | **ověřeno**, jen čáry, mimo město |
| Brisbane | `Brisbane_Accessible_Footpaths_Map`: body + „Surface type“ jako Polyline | ne | jen čára povrchu | ne | nenalezena | nezjištěno | Brisbane | `*` | **neužitelné** (body a čáry, ne polygon chodníku) |
| Brisbane | `BCC_SDRN_roads` „SDRN road network“: Polyline | ne | ne | ne | nenalezena | nezjištěno | Brisbane | `*` | **neužitelné** (osy) |
| City of Sydney / NSW | `Street_Codes` Polyline; katastr bez obrub (viz C-kanada-oceanie.md §4) | ne | ne | ne | – | – | – | – | **nenalezeno** |
| Gold Coast | `Pathway` (ArcGIS, AppSupport) | ne | ne | ne | nenalezena | nezjištěno | Gold Coast | `*` | **neužitelné** (cyklotrasy, čáry) |
| Geelong, Ballarat, Port Phillip, Yarra, Darwin, Newcastle, Parramatta, Wollongong, Hobart mimo City of Hobart, Queensland a WA state | žádný povrch nalezen ve vyhledávání ArcGIS | – | – | – | – | – | – | – | **nenalezeno**; jednotlivé portály neprověřeny přímo |

Pozn.: Melbourne `footpaths` a `road-segments-with-surface-type` se navzájem nevylučují. Pro řez stačí druhá vrstva. Licenci `footpaths` v `A-pruzkum.md` §2.7 jsem tím vyřešil: CC BY 4.0.

## Poznámky a URL

**Melbourne (ověřeno)**
- Katalog: https://data.melbourne.vic.gov.au/explore/dataset/road-segments-with-surface-type/ , API: https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/road-segments-with-surface-type
- Metadata ODS: `license: CC BY`, `license_url: https://creativecommons.org/licenses/by/4.0/legalcode`, `modified: 2026-09-10`, `geometry_types: [MultiPolygon, Polygon]`. Popis zdroje: „Polygons representing different types of surface information, i.e. - Carriageway, footpath, kerb, channel, median, nature strip and tramway.“
- Facety (počty): `type` = Road Kerb 20 477, Road Footway 13 438, Road Channel 12 504, Road Carriageway 7 534, Road Median 3 636, Road Nature Strip 1 742, Road Arterial 1 424, Road Tram Formation 663. Pole `type` nemá hodnotu „Footpath“, ale „Road Footway“.
- Vzorek: `where=type='Footpath'` vrací 0; správná hodnota je `Road Footway`.
- `footpaths`: https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/footpaths (CC BY, Polygon, 12 222 prvků). Vzorek v okolí 300 m od centra: 210 prvků.
- `road-corridors`: https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/road-corridors (CC BY, Polygon, 4 177).
- CORS ověřeno hlavičkou `Access-Control-Allow-Origin: *` na `/records` u všech tří vrstev. Bez klíče.

**Hobart (ověřeno geometrie, licence nenalezena)**
- Služba: https://services1.arcgis.com/NHqdsnvwfSTg42I8/arcgis/rest/services/Base_Road_Assets/FeatureServer (vrstvy 0, 3, 4). Vzorek: „Concrete Footpath“ u 147,338 °E, −42,912 °N. Copyright služby: „City of Hobart“.
- Souřadnicový systém: EPSG:28355 (GDA94 / MGA55), čtení přes `outSR=4326`.
- Licence: item `Base_Road_Assets` nemá vyplněnou licenci. Sourozenecký item `Road_Kerb_Use` (https://services1.arcgis.com/NHqdsnvwfSTg42I8/arcgis/rest/services/Road_Kerb_Use/FeatureServer) uvádí CC BY 4.0. Bez potvrzení u `Base_Road_Assets` je licence neověřená.

**ACT (ověřeno, částečně)**
- Služba: https://services1.arcgis.com/E5n4f1VY84i0xSjy/arcgis/rest/services/ACTGOV_ROAD_EDGES/FeatureServer (EPSG:7855). Licence item: „Creative Commons By Attribution 4.0 (Australian Capital Territory)“, odkaz na https://creativecommons.org/licenses/by/4.0/ . Podmínky portálu: https://www.actmapi.act.gov.au/terms- (neotevřeno celé).
- Okraje silnic jsou čáry, ne chodníky. Chodníkový polygon v ACT nebyl nalezen.
- `ACTGOV_ROAD_RESERVES` (Polygon, 47 277): https://services1.arcgis.com/E5n4f1VY84i0xSjy/arcgis/rest/services/ACTGOV_ROAD_RESERVES/FeatureServer . Obsahuje celou rezervu, ne rozdělení povrchů.

**Adelaide, Port Adelaide Enfield, Perth, Moorabool (částečně, jen chodníky nebo obruby)**
- Adelaide: https://services-ap1.arcgis.com/cmnuxM68Lj3cF6UZ/arcgis/rest/services/Adelaide_Council_Footpaths/FeatureServer . Item od `ennovativeArcGis`, není prokázáno, že jde o město Adelaide. Licence prázdná.
- Port Adelaide Enfield: https://services1.arcgis.com/o2uOINLfbzW2zEYE/arcgis/rest/services/Footpaths/FeatureServer . Snippet: „Footpath assets for the City of Port Adelaide Enfield with supporting attribute information from IPS.“ Licence prázdná.
- Perth: https://services7.arcgis.com/v8XBa2naYNQGOjlG/arcgis/rest/services/INF_PTH_FOOTPATHS_PV/FeatureServer . Služba nemá popis ani copyright, vlastník ASSET_OWNER neověřen.
- Moorabool: https://services8.arcgis.com/LhxDRRTcDHsigpYl/arcgis/rest/services/KerbChannel/FeatureServer . Snippet: „kerb channel assets within Moorabool Shire Council“. Licence prázdná.

**Nezdařilo se nebo nezjištěno**
- data.gov.au API (`package_search`): všech pět dotazů vypršelo (timeout 30 s), výsledky nejsou.
- data.vic.gov.au (CKAN): odpověď 301 na neznámou adresu, nesledováno.
- ArcGIS Online search: funguje (https://www.arcgis.com/sharing/rest/search). Pro Brisbane, Sydney, Gold Coast a ACT dal jen nepovrchové vrstvy.
- Brisbane, Sydney, Gold Coast: licence a datum neověřeny, protože žádná vrstva není použitelná.
- Perth a Adelaide: vlastník a licence neověřeny.
