# Velká Británie (GB) a Irsko (IE): ortofoto pro Profily ulic

Průzkum 1. 12. 2026. Cíl: najít ortofoto, které jde v statické aplikaci (GitHub Pages, bez proxy) použít přes WMS/WMTS/XYZ v EPSG:3857 nebo CRS:84, s CORS pro `https://streetspace.eu`, otevřenou licencí, rozlišením 25 cm nebo lepším, bez vodoznaku a z roku 2018 nebo novějším.

Označení: **ověřeno** = proběhl HTTP dotaz a výsledek byl vidět; **neověřeno** = z dokumentace nebo vyhledávání bez vlastního dotazu.

Pravidla průzkumu: User-Agent `profily-ulic`, pauza 1 s mezi dotazy, celkem 15 HTTP dotazů (včetně dvou neúspěšných a jednoho timeoutu). Overpass ani Nominatim se nepoužily. Žádný účet ani kontakt, žádné klíče.

## Výchozí stav (z dřívějších poznámek)

- Irsko: národní ortofoto Tailte Éireann je licencované (`docs/states-survey/a-sever-zapad.md`, řádek „Irsko“).
- Velká Británie: OS MasterMap Imagery je placené; OS Maps API vyžaduje klíč (401 bez klíče) (stejný soubor, řádek „Velká Británie“).

Tyto dva body potvrzuji jen z předchozích poznámek. Nová ověření níže.

## Výsledky podle zdrojů

### Wales (GB-WLS)

1. **DataMap Wales, APU Welsh Government Aerial Photography** (`datamap.gov.wales/maps/apu-welsh-government-aerial-photography/`)
   - Stránka je katalog (Central Register), ne snímky. **ověřeno** (stránka načtena, text popisuje registr letů).
   - WMS odkaz `datamap.gov.wales/capabilities/map/apu-welsh-government-aerial-photography/?ows_service=wms` vrací HTTP 200 s prázdným tělem (0 B). **ověřeno.** Služba tedy nevrací použitelné GetCapabilities.
   - Licence snímků: stránka uvádí „Please refer to the licence“ bez konkrétní licence. Vyhledávání naznačuje, že APGB vrstvy jsou pod APGB Public Sector End User Licence, ne pod OGL. **neověřeno.**
   - Geoserver `datamap.gov.wales/geoserver/ows` GetCapabilities neodpověděl do 30 s (timeout). **ověřeno.** Vrstvy typu `apgb_dates_flown_wales` jsou jen data o datech letů. **neověřeno** (dokumentace).
2. **NRW Air Photos (Geomatics)** (`metadata.naturalresources.wales/.../NRW_DS121942`)
   - Licence OGL s uvedením zdroje (CNC/NRW). **ověřeno** v metadatech.
   - Pokrytí: hlavně estuária kolem Walesu, jen občas vnitrozemí jižního Walesu. Služba WMS/WMTS v záznamu nenalezena. **ověřeno** (text záznamu), chybění služby **neověřeno** (nebyl prohledán celý záznam).

### Skotsko (GB-SCT)

3. **Scottish Government Orthoimagery View Service** (`maps.gov.scot/server/services/ScotGov/Orthoimagery/MapServer/WMSServer`)
   - GetCapabilities: HTTP 200, `Access-Control-Allow-Origin: https://streetspace.eu`. **ověřeno.**
   - Jediná vrstva je `ScottishRemoteSensingIndex`, což je index (obrysy datasetů), ne snímky. Popis to uvádí výslovně. **ověřeno.**
   - CRS: CRS:84, EPSG:4326, EPSG:27700, EPSG:4258. **EPSG:3857 chybí.** **ověřeno.**
   - GetMap v CRS:84 nad Edinburghem (512×512 PNG, 1,9 KB, téměř prázdný) potvrzuje, že vrstva nenese fotografie. **ověřeno.**
   - AccessConstraints „No limitations to public access“, Fees „None“. Licence v SRSI záznamu se u jednotlivých datasetů liší (OGL, NCGL, „other arrangement“). **ověřeno** (text capabilities), **neověřeno** (licence konkrétních snímků).
4. **Scottish Remote Sensing Index** (SRSI): je to katalog, licence se u položek liší. **neověřeno** (metadata, bez dotazu na snímky).
5. **APGB 12.5 cm / 25 cm (marine.gov.scot)** a **GetMapping WMS**: podle vyhledávání pod APGB PSEULA a licencí GetMapping. Nejsou otevřené. **neověřeno** (vyhledávání, bez vlastního dotazu).
6. Edinburgh, Glasgow: samostatná otevřená ortofota města nenalezena. **neověřeno** (jen vyhledávání, bez vlastního dotazu).

