# F. Jižní Amerika: mapy povrchů ulic (průzkum 17. 12. 2026)

Hledání otevřených dat pro příčné profily ulic v jihoamerických městech. Jen čtení, bez registrace, bez Overpassu, bez osobních údajů v dotazech. Dotazy byly malé (HEAD, rozsah prvních bajtů, `resultRecordCount=1`), mezi požadavky na stejný server aspoň 1 s. Odpověď "nedostupné" znamená „nedostupné z této sítě“, ne že služba neexistuje.

Legenda: **ano** = ověřeno přímým dotazem, **katalog** = služba nebo soubor je v katalogu, ale geometrie nebo dostupnost z prohlížeče nebyla ověřena, **ne** = nenalezeno nebo nedostupné.

| Město / zdroj | Vozovka (calzada) | Chodník (vereda, acera, andén) | Obrubník, separátor, blok | Jiné | Ověřeno | Verdikt |
|---|---|---|---|---|---|---|
| Buenos Aires (CABA) | ne (nenalezeno v katalogu) | **ano**: Veredas 2019, MultiPolygon | Manzanas catastrales: Polygon, ano | Tejido urbano: MultiPolygon s výškou (data do 2021), ano | ano (geometrie), CORS ne (CDN) | **jen částečně**: chodníky a bloky, vozovka chybí |
| Bogotá (IDU, IDECA) | **katalog**: Calzada (GeoJSON, 25 MB, 7z) | **katalog**: Andén (GeoJSON, 62 MB, 7z) | **katalog**: Separador, Manzana; Ciclorruta | Malla vial: Polyline ano (CORS *) | geometrie polygonů ne (služba nedostupná), soubory HEAD ano, CORS ne | **nejslibnější**, ale jen přes stažení při nasazení a ověření geometrie |
| Medellín (Visor Movilidad Activa, Laureles) | ne | ne | ne | Lotes, Construcciones: Polygon, ano (vzorek Laureles) | ano | **jen budovy** v jedné čtvrti |
| Cali (Metrocali, Cicloruta en andén) | ne | ne | Cicloruta en andén: Polygon, ano (2020) | ne | typ ano, vzorek v centru nenalezen | **jen cyklopruhy**, zastaralé |
| Rio de Janeiro (PCRJ/IPP, pgeo3) | ne | ne | ne (Quadras 2013 v katalogu, neověřeno) | Edificacoes_2019: Polygon, ano (vzorek Centro); Mosaico Ortofotos 2024 (raster) | ano | **jen budovy a ortofoto** |
| Curitiba (IPPUC) | ne | ne | Arruamento/Quadras: shapefile ZIP 3,9 MB (bloky, typ neověřen) | Calçadão (pěší zóna) | HEAD ano, CORS ne | **jen bloky**, částečně |
| Belo Horizonte (PBH) | ne (nenalezeno) | ne (nenalezeno) | **katalog**: Meio Fio Quadra (obrubník, měsíční CSV od 2022), Quadra Viária (blok a calçada) | Logradouro (osy) | katalog ano (CKAN CORS *), soubory ne (403, nedostupné) | **katalog**, geometrie neověřena |
| São Paulo (GeoSampa, dados.prefeitura) | ne | ne | ne (meio-fio nenalezeno) | Ciclovias (tabulky) | GeoSampa WFS vrací HTML, ne služba | **nic** |
| Montevideo (IM, SIT) | ne | ne (veredas jen jako CSV přístupnosti) | ne | Bicicircuitos (SHP, linie) | sig.montevideo ArcGIS/WFS 404 | **nic** |
| Porto Alegre | ne | ne | ne | Eixos de Logradouros (ZIP, osy) | katalog | **nic** |
| Santiago de Chile (IDE, OCUC) | ne | ne | ne | Clasificación Red Vial RM (ArcGIS, osy) | ide.cl 301, IDE služby nedostupné | **nic** |
| Lima, Quito, Cuenca, Recife, Brasília, Rosario, Córdoba (AR), Mendoza | ne | ne | ne | Veredas Córdoba (Kolumbie, venkovské vereje) | 000 nebo bez výsledku | **nic** (nedostupné nebo nenalezeno) |

