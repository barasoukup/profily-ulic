# Chorvatsko (HR): zdroje pro Profily ulic

Průzkum z 1. 12. 2026. Cíl: zjistit, jestli jde Chorvatsko přidat do statické aplikace na GitHub Pages (bez serveru a proxy).

Značení: **ověřeno** = dotaz nebo prohlížení výsledku proběhlo v tomto průzkumu; **neověřeno** = z vyhledávání nebo dokumentace, nebo se nepodařilo ověřit.

Rozsah dotazů: přibližně 37 HTTP požadavků (User-Agent `profily-ulic`, pauza 1 s), plus několik vyhledávání. Overpass ani Nominatim nepoužity. Žádný účet ani kontakt. Hlavičky `Origin: https://streetspace.eu` posílány u dotazů na DGU.

Výchozí stav (z `docs/states-survey/b-pobalti-jih.md` řádek 11 a `evaluation/archive/surfaces-europe/A-new-states.md`, sekce Chorvatsko): DGU WMS bez CORS, pokrytí jen západní polovina, Zagreb CKAN bez povrchů. Tyto údaje jsem znovu ověřil (viz níže).

## 1. Ortofoto (rozhodující)

### 1a. DGU orthophoto_2024 (WMS, anonymní)

- GetCapabilities `https://geoportal.dgu.hr/services/inspire/orthophoto_2024/wms` vrací 200 XML, vrstva `OI.OrthoimageCoverage`. **ověřeno**
- Hlavička `Access-Control-Allow-Origin` v odpovědi **chybí** (i s `Origin: https://streetspace.eu`). **ověřeno**
- Preflight `OPTIONS` s `Origin` vrací 403 bez CORS hlaviček. **ověřeno**
- Capabilities v seznamu CRS neuvádějí EPSG:3857 (uvádí CRS:84, EPSG:3765, 3035, 4258, 4326). GetMap ale v EPSG:3857 vrací JPEG 200 (512×512, Zagreb). **ověřeno**
- Rozlišení: výřez 100 m na 512 px nad Rijekou vrací ostrý snímek, odhad cca 0,2 m/px. **ověřeno vizuálně**; oficiální GSD neověřeno.
- Ve snímcích je **velké logo „GEOPORTAL“** uprostřed (ověřeno vizuálně, 2022 i 2024).
- Pokrytí (celostátní mozaiky 3857, prohlédnuto): západní a jihozápadní část (Istrie, Kvarner, dalmatské pobřeží, severozápad včetně Záhřebu; tile nad Záhřebem 1 km 2024 má obsah). **ověřeno**
- Registrované varianty: WMTS `…/services/auth/orthophoto_2024/wmts` vyžaduje `authKey`. Registr uvádí vzorový klíč, který jsem **nepoužil** (není to můj klíč, nechci zkoušet cizí klíč). Přístup přes registraci neověřen, **neověřeno**.
- Anonymní WMTS `…/orthophoto_2024/wmts` vrací 404. **ověřeno**

### 1b. DGU další roky a varianty

- `orthophoto_2023`, `_2022`, `_2021`, `_2020`: GetCapabilities 200, bez CORS hlavičky, vrstva `OI.OrthoimageCoverage`. **ověřeno**
- `orthophoto_2022`: GetMap 3857 nad Záhřebem vrací obsah (cca 115 KB), CORS chybí. Celostátní mozaika má podobný tvar jako 2024 (západ, s logem). **ověřeno**
- `orthophoto_2023`: nad Záhřebem prázdný tile (2 kB, bílý), mozaika jen po částech (Gorski kotar, dalmatské pobřeží a ostrovy). Neúplné pokrytí. **ověřeno**
- `orthophoto_2023_2024/ows` (JOSM seznam): sdělil koordinátor (1. 12. 2026, ověřeno koordinátorem): GetMap 3857 JPEG 200 v Záhřebu, Splitu a Osijeku; **bez** `Access-Control-Allow-Origin`; velké logo „GEOPORTAL“ uprostřed. Já jsem tento endpoint netestoval.
- Watermark-free variant: nenalezena. Vše, co je anonymní, nese logo. Registrovaná varianta vyžaduje klíč, **neověřeno**.
- `orthophoto_2020`, `_2021`: celostátní mozaiky stažené, nevizuálně nezkontrolováno. **neověřeno** pokrytí.

### 1c. Městské ortofoto (Záhřeb, Split, Rijeka, Osijek)

