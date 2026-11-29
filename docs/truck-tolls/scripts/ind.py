from xl import rows
import json,collections
X={};n=0
fl=lambda x:float(x) if x not in('','-',None) else None
for sh,o in rows('xl/2025.xlsx'):
  if 'sheet1' not in sh: continue
  u=o.get('E','')
  try:
    ip=float(o['AK'])+float(o['AJ']);iv=float(o['AX'])+float(o['AW'])
  except Exception: continue
  d=[fl(o.get(k)) for k in('CG','CH','CI')]
  e=[fl(o.get(k)) for k in('CD','CE','CF')]
  X[u]=dict(sil=o.get('D','').strip(),ip=ip,iv=iv,d=d,e=e,len=float(o.get('K') or 0),s=float(o['R'])+float(o['Q']),i50=fl(o.get('BE')),tv=fl(o.get('U')),ps=o.get('Z'))
json.dump(X,open('ind.json','w'))
print(len(X),'noc vyplneno',sum(all(v is not None for v in x['d']) for x in X.values()))
T={o['id']:o for o in json.load(open('csdtoll.json'))}
def q(L): L=sorted(L);return [round(L[int(len(L)*p)],2) for p in(.25,.5,.75)]
g=collections.defaultdict(list);nn=collections.defaultdict(list)
for u,x in X.items():
  o=T.get(u)
  if not o or x['s']<100 or not x['ip']:continue
  k='D' if o['k']=='1' else 'I myto' if o['k']=='2' and o['toll'] else 'I zdarma' if o['k']=='2' else 'II'
  g[k].append(x['iv']/x['ip'])
  if all(v is not None for v in x['d']) and sum(x['d'])>0: nn[k].append(x['d'][2]/sum(x['d']))
for k in g:print(k,len(g[k]),'vikend/pracovni den',q(g[k]),'noc',len(nn[k]),q(nn[k]) if nn[k] else '')
for u in('5-0762','5-0859','2-0000'): print(u,X.get(u))
from csd import near,sample
for r in json.load(open('g27.json')):
  n=r['a']+'|'+r['b']
  if n not in('Svitavy|Náchod','Lovosice|Liberec','Mělník|Hradec Králové','České Budějovice|Česká Lípa','Bohumín D1 (PL)|Třinec'):continue
  W=collections.Counter()
  for p in sample(r['c'],.25):
    if p[3]==0:continue
    a=near(p[0],p[1],.08)
    if a and not a['PSILNICE'].startswith('D'):W[a['CIS_SU']]+=.25
  L=[(X[u],k) for u,k in W.items() if u in X and X[u]['ip']]
  nl=[(x,k) for x,k in L if all(v is not None for v in x['d']) and sum(x['d'])>0]
  t=sum(k*x['s'] for x,k in L)
  print(n,'vikend/prac',round(sum(x['iv']*k for x,k in L)/sum(x['ip']*k for x,k in L),2),'noc',round(sum(x['d'][2]*k for x,k in nl)/sum(sum(x['d'])*k for x,k in nl),2) if nl else None,f"({sum(k for _,k in nl):.0f} km z {sum(k for _,k in L):.0f})")
