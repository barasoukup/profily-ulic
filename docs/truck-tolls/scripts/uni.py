import json,statistics as st
F=json.load(open('csd.json'));U=json.load(open('uni.json'));T={o['id']:o for o in json.load(open('csdtoll.json'))}
A=U['all']
# dálkový ukazatel: NSN+TNP / (SN+TN+NSN+TNP+SNP)
def r(a): 
  t=a['SN']+a['SNP']+a['TN']+a['TNP']+a['NSN'];return (a['NSN']+a['TNP'])/t if t else 0
cat={}
for f in F:
  a=f['attributes'];o=T.get(a['CIS_SU'])
  if not o or a['NSN']+a['TNP']<100: continue
  k=('D' if o['k']=='1' else 'I' if o['k']=='2' else 'II')+(' myto' if o['toll'] else ' zdarma');cat.setdefault(k,[]).append(r(a))
for k,v in cat.items(): v.sort();print(k,len(v),'kvartily',[round(v[int(len(v)*q)],2) for q in(.25,.5,.75,.9)])
A.sort(key=lambda x:-x['min']);seen=[]
for x in A:
  kk={a for a,k in x['c']['seq'] if k>8 and not a.startswith('D')}
  kkk={a:k for a,k in x['c']['seq'] if k>5 and not a.startswith('D')}
  if x['min']<150:break
  if any(sum(min(kkk.get(a,0),s.get(a,0)) for a in kkk)/max(1,sum(kkk.values()))>.6 for s in seen):continue
  seen.append(kkk)
  print(x['min'],round(x['avg']),x['a'],'–',x['b'],f"km {x['c']['km']:.0f}/{x['m']['km']:.0f} min {x['c']['h']*60:.0f}/{x['m']['h']*60:.0f} myto {x['c']['toll']:.0f}/{x['m']['toll']:.0f} usp {x['m']['total']-x['c']['total']:.0f}",'|',x['minr'],'|',' '.join(f"{a}:{k:.0f}" for a,k in x['c']['seq'] if k>4))
# useky na I. tr. zdarma: kolik souprava-km lezi na usecich, ktere aspon jedna dvojice pouzije jako zkratku
tot=sum(o['s']*o['len'] for o in T.values());fr=sum(o['s']*o['len'] for o in T.values() if not o['toll'] and o['k']!='1')
us=set(F[f]['attributes']['CIS_SU'] for f,_ in U['use']);ub=sum(min(T[F[f]['attributes']['CIS_SU']]['s'],u[1])*T[F[f]['attributes']['CIS_SU']]['len'] for f,u in U['use'] if F[f]['attributes']['CIS_SU'] in T)
v=sum(T[i]['s']*T[i]['len'] for i in us if i in T)
print('celkem',round(tot),'zdarma',round(fr),'na zkratkach',round(v),v/fr,'horni mez tranzitu',round(ub),ub/fr,ub/tot)
