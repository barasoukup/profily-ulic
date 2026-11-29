import json,collections
from csd import near,sample
F=json.load(open('csd.json'));T={o['id']:o for o in json.load(open('csdtoll.json'))}
bl={b['id']:b['built']/b['tot'] for b in json.load(open('built.json'))}
def parts(a): return dict(sv=a['SV'],os=a['O']+a['M'],dod=a['DOD'],s=a['NSN']+a['TNP'],nak=a['LN']+a['SN']+a['SNP']+a['TN']+a['TNP']+a['NSN'])
def agg(L):
  t=collections.Counter();K=0
  for a,k in L:
    K+=k
    for q,v in parts(a).items():t[q]+=v*k
  return dict(km=K,s=t['s']/t['sv'],nak=t['nak']/t['sv'],os=t['os']/t['sv'],dod=t['dod']/t['sv'],sv=t['sv']/K,sd=t['s']/K)
C=collections.defaultdict(list)
for f in F:
  a=f['attributes'];o=T.get(a['CIS_SU'])
  if not o or not a['SV']:continue
  k=a['DELKA_SU']/1000
  if o['k']=='1':C['D'].append((a,k))
  elif o['k']=='2':
    C['I'].append((a,k));C['I myto' if o['toll'] else 'I zdarma'].append((a,k))
    if bl.get(a['CIS_SU'],0)<.5:C['I mimo zastavbu'].append((a,k))
  else:C['II' if o['k']=='3' else 'III'].append((a,k))
P=lambda n,d:print(f"{n:28} {d['km']:.0f} km  soupravy {d['s']:.1%}  nákladní vč. souprav {d['nak']:.1%}  dodávky {d['dod']:.1%}  osobní {d['os']:.1%}  všech {d['sv']:.0f}/den souprav {d['sd']:.0f}")
out={}
for n in C:out[n]=agg(C[n]);P(n,out[n])
D=sorted(((a['NSN']+a['TNP'])/a['SV'],k) for a,k in C['I']);tot=sum(k for _,k in D)
def pct(x): return sum(k for v,k in D if v<x)/tot
ac=0;q={}
for v,k in D:
  ac+=k
  for p in(.25,.5,.75,.9):
    if p not in q and ac>=p*tot:q[p]=v
print('I. tř. podle délky kvantily',{p:f'{v:.1%}' for p,v in q.items()})
for r in json.load(open('g27.json')):
  n=r['a']+'|'+r['b']
  if n not in('Svitavy|Náchod','Lovosice|Liberec','Mělník|Hradec Králové','České Budějovice|Česká Lípa','Bohumín D1 (PL)|Třinec'):continue
  K=collections.Counter();A={}
  for p in sample(r['c'],.25):
    if p[3]==0:continue
    a=near(p[0],p[1],.08)
    if a and a['SV'] and not a['PSILNICE'].startswith('D'):K[a['CIS_SU']]+=.25;A[a['CIS_SU']]=a
  L=[(A[u],k) for u,k in K.items()];d=agg(L);out[n]=d;P(n,d);print('    percentil I. tříd',f"{pct(d['s']):.0%}",' km nad průměrem I.',f"{sum(k for a,k in L if (a['NSN']+a['TNP'])/a['SV']>out['I']['s'])/sum(k for _,k in L):.0%}")
  M=[(a,k) for a,k in L if bl.get(a['CIS_SU'],0)<.5];x=agg(M);print('    jen mimo zástavbu',f"{x['s']:.1%} nák {x['nak']:.1%}")
  by=collections.defaultdict(list)
  for a,k in L:by[a['PSILNICE'].strip()].append((a,k))
  print('    ',{q:f"{agg(m)['s']:.1%} ({agg(m)['km']:.0f} km, {agg(m)['sv']:.0f} všech)" for q,m in by.items() if agg(m)['km']>5})
json.dump(out,open('share.json','w'),ensure_ascii=False)
