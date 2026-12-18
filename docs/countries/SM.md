# San Marino (SM)

Stav: větev `italy-agea`, 18. 12. 2026, nenasazené. Přehled všech států: [docs/countries/README.md](README.md).

- Samostatný stát (Bára 18. 12. 2026) s kopií italských pravidel (`countries/SM.js` = `countries/IT.js`, vlastní jen věta o zákoně:
  San Marino má vlastní zákon o silničním provozu, aplikace používá italská pravidla).
- Ortofoto AGEA 2023 (`it-agea2023`, CC BY 4.0), vlastní geoportál San Marina nenalezen (`evaluation/italy/SOURCES.md`, oddíl 6).
- Hranice: díra v hranici Itálie z ISTAT (`tools/build_boundaries.mjs` `san_marino`).
- OSM: Geofabrik výřez nemá a italské díly 77 % San Marina vynechávají: vlastní balík `sm` z výřezu openstreetmap.fr
  (`tools/countries.mjs`, v `osm-tiles.yml` předpona `osmfr/`). Před nasazením spustit workflow OSM tiles se `states=sm`.
- Hledání Photon (`photon-it`, kód SM).
