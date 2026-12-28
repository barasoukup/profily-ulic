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

## Slepé porovnání před nasazením (28. 12. 2026)

`blind.mjs`: v každém městě 33 náhodných pojmenovaných ulic pro auta (centrum a čtyři další části, každá ulice jednou), řez na stejném
místě s mapou a bez ní, oba profily na ortofotu vedle sebe v náhodném pořadí. Posuzoval agent Sonnet, jeden na město, bez klíče.

| město | mapa | odhad | stejné | nejde poznat | znaménkový test (p) |
|---|---|---|---|---|---|
| Espoo | 15 | 3 | 13 | 2 | 0,008 |
| Turku | 10 | 2 | 12 | 9 | 0,04 |
| Bordeaux | 17 | 10 | 3 | 3 | 0,25 |

- Turku: 7 z 9 neposouzených leží v Kaarině, kam ortofoto Turku nesahá (bílý obrázek), takže tam mapa ověřená není.
- Bordeaux prohrává z větší části jednou chybou: ANNEXE_VOIRIE je všechno mimo vozovku, tedy i zeleň, porost a volná plocha, a my ji
  celou kreslíme jako chodník (Rue de Gironde 18,4 m, Rue des Étrangers 15,1 m, Rue du Professeur Sabrazès 8,1 m, Rue Pierre Bérégovoy
  6,8 m, Avenue Pierre Mendès-France 8,1 m, Place du Professeur Daguin 9,6 m). V sevřených ulicích centra naopak vyhrává.
- Jeden posuzovatel na město, část snímků ve stínu; výsledek je orientační.
- Rozhodnutí (Bára 28. 12. 2026): Espoo a Turku nasadit, Bordeaux vypnout (`?bordeaux=1`), dokud se chodník neomezí.