Pozn. k tabulce: „ne“ u vozovky a chodníku znamená, že v katalogu nebo na ArcGIS nebylo nic nalezeno, ne že vrstva neexistuje.

## Poznámky a přesné URL

### Bogotá (nejslibnější, neúplně ověřeno)
- Katalog: https://datosabiertos.bogota.gov.co/dataset/calzada-bogota-d-c (IDU, „Calzada. Bogotá D.C“, licence „Creative Commons Attribution 4.0“, https://creativecommons.org/licenses/by/4.0/, aktualizace 25. 11. 2026). Dále `anden-bogota-d-c`, `cicloruta-bogota-d-c`, `red-biciusuarios-bogota-d-c`, `estado-superficial-bogota-d-c`. Podobné vrstvy na https://www.datos.gov.co (Separador `ywaa-nwx2`, Manzana `4g58-ffmm`): jsou to federované odkazy, SODA API vrací 403.
- Soubory: https://datosabiertos.bogota.gov.co/dataset/4e210599-532d-4282-a53e-b8137a311b45/resource/66da5c5b-80a1-4197-ba0c-cfaa6f423200/download/calzada.7z (GeoJSON v 7z, HEAD 200, 25 084 295 B, `application/octet-stream`, bez `Access-Control-Allow-Origin`). Andén: `.../resource/15e5cc5b-a767-407b-b26d-c9746c7d8962/download/anden.7z` (61 906 160 B, stejný způsob). Ciklorruta: `.../fe3b2925-3e76-4928-9a01-91cbd2e02f3b/resource/9b8ddc28-.../download/ciclorruta.7z` (2 MB).
- Služba `https://serviciosgis.catastrobogota.gov.co/arcgis/rest/services/Mapa_Referencia/Mapa_Referencia/MapServer/15` (Calzada), `/16` (Andén), `/18` (Ciclorruta): **nedostupná z této sítě** (TCP timeout na 13.92.62.227). Typ geometrie ani vzorek proto ověřen nebyl.
- Malla Vial Integral (SDM): `https://services2.arcgis.com/NEwhEo9GGSHXcRXV/arcgis/rest/services/Malla_Vial_Integral_Bogota_D_C/FeatureServer/0`, **ano**: esriGeometryPolyline, CORS `*`, vzorek v centru (-74,0755; 4,5959) vrátil LineString s atributy MVIACAL, MVIBICI, MVIRCAR. Je to osová síť, sama o sobě nestačí.
- Carril Preferencial SITP: `.../services2.arcgis.com/NEwhEo9GGSHXcRXV/.../Carril_Preferencial_SITP_Bogota_D_C/FeatureServer/0`, **ano**: Polyline, CORS `*`.
- Závěr: pro Bogotu je to nejsilnější kandidát (vozovka, chodník, separátor, všechno v katalogu IDU s CC BY 4.0). Před použitím je potřeba jednorázově stáhnout (při nasazení) a ověřit geometrii z 7z.

### Buenos Aires
- Veredas (chodníky, polygony): https://data.buenosaires.gob.ar/dataset/veredas (Ministerio de Espacio Público e Higiene Urbana, licence `CC-BY-2.5-AR`, metadata 9. 12. 2026). GeoJSON 2019: https://cdn.buenosaires.gob.ar/datosabiertos/datasets/ministerio-de-espacio-publico-e-higiene-urbana/veredas/veredas-2019.geojson. **Ověřeno**: `MultiPolygon`, atributy `AREA`, `ANCHOEQUIV`, `ESQUINA`, `COMUNA`; velikost 224 556 215 B; HTTP 200, `Content-Type: text/plain`, v odpovědi chybí `Access-Control-Allow-Origin`. Vzorek jsou první prvky souboru (komuna 4), ne centrum. Verze 1997 je ve stejném datasetu (SHP, GeoJSON není).
- Manzanas catastrales: https://data.buenosaires.gob.ar/dataset/manzanas, GeoJSON https://cdn.buenosaires.gob.ar/datosabiertos/datasets/secretaria-de-desarrollo-urbano/manzanas/manzanas_catastrales.geojson. **Ověřeno**: `Polygon`, 7 678 215 B, metadata 17. 12. 2026. CORS u CDN nebyl v hlavičce vidět.
- Tejido urbano (budovy s výškou, `altura`, `tipo`, `origen`): https://data.buenosaires.gob.ar/dataset/tejido-urbano, GeoJSON https://cdn.buenosaires.gob.ar/datosabiertos/datasets/secretaria-de-desarrollo-urbano/tejido-urbano/tejido.geojson. **Ověřeno**: `MultiPolygon`, 1 087 959 837 B (1 GB), data do roku 2021, `fuente: Sec Planeamiento`.
- Ulice (osy): https://data.buenosaires.gob.ar/dataset/calles, nevyhovuje samostatně.
- USIG (`https://ws.usig.buenosaires.gob.ar/rest/...`): **ano**, CORS `*`, ale jde o geokodér (`normalizar_y_geocodificar`), ne o povrchy.
- Chybí: kalzada (vozovka) jako polygon. Vyhledání „calzada“ vrací jen vrstvy gastronomických zón.

