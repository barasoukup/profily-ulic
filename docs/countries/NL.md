# Nizozemsko (NL)

Stav nasazení: větev `netherlands`, 20. 11. 2026, nenasazené. Přehled všech států: [docs/countries/README.md](README.md). Pravidla od Báry platí všude, jsou v `CLAUDE.md`.

## Stav a rozhodnutí (dříve CLAUDE.md)

### Nizozemsko (větev netherlands, Bára 20. 11. 2026, nenasazené)

- Stát `netherlands` (NL): `countries/NL.js`, `towns/netherlands.js`, `signs-NL/`, `search/pdok.js`, `evaluation/netherlands/`
  (ZDROJE, NORMY, ab/). Hranice GISCO za Německem. Bára: „stačí s univerzálními ilustracemi“ (neutrální vozidla, český
  mobiliář, rakouské označníky), bez paneláků.
- Mapa povrchů BGT (PDOK, CC0) kde má u středu řezu vozovku, cyklostezku, stání nebo tramvajové těleso, samotný chodník
  nestačí (`?bgt=0`); API vrací i staré verze, proto `datetime`. A/B 37 řezů po recenzi: BGT u 24, lépe 13, stejně 10,
  sporně 1, hůř 0 (`evaluation/netherlands/ab/REPORT.md`, recenze `REVIEW.md`). Budovy `?bag=0`.
- Budovy BAG (rok, využití) a 3D BAG (podlaží, střecha); ortofoto PDOK 8 cm; hledání PDOK Locatieserver; sítě Amsterdamu
  (stoky Waternetu, kabely osvětlení); parkovací plochy z BGT (parkeervlak). RDW neodpovídá, KLIC 403.
- Úroveň ulice (most, nábřeží pod ulicí) z OSM `bridge`/`tunnel`/`layer`. Měření přesnosti 20. 11.: shoda složení 52 %,
  šířka do 2 m 41 % (32 řezů); červené cyklopruhy jsou v BGT „fietspad“.
- Normy CROW jen přes příručky Amsterdamu a CROW-Fietsberaad; RVV 1990 šířku vedle stání neuvádí: 3,5 m (hasiči)
  a 4,5 m obousměrně jako praxe. Stání na chodníku jen u E8b.
- OSM po 12 provinciích (`nl_*`, jen R2). viz seznam v `docs/deployment.md`
- Nápad do budoucna (Bára 20. 11. 2026): srovnávat a přepínat normy různých států, aby byly vidět rozdíly přístupů.

## Popis zdrojů a pravidel (dříve app/README.md)

### Nizozemsko (Bára 20. 11. 2026)

