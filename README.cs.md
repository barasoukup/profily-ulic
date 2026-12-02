# Profily ulic

Příčné profily ulic na jedno kliknutí. Klikněte v mapě na ulici (nebo ji najděte podle adresy) a aplikace z
otevřených dat sestaví profil od fasády k fasádě: z map povrchů měst a států, z ortofota a z OpenStreetMap. Profil
pak můžete upravit (stav, návrh, porovnání), vyexportovat jako SVG, PNG nebo JSON a sdílet odkazem.

**Aplikace běží na https://streetspace.eu/profiles/** (česky https://streetspace.eu/profiles/cs/) · English: [README.md](README.md)

Na konkrétní řez se dá odkázat, například
[Poděbradská](https://streetspace.eu/profiles/#cut=50.103357,14.517910,-99,22.0,22.0).

## Kde to funguje

Jedna stránka pro všechna pokrytá místa; podle místa řezu se mění zdroje dat, pravidla (normy, zákon, značky)
i ilustrace.

- **Evropa:** Česko, Slovensko, Rakousko, Německo, Švýcarsko, Lichtenštejnsko, Polsko, Nizozemsko, Belgie,
  Lucembursko, Francie, Monako, Španělsko, Portugalsko, Itálie, Malta, Kypr, Slovinsko, Estonsko, Litva, Finsko, Dánsko.
- **Jinde:** Washington, New York, San Francisco, Boston, Toronto, Nový Zéland.

Zdroje a pravidla jednotlivých států: [docs/countries/](docs/countries/README.md).

## Jak profil vzniká

1. Řez se vede kolmo na osu ulice z OSM, mimo křižovatky a přechody.
2. **Kde je mapa povrchů** (technická mapa města nebo státu, vektor nebo rastr), šířky vozovky, chodníků, zeleně,
   tramvajového pásu a parkování se čtou z jejích linií a ploch podél řezu.
3. **Kde není**, hledají se hrany na ortofotu podél řezu a malý model AI v prohlížeči (`app/public/ai/street.onnx`,
   asi 5 MB) rozliší vozovku, chodník, zeleň a parkující auta.
4. OSM doplní, co povrchy neřeknou: typ ulice, pruhy a jejich směry, tramvaj, cyklopruhy, parkování, stromy, domy
   a jejich podlaží. Chybějící počet pruhů se odhadne ze šířky vozovky.
5. Co neznají žádná data, se doplní jako odhad (krajnice, stání podle zákona) a v profilu je tak označené.

Podrobná pravidla: [docs/profile-derivation.md](docs/profile-derivation.md).

## Spuštění u sebe

Potřebujete Node.js 22 nebo novější a připojení k internetu.

```bash
node app/server.mjs
```

Pak otevřete http://localhost:5173. Lokální server ukládá odpovědi mapových služeb do `app/cache/`. OSM se bere ze
stejných balíků dlaždic jako na webu (Cloudflare R2), takže nic dalšího není potřeba vyrábět. Pro práci bez sítě
v Česku si dlaždice vyrobte sami: [docs/osm.md](docs/osm.md). Volitelná statická data (otevřená data Prahy,
parkování v Brně…) popisuje [app/README.md](app/README.md); bez nich aplikace víc odhaduje.

Klíče k panoramatu z ulice (Mapy.com) a k některým ortofotům (Dánsko, Nový Zéland) patří do
`app/public/config.local.js`, který git ignoruje; bez nich tyto funkce zůstanou vypnuté.

## Testy

```bash
npm install
npm test
```

spustí kontrolu syntaxe a importů, ESLint a testy v `tests/` (bez sítě, asi minuta); totéž běží před každým
nasazením. Změna odvození profilu se měří na nahraných vzorcích: [docs/measuring.md](docs/measuring.md).

## Jak přispět

Viz [CONTRIBUTING.md](CONTRIBUTING.md) (anglicky): jak je kód uspořádaný, pravidla pro každou změnu, jak přidat
text, přepínač nebo stát a jak změnu změřit.

## Licence a zdroje

- Kód: MIT, © 2026 Bára Soukupová ([LICENSE](LICENSE)).
- Ilustrace: © [Streetmix](https://github.com/streetmix/streetmix), CC BY-SA 4.0; vlastní ilustrace aplikace
  (`app/public/prague/`, vozidla měst…) MIT jako kód.
- Data: © přispěvatelé OpenStreetMap (ODbL 1.0); mapy povrchů, ortofota a další data měst a států podle jejich
  podmínek, čtou se při kliknutí.
- Aplikace zaznamenává jen řezy a použité funkce, bez IP adres a cookies ([logging/README.md](logging/README.md)).

Podrobnosti: [LICENSES-AND-SOURCES.md](LICENSES-AND-SOURCES.md).