### Severní Irsko (GB-NIR)

7. **DAERA / Bluesky, 2021 NI 3D Coastal Survey, natural colour orthophotography** (OpenDataNI; ArcGIS MapServer `tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/Lot1_Ortho_NI/MapServer`)
   - Metadata služby: `spatialReference` wkid 102100 / latestWkid 3857. **ověřeno.**
   - Typ služby: `Map,TilesOnly,Tilemap`, formát PNG. **ověřeno.**
   - `Access-Control-Allow-Origin: https://streetspace.eu`. **ověřeno** (JSON i dlaždice).
   - Dlaždice `MapServer/tile/18/…` nad Belfast Lough (54,601 N; −5,916 E): HTTP 200, PNG 256×256, 27 KB, nevypadá jako prázdná dlaždice. **ověřeno.** Vizuálně jsem snímek neposuzoval, vodoznak nebyl hledán.
   - Rozlišení 10 cm (popis služby). **ověřeno** (popis v metadatech služby).
   - Datum 2021. **ověřeno** (název a popis).
   - Pokrytí: jen pobřeží Severního Irska, včetně intertidální zóny a zhruba 200 m do vnitrozemí od hranice přílivu. **ověřeno** (popis služby). Mimo pobřeží data nejsou.
   - Licence: OGL (UK Open Government Licence). **neověřeno** pro konkrétní položku, vyhledávání uvádí OGL u všech záznamů OpenDataNI.
   - Autor/copyright: DAERA, Bluesky. **ověřeno** (copyrightText).
8. **LPS / OSNI Orthophotography** (celé Severní Irsko, 10 cm od 2022, 16 cm 2012–2021): pod licencí LPS; Internet Usage Licence s minimálním poplatkem 85,20 GBP + DPH ročně. **neověřeno** (dokumentace z vyhledávání, OSNI produktové PDF). Pro veřejnou aplikaci nepoužitelné.

### Anglie (GB-ENG)

9. **Environment Agency / Defra Vertical Aerial Photography** (`ckan.publishing.service.gov.uk`, dataset `vertical-aerial-photography`)
   - CKAN `package_show`: `license_id` i `license_title` jsou `None` (bez licence). **ověřeno.**
   - Dostupné soubory: ECW/GDB/GeoJSON/GPKG/SHP indexy a sada ke stažení. Veřejná WMS/XYZ služba snímků **nenalezena**. Ověřeno je jen WMS indexových katalogů (`environment.data.gov.uk/spatialdata/survey-index-files/wms`), které neobsahují snímky. **ověřeno** (odkaz v CKAN), **neověřeno** (obsah služby).
   - Pokrytí není souvislé (projektově). **neověřeno** (vyhledávání).
10. **APGB / GetMapping / Digimap** (Ordnance Survey, Getmapping, Digimap): licencované (Digimap Aerial Licence 25 cm 2018 a 2021). **neověřeno** (vyhledávání, bez vlastního dotazu).
11. **Londýn (London Datastore)**: nenalezen žádný otevřený ortofoto dataset ani WMS pro 2018 nebo 2021. Výsledky vyhledávání patřily Londýnu v Ontariu nebo licencovaným produktům. **neověřeno** (vyhledávání; nebyl prohledán katalog datastore.london.gov.uk).
12. **Ostatní města (Bristol, Manchester, Leeds…)**: nebyla testována. **neověřeno** (nenalezeno ve vyhledávání; odloženo jako méně pravděpodobné).

### Irsko (IE)

13. **Tailte Éireann, High Resolution Ortho-Photography (INSPIRE, GeoHive)**: INSPIRE záznam uvádí „licensed basis“. Interní použití je povolené, externí zveřejnění (včetně webové aplikace) vyžaduje samostatnou licenci. **neověřeno** (INSPIRE záznam přes vyhledávání; přímo jsem nečetl).
    - Služba `inspireservices.geohive.ie/data/rest/services/INSPIRE/Orthos/MapServer/wmts?REQUEST=GetCapabilities` **nejde ověřit**: doménový název nerozlišuje (DNS). **ověřeno** (`host`: bez A záznamu, bez HTTP dotazu). Doménu `webservices.geohive.ie` a `maps.osi.ie` DNS také nezná. **ověřeno.**
    - Ortofoto 2016–2019 RGBN, 25 cm (INSPIRE popis). **neověřeno.**
