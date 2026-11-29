import json,collections
from csd import near,sample
H=json.load(open('hist.json'));T={o['id']:o for o in json.load(open('csdtoll.json'))}
Y=('2010','2016','2020','2025');s=lambda d:(d['NSN'] or 0)+(d['TNP'] or 0) if d and d['SV'] else None
out={}
for r in json.load(open('g27.json')):
  n=r['a']+'|'+r['b']
  if n not in('Svitavy|Náchod','Lovosice|Liberec','Mělník|Hradec Králové','České Budějovice|Česká Lípa','Bohumín D1 (PL)|Třinec'):continue
  K=collections.Counter();tot=0;A={}
  for p in sample(r['c'],.25):
    if p[3]==0: continue
    tot+=.25;a=near(p[0],p[1],.08)
    if a and not a['PSILNICE'].startswith('D'): K[a['CIS_SU']]+=.25;A[a['CIS_SU']]=a
  M=[(u,k) for u,k in K.items() if k>=.5 and all(s(H[y].get(u)) is not None for y in Y)]
  L=sum(k for _,k in M);v=[sum(k*s(H[y][u]) for u,k in M)/L for y in Y]
  # kazdy rok vsechny useky, ktere ho maji
  print(n,f"nedálnice {tot:.0f} km, porovnáno {L:.0f} km",[round(x) for x in v],f"2010→25 {v[3]/v[0]-1:+.0%} 2016→25 {v[3]/v[1]-1:+.0%} 2020→25 {v[3]/v[2]-1:+.0%}")
  by=collections.defaultdict(list)
  for u,k in M: by[A[u]['PSILNICE'].strip()].append((u,k))
  for q,m in by.items():
    l=sum(k for _,k in m)
    if l>5:print('    ',q,round(l),'km',[round(sum(k*s(H[y][u]) for u,k in m)/l) for y in Y])
  out[n]=dict(v=[round(x) for x in v],km=round(L),tot=round(tot))
C=collections.defaultdict(lambda:[0]*5)
for u,o in T.items():
  d=[H[y].get(u) for y in Y]
  if not all(x and x['SV'] for x in d) or len({x['sil'].lstrip('DRI/') for x in d})>1: continue
  ks=['D'] if o['k']=='1' else ['I','I myto' if o['toll'] else 'I zdarma'] if o['k']=='2' else ['II+III']
  for k in ks:
    for i in range(4):C[k][i]+=s(d[i])*o['len']
    C[k][4]+=o['len']
for k,v in C.items():print(k,round(v[4]),'km',[round(x/v[4]) for x in v[:4]],f"2010→25 {v[3]/v[0]-1:+.1%} 2016→25 {v[3]/v[1]-1:+.1%}")
out['I']=dict(v=[round(x/C['I'][4]) for x in C['I'][:4]],km=round(C['I'][4]));out['D']=dict(v=[round(x/C['D'][4]) for x in C['D'][:4]],km=round(C['D'][4]))
json.dump(out,open('growth5.json','w'),ensure_ascii=False)
