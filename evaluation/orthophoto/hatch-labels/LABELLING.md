# Značení šraf, stání a aut (pro přeučení modelu, Bára 27. 11. 2026)

Obrázky dělá `make.mjs images` do `data/img/<id>.png` (seznam `data/index.json`). Ulice vede shora dolů (±15 m podél
řezu), napříč zleva doprava, **20 px = 1 m** v obou směrech, výška vždy 600 px. Bílé čárky nahoře, dole a vlevo:
krátká každý metr, dlouhá každých 5 m. Nic jiného na obrázku není.

Zvětšovátko: `node evaluation/orthophoto/label.mjs zoom <png> <x0> <x1> <y0> <y1> <výstup.png>` (šestkrát, nahoře
stupnice pixelů původního obrázku: čárka po 5 px, delší po 10, červená na násobcích 50). Výstup do vlastní dočasné složky.

## Co označit (obdélníky `[x0, x1, y0, y1]` v pixelech obrázku)

Značí se **úplně**: co v obrázku není označené, bere model jako „nic“. Obdélník smí přesahovat okraj obrázku.

- **hatch** (šrafy): vodorovné značení plochy, kde se nejezdí ani nestojí: šikmé rovnoběžné pruhy (V 13), šipky
  ve tvaru V, šrafované ostrůvky a klíny u odbočení. Šrafy bývají i úzké u obruby nebo u domu (Bára: hradec3-12); projít celou šířku obrázku. Obdélník kryje celou natřenou plochu i s její
  obvodovou plnou čarou. Klín nebo trojúhelník: 1–3 obdélníky po délce, ať zhruba sedí šířka.
- **stops** (zastávka, Bára 29. 11. 2026): klikatá čára zastávky (V 12c) i s nápisem BUS. Není to šrafa, ale stát se tam
  taky nesmí. Obdélník přes celou klikatou čáru.
- **stalls** (stání): pás, kde auta stojí nebo smějí stát: podélné stání u obruby (asi 2–2,5 m), kolmé a šikmé (4,5–5,5 m),
  vyznačená stání i prázdná, stání v zálivu nebo na chodníku. Celá šířka pásu po celé délce, kterou obrázek ukazuje.
  Ne: auta v jízdním pruhu (jedou, čekají, zastavila na chvíli), křižovatka, vjezd, parkoviště daleko od ulice.
- **cars** (auta): každé stojící vozidlo ve stání (i dodávka, autobus na parkovišti), obdélník těsně kolem karoserie.
  Vozidla v jízdních pruzích a na křižovatce se neznačí. Auto těsně u obruby (Bára 29. 11. 2026) stojí, pokud nejsou
  známky jízdy (není uprostřed pruhu s volnem před sebou a za sebou); pod ním je pak i stání. Řada aut těsně za sebou smí být jeden obdélník.
- **quality**: `ok`, `occluded` (stromy, stín, nejde poznat), `junction` (křižovatka), `nonroad`; **note** krátce česky
  (co je sporné: „šrafy vybledlé“, „nevím, jestli je to stání“).

## Výstup

`data/labels/<část>.json`:

```json
{ "ostrava-43": { "hatch": [], "stops": [[175, 235, 0, 235]], "stalls": [], "cars": [], "quality": "ok", "note": "klikatá čára zastávky" } }
```

Masky a náhledy: `node evaluation/orthophoto/hatch-labels/make.mjs masks` (`data/mask/<id>.png`: 0 nic, 1 stání,
2 šrafy, 3 auto ve stání, 4 zastávka, 255 bez snímku; `data/overlay/<id>.jpg`). Kontrola vzorku: `review.html`.