14. **data.gov.ie (CKAN package_search, dotaz orthophoto/aerial/ortho/imagery)**: 1 výsledek, „Coastal Monitoring Project 2004–2006“, licence CC-BY-4.0, není ortofoto pro dnešní použití. **ověřeno.**
15. **Smart Dublin (data.smartdublin.ie, CKAN)**: 0 výsledků pro aerial, orthophoto, ortho, imagery. **ověřeno.**
16. **Dublin, 2018 letecké snímky (Bluesky Ireland, 12,5 cm, celá Greater Dublin)**: komerční, prodej licencí, ne otevřené. **neověřeno** (tiskové zprávy, bez dotazu na službu).
17. **Cork, Galway a další města**: nebyla testována (`maps.cork.ie` nemá DNS záznam, **ověřeno** `host`). **neověřeno.**

## Tabulka verdiktů

| zdroj | oblast | licence | CORS | 3857 | rozlišení | použitelné |
|---|---|---|---|---|---|---|
| DataMap Wales APU (WMS) | Wales | neověřeno (APGB PSEULA?) | neověřeno (prázdná odpověď, ACAO `*`) | neověřeno | neověřeno (APGB 12,5/25 cm) | ne |
| NRW Air Photos (Geomatics) | Wales, estuária | OGL (ověřeno v metadatech) | neověřeno | neověřeno | neověřeno | ne (bez WMS, pokrytí omezené) |
| Scottish Gov. Orthoimagery WMS | Skotsko | OGL/NCGL dle položky (neověřeno) | ano, streetspace.eu (ověřeno) | ne (chybí, jen CRS:84, 27700, 4326, 4258) | index, ne snímky | ne |
| APGB / GetMapping | Skotsko, Wales, Anglie | licence APGB/GetMapping | neověřeno | neověřeno | 12,5–25 cm | ne |
| DAERA / Bluesky NI coastal 2021 (MapServer tiles) | Severní Irsko, pobřeží ±200 m | OGL (neověřeno u položky) | ano, streetspace.eu (ověřeno) | ano (102100, ověřeno) | 10 cm (ověřeno v popisu) | částečně: jen pobřeží |
| LPS / OSNI Orthophotography | Severní Irsko, celé | licence LPS, Internet Usage Licence (neověřeno) | neověřeno | neověřeno | 10–16 cm | ne |
| EA Vertical Aerial Photography | Anglie, projektově | bez licence (ověřeno, CKAN license None) | neověřeno | neověřeno | neověřeno (ECW) | ne |
| OS / Digimap / GetMapping (Anglie) | Anglie | placené (neověřeno) | neověřeno | neověřeno | 25 cm | ne |
| London Datastore | Londýn | nenalezeno | – | – | – | ne |
| Tailte Éireann Ortho WMTS (GeoHive) | Irsko, celé | licensed basis, externí užití vyžaduje licenci (neověřeno) | nelze ověřit (DNS) | neověřeno | 25 cm RGBN (neověřeno) | ne |
| data.gov.ie (CKAN) | Irsko | CC-BY-4.0 (ověřeno, jen 2004–06 coastal) | – | – | – | ne |
| Smart Dublin (CKAN) | Dublin | – | – | – | – | ne (0 výsledků, ověřeno) |
| Bluesky Dublin 2018 | Dublin | komerční (neověřeno) | – | – | 12,5 cm (neověřeno) | ne |

## Doporučení

1. **Velká Británie jako celek: odložit.** Plošné ortofoto (OS, APGB, GetMapping, LPS, EA) je licencované nebo bez licence. Jediný otevřený a technicky vyhovující zdroj je DAERA pro severoirské pobřeží, a to jen pásmo kolem pobřeží, takže není použitelný pro obecné ulice.
2. **Severní Irsko: volitelně jako úzký pilot pro pobřežní města** (Belfast, Bangor, Portrush, Derry/Londonderry), pokud by Bára chtěla mít aspoň jeden region. Před použitím ověřit licenci konkrétní položky na OpenDataNI a vizuálně zkontrolovat vodoznak a kvalitu na několika ulicích. Nepokrývá vnitrozemí, takže to není plnohodnotný stát.
3. **Irsko: odložit.** Národní ortofoto je licencované a služba nejde z tohoto prostředí ověřit. Dublin nemá otevřený dataset.
4. **Celý stát (GB + IE): ne.** Stav odpovídá předchozímu hodnocení (licence je větší problém než technika). Další kroky jen po změně licence u Tailte Éireann nebo OS.

Otevřené zůstává: ověřit Walesský APGB (PSEULA) a skotskou licenci konkrétních snímků přímo na zdroji; zkontrolovat londýnský datastore a 2–3 anglické kraje s OGL WMS, pokud by se Bára chtěla k Anglii vracet.
