# Vozidla MHD Paříže a Amsterdamu: předlohy a rozměry

Vlastní kresby (`draw.py`, 1 jednotka = 1 cm; `python3 draw.py` zapíše `app/public/paris/` a `app/public/amsterdam/`,
`./render.sh` přehled `prehled.png` vedle Vídně a neutrálních vozidel). Podle fotek jen jako předloh, nic neobkresleno.
Nátěry jen barvami a pruhy: bez log, nápisů dopravců a čísel vozů; na tabuli číslo linky, cíl jen proužky. Fotky
nejsou v repozitáři (licence autorů), jen jejich jména na Wikimedia Commons.

| Vozidlo | Rozměry (šířka × výška) | Fotky (Wikimedia Commons, `File:`) |
|---|---|---|
| Paříž, autobus RATP: Heuliez GX 337 ELEC v nátěru Île-de-France Mobilités (bílá střecha, stříbrná skříň, světle modrý pás pod oknem, modrý panel zádi) | 2,55 × asi 3,3 m s bateriemi na střeše | Heuliez GX 337 ELEC 2021 RATP IDF Mobilités.jpg (čelo); Bus Heuliez GX 337 Électrique livrée Ratp Île de France mobilités.jpg (záď); Heuliez GX 337 E - ligne 92 RATP.jpg (bok) |
| Amsterdam, tramvaj GVB 15G (CAF Urbos 100), obousměrná | 2,40 × asi 3,4 m | (NLD-North Holland) GVB CAF Urbos 100 No.3065 19 2025-06-02.jpg (čelo); GVB 15G-tram (Urbos) 3028 06-12-2021.jpg (konec s červenými světly); GVB 15G op lijn 5 - Beethovenstraat.jpg; CAF Urbos GVB Amsterdam type 15G.jpg |
| Amsterdam, autobus GVB VDL Citea SLF-120 Electric | 2,55 × asi 3,3 m | GVB VDL Citea SLF-120 Electric 1953 06-12-2021.jpg (čelo); GVB VDL Citea SLF-120 Electric 1952 06-12-2021.jpg (bok); GVB 1101-a.JPG (záď dieselové SLF-120 se stejnou skříní) |

## Nekresleno
- Pařížská tramvaj: jezdí hlavně po okrajích (T3 po bulvárech maréchaux), zůstává neutrální `generic/`.
- Trolejbusy ani jedno město nemá.

## Nejistá podoba
- Záď amsterdamského autobusu podle dieselového vozu (elektrický zezadu na Commons nebyl).
- Rozměry výšek odhadem z fotek (nad bateriemi a krytem střechy).

## Postup
Tři kola s kritikem (samostatný agent Sonnet, viděl kresby vedle fotek a stávajících sad, sám nekreslil). Známky čelo / záď
(5 = bez chyby):

| Vozidlo | 1. kolo | 2. kolo |
|---|---|---|
| Paříž, autobus | 3 / 2 | 3,5 / 3,5 |
| Amsterdam, autobus | 3,5 / 3 | 4 / 4 |
| Amsterdam, tramvaj 15G | 3,5 / 3,5 | 4 / 4 |

Ve 3. kole opraveno po 2. kole (tmavší nárazník s hrotem a menší zrcátka v Paříži, zaoblený modrý panel zádi, obrys střešního
krytu a menší větrací skříňka v Amsterdamu), už bez dalšího posouzení. Některé rady kritika neodpovídaly fotkám (modrý lem
tramvaje stoupá do rohů už od 2. kola), ty zůstaly bez změny.

Na localhostu (`?osm=r2`) řez rue de Rivoli (`#cut=48.862538,2.336093,-64.5,22.0,22.0,192222122`) kreslí v pruhu BUS
pařížský autobus a řez Ferdinand Bolstraat (`#cut=52.354253,4.890572,-14.3,22.0,22.0,613562998`) amsterdamské tramvaje.
