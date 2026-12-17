# Austrálie (Melbourne): zdroje (17. 12. 2026)

Zatím jen City of Melbourne (střed a čtvrti kolem, ne celá metropole). Zbytek Austrálie je uzavřený (`closed_au`): státy jen z OSM nepouštíme (Bára 5. 12. 2026).

Portál města `data.melbourne.vic.gov.au`, Opendatasoft API 2.1, bez klíče, CORS `*`, **CC BY 4.0**. Na řez nejvýš osm dotazů (sítě další jeden, až po zapnutí), každý asi 0,5 s. Portál dovolí 10 000 dotazů denně (hlavička `X-RateLimit-Limit`; podle čerpání zřejmě na jednu adresu, v dokumentaci neověřeno).

| Data | Sada | Použití | Vypínač |
|---|---|---|---|
| Mapa povrchů: vozovky, chodníky, obruby, žlábky, ostrůvky, tramvajová tělesa s materiálem | `road-segments-with-surface-type` | plochy řezu | `?melbourne=0` |
| Půdorysy budov 2023 s výškou střechy a terénu | `2023-building-footprints` | konec profilu, podlaží (OSM `building:levels` má přednost) | `?melbournehouse=0` |
| Registr míst k stání (29 053 bodů, 1 412 úseků) | `on-street-parking-bays` | u které obruby se stojí a jak | `?melbournepark=0` |
| Stromy (82 064) | `trees-with-species-and-dimensions-urban-forest` | body vedle stromů z OSM | `?melbournepoints=0` |
| Mobiliář (lavičky, stojany na kola, sloupky, truhlíky) | `street-furniture-…` | totéž | `?melbournepoints=0` |
| Kavárny s místy venku (sčítání CLUE 2025) | `cafes-and-restaurants-with-seating-capacity` | zahrádka u fasády na ulici z adresy (odhad místa) | `?melbournecafe=0` |
| Budovy ve sčítání CLUE 2025 (14 137) | `buildings-with-name-age-size-…` | podlaží (až po OSM), rok stavby, užití | `?melbournefloors=0` |
| Dešťová kanalizace s průměrem (17 242 úseků) | `drainpipes` | sítě pod zemí, obvyklá hloubka (výšky má jen 1 012 a v různých jednotkách) | |
| Hranice státu a města | OSM | stát a město řezu | |
| OSM | Geofabrik `victoria`, balík `au_mel` (6,8 MB) | všechno ostatní | |

**Prohlédnuté a nepoužité:**
- `street-lights-with-emitted-lux-level`: mřížka naměřených luxů, ne lampy. `feature-lighting`: dekorativní nasvícení. Pouliční lampy zůstávají z OSM.
- `sign-panels-non-parking` (26 827): rychlost na značce se neshoduje s OSM ve 267 z 1 063 případů a doplnila by jen asi 97 úseků ulic. Zákazy stání v sadě nejsou.
- Splašková kanalizace, voda, plyn a elektřina na portálu nejsou.

**Ortofoto není.** Dlaždice Vicmap (Victoria) jsou placené. Snímek města z roku 2020 (`2020-aerial-imagery-true-ortho`) je jen soubor o 49 GB, ne služba (Bára 17. 12. 2026: nepoužít).

Registr stání: popis sady upozorňuje, že se parkovací systém mění a sada může vypadnout. Pak stání odhadne aplikace podle OSM a zákona.
Pokrývá i obytné ulice (Henderson Street 22 míst, Hall Street 53), proto obruba bez místa znamená, že se tam nestojí.

Značky: 17 kreseb z Wikimedia Commons, public domain (`signs-licence.json`). Normy: `NORMS.md`.
