# Propagace mimo Česko: návrhy k probrání (30. 11. 2026)

Podklad na společnou schůzku s Bárou. Nic z toho zatím není rozhodnuté ani zveřejněné.

## Výchozí stav (log 21.–29. 11. 2026)

- Kolem 160–220 řezů denně (23.–27. 11.), skoro všechny z Česka: Brno, Praha, „cesko“.
- Zahraničí: jednotky řezů a návštěv, většinou naše testování (jedna návštěva proskákala 11 států).
  Opravdu cizí jsou nejspíš jen drobnosti z Německa, Dánska a Itálie.
- Zatím propagováno jen česky: Bářin LinkedIn a Facebook.

## A. Co připravit, než to pustíme ven (udělám já)

1. **Náhled odkazu v jazyce čtenáře.** Prohlížeč jazyk pozná sám (`i18n.js`), ale síť (LinkedIn,
   Facebook, Mastodon, Reddit) čte jen statické HTML. Každý sdílený odkaz proto ukáže český náhled
   s dlouhým výčtem 27 států. Návrh:
   - malé vstupní stránky podle jazyka, třeba `streetspace.eu/profily/en/`, `/de/`, `/nl/`, `/pl/`, `/fr/`,
     `/es/`. Každá s vlastním `og:title`, krátkým `og:description` a `og:locale`. Postaví je skript při
     nasazení (jako `tools/build_root_site.mjs`) a pustí aplikaci s `?lang=…`.
   - krátký popis místo výčtu států, třeba „Street cross-sections from facade to facade, built from open
     data. Edit, compare, export.“
   - obrázek `og.png` s ulicí odjinud než z Prahy (třeba Amsterdam nebo Paříž) pro cizí jazyky.
2. **Ukázkové odkazy:** jeden pěkný a ověřený řez za každý stát (`#cut=`), s tramvají, cyklopruhem
   a stromy. Kandidáti k ověření v aplikaci:
   - Amsterdam: Weesperstraat nebo Ferdinand Bolstraat;
   - Gent nebo Antverpy: ulice s tramvají;
   - Krakov: ulice Karmelicka;
   - Paříž: rue de Rivoli (cyklistická proměna, světově známá);
   - Barcelona: Passeig de Sant Joan, superilla;
   - Kodaň: Nørrebrogade;
   - Helsinky: Mannerheimintie;
   - Vídeň: Mariahilfer Straße;
   - Berlín: Karl-Marx-Allee nebo Oranienstraße;
   - New York: Broadway nebo některá avenue s chráněným cyklopruhem.

   Které z nich aplikace sestaví dobře, ověřím, ty slabé vyřadím.
3. **Krátké video (20–30 s) nebo GIF:** klik na ulici → profil → přepnutí na Návrh → porovnání → export.
   Funguje bez textu a v každém jazyce.
4. **Anglický text příspěvku** (návrh níž) a k němu kratší verze pro Mastodon a Bluesky.
5. **Výzva ke kontrole překladu:** 20 jazyků je strojově přeložených. Ve výzvě to otevřeně říct
   a poprosit rodilé mluvčí o opravy (kontaktní formulář). Je to přirozený důvod se ozvat.

## B. Kde to zveřejnit (uděláš ty, pořadí podle očekávaného dosahu)

1. **LinkedIn anglicky:** tvoje síť (GIS, doprava, urbanismus) a hashtagy #urbanism #streetdesign
   #opendata #GIS. Nejvíc lidí z oboru.
2. **Komunita OpenStreetMap:**
   - fórum community.openstreetmap.org, kategorie Showcase;
   - tip do týdeníku weeklyOSM (posílá se formulářem);
   - lidé z OSM budou rádi a pošlou chyby v datech.
3. **Mastodon (en.osm.town, urbanists.social) a Bluesky:** #OpenStreetMap #urbanism #streetdesign
   #cycling.