### Rio de Janeiro
- ArcGIS server `https://pgeo3.rio.rj.gov.br/arcgis/rest/services?f=json`: **ano**, odpovídá s `Access-Control-Allow-Origin` (echo origin).
- Budovy: `https://pgeo3.rio.rj.gov.br/arcgis/rest/services/CadLog/Edificacoes_2019/FeatureServer/0`, **ano**: esriGeometryPolygon; vzorek v Centru (-43,1755; -22,9052) vrátil `Polygon`. Katalog: https://www.data.rio/datasets (Edificações 2013, Quadras 2013, Logradouros, licence `https://creativecommons.org/licenses/by/4.0`); Quadras 2013 a Lotes jsou v katalogu, geometrii jsem neověřil.
- Ortofoto (bonus): `https://pgeo3.rio.rj.gov.br/arcgis/rest/services/Basicos/Mapa_B%C3%A1sico_H%C3%ADbrido_2024/MapServer/25`, „Mosaico Ortofotos 2024“, Raster Layer, IPP, „trueortofotos“ (rok 2024). Vrstvy ulic v mapě jsou jen čáry (Logradouros, Ciclovias) a praças (polygon), bez meio-fio ani calçada.

### Medellín
- https://services7.arcgis.com/SttFSSHZYXsO8qIk/arcgis/rest/services/Visor_SIG_Movilidad_Activa_gdb/FeatureServer (uživatel cquintero553_UANGIS). **Ověřeno**: vrstvy 6 Lotes_Laureles a 7 Construcciones_Laureles jsou `esriGeometryPolygon`, CORS `*`, vzorek na Laureles vrátil `Polygon`. Chodníky ani vozovky tam nejsou. Licence v item metadatech prázdná.
- GeoMedellín hub https://geomedellin-medellin.hub.arcgis.com/ vrací 200, ale vrstvy jsem neprocházel (mimo rozsah).

### Cali
- https://services9.arcgis.com/8rJ42n9yWry0I4K4/arcgis/rest/services/Cicloruta_en_anden/FeatureServer/1 (Metrocali, „Cicloruta en andén“, 2020, `esriGeometryPolygon`, CORS `*`, pole `ANCHO`, `LONGITUD`, `RECORRIDO`). Dotaz na oblast centra (-76,56 až -76,50; 3,40 až 3,48) vrátil 0 prvků. Licence chybí.

### Curitiba
- https://www.ippuc.org.br/geodownloads/geo.htm: seznam „ARRUAMENTO/Quadras (fevereiro 2025)“. Soubor https://www.ippuc.org.br/geodownloads/SHAPES_SIRGAS/ARRUAMENTO_QUADRAS_SIRGAS.zip: HEAD 200, 3 946 536 B, `Last-Modified` 27. 3. 2025, bez CORS. Geometrie uvnitř zipu neověřena. Pozn.: v pořadí je i CALCADAO (pěší zóna, 6 KB), žádný meio-fio ani calçada.
- Licence na stránce nenalezena.
- geocuritiba.ippuc.org.br vrací 200 jako HTML, žádná REST služba nenalezena (`/arcgis/rest/services` 404).

