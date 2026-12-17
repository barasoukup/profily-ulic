# Které další státy (průzkum 22. 11. 2026)

Bára 22. 11. 2026: státy bez otevřeného ortofota odložit (Maďarsko). Rychlé ověření zbylých evropských států (agenti,
1–6 dotazů na stát, Origin streetspace.eu): národní ortofoto v EPSG:3857, CORS, klíč, licence; mapa povrchů hlavního
města jen zběžně (většina „neověřeno“). Tabulky po skupinách v tomto adresáři; ortofota ze seznamu mapařů OSM (i mimo Evropu) `d-mapper-sources.md` (17. 12. 2026).

| Pořadí | Stát | Ortofoto | Mapa povrchů hlavního města | Doporučení |
|---|---|---|---|---|
| 1 | **Francie** | IGN Géoplateforme WMTS, CORS `*`, bez klíče (Licence Ouverte) | Paříž: Plan de voirie (vozovka, chodníky, ostrůvky) | **další na řadě** |
| 2 | **Španělsko** | IGN PNOA WMS, CORS `*`, bez klíče (CC BY 4.0) | Madrid nenalezeno | dobré |
| 3 | **Švédsko** | Lantmäteriet (ortofoto 0,5 m), odpověď s CORS | neověřeno | dobré, ověřit licenci a klíč |
| 4 | **Kypr** | DLS 2014, 10 cm, CORS, bez klíče | neověřeno | dobré (malý stát) |
| 5 | Finsko, Dánsko | otevřené, ale jen s bezplatným klíčem (klíč by byl v prohlížeči vidět) | Helsinky: registr veřejných ploch (vozovka, chodníky; CC BY 4.0) | jen s klíčem: rozhodne Bára |
| 6 | Itálie | národní ortofoto z roku 2008 přes http (na https stránce blokováno); regiony (Emilia-Romagna) nejisté | neověřeno | po regionech, později |
| 7 | Estonsko | jen v EPSG:3301 (potřebuje převod souřadnic v aplikaci) | neověřeno | nejisté |
| 8 | Slovinsko, Lotyšsko, Litva, Norsko, Island, Portugalsko | služby neodpověděly nebo jiný formát | neověřeno | zkusit znovu |
| — | Chorvatsko | ortofoto DGU s CORS jen s klíčem, který platí 72 h; dlouhodobý jen pro úřady (`evaluation/croatia/SOURCES.md`, Bára 1. 12. 2026) | — | odloženo |
| — | Malta | bez CORS / bez EPSG:3857 (jen přes proxy) | — | odložit |
| — | Spojené království, Irsko | ortofoto celostátně i regionálně licencované; otevřené jen pobřeží Severního Irska (DAERA 2021, OGL, CORS, 10 cm); `evaluation/uk-ireland/SOURCES.md`, 1. 12. 2026 | — | odloženo |
| — | Řecko, Srbsko, Černá Hora, Severní Makedonie, Monako, San Marino | placené nebo bez veřejné služby | — | odložit |
| — | Albánie | ortofoto ASIG jde číst z prohlížeče (17. 12. 2026): WMTS `geoportal.asig.gov.al/service/wmts`, CORS `*`, bez klíče, sada dlaždic EPSG:4326 (snadný přepočet; EPSG:900913 vrstvy nemají); 2015 (`orthophoto_2015:OrthoImagery_8cm`, `_20cm`) a 2018 (`ortofoto_2018:Ortofoto_2018`), v Tiraně ostré (auta, střechy); licence a pokrytí mimo Tiranu neověřené | — | kandidát |
| — | Bulharsko | ortofoto ministerstva zemědělství (25 cm od 2023, obnova po 3 letech; metadata: „No conditions apply to use“, ale i omezení přístupu čl. 13 odst. 1 písm. d) jde číst z prohlížeče přes dlaždice bulharských mapařů OSM (17. 12. 2026): `bg-imagery.openstreetmap.org/layer/maf-orthophoto-latest/{z}/{x}/{y}.png`, Web Mercator, CORS `*`, bez klíče; Sofie i Plovdiv ostré. **Licence brání:** ministerstvo snímky prodává s prohlášením o nešíření (`d-mapper-sources.md`), je potřeba jeho svolení. Přímá služba `inspire.mzh.government.bg:8080/geoserver/ows` běží (průzkum zkoušel špatný port), ale jen http a bez CORS. Katastr: parcely a budovy WMS `inspire.cadastre.bg` | — | kandidát |
| — | Rumunsko, Bosna, Kosovo, Andorra | nedostupné, omezený přístup, nebo jen jiné souřadnice | — | odložit, zkusit později |
| — | Maďarsko | placené, služba kreslí prázdné dlaždice | — | odloženo (větev `hungary`) |