4. **Reddit:** r/openstreetmap, r/urbanplanning, r/gis. Pravidla o vlastní propagaci se liší, projdu je
   předem a napíšu, kde je to v pořádku.
5. **Místní spolky a lidé v nových státech:** Fietsersbond (NL), ADFC (DE), Radlobby (AT), Kraków Miasto
   Rowerowe (PL), Paris en Selle (FR). Jedna zpráva s ukázkou jejich ulice a prosbou o kontrolu
   překladu.
6. **Streetmix:** komunita kolem Streetmixu (jeho ilustrace používáme). Zmínka nebo poděkování na
   jejich kanálech, slušně, jako na odvozenou práci.
7. **Později:** konference a meetupy, třeba State of the Map, FOSS4G nebo místní OSM setkání. Krátký
   lightning talk.

## C. Návrh anglického příspěvku (LinkedIn)

> I've been building **Profily ulic / Street Profiles**: click any street on the map and get its
> cross-section from facade to facade — sidewalks, trees, parking, bike lanes, tram tracks, traffic
> lanes — built automatically from open data (city surface maps, cadastre, OpenStreetMap).
>
> You can then sketch a redesign, compare it with today's street and export it as an image.
>
> It started in Prague and now covers Czechia, Slovakia, Austria, Germany, Switzerland, the Netherlands,
> Belgium, Poland, France, Spain, Portugal, the Nordic and Baltic countries and a few North American
> cities.
>
> It's free, open source (MIT) and needs no login. Try your own street: https://streetspace.eu/profily/
>
> The interface is machine-translated into 24 languages — if you spot a clumsy phrase in yours, I'd be
> grateful for a note through the contact form.
>
> #urbanism #streetdesign #opendata #OpenStreetMap #GIS

Kratší verze (Mastodon/Bluesky, do 300 znaků):

> Click a street, get its cross-section from facade to facade — built from open data and OSM. Sketch a
> redesign, compare, export. Free & open source, 20+ countries. https://streetspace.eu/profily/
> #urbanism #OpenStreetMap #streetdesign

## Adresa pro zahraničí (Bára 30. 11. 2026: „potřebovaly bychom i jinou část za lomítkem než profily“)

Dnes existuje `streetspace.eu/profile/`, ale jen jako přesměrování přes stránku 404. GitHub u ní vrací
kód 404, takže sítě z ní náhled neudělají vůbec. Návrh:

- **Skutečná vstupní stránka `streetspace.eu/profiles/`** (anglicky, s anglickým náhledem). Pod ní jazykové
  stránky `/profiles/de/`, `/profiles/nl/`, `/profiles/pl/`… s náhledem v daném jazyce (spojuje se s bodem A1).
- Návštěvníka pošle do aplikace (`/profily/?lang=…`) i s řezem v `#cut=`. Aplikace tak zůstává na jednom
  místě a data i odkazy se nezdvojují.
- **Druhá možnost:** aplikace by běžela pod oběma adresami. Řezy sdílené z ciziny by pak zůstaly
  na `/profiles/`, ale web by byl dvakrát větší a každá změna cest by se musela hlídat na dvou místech.
- Tlačítko Sdílet by v cizím jazyce mohlo dávat odkaz `/profiles/<jazyk>/#cut=…`. Náhled sdíleného
  řezu by pak byl v jazyce toho, kdo sdílí.
- Jiná jména, než je `profiles`: `streets`, `cross-sections`, `street-profiles`. Doporučuji `profiles`: je krátké,
  odpovídá názvu „Street Profiles“ a navazuje na dnešní `/profile/`, které by se přesměrovalo sem.

### Varianta B (Bára 30. 11. 2026): aplikace jen na `/profiles/`, `/profily/` jako přesměrovač

Je jednodušší než varianta s dvěma adresami a doporučuji ji. Podmínky:

- **Staré odkazy fungují dál.** `/profily/#cut=…`, `?city=…` i podcesty (`brno/…`) se přesměrují na
  `/profiles/` se vším za adresou. Stejně jako dnes `/profile/` a `barasoukup.github.io/profily-ulic/`
  (`tools/build_root_site.mjs`).
- **`/profily/` stačí jako přesměrování přes 404** (jako dnes `/profile/`): návštěvníkům funguje. Skutečná
  stránka by pomohla jen náhledu nově sdíleného odkazu `/profily/` a přechodu ve vyhledávačích. Česky se
  bude sdílet `/profiles/cs/` s českým náhledem. Už sdílené příspěvky si náhled drží. (Bára 30. 11. 2026:
  není to podmínka.)
- **`/profiles/` bude mít anglický náhled.** Pod ním budou jazykové stránky (`/profiles/de/` a další) se svým
  náhledem.
- **Uložené profily a nastavení se neztratí:** úložiště prohlížeče patří doméně, ne cestě.
- **Log a Worker beze změny.** Worker hlídá jen doménu a řez z jakékoli cesty na `streetspace.eu` bere.
- **Adresa na GitHubu** (Bára ji sdílela nejvíc): `barasoukup.github.io/profily-ulic/<cesta>` vrací přes
  GitHub 301 na `streetspace.eu/<cesta>` a odtud skript pošle návštěvníka do aplikace. Ověřeno
  30. 11. 2026: `/profily-ulic/?mesto=brno#rez=…` i `/profily-ulic/profile/#cut=…` skončí správně
  v `/profily/`. Ve variantě B povede stejný řetěz do `/profiles/`. Před nasazením ji otestovat stejnými
  odkazy (kořen, `?mesto=`, `#rez=`, `#cut=`, `profile/`, `profily/`) a přidat je do `tests/root-site.test.js`.
  Pozor na náhled: odkaz na GitHub sítě sledují až na kořen `streetspace.eu/`. Ten má dnes jen
  `noindex` bez `og:` značek, takže nově sdílený odkaz na GitHub nemá obrázek. Kořen by měl dostat český
  náhled jako `/profily/`.
- Co se změní: `APP` v `build_root_site.mjs`, `build_site.mjs`, `pages.yml`, `og:url` v `index.html`,
  `logging/reports.mjs` (odkaz na řez), testy (`root-site`, `errors`, `logging`), `CLAUDE.md`, `README.md`, docs.

## D. K rozhodnutí na schůzce

- Které kanály a v jakém pořadí (doporučuji LinkedIn EN → OSM fórum a weeklyOSM → Mastodon).
- Jestli dělat vstupní stránky podle jazyka (bod A1). Bez nich bude každý odkaz mimo Česko vypadat
  česky. Doporučuji ano, je to malá úprava při nasazení.
- Jestli se nasadí nenasazené státy z větví (podle `CLAUDE.md` je většina „nenasazené“, i když je web
  už má). Ověřit, co přesně na webu běží, než to slíbíme v textu.
- Anglické jméno aplikace v příspěvku: „Street Profiles“? Ve všech jazycích zůstává „Profily ulic“.
- Jestli sledovat, odkud lidé přišli (třeba `?src=linkedin` v odkazu). Dnes log zdroj nezaznamenává.
  Šlo by to přidat jako vypínač v `flags.js`.

## E. Posudek Fable (30. 11. 2026), k probrání

- **Proti našemu rozhodnutí:** `/profily/`, kořen i `/profile/` mají být skutečné stránky (kód 200, český náhled,
  canonical na novou adresu). Přes 404 jen podcesty. Důvod: `/profily/` nese dnešní návštěvnost a zpětné
  odkazy, Google by ji vyřadil a nic nepřenesl.
- **Jméno adresy:** `profiles` anglicky zní jako uživatelské účty. Obor říká „street section“
  či „cross-section“. Rozhodnout před přesunem, adresa je natrvalo.
- **Jazykové stránky jako plná aplikace,** ne přesměrovač: `index.html` pro každý jazyk s přeloženou
  hlavičkou, `<base href>`, vlastní canonical a `og:url` a hreflang mezi nimi.