- Záhřeb: `https://geoportal.zagreb.hr/Karta/WMS` a `…/services/wms` vrací 200, ale **HTML aplikace (ne WMS XML)**, bez CORS. WMS tedy **nebylo ověřeno**. Vyhledávání uvádí ortofoto města 1998–2018 a WMS na geoportal.zagreb.hr (**neověřeno**).
- Split, Rijeka, Osijek: **neověřeno** (nehledáno přímo kvůli rozpočtu dotazů). Rijeka na geoportálu nebyla testována.
- Pozn.: `zagreb.hr/geoportal` vrací 404 (s hlavičkou `Access-Control-Allow-Origin: *`, ale to nic neřeší).

### 1d. Licence

- DGU anonymní WMS: vyhledávání uvádí **Otvorena dozvola (OD)** u některých záznamů WMS 2023/24. Přesné znění podmínek a text citace (attribution) **neověřeno**.
- Záhřeb: vyhledávání neuvádí podmínky. **neověřeno**.

## 2. Povrchy (chodník, vozovka, obruby)

- Záhřeb CKAN `data.zagreb.hr`: podle `evaluation/archive/surfaces-europe/A-new-states.md` nic o povrchech (uzavírky, „Izgrađene prometnice“ XLSX). Znovu jsem neověřoval. Z předchozího průzkumu **ověřeno**, dnes neověřeno.
- Žádná otevřená mapa povrchů celostátně nenalezena. **neověřeno** (vyhledávání nic nenašlo).
- Mapová část: vlastní dlaždice OSM (`tools/build_osm_data.sh`) by se musely postavit pro HR; nezkoumáno.

## 3. Adresy a vyhledávání

- DGU „Adrese“ (data.gov.hr, týdenní obnova, DGU odpovědný). **neověřeno** (metadata z vyhledávání).
- WMS adres (anonymní i registrovaný): přehledové, nevrací atributy pro hledání. **neověřeno** podle vyhledávání.
- WFS adres (INSPIRE): vyžaduje `authKey`. CORS neověřeno. Nepoužito.
- Open geocoder od DGU bez klíče: **nenalezen**.
- Závěr: použít **Photon (komoot)** jako ve zbytku aplikace. Shodně s pravidlem projektu.

## 4. Budovy s počtem podlaží

- Zákonný základ: Pravilnik o registru zgrada (NN 7/2021) mezi údaji uvádí katnost, výšku a plochu budovy. **neověřeno** (výňatek z vyhledávání, text nepřečten).
- Zagreb: v registru NIPP je WFS města pro téma „Zgrade“ (INSPIRE). Atributy (katnost?) **neověřeno**, adresa a CORS **neověřeno**.
- DGU národní registr zgrada jako otevřená WFS nenalezen. **neověřeno**.

## 5. Normy šířek (cyklistika, pruhy)

- Pravilnik o biciklističkoj infrastrukturi, NN 28/2016 (30. 3. 2016), MMPI. Existence a odkaz na PDF (`narodne-novine.nn.hr/clanci/sluzbeni/2016_03_28_803.html`, PDF `dodatni/439893.pdf`) **ověřeno** (stránka načtena). Právní základ: čl. 17 odst. 7 Zakona o cestama (**ověřeno** na stránce).
- Konkrétní číselné šířky (cyklopruh, cyklostezka, pruh uz parkování) **neověřeno**. PDF je komprimované, text se extrahoval jen zčásti (našla se jen silniční čísla, ne šířky cyklopruhu).
- Ze sekundárních zdrojů (vyhledávání, **neověřeno**): cyklopruhy jen při intenzitě do cca 750 kol./den a na úzkých silnicích 2×1 pruh; u cyklostezky se uvádí 2,5 m (student. práce, **neověřeno**). Hodnoty z obrázků HAK nejsou jednoznačné.
- Jízdní pruh a parkovací stání: nehledáno, **neověřeno**.
- Doporučení: před použitím norem si ověřit fulltext v NN nebo v MMPI kopii.

## 6. Dopravní značky

- Pravilnik o prometnim znakovima, signalizaciji i opremi na cestama, NN 92/2019 (30. 9. 2019): existence **ověřena** (výsledky vyhledávání, PDF na mmpi.gov.hr; nestaženo).
- Wikimedia Commons: kategorie „Road signs in Croatia“ vrací HTTP 200. **ověřeno** (obsah kategorie neprohlížen).
- Autorskoprávní status obrazů značek: **neověřeno**. Vyhledávání nic nenašlo. Předpoklad (nezaručený): úřední předpisy nejsou chráněny, grafika značek může být. Právní posouzení potřeba.

