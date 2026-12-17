# Průzkum D: ortofota ze seznamu mapařů OSM (17. 12. 2026)

Zdroj: katalog JOSM `https://josm.openstreetmap.de/maps` (kategorie `photo`), jen státy, které nemáme. Zkoušeno jedním až čtyřmi
dotazy na službu s `Origin: https://streetspace.eu`, EPSG:3857; ostrost okem na jednom místě města. Svolení v katalogu platí
**pro mapování OSM**, ne automaticky pro nás: licenci ověřit u každého před použitím.

| Stát | Zdroj | Z prohlížeče (CORS, https) | Kvalita a stáří | Co chybí |
|---|---|---|---|---|
| **Moldavsko** | `geodata.gov.md/geoserver/ows` (WMS; střed 2020, jih 2021, celek 2016) | ano, bez klíče | ostré (Kišiněv, Cahul) | Fees a AccessConstraints NONE, „no limitations to public access“; potvrdit licenci |
| **Bulharsko** | viz README | ano | 25 cm | svolení mapařů |
| **Albánie** | viz README | ano (EPSG:4326) | 2015, 2018 | licence |
| **Švédsko** | Göteborg `opengeodata.goteborg.se` (CC0, 2025) | ano | výborné | jen město |
| | Stockholm `openmap.stockholm.se/…/WMS_STHLM_ORTOFOTO_2022` (2023 odpovídá taky) | ano | výborné | capabilities: bez svolení města nesmí; `geodataservice@stockholm.se` |
| | Lidingö 2019 | CORS ano | neověřeno | nemá EPSG:3857 (3011, 4326) |
| | Linköping, Kalmar, Sollentuna | ne (404, neodpovídá) | – | – |
| **Maďarsko** | `orto1.tile.openstreetmap.hu/fomi_2015/{z}/{x}/{y}.webp` (z18) | ano | 40 cm, 2015, hrubé; Segedín i 20 cm bez listí (`fomi_2016_lombtalan_20cm`) | letecké snímky starší 10 let jsou podle zákona zdarma (wiki OSM); svolení mapařů k serveru |
| | Budapešť XI. obvod 2025 | bez CORS | výborné | – |
| **Ukrajina** | jednotlivá města (Kyjev 2019, Dnipro 2019, Luck 2015…) | zčásti | různé | jen města; Vinnycja bez CORS |
| **Austrálie** | Nový Jižní Wales (SIX), Queensland, Canberra (ACT, 2026), Melbourne 2020 | ano | výborné (Sydney, Canberra) | licence pro nás; jen tyto státy a města |
| **Jihoafrická republika** | Kapské Město 2025; celý stát NGI | ano | Kapské Město výborné, NGI slabší | licence |
| **Uruguay** | IDE.uy 2019 (celý stát) | ano | ostré | otevřená licence dat státu (ověřit znění) |
| **Argentina** | Buenos Aires 2021 | ano | dobré, ale ve snímku jsou vypálené popisky | – |
| **Brazílie** | Curitiba 2019 | ano | neprohlédnuto | Rio chyba služby, ostatní ne |
| **Japonsko** | GSI `seamlessphoto` (z18) | ano | hrubší, asi 50 cm na pixel | podmínky GSI |
| **Faerské ostrovy** | `gis.us.fo` (WMTS) | služba odpovídá s CORS | neprohlédnuto | souřadnice dlaždic |
| Lotyšsko (LVM GEO 2022–24), Bogota | neodpověděly | – | – | zkusit znovu |
| Chorvatsko | DGU a Záhřeb 2018 | bez CORS | – | viz README |
| Rumunsko, Srbsko, Řecko, Bosna, Černá Hora, S. Makedonie, Kosovo, Turecko, Norsko, Island, Irsko, Británie | v katalogu nic použitelného | – | – | – |

## Licence (ověřeno 17. 12. 2026 u zdrojů)

| Zdroj | Co je napsáno | Závěr |
|---|---|---|
| **Moldavsko** | metadata všech tří vrstev (geoportalinds.gov.md): „no limitations to public access“, „no conditions to access and use“; capabilities Fees i AccessConstraints NONE; rozlišení 0,20 m; 2016 celé území bez Podněstří | **smíme**, uvést INGEOCAD / AGCC; pojmenovaná licence není, připravuje se novela |
| **Uruguay** | Licencia de Datos Abiertos 0.1: i komerční užití, úpravy a šíření; uvést poskytovatele, licenci a datovou sadu | **smíme** (licence podle katalogu mapařů; služba sama má Fees NONE) |
| **Göteborg** | CC0 v capabilities | **smíme** |
| **Japonsko (GSI)** | dlaždice načítané živě v aplikaci smíme bez žádosti, jen s uvedením zdroje a odkazem na seznam dlaždic | **smíme**, ale hrubé; u částí od jiných autorů platí jejich podmínky |
| **Melbourne** | letecké snímky města CC BY 4.0 (data.melbourne.vic.gov.au; záznamy z r. 2019, pro 2020 neověřeno zvlášť) | nejspíš ano; dlaždice jsou na serveru mapařů |
| **Canberra (ACT)** | ACTmapi obecně CC BY 4.0, městské snímky od 2/2019 CC BY; data.gov.au u nových snímků „Not Specified“ | nejspíš ano, potvrdit (spatialdata@act.gov.au); dlaždice jsou na serveru mapařů |
| **Nový Jižní Wales** | webové služby obecně CC BY, informační list snímků CC BY-ND 4.0, katalog „License Not Specified“, zčásti cizí snímky | **nejasné**, zeptat se |
| **Queensland** | copyrightText služby: © State of Queensland a © Planet Labs, „all rights reserved“ | **ne bez svolení** |
| **Kapské Město** | licence snímků nenalezena; snímky 2015 dalo město mapařům jen pro OSM | **nejasné**, zeptat se |
| **Albánie** | WMS 2015 má Fees i AccessConstraints NONE, licenční text nenalezen | **nejasné**, zeptat se ASIG |
| **Bulharsko** | INSPIRE záznam: „No conditions apply to use“, ale přístup omezen čl. 13 odst. 1 písm. d); ministerstvo snímky **prodává** (pravidla z 10. 9. 2025) a kupující podepisuje prohlášení o nešíření | **ne bez svolení ministerstva**; svolení mapařů nestačí |
| **Stockholm** | capabilities: nesmí se užívat ani kopírovat „utan särskilt medgivande“ | **ne bez svolení města**; Bára požádala 17. 12. 2026 (geodataservice@stockholm.se), čeká se na odpověď |
| **Maďarsko** | snímky starší 10 let jsou podle zákona (Fttv 2012/XLVI) zdarma, podle wiki OSM; zákon sám nepřečten | nejspíš ano, server je mapařů |