- **Náhled konkrétního řezu nejde** (`#cut=` se k síti nedostane). Sítě náhledy ukládají, takže značky
  musí být hotové před prvním příspěvkem. Ověřit v LinkedIn Post Inspectoru a Facebook Sharing Debuggeru.
- **Opravit anglický příspěvek:** z Nordic jsou jen FI a DK, strojově je přeloženo 20 z 24 jazyků,
  Itálie jen zčásti. Říct předem, že mimo města s mapou povrchů je profil odhad.
- **Zátěž cizích služeb** (WMS a WFS úřadů, Photon, Mapy.com, Dataforsyningen) při vlně z Redditu nebo
  Hacker News. Hacker News až nakonec.
- **Měření:** `?src=` (po zalogování z adresy smazat), počet návštěv i bez řezu, cíl číslem, třeba
  30 cizích řezů denně po měsíci.
- **Streetmixu napsat předem** a ověřit uvedení CC BY-SA v exportu PNG a SVG.
- **Další kanály:**
  - příbuzné projekty: osm2streets a A/B Street (Dustin Carlino), SNMan a E-Bike City (ETH),
    Straßenraumkarte Neukölln, StreetComplete;
  - Robin Lovelace (Leeds), `CITATION.cff` a DOI na Zenodu;
  - instituce: ECF, Eltis, POLIS, Dutch Cycling Embassy, GDCI/NACTO;
  - OSM: deník na osm.org, stránka na wiki, národní kategorie fóra. Háček: zmapujte `width`, `sidewalk`
    a `parking:*` a vaše ulice se zpřesní.
- **Anglické README s GIFem**, ukázkové řezy hlídat testem (pondělní obnova OSM je může rozbít).
- **Dvě vlny:**
  - do 15. 12. potichu komunita OSM;
  - 18. 12.–5. 1. nic;
  - 12.–14. 1. hlavní vlna (LinkedIn EN, Reddit, spolky);
  - spolkům psát jejich jazykem, až rodilý mluvčí projde aspoň de, nl, fr a pl.

## Rozhodnuto (Bára 30. 11. 2026)

1. Anglické jméno v příspěvcích: **Street Profiles**.
2. Kanály: Bára by chtěla všechno najednou (k doladění: viz odpověď o vlnách).
3. Zdroj návštěvy (`?src=`): zatím ne.
4. Před zveřejněním ověřit, které státy na webu opravdu běží; slibovat jen ty.
5. Obrázek náhledu: česká ulice zůstává i pro cizí jazyky; přeložit jen texty v obrázku (`tools/build_og.mjs`).
   Dnešní `og.png` má navíc „z technických map“, podle pravidla má být „mapa povrchů“.

## Skromná verze (Bára 30. 11. 2026: „není to mega projekt“, velký dosah nečeká)

Žádné vlny ani dvouměsíční plán. Jen to, bez čeho by sdílení vypadalo špatně, pak to Bára pošle ven:

1. Přesun na `/profiles/`, staré adresy přesměrovat (malé skutečné stránky, je to pár souborů navíc),
   náhled v jazyce (`og.png` přeložený, krátký popis), test řetězu z GitHubu.
2. Ověřit, které státy na webu běží, a podle toho opravit anglický příspěvek.
3. Pár ukázkových řezů do příspěvku.

Potom LinkedIn anglicky a příspěvek na fóru OSM, ostatní (Mastodon, Reddit, spolky, video) jen když
bude chuť. Zbytek oddílu E je zásobník nápadů, ne plán.
6. Adresa: **`streetspace.eu/profiles/`** (Bára 30. 11. 2026; „street section“ je dvojznačné, může být i úsek ulice).
   `/profily/`, kořen a `/profile/` jsou skutečné stránky s náhledem, které přesměrují.
   K sjednocení: aplikace se anglicky jmenuje „Street Profile“ (jednotné číslo), v příspěvku „Street Profiles“.

