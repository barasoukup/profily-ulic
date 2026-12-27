# Nové mapy povrchů z rešerše Databáze ulic (27. 12. 2026)

Bára 27. 12. 2026: „zkus všechny“. Jen lokálně, nenasazeno.

## Výsledek
| Místo | Jak se čte | Licence | Závěr |
|---|---|---|---|
| Turku a Kaarina | živě (WFS, CORS) | CC BY 4.0 (avoindata.fi, přímo tato sada) | zapnuté |
| Bordeaux | živě (dp_usage_s, CORS) | Licence Ouverte (u sady) | zapnuté |
| Espoo | živě (WFS, CORS) | CC BY 4.0 (avoindata.fi, sady města na tomto WFS) | zapnuté, zkušební vzorek malý |
| Tampere | živě (WFS, CORS od prosince 2026) | CC BY 4.0 jen u os ulic, u ploch neuvedená | vypnuté, `?tampere=1` |
| Erfurt | živě (ArcGIS, CORS) | podmínky geoportálu zakazují zpracování bez písemného souhlasu města | vypnuté, `?erfurt=1` |
| Lipsko | soubor 420 MB | dl-de/by-2-0 (podle rešerše) | stojí za vlastní dlaždice |
| Brusel | soubor (UrbIS StreetSurfaces) | CC0 (podle rešerše) | stojí za vlastní dlaždice |
| Moers | soubor 37 MB | dl-de/zero-2-0 (open.nrw) | data výborná, malé město |
| Florencie | dva soubory, 17 MB | nepotvrzená | data dobrá, čeká na licenci |
| Turín (BDTRE) | soubor 75 MB | CC BY 4.0 | ne: v celém městě jen 34 ploch chodníku, 0 cyklostezek |
| Postupim | soubory 75 MB | dl-de/zero-2-0 | ne: jen materiál povrchu, vozovku od chodníku nerozliší |
| Kiel | služba neodpovídá (jen stránka města) | CC BY 4.0 | nešlo vyzkoušet |
| Vorarlbersko | WFS bez CORS, jen čáry se šířkou | CC BY 4.0 | ne |
| Česko, DMVS JVF | – | – | ne: stejná data, která už čteme |

## Živé mapy: měření
`node evaluation/new-surface-maps/ab.mjs` (80 pevných náhodných bodů, 16 na město, s mapou a bez ní), překryv s ortofotem
`sheet.mjs`. Mapa se použila ve 46 řezech. Slepý soudce z ortofota (Opus 5.5, před opravami níže), mapa lépe : hůř: Bordeaux 3 : 1,
Erfurt 3 : 2, Espoo 2 : 2, Turku 1 : 2, dalších 17 stejně a 5 nejistých. **To výhru mapy nedokazuje**; vzorek je malý a soudce hodnotil hlavně
rozsah. Podle pohledu na překryvy leží všechny čtyři mapy na obrubách. Tampere nemá ortofoto, neposouzeno.
Před nasazením: slepé A/B aspoň 30 ulic pro auta na město.

Opravy čtení nalezené v řezech:
- Turku: cyklopruh (Pyöräkaista) oddělený od vozovky pásem vyšel jako jízdní pruh 1,8 m, teď je cyklostezka (Itäinen Rantakatu).
- Bordeaux: vozovka jen pro MHD (tcsp) byla tři jízdní pruhy, teď tramvajový pás; pod osou ulice pro auta zůstává vozovkou
  (Place Bir-Hakeim).

## Soubory ke stažení: jen překryv
Devět náhodných míst na město přes ortofoto, **profily se z nich nepočítaly**.
- Moers: obruby přesně; chodník, cyklostezka, dělicí pás, parkovací záliv, vjezdy.
- Brusel: obruby přesně, i vysazené rohy a ostrůvky; bez parkování a cyklostezek; cesty v parku jsou také druh „S“.
- Lipsko: obruby přesně, 10 010 parkovacích ploch, ostrůvky, stezky; na některých ulicích je chodník součástí vozovky
  (51.339912, 12.334030), takže by potřebovalo doplnění z ortofota.
- Florencie: obruby sedí k ortofotu AGEA 2022 v mezích jeho rozlišení (45 cm); parkování ani cyklostezky spolehlivě ne.
Dlaždice by šly stavět jako pro Boston (`tools/build_planimetrics_us.mjs`).
