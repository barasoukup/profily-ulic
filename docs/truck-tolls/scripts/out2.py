import json,csv
from pick import pick
O='/Users/barasoukupova/streetdesign/docs/truck-tolls/';V=json.load(open('val.json'))
S={n:json.load(open(n+'.json')) for n in('c0','k0r','k1','k2')}
rows=[];feat=[];cnt={'A':[],'B':[],'C':[]}
for i,r in enumerate(S['c0']):
  c,m=pick(r)
  n=f"{r['a'].replace(' (hranice ',' (')} – {r['b'].replace(' (hranice ',' (')}"
  if m and 'Hodonín' in n: continue
  if not m: print('VYNECHANO',n);continue
  vc=V.get(r['a']+'|'+r['b']+'|c');vm=V.get(r['a']+'|'+r['b']+'|m')
  d1=(c['h']-m['h'])*60;d2=vc[1]-vm[1];g='A' if d1<=.5 and d2<=.5 else 'C' if max(d1,d2)>10 else 'B'
  rd=lambda q:', '.join(dict.fromkeys(('' if a[0] in'DM' else 'I/' if int(''.join(x for x in a if x.isdigit()))<100 else 'II/' if len(a)<=3 else 'III/')+a for a,k in q['seq'] if k>=8))
  h=lambda H:(m['total']+(H-600)*m['h'])-(c['total']+(H-600)*c['h'])
  row=dict(trasa=n,skupina=g,silnice_mimo=rd(c),silnice_dalnice=rd(m),km_mimo=c['km'],km_dalnice=m['km'],min_mimo=c['h']*60,min_dalnice=m['h']*60,valhalla_min_mimo=vc[1],valhalla_min_dalnice=vm[1],myto_mimo=c['toll'],myto_dalnice=m['toll'],uspora_2026=m['total']-c['total'],uspora_pri_400=h(400),uspora_pri_1000=h(1000),uspora_pri_2000=h(2000),uspora_plosne_myto=m['uniTotal']-c['uniTotal'],km_bez_myta_mimo=c['free'],km_zastavbou_mimo=c['town'],km_zastavbou_dalnice=m['town'])
  for nm,k in(('sazba2027','k0r'),('sit2027','k1'),('sit_a_sazba2027','k2')):
    a,b=pick(S[k][i]);row['uspora_'+nm]=b['total']-a['total'];row['plosne_'+nm]=b['uniTotal']-a['uniTotal']
    if k=='k2':row.update(km_mimo_2027=a['km'],km_dalnice_2027=b['km'],min_mimo_2027=a['h']*60,min_dalnice_2027=b['h']*60,myto_mimo_2027=a['toll'],myto_dalnice_2027=b['toll'],silnice_mimo_2027=rd(a),silnice_dalnice_2027=rd(b))
    for tag,q in(('mimo',a),('dalnice',b)):
      if k=='k2':feat.append({"type":"Feature","properties":{"trasa":n,"varianta":tag,"rok":2027,"km":round(q['km']),"myto":round(q['toll'])},"geometry":{"type":"LineString","coordinates":[p[:2] for p in q['geo']]}})
  row['obce']=', '.join(t['n'] for t in c['towns'])
  for tag,q in(('mimo',c),('dalnice',m)): feat.append({"type":"Feature","properties":{"trasa":n,"varianta":tag,"rok":2026,"km":round(q['km']),"myto":round(q['toll'])},"geometry":{"type":"LineString","coordinates":[p[:2] for p in q['geo']]}})
  rows.append({k:round(v) if isinstance(v,float) else v for k,v in row.items()});cnt[g].append(n)
rows.sort(key=lambda x:(x['skupina'],-x['uspora_2026']))
w=csv.DictWriter(open(O+'trasy.csv','w',encoding='utf-8-sig',newline=''),rows[0].keys(),delimiter=';');w.writeheader();w.writerows(rows)
json.dump({"type":"FeatureCollection","features":feat},open(O+'trasy.geojson','w'),ensure_ascii=False)
t1=t2=''
for x in rows:
  t1+=f"| {x['skupina']} | {x['trasa']} | {x['silnice_mimo']} | {x['km_mimo']} / {x['km_dalnice']} | {x['min_mimo']} / {x['min_dalnice']} | {x['valhalla_min_mimo']} / {x['valhalla_min_dalnice']} | {x['myto_mimo']} / {x['myto_dalnice']} | {x['uspora_2026']} |\n"
  t2+=f"| {x['trasa']} | {x['uspora_2026']} | {x['uspora_sit2027']} | {x['uspora_sazba2027']} | {x['uspora_sit_a_sazba2027']} | {x['plosne_sit_a_sazba2027']} | {x['min_mimo_2027']} / {x['min_dalnice_2027']} | {x['myto_mimo_2027']} / {x['myto_dalnice_2027']} |\n"
open('t1','w').write(t1);open('t2','w').write(t2);print(t1);print(t2);print({k:len(v) for k,v in cnt.items()})
print('zaporne',[(x['trasa'],k) for x in rows for k in x if k.startswith(('uspora','plosne')) and x[k]<0])