## Hotovo 30. 11. 2026
- Přesun na `/profiles/` (varianta B se skutečnými stránkami `/profily/`, `/profile/`, kořen), stránky jazyků
  `/profiles/<jazyk>/` s náhledem v jazyce, anglický náhled aplikace (`tools/build_root_site.mjs`, testy root-site a build-site).
- Zbývá: obrázek náhledu v jazycích (`tools/build_og.mjs`, dnes české texty v `og.png`), ukázkové řezy, text příspěvku.

## Příspěvky (připraveno 1. 12. 2026)

### Ukázkové řezy (ověřené na webu 1. 12. 2026)
- Paříž, rue de Rivoli: cyklostezky v obou směrech, pruh BUS (po opravě 30. 11.–1. 12.)
  https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122
- Amsterdam, Ferdinand Bolstraat: tramvaj v obou směrech, zeleň, cihlové domy
  https://streetspace.eu/profiles/#cut=52.354253,4.890572,-14.3,22.0,22.0,613562998
- Washington, New York Avenue NW (Bára 1. 12.: hezký, ověřeno na webu): stezka, stání, pruhy, DDOT
  https://streetspace.eu/profiles/#cut=38.899555,-77.031511,66.4,22.0,22.0,74100353
- New York, 2nd Avenue: Bára 1. 12.: profil je špatně, z příspěvků vyřazeno (do backlogu, až bude jasné co)
  https://streetspace.eu/profiles/#cut=40.728295,-73.987892,29.2,22.0,22.0,1021949725
- Praha, Vinohradská: tramvaje, stání
  https://streetspace.eu/profiles/cs/#cut=50.077336,14.439984,-76.2,22.0,22.0,141563532
- Praha, Poděbradská (z README)
  https://streetspace.eu/profiles/cs/#cut=50.103357,14.517910,-99,22.0,22.0
- Nevhodné teď:
  - Vídeň (mapa povrchů 1. 12. neodpovídala, profil byl jen odhad);
  - Kodaň (ortofoto Dataforsyningen odmítá token webu, 401).

### LinkedIn (anglicky; Bára 1. 12.: jen anglicky, věcně, navázat na příspěvky z 10. a 17. 11.: Praha, pak celé Česko)
> Two weeks ago I wrote here that Street Profiles (Profily ulic) work across Czechia: click a street on the map
> and it draws the cross-section from façade to façade.
>
> Since then the app has crossed the border. It now also works in much of Europe and a few American cities.
>
> What it uses abroad. Every country publishes its data differently, so each one needed its own sources. Where a city has a surface map
> (Paris, Amsterdam, Vienna, Washington…), the widths are measured. Elsewhere they are estimated from orthophotos and
> OpenStreetMap, and the app marks them as an estimate. Traffic signs follow each country's rules.
>
> English interface. The app now speaks English, so you can send it to colleagues abroad.
>
> A few streets to try:
> Rue de Rivoli, Paris: https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122
> Ferdinand Bolstraat, Amsterdam: https://streetspace.eu/profiles/#cut=52.354253,4.890572,-14.3,22.0,22.0,613562998
> New York Avenue, Washington: https://streetspace.eu/profiles/#cut=38.899555,-77.031511,66.4,22.0,22.0,74100353
>
> New address: https://streetspace.eu/profiles/ (the old link still works)
>
> If you know someone abroad who cares about streets, feel free to pass it on. And if a street comes out wrong,
> I'd be glad to hear about it.
>
> #streetdesign #urbanism #OpenStreetMap #opendata #GIS

### Mastodon (do 500 znaků, odkaz se počítá za 23; tenhle má 488)
> Street Profiles: click any street on the map and get its cross-section from façade to façade: pavements, trees,
> parking, cycle tracks, tram tracks, traffic lanes. Built from city surface maps, orthophotos and OpenStreetMap. Then
> sketch a redesign, compare it with today, export it.
>
> Free, open source, no login. 20+ countries, 24 languages.
>
> Rue de Rivoli, Paris: https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122
> Your street: https://streetspace.eu/profiles/
>
> #urbanism #OpenStreetMap #streetdesign #cycling #opendata #GIS

