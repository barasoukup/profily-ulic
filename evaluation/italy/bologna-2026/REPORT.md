# Boloňa: ortofoto 2026 z dlaždic města místo 2023 (18. 12. 2026)

Bára: „A ještě ta výměna Bologna.“ Zdroj `it-bo26` (`app/public/ortho/sources/it.js`): dlaždice Comune di Bologna
`sitmappe.comune.bologna.it/tms/tileserver/Ortofoto2026/{z}/{x}/{y}.png` (licence ODbL podle opendata.comune.bologna.it,
CORS `*`, skutečné ortofoto do úrovně 21; čte se úroveň 20, asi 10 cm). Za hranicí obce bílé dlaždice → snímek 2023 (WMS
Emilia-Romagna, CC BY 4.0), pak AGEA. Snímek je výrazně ostřejší než 2023 (střechy, stíny, obruby).

## Měření

`node evaluation/italy/bologna-2026/run.mjs`: 30 náhodných bodů do 2 km od centra, živé řezy se snímkem 2023 (`bo2026` vypnuté)
a 2026 hned po sobě (běhy `bo26-old`, `bo26-new`), výsledky v `results.json`. 23 řezů četlo snímek 2026 (ostatní mimo obec nebo
bez snímku), změnilo se 25 (složení 18), průměrná změna šířky celé ulice 0,62 m.

Soudce z ortofota (`node evaluation/ortho-judge/judge.mjs --old=bo26-old --new=bo26-new`, Opus, na snímku 2026; `judge.txt`):

| lepší | horší | stejně | nejisté |
|---|---|---|---|
| 1 | 3 | 18 | 2 |

Horší: Via Luigi Serra a Via Petrarca (auta podél obruby, nový profil je nemá; soudce u aut v úzkém pásu nebývá spolehlivý),
bezejmenná cesta (vozovka užší než na snímku).

## Proč ne lépe (Bára: „To je divný“)

- Server města není příčinou: 9 dlaždic řezu přijde za 1,3 s a chybějící dlaždice v řezech nebyly (zkoušeno výpisem).
- Řezy 8 a 12 (kopce na jihu, cesty mezi stromy) snímek 2026 dostaly celý a nebílý, ale odhad ho odmítl (`image: false`), se
  snímkem 2023 ho bral. Snímek 2026 má dlouhé tmavé stíny (nízké slunce).
- Čtení po 15 cm jako u 2023 (`res: 0.15`, běh `bo26-r15`, `judge-r15.txt`): lepší 3, horší 4, stejně 17, nejisté 1. Zase nerozhodně.
  Složení řezů určuje hlavně OSM; obruby z ostřejšího snímku se změní o centimetry, auta u obruby a šířky úzkých cest vychází
  jednou lépe, jednou hůř.



Obě čtení jsou proti 2023 nerozhodná (1 : 3 a 3 : 4). Podle pravidla „co zhorší, zůstane vypnuté“ je `bo2026` vypnuté, čte se po 15 cm (`?bo2026=1` zapne). Ostřejší snímek odhad sám nezlepšil:
odhad obrub byl laděný na 10–25 cm. Mapa snímek 2026 ukazuje (vrstva jen v obci, nad snímkem 2023), čtení zůstává na 2023.