## Verdikt

| zdroj | CORS | 3857 | licence | použitelné |
|---|---|---|---|---|
| DGU orthophoto_2024 (WMS anon.) | ne (ověřeno) | ano (GetMap, ověřeno) | OD, neúplně (neověřeno) | **ne**: bez CORS, logo GEOPORTAL, jen západ |
| DGU orthophoto_2023 | ne (ověřeno) | ano (neověřeno) | OD (neověřeno) | **ne**: mozaika po částech |
| DGU orthophoto_2022 | ne (ověřeno) | ano (ověřeno) | OD (neověřeno) | **ne**: bez CORS, logo |
| DGU orthophoto_2023_2024/ows | ne (koordinátor) | ano (koordinátor) | neověřeno | **ne**: bez CORS, logo |
| DGU WMTS registrovaný (authKey) | neověřeno | neověřeno | neověřeno | **ne**: vyžaduje klíč |
| Zagreb geoportal (WMS) | ne (ověřeno, HTML) | neověřeno | neověřeno | **neověřeno** |
| Split, Rijeka, Osijek ortofoto | neověřeno | neověřeno | neověřeno | **neověřeno** |
| Zagreb CKAN (povrchy) | neověřeno (dřív bez ACAO) | – | OD | **ne**: nejsou povrchy |
| DGU adresy (WFS) | neověřeno | neověřeno | neověřeno | **ne**: vyžaduje klíč, Photon |
| Záhřeb WFS zgrade | neověřeno | neověřeno | neověřeno | **neověřeno** |
| Pravilnik NN 28/2016 (normy) | – | – | veřejný předpis | **ano** jako zdroj, čísla neověřena |
| Commons „Road signs in Croatia“ | – | – | neověřeno (obrazy) | **neověřeno** |

## Doporučení

**Odložit Chorvatsko.** Žádný ověřený zdroj ortofota nelze z prohlížeče číst: DGU nemá CORS ani na jednom testovaném endpointu (včetně preflightu, který vrací 403), v anonymní verzi je logo a pokrytí jen západ. Bez ortofota by byl profil jen z OSM (bez odhadu z ortofota), ale mapa Chorvatska by vyžadovala vlastní dlaždice OSM a neexistuje ověřená mapa povrchů. Částečné přidání (jen mapa a OSM) je technicky možné, ale nedává profil ulice.

Co zkusit dřív než znovu: (1) zjistit u Záhřebu a Splitu/Rijeky, zda geoportál má WMS s CORS (neověřeno, vyžaduje další dotazy, ideálně 2–4); (2) zjistit, zda DGU vydá registrovaný klíč s CORS a jakou podmínku má (nekontaktováno, Bára rozhodne); (3) najít povrchy Záhřebu v jiné službě (neověřeno).

Poznámka k pravidlům: proxy na vlastním serveru je vyloučena (statická aplikace), takže DGU bez CORS nelze použít.

## Doplněk (1. 12. 2026, ověřeno ručně)

- **Mozaika 2023–2024** `https://geoportal.dgu.hr/services/inspire/orthophoto_2023_2024/ows`, vrstva `OI.OrthoimageCoverage`
  (tip z wiki JOSM, Maps/Croatia): GetMap EPSG:3857 vrací snímek v Záhřebu, Splitu i Osijeku, tedy celý stát. Bez
  `Access-Control-Allow-Origin`, přes střed vodoznak „GEOPORTAL“ (služba „WMS za anonimne korisnike“).
