# Typický řez ulice

Bára 15. 12. 2026: typický řez ulice je jeden skutečný řez jejího úseku, ne profil složený z mediánů. Na stránce je
zatím vypnutý (Bára týž den), zapne ho `?typical=1`: pak se počítá po novém řezu (kliknutí, hledání, odkaz), na pozadí.
Jádro (`typical-core.js` `typicalAround`) má sloužit Databázi řešení cyklodopravy. Přetažený řez ho nepočítá. Postup převzal jádro z Databáze řešení
cyklodopravy (`lib/osm-arms.mjs`, `lib/typical-cut.mjs`, 9. 12. 2026).

## Úsek a řezy (`app/public/derive/section.js`)
- Od bodu oběma směry po 10 m po cestách OSM se stejným jménem (bez jména jen po té cestě). Konec úseku: křižovatka se
  silnicí stejné nebo vyšší třídy, kruhový objezd, světla do 20 m od místa, kde do ulice ústí silnice, změna `lanes`,
  `maxspeed` nebo `oneway`, konec ulice, nejvýš 300 m každým směrem (Bára 15. 12. 2026; Databáze 1000 m). Křižovatka do 15 m od bodu úsek neukončí.
- Řezy po 50 m (na dlouhém úseku řidčeji), nejvýš 12, ne blíž než 15 m od konců úseku. Každý se umístí jako kliknutí
  (posune se od křižovatek a přechodů).

## Výběr (`app/public/derive/typical.js`)
- Řezy se srovnávají podle šířky vozovky od obruby k obrubě (pruhy, stání, krajnice, tramvaj, cyklopruhy) a počtu jízdních
  pruhů. Šířka od fasády k fasádě kolísá podle toho, co řez najde na koncích (Milady Horákové: 12 až 42 m na 400 m).
- Typický je řez, ke kterému je nejvíc dalších řezů do ±1 m se stejným počtem pruhů. Je-li takový i řez v bodě, zůstává
  bod; jinak nejbližší z nejpočetnější skupiny. Když si nejsou podobné žádné dva, zastoupí je nejužší.
- Řez jen jedné vozovky ze dvou (bod má pruhy oběma směry, řez jedním) a u jednosměrky řez s pruhy oběma směry se vyřadí
  (Bojnická, Haanova v Databázi).

## Stránka (`app/public/app/typical.js`, `typical-core.js`)
- Když typický řez není bod a podobných řezů je aspoň 3, pod stavem se objeví „Jinde v tomto úseku ulice (v n z m řezů)
  má vozovka X, tady Y…“ a tlačítko „Zobrazit typický řez“. To spočítá typický řez celý (s parcelami a domy) jako odkaz.
- Šetrnost ke službám: řezy úseku čtou mapu povrchů, čáry, parkování a domy RÚIAN jednou pro úsek (po kusech do 0,12 km²),
  OSM jednou pro celý úsek; parcely a údaje o domech nečtou. Ortofoto se stahuje pro každý řez (dlaždice, prohlížeč je
  drží v mezipaměti). Měřeno (`node evaluation/typical-cut.mjs <lat> <lon>`): Bubenečská 8 řezů, 54 dotazů mimo naše
  servery (39 obrázků DMVS, 18 ortofota); Purkyňova 9 řezů, kromě dlaždic ortofota 9 dotazů.

## Výsledky 15. 12. 2026
- Purkyňova (Brno): bod v rozšíření (vozovka 23,3 m), typický řez o 50 m dál 7,0 m (7 z 10 řezů).
- Bubenečská (Praha): bod bez stání (7,9 m), typický řez se stáním 4,6 m (12,5 m).
- Milady Horákové (Hradec Králové): úsek přes křižovatku s Holickou, severní část se stáním 15,1 m (3 řezy).
- Kaplířova (Plzeň, tramvaj): většina řezů vyřazena jako jedna vozovka; slabé, zatím neřešeno.

## Stání podle hlasování řezů: smazáno
Pokus `parkvote` (15. 12. 2026) měnil odhad stání podle řezů do 100 m; Bára okem: hůř 5 z 6, smazán (`docs/decisions.md`).

Konec úseku (15. 12. 2026): změna počtu pruhů neukončí úsek, když má jeden z kusů `turn:lanes` s odbočením (rozšíření u křižovatky; Milady Horákové a Plzeňská u křižovatky končily po 40 m). Směry: jeden nebo oba podle většiny řezů úseku, ne podle bodu a `oneway` (rozdělené vozovky jsou v OSM po kusech jednosměrné).
