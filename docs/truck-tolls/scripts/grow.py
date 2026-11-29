import json,collections
D=json.load(open('hist.json'));T={o['id']:o for o in json.load(open('csdtoll.json'))}
Y=['2010','2016','2020','2025'];s=lambda d:(d['NSN'] or 0)+(d['TNP'] or 0)
A=collections.defaultdict(lambda:[0]*4);N=collections.Counter();G=[]
for u,o in T.items():
  d=[D[y].get(u) for y in Y]
  if not all(x and x['SV'] for x in d):continue
  if len({x['sil'].lstrip('DRI/') for x in d})>1: continue
  k='D' if o['k']=='1' else ('I myto' if o['toll'] else 'I zdarma') if o['k']=='2' else 'II/III'
  for i in range(4):A[k][i]+=s(d[i])*o['len']
  N[k]+=o['len'];G.append((u,o,[s(x) for x in d]))
for k,v in A.items(): print(k,round(N[k]),'km',[round(x) for x in v],'index 2010=1',[round(x/v[0],2) for x in v],'2016→25',round(v[3]/v[1],2))
R=collections.defaultdict(list)
for u,o,v in G:
  if not o['toll'] and o['k']=='2': R[o['r']].append((o['len'],v))
tab=[]
for r,L in R.items():
  K=sum(l for l,_ in L);m=[sum(l*v[i] for l,v in L)/K for i in range(4)]
  if K>=25 and m[3]>150: tab.append((m[3]/m[1],r,K,m))
for x in sorted(tab,reverse=True)[:22]: print(x[1],round(x[2]),'km',[round(q) for q in x[3]],round(x[0],2))
# koridor
C=[(o['len'],v) for u,o,v in G if o['r']=='14' and 16.27<o['x']<16.53 and 49.85<o['y']<50.15]
K=sum(l for l,_ in C);print('I/14 Trebovice-Vamberk',round(K,1),[round(sum(l*v[i] for l,v in C)/K) for i in range(4)])
C=[(o['len'],v) for u,o,v in G if o['r']=='14' and 16.1<o['x']<16.26 and 50.2<o['y']<50.42]
K=sum(l for l,_ in C);print('I/14 Solnice-Nachod',round(K,1),[round(sum(l*v[i] for l,v in C)/K) for i in range(4)])
