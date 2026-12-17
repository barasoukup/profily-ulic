# Austrálie (Melbourne): zdroje (17. 12. 2026)

Zatím jen City of Melbourne (střed a čtvrti kolem, ne celá metropole). Zbytek Austrálie je uzavřený (`closed_au`): státy jen z OSM nepouštíme (Bára 5. 12. 2026).

Portál města `data.melbourne.vic.gov.au`, Opendatasoft API 2.1, bez klíče, CORS `*`, **CC BY 4.0**. Na řez tři dotazy.

| Data | Sada | Použití | Vypínač |
|---|---|---|---|
| Mapa povrchů: vozovky, chodníky, obruby, žlábky, ostrůvky, tramvajová tělesa s materiálem | `road-segments-with-surface-type` | plochy řezu | `?melbourne=0` |
| Půdorysy budov 2023 s výškou střechy a terénu | `2023-building-footprints` | konec profilu, podlaží (OSM `building:levels` má přednost) | `?melbournehouse=0` |
| Registr míst k stání (29 053 bodů, 1 412 úseků) | `on-street-parking-bays` | u které obruby se stojí a jak | `?melbournepark=0` |
| Hranice státu a města | OSM | stát a město řezu | |
| OSM | Geofabrik `victoria`, balík `au_mel` (6,8 MB) | všechno ostatní | |

**Ortofoto není.** Dlaždice Vicmap (Victoria) jsou placené. Snímek města z roku 2020 (`2020-aerial-imagery-true-ortho`) je jen soubor o 49 GB, ne služba (Bára 17. 12. 2026: nepoužít).

Registr stání: popis sady upozorňuje, že se parkovací systém mění a sada může vypadnout. Pak stání odhadne aplikace podle OSM a zákona.
Pokrývá i obytné ulice (Henderson Street 22 míst, Hall Street 53), proto obruba bez místa znamená, že se tam nestojí.

Značky: 17 kreseb z Wikimedia Commons, public domain (`signs-licence.json`). Normy: `NORMS.md`.
