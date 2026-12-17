# Austrálie – Melbourne: zpráva (17. 12. 2026, větev `australia`)

## Náhodný vzorek (`ab/run.mjs`, výsledky `ab/cuts.json`)

40 náhodných bodů v hranici města, každý čtyřikrát: s mapou, bez mapy (`?melbourne=0`), bez registru stání (`?melbournepark=0`) a s `?off=baylanes`.

- **Mapa povrchů se použila v 19 řezech ze 40** (16 z nich na pojmenovaných ulicích). Zbytek jsou rampy dálnice, přístav, parky, vnitrobloky a soukromé cesty, které mapa města nemá; tam je odhad z OSM s poznámkou.
  Z pojmenovaných veřejných ulic chybí v mapě jeden úsek, St Kilda Road u −37,8353 144,9749 (v datech je tam mezera).
- **Šířka vozovky (medián 16 pojmenovaných ulic): s mapou 11,1 m, z OSM 5,5 m.** OSM tu většinou nemá šířky ani stání a odhad dá dva pruhy po 2,75 m.
- Registr stání změnil profil v 10 z 19 řezů.
- `baylanes` nezměnil v tomto vzorku nic. Pomáhá na La Trobe Street, kde OSM počítá do `lanes=2` i pruh s kolejemi.

**Co to neříká:** správnost neposoudil nikdo nezávislý. Není ortofoto, proti kterému by se univerzální měření (`docs/measuring.md`) dalo udělat, a fotky z ulice jsem neporovnával.

## Stromy, mobiliář, zahrádky a sčítání budov (`ab/street.mjs`, výsledky `ab/street.json`)

29 řezů s mapou povrchů, s novými daty a bez nich: věci v profilu se změnily ve 13, údaje o domech v 17.
Počet podlaží z OSM má přednost: sčítání počítá celou nemovitost (Fawkner Street: věž 101 podlaží, na fasádě podnož o třech).
Místo zahrádky je odhad: město zná jen adresu a počet míst, ne kde stoly stojí. Značky a osvětlení nepoužité, důvody v `SOURCES.md`.

## `?off=baylanes` (společný kód, `derive/lanes.js`)

Místo k stání z registru přímo u řezu má přednost před počtem pruhů z OSM: pruh mu ustoupí. `tools/measure_change.mjs`: 673 řezů ve třech vzorcích beze změny.
Týká se jen měst s registrem (Paříž, Melbourne).

Kontrolní sada (47 řezů) hlásí 2 změněné (Podbabská v Praze, Prokopa Veľkého v Bratislavě). Stejně je hlásí i výchozí commit bez této větve, s Austrálií nesouvisí.

## Recenze 17. 12. 2026 a opravy

Recenze 27 řezů našla pět vad, které bránily nasazení; všechny se potvrdily a jsou opravené. Měřeno na řezech z recenze:

| Vada | Místo | Oprava |
|---|---|---|
| Polovina ulice za hranicí města jako trávník | Nicholson Street, St Kilda Road | celý řez je odhad z OSM |
| Tramvaje jezdily vpravo | všechny dvoukolejné trati | `?off=tramleft` (i Nový Zéland, Malta, Kypr) |
| Podzemní nástupiště na ulici | La Trobe Street u Melbourne Central | `?off=platformbelow` |
| Falešné varování o křižovatce | Swanston Street, Collins Street | popis jen u vozovek |
| Strom vymazal úzký chodník | Wight Street | `?off=walktree` |
| Těleso pod 5 m mělo jednu kolej | Royal Parade | `?off=bedtracks` |
| Třetí tramvaj vedle tělesa | Collins Street | `?off=bedshift` |

Sdílené změny dohromady (`tools/measure_change.mjs`, všech pět vypínačů naráz): 673 řezů ve třech vzorcích beze změny, kontrolní sada stejná jako u výchozího commitu.
Po sloučení s `main` (c28b5cb4) přeměřeno se stejným výsledkem. `?off=mediantree` (strom na dělicím pásu stojí na něm, dřív se vynechal) změnil 3 řezy ze 673, v každém jen přibyl strom z dat (Vídeň, Lucemburk, Remich).
Vzorky nemají žádný řez z Nového Zélandu, Malty ani Kypru, tam `tramleft` hlídá jen test.

## Zvláštnosti Melbourne v kódu (`towns/australia.js`)

- Cyklostezka za ostrůvkem je v mapě kus vozovky; stezku z ní dělá OSM (`islandTracks`).
- Obruba patří k tomu, co je za ní; mezi dvěma vozovkami je od 0,2 m dělicí pás (`kerbs`).
- Mezera do 2 m mezi chodníkem a domem je chodník (`pavedGaps`). V centru je volná plocha u domů dlažba, pokud tam OSM nemá park nebo trávu (`forecourts`); jinde zůstává zelení, což u zpevněného dvora nemusí sedět.
- Tramvajové těleso širší než 16 m pod středem řezu je příčná ulice, tedy křižovatka. Popis „Intersection of…“ se bere jen u vozovek: tělesa ho mají po celých blocích.
- Kde mapa končí uprostřed ulice na hranici města, je celý řez odhad z OSM (`cutByBoundary`).
- Štěrk (Granitic Gravel, Crushed Rock) a mulč na dělicím pásu, pásu u chodníku i na chodníku jsou volné povrchy (`LOOSE`); trávník, záhony a „Unmade“ zůstávají zelené.
- Plochy z mezer mapy jsou označené jako odhad, ne jako změřené (`gapsGuessed`).
- Vozovka 1,2–2,2 m mezi dělicí obrubou a chodníkem je cyklostezka (`kerbedTracks`).
- Registr stání nepokrývá každou obrubu: kde místo nemá a OSM stání uvádí, platí OSM (`kerbRegisterOpen`).
- Dotazy se zaokrouhlují na mřížku asi 50 m, takže malé posunutí řezu se znovu neptá; vyčerpaný denní limit (429) se neopakuje.

## Známé nedostatky

- Drummond Street (Carlton): trávníkový střed je v řezu rozdrobený pěšinami a u krajního pruhu vyšla cyklostezka tam, kde má OSM cyklopruh.
- Queensberry Street u −37,8032 144,9507: u ústí uličky krajnice 8,25 m a bez chodníku na jedné straně.
