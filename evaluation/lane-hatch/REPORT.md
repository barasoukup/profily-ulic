# Šrafy a počet pruhů podle šířky (1. 12. 2026)

`?aihatch=1` čte model šraf i pod mapou povrchů (`cut-core.js hatchOnMap`): jen na hlavní silnici (třídy `lanesByWidth`) bez `lanes` v OSM, ortofoto stejně jako odhad, šrafy odečte `lanesByWidth` před dělením 3,75 m.
Test (`hidden.mjs`, `cuts.json`): 55 řezů pod mapou povrchů, kde OSM pruhy počítá (schované a porovnané), 79 vozovek: CZ 19, zbytek Evropy 44 (SK, Vídeň, Flandry, DE, CH, NL, EE, FI), Severní Amerika 16 (Boston, Cambridge, Toronto). Obrázky k nim už v nahrávkách jsou (mapa je tam stahuje pro doplnění plochy), dostahovat se nemuselo nic.
Přesná shoda počtu pruhů podle šířky bez šraf / se šrafami: CZ 10/19 (53 %) / 10/19, zbytek Evropy 28/44 (64 %) / 28/44, Severní Amerika 11/16 (69 %) / 11/16. Šrafy se změnily u 0 vozovek.
Model našel na 74 vozovkách s odečtem šrafy jen na jediné (Tallinn, 1,0 m), jinde 0 m: na hlavních silnicích vzorků šrafy téměř nejsou, nebo je model nevidí.
Dřívější prohry pravidla (z 8 jsou dohledatelné Mostná a Slančíkovej v Nitře, Jána Pavla II. v Prešově, Oudeleeuwenrui v Antverpách; Qormi 305–312 počet podle šířky nemění, ostatní z A/B neznám): model našel 0,0 m šraf, počty se nezměnily (4 a 4 pruhy, 3 a 3, kruháč 2).
Závěr: šrafy nepomáhají, nic dalšího se neladí; zůstává vypnuté.
