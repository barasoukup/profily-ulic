import json,csv
O='/Users/barasoukupova/streetdesign/docs/truck-tolls/';R=json.load(open('csdr.json'));X={x['trasa']:x for x in csv.DictReader(open(O+'trasy.csv',encoding='utf-8-sig'),delimiter=';')}
rows=[];t=''
for o in R:
  c,m=o['c'],o['m'];rows.append(dict(trasa=o['n'],uspora_bez_kopcu=round(o['c0']),uspora_s_kopci=round(m['total']-c['total']),min_mimo_s_kopci=round(c['min_']),min_dalnice_s_kopci=round(m['min_']),stoupani_mimo_m=round(c['asc']),stoupani_dalnice_m=round(m['asc']),km_nad_4pct_mimo=round(c['st']),km_nad_4pct_dalnice=round(m['st']),soupravy_den_min=c['min'][0],nejslabsi_usek=f"{c['min'][2].strip()}: {c['min'][3]} – {c['min'][4]}",soupravy_den_median=c['med'],soupravy_den_max=c['max'][0],dalnice_median=m['med'],po_silnicich='; '.join(f"{k.strip()} {v[0]}–{v[2]} (průměr {v[1]}, {v[3]} km)" for k,v in c['rd'].items())))
rows.sort(key=lambda x:-x['soupravy_den_min'])
w=csv.DictWriter(open(O+'scitani_2025_trasy.csv','w',encoding='utf-8-sig',newline=''),rows[0].keys(),delimiter=';');w.writeheader();w.writerows(rows)
for x in rows: t+=f"| {x['trasa']} | {x['po_silnicich']} | {x['soupravy_den_min']} | {x['stoupani_mimo_m']} / {x['stoupani_dalnice_m']} | {x['km_nad_4pct_mimo']} / {x['km_nad_4pct_dalnice']} | {x['uspora_bez_kopcu']} → {x['uspora_s_kopci']} |\n"
p=O+'REPORT.md';s=open(p).read();k='## Co v tom není a co ověřit';i=s.index(k)
add=f"""## Kontrola sčítáním ŘSD 2025 a převýšením
Zdroj: ŘSD, Celostátní sčítání dopravy 2025, služba ScitaniDopravy (aktualizace 8. 7. 2026), © Ředitelství silnic a dálnic ČR. Soupravy = návěsové soupravy + těžká
nákladní auta s přívěsem (NSN + TNP), průměr za den v obou směrech. **Nejslabší úsek** (úseky aspoň 1,5 km mimo dálnici) je strop pro tranzit po celé trase: víc jich
celou trasu touto cestou projet nemůže. Sčítání neříká odkud kam auto jede, místní doprava je v číslech taky. Sloupec silnic: min–max (průměr, km). Malé číslo může
znamenat i krátkou zkratku, kterou si model vybral (II/366 u Svitav, II/426, III. třída), ne celou trasu: rozhodují hlavní silnice.

| Trasa | soupravy za den po silnicích | nejslabší úsek | stoupání m mimo / dálnice | km nad 4 % | úspora Kč bez kopců → s kopci |
|---|---|---|---|---|---|
{t}
Kopce: výškový profil (Valhalla /height, po 250 m, vyhlazený), 40 t, fyzikální odhad nafty navíc a pomalejšího stoupání. Do výběru trasy samotného nevstupují.

### Kde jezdí soupravy v celé síti (souprava-km za den, sečtené úseky sčítání × délka)
| | km | podíl souprava-km | průměr za den |
|---|---|---|---|
| dálnice | 1 514 | 63,6 % | 4 690 |
| I. třída s mýtem | 1 319 | 12,7 % | 1 078 |
| I. třída bez mýta | 4 268 | 14,6 % | 382 |
| II. třída | 14 376 | 8,0 % | 62 |
| III. třída (sčítaná část) | 5 482 | 1,1 % | 23 |

Bez mýta tedy asi 24 % souprava-km. Placené úseky jsou přiřazené podle OSM (1 319 km I. třídy proti zhruba 1 370 úředním). Je v tom i doprava, která dálnici jako alternativu nemá.

"""
open(p,'w').write(s[:i]+add+s[i:].replace("- Zda tudy kamiony opravdu jezdí: model říká, co se vyplatí. Chce to sčítání dopravy ŘSD (podíl TNV) na jednotlivých silnicích.","- Odkud kam kamiony jedou: sčítání to neříká, chtělo by to data z mýtných jednotek nebo směrový průzkum.").replace(", výškové převýšení,",","))