- **Licence**: GetCapabilities (Fees) odkazuje na **Otvorenu dozvolu** (https://data.gov.hr/otvorena-dozvola), otevřenou
  licenci vlády RH s povinností uvést zdroj; text uvedení podle JOSM „Sadrži podatke Geoportala Državne geodetske uprave“.
  Odkaz JOSM na NN 2013/403 je obecný zákon o přístupu k informacím a jejich opakovaném užití.
- **Rozlišení**: DOF5 (ortofotomapa 1 : 5000). Ve zvětšeném výřezu (12 m) jsou bloky zhruba 0,3–0,5 m, tedy výrazně
  hrubší než 10–12,5 cm u Dánska nebo Prahy; přesné GSD v metadatech nenačteno.

## Registrovaní uživatelé DGU (1. 12. 2026, ověřeno)

- Služby pro registrované jsou pod `https://geoportal.dgu.hr/services/auth/…` s parametrem `authKey` (UID, který uživatel
  dostane po přihlášení na geoportal.dgu.hr). Podmínky v GetCapabilities: Otvorena dozvola (data.gov.hr).
- **CORS mají**: `access-control-allow-origin: https://streetspace.eu` i u odpovědi 403 bez klíče a u preflightu OPTIONS.
- WMTS `auth/orthophoto_2024/wmts` (vrstva `DOF5_2024`) odpovídá i bez klíče, ale dlaždice jen v EPSG:3765 (HTRS96/TM);
  aplikace by použila WMS (`auth/orthophoto_2023_2024/ows`, bez klíče 403), anonymní WMS umí EPSG:3857.
- Registrace: formulář „Kreiraj račun“ (ime, prezime, e-mail, zaporka, souhlas s uvjety korištenja), bez chorvatské
  e-identity. Účet musí založit Bára.
- Neověřeno do získání klíče: vodoznak ve verzi s klíčem, EPSG:3857 ve WMS `auth`, skutečné rozlišení.

## Další vrstvy geoportálu DGU (1. 12. 2026, seznam „Podaci i servisi“)

- **DOF1 1 : 1000, Záhřeb** (po zemětřesení): anonymně `services/inspire/orthophoto_1000/wms`, registrovaně
  `services/auth/inspire/orthophoto_1000/wms?authKey=…` (i WMTS). **Ověřeno**: GetMap EPSG:3857 nad Trgem bana Jelačića
  vrací JPEG asi 5 cm/px (vidět lidé), anonymně bez CORS a se slabším vodoznakem.
- **DOF 1 : 500 zastavěných území** (víceletý program katastrálních měření): `services/inspire/orthophoto_500_gp/wms`,
  registrovaně `services/auth/inspire/orthophoto_500_gp/wms?authKey=…` (i WMTS). Pokrytí a rozlišení neověřeny.
  Zvlášť DOF 1 : 500 Sisačko-moslavačka (po zemětřesení).
- DOF5 celostátní, LiDAR ortofoto, DMR (výšky), HOK 1 : 5000, topografické karty: jen jako obrázky.
- Temeljna topografska baza, Digitalni katastarski plan, Registar prostornih jedinica: vektorová data (WFS) jen přes
  dohodu (`services/sla/…`, pro veřejnoprávní subjekty), např. adresy INSPIRE `services/sla/inspire/wfs_ad/wfs`;
  pro nás nedostupné (neověřeno, podle registru NIPP). Registar geografskih imena: otevřený WFS `rgi.dgu.hr` (jen jména míst).
- Závěr: s registrací by šlo DOF1/DOF500 ve městech (velmi ostré) + DOF5 jinde, přes WMS s CORS; mapa povrchů a budovy
  dál jen z OSM, hledání Photon.

## Ověření s klíčem (1. 12. 2026, účet Báry; klíč jen v profilu geoportálu, nikde neuložen)

- Klíč („Vjerodajnica za korištenje mrežnih usluga“, UUID) je v menu ☰ → Profil. **Platí jen do 4. 12. 2026**
  („Rok valjanosti vjerodajnice“); jak se prodlužuje, neověřeno – pro web zásadní.
- `services/auth/inspire/orthophoto_2023_2024/ows`, `…/orthophoto_1000/wms`, `…/orthophoto_500_gp/wms` s `authKey`:
  GetMap **EPSG:3857 funguje** (v GetCapabilities ho neuvádějí), **CORS** pro https://streetspace.eu i http://localhost:5173,
  **bez vodoznaku**. Cesta pro DOF5 je `auth/inspire/orthophoto_2023_2024/ows` (bez `inspire` 404).
- DOF1 1 : 1000 jen Záhřeb (asi 5 cm); DOF 1 : 500 v centrech Splitu, Rijeky, Osijeku, Zadaru, Puly, Varaždínu,
  Dubrovníku ani Záhřebu nic (zřejmě jen menší katastrální území). Jinde DOF5 (zhruba 0,3–0,5 m).
- **Platnost klíče 72 hodin** (neověřeno přímo u DGU): dokumentace programu G6CAD uvádí, že vjerodajnici je třeba
  reaktivovat každých 72 hodin (přihlášením na geoportálu); s klíčem chybí vodoznak. Pro web nepoužitelné bez dohody
  s DGU (sporazum; kontakt služeb services.geoportal@dgu.hr). Oznámení DGU z 18. 3. 2019 o službách pro registrované
  uživatele platnost neuvádí.