Stát `netherlands` (`country` NL), `countries/NL.js` a `towns/netherlands.js`; hranice z GISCO v `states.json` (za Německem).
OSM po 12 provinciích (balíky `nl_dr` … `nl_zh` jen na R2, Geofabrik má provincie ve složkách `europe/netherlands/<p>/`).
Ortofoto PDOK Luchtfoto `Actueel_orthoHR` (8 cm, WMTS z21 `{z}/{x}/{y}`, `lanes-ortho.js` zdroj `nl`, CORS).
- **Mapa povrchů BGT** (PDOK OGC API Features, CC0) jako plochy řezu, kde má plochu ulice pod středem řezu: vozovka,
  chodník, cyklostezka, parkovací plocha, OV-baan (s tramvajovou kolejí BGT tramvajové těleso), krajnice a ostrůvky,
  zeleň, voda, dvory, budovy. Jen platné verze (`datetime`), jen úroveň ulice (most a tunel ne). Neodpoví-li, odhad
  s poznámkou. `?bgt=0` vypne. A/B v `evaluation/netherlands/ab/` (lépe 12, stejně 12, hůř nebo sporně 4 z 30).
  „Erf“ (soukromý pozemek domu) je dvůr, přes který profil jde k domu. Jako okraj „zahrada“ (13. 12. 2026, Terschelling
  v Utrechtu) to bylo na vzorku sample-more posouzeném z ortofota hůř u 11 ze 14 řezů (úzké dlážděné pásy u fasád),
  smazáno 14. 12. 2026. Od 16. 12. 2026 je `erf` na konci profilu předzahrádka jen u malého domu (půdorys do 150 m²) a od 3 m
  šířky, profil dál končí u domu (`?off=plotgarden`, opravy návštěvníků, Vermeerstraat v Amersfoortu): 600 bodů ve 54 městech
  (`evaluation/netherlands/front-gardens/`), 540 řezů, změněných 17, soudce z ortofota lépe 14, hůř 2, nejisté 1. Bez
  podmínky malého domu hůř i u bytových domů (lépe 1, hůř 3 z 5).
  Nezpevněný písek (`onbegroeid terreindeel` „onverhard“, druh „zand“) je od 17. 12. 2026 zeleň, ne zpevněná plocha
  (`?off=bareland`, oprava návštěvníka, Binnenhof): 271 cílených bodů (`evaluation/netherlands/bare-land/`), 257 řezů,
  změněných 62, soudce z ortofota lépe 37, hůř 14, stejně 6, nejisté 5; z toho řezy, na kterých se pravidlo nevybíralo,
  lépe 14, hůř 5, nejisté 2. Ostatní druhy „onverhard“ zůstávají zpevněné (lépe 7, hůř 8).
  **Sypké povrchy** (Bára 17. 12. 2026, `?off=looseground`): kůra (`boomschors`), písek (`zand`, v Amsterdamu i jako vzhled) a
  ostatní „onverhard“ a „half verhard“ (nezpevněné) jsou povrch dílu (`segment.permeable` `bark`, `sand`, `unpaved`). Písek se
  kreslí jen tam, kde je na ortofotu holý (`ortho/estimate-info.js sandByImage`: světlý, pískový, skoro bez zeleně); jinde
  zůstává zeleň. Chodník, plocha a zeleň se na hranici takového povrchu rozdělí, když má každý kus aspoň 1 m (kontrola Fable:
  dřív se celý díl bral podle většiny a zmizela dlažba v Hamburku i živé ploty kolem písku). Měření s Hamburkem a Helsinkami
  (`bare-land/points.json`, `points-loose.json`): 335 řezů, 86 změněných (povrch, rozdělení dílu, zeleň → písek; jinak široký
  jen 1, Sint Benedictusstraat končí dřív); soudce lépe 9, hůř 1, stejně 69, nejisté 7 (povrch pod stromy a ve stínu z fotky
  nepozná).
- **Budovy** z BAG (rok, využití) a 3D BAG (podlaží, střecha) podle bodu fasády; bez paneláků.
- **Sítě pod zemí** v Amsterdamu (`site.js`): stoky Waternetu s průměrem (obvyklá hloubka) a kabely veřejného
  osvětlení s hloubkou.
- **Normy** `countries/NL.js` podle CROW přes příručky Amsterdamu a CROW-Fietsberaad (rešerše
  `evaluation/netherlands/NORMS.md`); stání podle praxe (RVV 1990 šířku neuvádí): 3,5 m na jednosměrce, 4,5 m vozovky
  obousměrně; nestojí se vedle cyklopruhu (RVV čl. 23).
- **Hledání** PDOK Locatieserver (`search/pdok.js`). **Značky** `signs-NL/` (RVV 1990, Commons, bez dodatkových tabulek).
- **Ilustrace** univerzální: neutrální vozidla, český mobiliář, rakouské označníky.
- **Amsterdam** je od 1. 12. 2026 město státu NL (`city.js` `STATE_TOWNS.NL`, hranice obce z GISCO LAU 2024 v
  `towns-eu.json`) s vlastní tramvají GVB 15G (CAF Urbos 100) a autobusem GVB VDL Citea SLF-120 Electric
  (`app/public/amsterdam/`, `countries/NL.js` art `amsterdam`; `evaluation/city-art-paris-amsterdam/`,
  `docs/illustrations.md`). Data, texty a normy po státu; řezy se logují s městem `amsterdam` (dřív `netherlands`).

## Konec ulice na hranici parcely (13. 12. 2026)
Parcely bez druhu pozemku (`towns/parcels.js` / `towns/usa-parcels.js`, `?off=parcelend`): profil skončí na první cizí parcele za plochami ulice; zeleň zůstává. Podrobně `docs/profile-derivation.md`.