### Bluesky (297 z 300 znaků; Bára 1. 12.: věcně, bez počtu jazyků, nepsat, že funguje všude)
> Street Profiles: click a street on the map to get its cross-section from façade to façade, from surface maps and
> #OpenStreetMap. You can sketch a redesign too.
>
> Started in Prague, now also in much of Europe and a few American cities.
>
> streetspace.eu/profiles
>
> #streetdesign #urbanism #cycling #GIS

Kartu odkazu přidá Bluesky po vložení adresy (anglický náhled `/profiles/`).

### Česky (LinkedIn, Facebook)
> Profily ulic teď umí i mimo Česko: Slovensko, Rakousko, Německo, Švýcarsko, Nizozemsko, Belgii, Polsko, Francii,
> Španělsko, Portugalsko, Slovinsko, Pobaltí, Finsko, Dánsko, Kypr, Maltu, část Itálie a k tomu Washington, New York,
> San Francisco, Boston a Toronto. Klikněte na ulici a dostanete příčný profil od fasády k fasádě z map povrchů měst,
> ortofot a OpenStreetMap. Pak ho můžete překreslit, porovnat se stavem a uložit jako obrázek.
>
> Zkuste třeba rue de Rivoli v Paříži, kde jsou cyklostezky v obou směrech a pruh BUS:
> https://streetspace.eu/profiles/cs/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122
>
> Česky: https://streetspace.eu/profiles/cs/ · anglicky: https://streetspace.eu/profiles/
> Budu ráda, když to pošlete dál známým v zahraničí. Rozhraní mluví 24 jazyky a oprava strojového překladu od rodilého
> mluvčího se vždycky hodí.

### Fórum OSM (community.openstreetmap.org, kategorie Showcase; anglicky, Markdown)
Název: **Street Profiles: cross-sections of streets from OSM and open city data**

