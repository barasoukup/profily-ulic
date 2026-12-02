# Kontrola oprav (Fable, 2. 12. 2026, jen localhost)

Každý řez se změnou a s `&off=<id>`, profil ze `state.existing`, ortofoto 2× přiblížené. Výřez mapy je malý: posuny do 0,3 m na fotce
posoudit nejdou (nerozhodnuto). Odkazy za `https://streetspace.eu/profiles/`.

| Vypínač | Výsledek | Poznámka |
|---|---|---|
| `cyclebase` | nerozhodnuto 5×, Riccarton věrohodnější | posuny 0,13–0,30 m na fotce nejsou vidět; cyklopruh 0,93 m je nesmysl, nechat |
| `lanelast` | nerozhodnuto (2× beze změny, 2× neviditelné) | žádný pruh nerozšířil, jen přesunul 0,3 m do chodníků → **smazán** |
| `accessroad` | lepší 4×, nerozhodnuto 1× | Lipsko, Kumutoto Lane, Christchurch, Courtenay Place; Marseille ve stínu |
| `busaxes` | lepší 2× | Panónska cesta (BUS na fotce v krajních pruzích), Manchester Street |
| `trackgap` | lepší 1×, beze změny 2× | Wels; Évora a Adelaide Road beze změny |
| `lanesparkfirst` | lepší 2×, horší 1× (Nitra, známá cena), beze změny 8× | Dalton Street, Picton Street |
| `pedzonelane` | lepší | Brno, Květinářská |
| `nzparkroads` | beze změny na svých řezech | v odhadu z ortofota stání vrátí model → **smazán** |
| `nzkerbpark` | lepší (pravidlem) | Picton Street |
| `nzlowfloors` | lepší | Napier, nízké haly |
| `platformarea` | lepší, zčásti | Karangahape Road (zbytky 0,65 a 0,55 m na druhé straně) |
| `indoorway` | lepší | Dunedin → Hanover Street |

Praha a Brno (vše zapnuto proti všemu vypnutému): Vinohradská, Moskevská, Dejvice, Sokolská, Špitálka shodné.

Nálezy 1–19: opraveno 1, 2, 3, 7 (Napier), 9, 10, 11, 12, 18, 19, 17 (podle kódu); částečně 4, 13, 15; ne 6, 14 (chodník 0,35 m je mezi
domem a stezkou, ne u obruby; na fotce je tam chodník asi 3 m a žádná stezka); 5, 8 a 16 rozhodnuto jinak.

Nové: Wels Eisenhowerstraße 3 pruhy po 2,27 m (`#cut=48.16092442858752,14.020109059102998,57.11209404018459,22.0,22.0,217460951`),
Kent Terrace vozovka užší než na fotce; Michalovce Okružná odhad dá podélné stání na obou stranách, na fotce vpravo kolmý záliv a vlevo nic
(`#cut=48.74725133663606,21.916084055772714,-83.72376778947346,22.0,22.0,303145474`); Panónska cesta bez středního svodidla, 6 pruhů v jedné
vozovce; `accessroad` dá jeden díl kolmého stání 19–20 m přes několik řad a uliček (Christchurch, Lipsko).
