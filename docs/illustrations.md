# Ilustrace

Vozidla, mobiliář a ilustrace po městech (pravidla o ilustracích jsou v `CLAUDE.md`).

## Neutrální vozidla a pražské ilustrace (dříve CLAUDE.md)

-  Snímky `evaluation/archive/generic-vehicles/`.
- Pražské ilustrace: tramvaj T3, autobus SOR NB 12 v klasických bílo-červených barvách, mobiliář podle
  Olgoj Chorchoj, domy z boku ve 4 typech. 

## Paříž a Amsterdam (1. 12. 2026)

- Bára 1. 12. 2026: vlastní vozidla MHD tam, kde je aplikace v cizině nejoblíbenější (log od 16. 11.: Paříž 15 relací,
  Amsterdam 8). Kresby `evaluation/city-art-paris-amsterdam/draw.py` (1 jednotka = 1 cm, pohledy a měřítko jako ostatní
  sady: autobus 360 × 360, tramvaj 320 × 600), předlohy a známky kritika v `SOURCES.md` tamtéž, přehled `prehled.png`
  (`render.sh`).
- **Paříž** (`app/public/paris/`): autobus RATP Heuliez GX 337 ELEC v nátěru Île-de-France Mobilités. Tramvaj zůstává
  neutrální (`generic/`): pařížské tramvaje jezdí hlavně po okrajích.
- **Amsterdam** (`app/public/amsterdam/`): tramvaj GVB 15G (CAF Urbos 100, obousměrná: záď je stejné čelo s červenými
  světly) a autobus GVB VDL Citea SLF-120 Electric.
- Zapojení: Paříž a Amsterdam jsou města svých států (`city.js` `STATE_TOWNS` FR a NL, hranice obce z GISCO LAU 2024 v
  `towns-eu.json`, `node tools/build_boundaries.mjs towns eu <LAU.geojson>`); sady `paris` v `countries/FR.js` a
  `amsterdam` v `countries/NL.js`, jinak vše po státu (data, texty, normy, mobiliář). Auta zůstávají ze Streetmixu.