> Hi all,
>
> I'd like to share a web app I've been working on: [Street Profiles](https://streetspace.eu/profiles/). You click a
> street on the map and it draws the cross-section from façade to façade: sidewalks, trees, parking, cycle tracks, tram
> tracks, bus and traffic lanes.
>
> **How it uses OSM.** Where a city publishes a surface map (Paris, Amsterdam, Vienna, Washington, Prague…), the
> widths come from it and OSM says what each part is: `lanes`, `lanes:forward/backward`, `lanes:bus` and `bus:lanes`,
> `cycleway:*`, `parking:*`, `sidewalk:*`, `oneway`, `embedded_rails`, tram tracks, buildings and their levels. Elsewhere
> the widths are estimated from orthophotos and OSM, and the app marks them as an estimate. The OSM data comes from our
> own extract, refreshed weekly (no Overpass load).
>
> **What it's good for in mapping.** It shows your tagging as a section across the street, so missing or outdated tags
> stand out. On 1st Avenue in New York, for example, the parking between the cycle track and the traffic lanes
> isn't tagged, so the app draws it as an unused strip. Every part says where it came from, and there is a link to fix
> the data.
>
> It started in Czechia and now covers much of Europe and a few American cities. Some streets to try:
> - [Rue de Rivoli, Paris](https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122)
> - [Ferdinand Bolstraat, Amsterdam](https://streetspace.eu/profiles/#cut=52.354253,4.890572,-14.3,22.0,22.0,613562998)
> - [New York Avenue, Washington](https://streetspace.eu/profiles/#cut=38.899555,-77.031511,66.4,22.0,22.0,74100353)
>
> The code is open source (MIT). I'd be glad for any feedback, especially streets where the profile comes out wrong
> or tags the app reads badly.

### weeklyOSM (tip; posílá se přes jejich web, „Your contribution“ / e-mail podle aktuálního návodu na weeklyosm.eu)
> Street Profiles (https://streetspace.eu/profiles/) draws a street's cross-section from façade to façade with one
> click, from city surface maps, orthophotos and OSM tags (lanes, bus lanes, cycleways, parking:*, sidewalks, tram
> tracks). It covers much of Europe and a few American cities; open source (MIT). By Bara Soukup.

### Reddit (pravidla skupin nešly načíst, Reddit blokuje automatické čtení: před odesláním je Bára projde v postranním panelu skupiny)
Obecně: textový příspěvek (ne jen odkaz), vlastní účet s historií, odpovídat na komentáře, jedna skupina denně.

**r/openstreetmap** (nejvstřícnější; nadpis):
*A tool that turns OSM street tagging into a cross-section, façade to façade*
> Click a street and Street Profiles draws its cross-section: sidewalks, trees, parking, cycle tracks, tram tracks,
> bus and traffic lanes. Widths come from city surface maps where they exist (Paris, Amsterdam, Vienna, Washington,
> Prague…), otherwise from orthophotos; what each strip is comes from OSM tags (`lanes`, `lanes:bus`, `cycleway:*`,
> `parking:*`, `sidewalk:*`…). It's a quick way to see missing tags: on 1st Avenue in NYC the untagged parking shows
> up as an unused strip.
>
> Covers much of Europe and a few US cities. Free, open source (MIT), no login: https://streetspace.eu/profiles/
>
> Example: [Rue de Rivoli, Paris](https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122).
> Feedback on how it reads tags is very welcome.

**r/gis** (technický úhel; nadpis):
*Street cross-sections from open data: combining city surface maps, orthophotos and OSM*
> A side project: click a street and get its cross-section from façade to façade. The interesting part was combining
> sources that differ by country: municipal surface/planimetric maps where available (Paris's Plan de voirie,
> Amsterdam, Vienna, DC, NYC planimetrics, Czech technical maps), national orthophotos (WMS/WMTS) for an estimate
> elsewhere, and OSM for what each strip is. Every strip says which source it came from.
>
> Runs in the browser, OSM from our own vector tiles (no Overpass), open source (MIT):
> https://streetspace.eu/profiles/ (example: [New York Avenue, Washington](https://streetspace.eu/profiles/#cut=38.899555,-77.031511,66.4,22.0,22.0,74100353))
>
> Happy to talk about the data side.

**r/urbanism** (úhel: kolik místa ulice komu dává; nadpis):
*How much of your street goes to cars? A tool that measures it from façade to façade*
> Street Profiles draws a street's cross-section from open data and shows the share of space for walking, cycling,
> transit, moving and parked cars, and greenery. You can then sketch a redesign next to today's street and compare.
>
> Example: [Rue de Rivoli, Paris](https://streetspace.eu/profiles/#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122),
> after its cycle tracks. Covers much of Europe and a few US cities, free and open source:
> https://streetspace.eu/profiles/
>
> Where a city publishes no surface map the widths are only an estimate; the app says so.

Nedoporučuji: r/urbanplanning (pro odborníky, vlastní projekty obvykle maže), r/fuckcars (velký dosah, ale hlavně memy;
jen kdyby se ozval někdo jiný).

### Zveřejněno 1. 12. 2026
- Bluesky (https://bsky.app/profile/barasoukup.bsky.social/post/3n3lx5g3v2k2g), LinkedIn anglicky (navazuje na české
  příspěvky z 10. a 17. 11.), Reddit (r/openstreetmap, r/urbanism se Sokolskou v Praze:
  `#cut=50.070461,14.429460,-2.9,22.0,22.0,218783674`, autům 67 % ulice).
- Také Mastodon (účet na pirati.cz) a fórum OSM. Čeká: tip pro weeklyOSM (den či dva po vlákně na fóru, s odkazem na něj).
