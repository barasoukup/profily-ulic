# Nový Zéland: normy šířek (rešerše 1. 12. 2026)

Rešerši dělal agent (Sonnet). Stránky NZTA, legislation.govt.nz a Auckland Transport odmítají automatické čtení (403):
hodnoty NZTA jsou ze sekundárních výňatků, přímo přečtený je jen Auckland Transport Code of Practice 2013 (odd. 12,
tab. 16 a 32). Proto v aplikaci (`app/public/countries/NZ.js`) **jen oranžově**, bez červené. Kde hodnota chybí, orientační
základ pražského Manuálu s textem „novozélandský zdroj nenalezen“ (pruh pro odbočení 2,5 m, pruh BUS s cyklisty 4,25 m,
společná stezka 2,5 m, šikmé a kolmé stání 5 m, nástupiště 2 m). Před nasazením ověřit čtením originálů (TCD Manual
část 5, Cycling Network Guidance, Road User Rule 6.9, 6.12, 6.14).

Použité hodnoty:
- chodník 1,8 m (průchozí pás; AT CoP 2013 tab. 32 podle NZTA Pedestrian Planning Guide);
- jízdní pruh 2,7 m v místní ulici (OSM residential a nižší), 3 m ve sběrné a hlavní (OSM tertiary a vyšší; AT CoP 2013 tab. 16);
- pruh BUS 3,2 m (NZTA Cycling Network Guidance, AT Urban Street and Road Design Guide 2022);
- cyklopruh u obruby 1,6 m při 50 km/h, vedle podélného stání 1,8 m (NZTA TCD Manual část 5, tab. 8-10);
- oddělená cyklostezka 2,1 m jednosměrná, 3 m obousměrná (NZTA Cycling Network Guidance, Separated cycleways);
- podélné stání 1,9 m (TCD Manual část 5, tab. 8-10);
- tramvaje ve městech nejsou (jen historické), `tramBelt` nic nehlásí.

Zákon o stání: Land Transport (Road User) Rule 2004, pravidlo 6.14 (zastavit ani stát na chodníku ani na cyklostezce se
nesmí); pevnou volnou šířku vozovky vedle stojícího vozidla rešerše nenašla, aplikace nechává obvyklé 3 m na směr.

Značky: šablona Commons NZTA-Sign-Spec říká, že reprodukce značek NZTA souhlas nepotřebuje a soubory ze stránek NZTA
se smějí užít komerčně i nekomerčně; svolení se ale výslovně týká souborů NZTA (ty se nepodařilo stáhnout, stránka
blokuje), překreslení na Commons jsou odvozená díla. Sadu značek proto zatím nepřidáváme (rozhodne Bára).

## Výstup rešerše (anglicky, beze změny)


Access note: nzta.govt.nz, legislation.govt.nz and pp.at.govt.nz block automated clients (Incapsula / 403), so NZTA and Rule text could NOT be read first-hand. NZTA values below come from search-result excerpts of the live NZTA pages ("secondary-excerpt"). Directly READ: AT Code of Practice 2013 s.12 (at.govt.nz/media/309956), Abley factsheet (Taupo DC), Commons template NZTA-Sign-Spec (raw wikitext). AT TDM PDFs downloaded but digits are font-encoded, unreadable -> not used.

