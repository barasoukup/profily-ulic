# Typický řez ulice

Bára 15. 12. 2026: typický řez ulice je jeden skutečný řez jejího úseku, ne profil složený z mediánů. Počítá se vždy po
novém řezu (kliknutí, hledání, odkaz), na pozadí. Přetažený řez ho nepočítá. Postup převzal jádro z Databáze řešení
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

## Stání podle hlasování řezů (`app/public/derive/park-vote.js`, vypínač `?off=parkvote`)
- Bára 15. 12. 2026: odhad stání u obruby se po dopočítání typického řezu sám upraví podle okolí; profil se změní
  s poznámkou „Stání u strany A doplněno podle n z m okolních řezů úseku ulice (odhad)“. Jen dokud řez nikdo neupravil.
- Hlasují řezy do ±100 m od bodu. Do této vzdálenosti se řezy dělají po 25 m, dál po 50 m (Bára: 50 m je na stání
  daleko); nejvýš 12 řezů, bližší přednost.
- Mění se jen odhad (pravidla, model z ortofota) nebo chybějící stání. Stání z mapy povrchů nebo dat města (parkovací úseky,
  pasport) zůstane, i když je v ulici jediné (Bubenečská, záliv na východní straně), a kde ho má kterýkoli řez úseku,
  nehlasuje se vůbec. Stání podle značek OSM hlasuje jako ostatní.
- Změna: víc než polovina z aspoň 3 hlasujících řezů. Přidané podélné stání 2–2,5 m (medián hlasujících) se vezme z krajnice
  a z pruhů vozovky rovnoměrně, každý pruh si nechá 2,75 m; jinak se nepřidá. Ubrané stání přejde do sousedního pruhu do 4 m,
  zbytek je krajnice od 1 m.
- 15. 12.: Montreuil, Avenue de la République: stání u západní obruby doplněno (5 z 8), dva pruhy 2,80 m. Zlín, třída Tomáše
  Bati: beze změny, stín stromů bere model za auta i v okolních řezech. Měření na vzorcích zatím nebylo (běží na stránce, ne
  v `measure_change`); soudce z ortofota auta v pásu spolehlivě nepozná, ověřit okem.
