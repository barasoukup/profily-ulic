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

## Zvláštnosti Melbourne v kódu (`towns/australia.js`)

- Cyklostezka za ostrůvkem je v mapě kus vozovky; stezku z ní dělá OSM (`islandTracks`).
- Obruba patří k tomu, co je za ní; mezi dvěma vozovkami je od 0,3 m dělicí pás (`kerbs`).
- Mezera do 2 m mezi chodníkem a domem je chodník (`pavedGaps`). V centru je volná plocha u domů dlažba, pokud tam OSM nemá park nebo trávu (`forecourts`); jinde zůstává zelení, což u zpevněného dvora nemusí sedět.
- Tramvajové těleso širší než 16 m pod středem řezu je příčná ulice, tedy křižovatka.

## Známé nedostatky

- Drummond Street (Carlton): trávníkový střed je v řezu rozdrobený pěšinami a u krajního pruhu vyšla cyklostezka tam, kde má OSM cyklopruh.
- Queensberry Street u −37,8032 144,9507: u ústí uličky krajnice 8,25 m a bez chodníku na jedné straně.
- Volné povrchy (Granitic Gravel, Crushed Rock, Mulch) se kreslí jako zeleň; převést na nové volné povrchy, až budou v hlavní větvi.