| Element | Min | Desirable | Source | Binding? | Certainty |
|---|---|---|---|---|---|
| 1 Footpath through-route (clear) | local residential 1.5 (Abley) / 1.8 (AT 2013 absolute min) ; collector 1.8 | town centre 2.4 (80 p/min) ; collector 1.8 (60 p/min) ; local 1.8 (AT Tab.32, 50 p/min); AT max width 3.0 | NZTA Pedestrian Planning & Design Guide ch.14 Tab.14-2 (superseded by Pedestrian Network Guidance, Design > Paths > Footpath width, which gives no single value) via AT Code of Practice 2013 s.12.4 + Tab.32; Abley Factsheet 3 (2019) | guidance | AT: read; NZTA: secondary |
| 1b Full footpath zones (kerb+furniture+through+frontage) | local 3.0 (0.15+0.9+1.8+0.15); collector/local in ped. district 4.45 | arterial/town centre 5.35+ (0.7+1.5+2.4+0.75) | AT Code of Practice 2013 Table 32 | guidance (local code) | read |
| 1c Wheelchair clear widths | 1.0 ambulant, 1.2 wheelchair, 1.8 two wheelchairs passing | | NZTA PNG, Planning > Physical space | guidance | secondary-excerpt |
| 2 Shared path | not found (CNG "cycle only paths"/shared paths tables by volume not retrieved) | | NZTA CNG (cycle only paths page) | guidance | not found |
| 3 Traffic lane | local 2.7; collector 3.0 (4.0 max, bus/freight routes); arterial 3.0 min | arterial 3.5; collector 3.0 | AT Code of Practice 2013 Table 16 (old); AT TDM Urban & Rural Roadway Design s.7.4: min 3.0, preferred 3.5 (not on bus/freight routes) | guidance (local) | secondary-excerpt; turning lane: not found |
| 4 Bus lane | 3.2 "narrow" (only OK full-time; passing cyclist needs indented stop); Austroads shared-bus 3.7 not recommended in NZ | 3.2 generally preferable (AT Urban Street & Road Design Guide); wide/shared with cycles >= ~4.2-4.5 (not verified) | NZTA CNG Bus lanes + Auckland bus lanes case study; AT USRDG v1.1 2022 | guidance | secondary-excerpt |
| 4b Wide shared lane (traffic+cycle, no parking) | 4.0 (NZ recommended min) | 4.2 (<=50 km/h; range 4.0-4.5); 4.5 at 70 | NZTA TCD Manual Part 5 "Traffic lane widths - providing for cycling", Table 8-6 | TCDM Part 5 = guidance (Rule only for markings) | secondary-excerpt |
| 5 Painted cycle lane at kerb, 50 km/h | AT 2013: 1.5; NZTA Part 5: ~1.6 at <50 km/h (1.9 at 70, 2.5 at 100) desirable | 1.6 | NZTA TCD Part 5 "Cycle lanes next to kerb" (table number not seen); AT Code of Practice 2013 | guidance | secondary-excerpt |
| 5b Cycle lane beside parallel parking | 1.8 (<50 km/h); 2.0 (>=70). Combined cycle lane+parking absolute min 3.7 (older CNG) | overall facility >= 4.0 (<50) / 4.5 (>=70) with 1.9 parking; symbol in outer 2/3 of lane (door zone) | NZTA TCD Part 5 Table 8-10 | guidance | secondary-excerpt |
| 5c Beside angle parking | not found (older guidance: wider, ~2.0 per task assumption, unverified) | | | | not found |
| 6 Separated cycleway one-way | 1.6 absolute (isolated), 1.8 tolerable | 2.1 ideal (<150 cyclists/h, base width) | NZTA CNG, Separated cycleways, Table 1 | guidance | secondary-excerpt |
| 6b two-way | 2.3 absolute (short sections) | 3.0 | NZTA Accessible cycling infrastructure design guidance note (draft); Beach Rd case study 3 m | guidance | secondary-excerpt |
| 7 Parallel parking lane | 1.9 (TCD Part 5 Tab.8-10 parking width next to cycle lane) | 2.0 (older CNG) | as above | guidance | secondary-excerpt; angle stall depth: not found (AT TDM s.7.7 / Parking code not readable) |
| 8 Bus stop waiting area | footpath >=1.8 (no less than 1.5) beside shelter; 1.8 between shelter front and kerb; Tauranga IDC: stop area >=2.7, shelter >=4.5x2.0 | | NZTA PT Design Guidance (draft) bus stop pages; Tauranga bus-elements | guidance | secondary-excerpt |
| 9 One-way + contraflow cycling w/o lane | not found | | | | not found |
| 11 Trams | NZ has no street trams in big cities (Wellington/Auckland/Christchurch heritage tram only); Auckland light rail cancelled (2023-24). Not researched further | | | | brief, unverified here |

## 10 Parking law
- Land Transport (Road User) Rule 2004 (SR 2004/427), clause 6.14 "Parking on footpaths or cycle paths": "(1) A driver or person in charge of a vehicle must not stop, stand, or park the vehicle on a footpath or on a cycle path." (text from search excerpt; NZTA Pedestrians-and-the-law page says the same). "Footpath" is defined in the Rule as a path or way principally designed for and used by pedestrians, and areas set aside and formed for parking or stopping off the roadway; grass verges are contested. Binding (Rule). Certainty: secondary-excerpt of the clause, not read in full.
- Contents list (from excerpt): 6.8 near bus stop, 6.9 obstructing vehicle entrances/exits, 6.10 near fire hydrants, 6.12 parallel parking (position, near kerb), 6.4 contrary to sign/marking (broken yellow line <=1 m from edge). No retrieved clause with a fixed free width beside a parked vehicle (nothing like the Czech 3 m): "not found" - the clause texts of 6.9 and 6.12 should be checked at legislation.govt.nz.

## 12 Traffic signs licence
- Wikimedia Commons Template:NZTA-Sign-Spec (raw wikitext read, https://commons.wikimedia.org/wiki/Template:NZTA-Sign-Spec, text in /en): "Copyright of the specifications of traffic signs used in New Zealand are the property of the NZ Transport Agency (NZTA). Reproduction of these images do not require copyright approval, except where specifically noted. The downloadable files available on the website of the NZTA can be used for commercial and non-commercial purposes without the NZTA's approval." Source cited: https://www.nzta.govt.nz/resources/traffic-control-devices-manual/sign-specifications/ (page itself not readable: blocked; search excerpt confirms only "copyright ... property of NZTA").
- Category: Copyrighted free use. Commons:WikiProject Highways/Licensing (raw read) row for New Zealand: "Copyrighted but can use freely (just not on a NZ road)"; attribution required: false.
- Reuse in a web app (not on a road): allowed per the template wording (commercial and non-commercial use of the downloaded files without approval). Caveat: it covers files downloaded from NZTA; Commons SVG redraws are derivatives claimed under the same template. Copyright stays with NZTA, so keep an attribution/credit anyway.
