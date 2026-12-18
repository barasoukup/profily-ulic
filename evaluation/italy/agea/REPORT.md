# Ortofoto AGEA v Itálii (pokus, 18. 12. 2026)

Bára 18. 12. 2026: zkusit ortofoto AGEA 2022–2024 (tip: mozaika MindEarth na Source Cooperative a wiki JOSM Maps/Italy).

## Zdroj

- **Licence:** geoportál AGEA (právní poznámky, https://geoportale.agea.gov.it/) dává ortofota RGB pod **CC BY 4.0** jako data vysoké hodnoty
  (prováděcí nařízení EU 2023/138). „Jen pro institucionální účely“ (evaluation/italy/SOURCES.md, 23. 11. 2026) platí pro kopie, které
  AGEA půjčuje regionům, ne pro data z jejího geoportálu.
- **Služba:** `https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_<rok>/ImageServer`, roky 2022, 2023, 2024, každé
  místo v jednom z nich (Milán 2024, Řím, Neapol, Bologna 2023, Florencie, Palermo, Bari, Janov 2022). CORS pro žádající původ.
- **Rozlišení:** dlaždice v Mercatoru jen do úrovně 18 (0,6 m v Mercatoru, v Itálii 43–48 cm na pixel). Jemnější `exportImage`
  vrací šachovnici, 20 cm je jen ke stažení GeoTIFFů e-mailem. Mozaika MindEarth (Zarr, 0,597 m) je tytéž dlaždice slepené
  do jedné vrstvy, nic jemnějšího. Rok bez místa vrací prázdnou dlaždici: zkusí se další rok (`fallback`).
- V kódu: `ortho/sources/it.js` (`it-agea2024` → `2023` → `2022`), za vypínačem `?agea=1` (přednostně před ortofotem města),
  `?agea=none` je Itálie bez ortofota (dolní mez srovnání). Bez vypínače se nic nemění. Podklad mapy AGEA nemá.

## Měření

`run.mjs`: 12 náhodných bodů do 1,5 km od středu Bologni, Modeny, Turína a Bolzana (pevné semínko). Každý řez třikrát: s ortofotem
města (10–20 cm, reference), s AGEA (`?agea=1`) a bez ortofota (`?agea=none`). Porovnává se jen s referencí, nikdo neposuzoval
skutečnost. Hodnotí se 26 řezů, kde město i AGEA dodaly snímek; 22 bodů padlo na pěší zóny, náměstí a dvory, kde se ortofoto nečte.
`compare.mjs`, data `results.json`.

```
místo|varianta  řezů  stejné složení  stejné druhy  stejně pruhů  Δ šířka ulice  Δ šířka vozovky (m, průměr)
ALL|agea           26     19 %       23 %       69 %       2.66       1.86
ALL|none           26     12 %       15 %       73 %       3.95       2.94
bologna|agea        8     38 %       50 %       75 %       0.30       1.48
bologna|none        8     25 %       38 %       75 %       0.11       3.87
bolzano|agea        5     40 %       40 %       80 %       0.55       1.07
bolzano|none        5     20 %       20 %       80 %       4.36       1.46
modena|agea         9      0 %        0 %       56 %       6.59       1.77
modena|none         9      0 %        0 %       67 %       5.76       3.17
torino|agea         4      0 %        0 %       75 %       1.19       3.78
torino|none         4      0 %        0 %       75 %       7.06       2.41
AGEA blíž ortofotu města: 15, dál: 7, stejně: 4
```

- **AGEA pomáhá proti profilu bez ortofota** (15 : 7 řezů blíž referenci; šířka vozovky se liší o 1,9 m místo 2,9 m), ale **k jemnému
  ortofotu má daleko**: stejné složení jen v 19 % řezů. V 45 cm chybějí obruby u chodníků (chodník se mění v zpevněnou plochu nebo
  mizí), podélné stání (Modena) a úzké dělicí pásy.
- Vzorek je malý a reference je odvozený profil, ne skutečnost.

## Co z toho plyne

Ve městech s vlastním ortofotem AGEA nepoužít (je hrubší). Pro zbytek Itálie, dnes zavřený, by AGEA byla lepší než nic, ale horší
než všechna ortofota, která jinde máme (nejhrubší Estonsko 30 cm). Otevřít zbytek Itálie s AGEA je rozhodnutí pro Báru; před tím
univerzální měření na řezech mimo města (posuzovatel z fotek) a podklad mapy (dlaždice AGEA do úrovně 18).

## Rozhodnutí (Bára 18. 12. 2026)

„Asi otevřít, byť je to nepřesné.“ AGEA je od té doby výchozí ortofoto celé Itálie, San Marina a Vatikánu tam, kde město nemá vlastní
(`?agea=0` bez něj). Ověřeno živými řezy v Římě, Neapoli, Palermu, Vatikánu a San Marinu (snímek AGEA použit), v Miláně dál DBT.