### Belo Horizonte
- Katalog https://dados.pbh.gov.br (CKAN API, CORS `*`, 200): **katalog**. Meio Fio Quadra (https://dados.pbh.gov.br/dataset/meio-fio-quadra): „Localização da guia de concreto … limitando a sarjeta longitudinalmente“, licence „Creative Commons Attribution“, měsíční CSV od ledna 2022, poslední `20260401_meio_fio_quadra.csv` (metadata 15. 12. 2026). Quadra Viária (https://dados.pbh.gov.br/dataset/quadra-viaria): „quarteirão, à calçada, bem como praça, canteiro…“, metadata 10. 6. 2026, CSV od 2023.
- Soubory jsou na `https://ckan.pbh.gov.br/…/download/*.csv`: **nedostupné z této sítě** (HTTP 403 na kořeni, 000 na souborech). Formát geometrie (WKT?) neověřen.
- `geoservicos.pbh.gov.br` (ArcGIS REST) vrací 403.

### São Paulo
- GeoSampa (`geosampa.prefeitura.sp.gov.br`, `/geoserver/wfs`, `/ows`): 200, ale vrací HTML, ne WFS (stejné jako ve starém průzkumu).
- https://dados.prefeitura.sp.gov.br (CKAN, CORS `*`): „calcada“ 6 výsledků, žádná vrstva chodníků ani meio-fio. Ciclovias je XLSX.

### Montevideo
- https://catalogodatos.gub.uy (CKAN, 200): „Datos de Accesibilidad de veredas“ (Licencia de DAG de Uruguay, CSV `accesible.csv` na https://ckan-data.montevideo.gub.uy). Hlavička CSV: `MUNICIPIO, ID_VEREDA, EXIST_VER, MAT_*, ITIN_ANCHO, RAMPAS, …`, bez geometrie. Není to povrch ulice.
- „Bicicircuitos, bicicletarios“: SHP přes `intgis.montevideo.gub.uy/…/generar_zip2.php` (linie).
- `sig.montevideo.gub.uy`: kořen 200, `/arcgis/rest/services` a WFS 404.

### Santiago, Lima, Quito, Cuenca, další
- ide.cl: 301 (kořen), IDE WMS nedostupná (jako ve starém průzkumu). datos.gob.cl: „veredas“ 2 nerelevantní, „calzada“ 0.
- ArcGIS Online (https://www.arcgis.com/sharing/rest/search?q=…): „Clasificación Red Vial RM“ (OCUC, Santiago) jsou osy; „santiago calzadas“ bez povrchů; Lima, Recife, Brasília, Porto Alegre, Mendoza, Rosario a Córdoba bez relevantních výsledků.
- datos.quito.gob.ec, datos.cuenca.gob.ec, datosabiertos.gob.pe, munlima.gob.pe, dados.recife.pe.gov.br, dadosabertos.df.gov.br, geoportal.df.gov.br, datos.rosario.gob.ar, datosabiertos.cordoba.gob.ar, datos.mendoza.gov.ar: **nedostupné z této sítě** (000).
- Porto Alegre (https://dadosabertos.poa.br, CKAN, CORS `*`): „Eixos de Logradouros“ (ZIP, osy); „meio-fio“, „calçada“ bez vrstev povrchů.

### Ortofoto (jen pro úplnost, nehledal jsem)
- Rio: Mosaico Ortofotos 2024 (viz výše, CORS echo ověřen).

## Shrnutí

- Vozovka i chodník jako polygony zároveň: nic ověřeného. Nejblíž je Bogotá (katalog IDU, CC BY 4.0, Calzada a Andén, geometrie a dostupnost z prohlížeče neověřeny), dále Buenos Aires (chodníky ano, vozovka ne).
- Jen částečně: Buenos Aires (chodníky, bloky, výšky), Belo Horizonte (obrubník a bloky, katalog, soubory nedostupné), Curitiba (bloky), Rio (budovy, ortofoto), Medellín (budovy na Laureles), Cali (cyklopruhy 2020).
- Nic: São Paulo, Montevideo, Porto Alegre, Santiago, Lima, Quito, Cuenca, Recife, Brasília, Rosario, Córdoba, Mendoza (nedostupné nebo bez vrstev povrchů).
- Doporučený další krok: z jiné sítě ověřit `serviciosgis.catastrobogota.gov.co` (Bogotá) a `ckan.pbh.gov.br` (BH); pak jednorázově stáhnout data při nasazení (datosabiertos 7z a Veredas BA), ne dotazovat živě.
