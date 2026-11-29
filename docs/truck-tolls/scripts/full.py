import json
B=json.load(open('full.json'))
print(len(B),{t:sum(x['min']>=t for x in B) for t in(100,200,300,400)})
C=[x for x in B if x['min']>=200 and x['mkm']<=1.45*x['km']]
print('kandidátů',len(C))
# skore: nejslabsi usek * delka; shluk podle prekryvu
C.sort(key=lambda x:-(x['min']*min(x['km'],120)))
out=[]
for x in C:
  g=dict(map(tuple,x['g']));t=sum(g.values())
  if any(sum(min(k,h.get(f,0)) for f,k in g.items())>.55*t for h in (dict(map(tuple,y['g'])) for y in out)):continue
  out.append(x)
for x in out:
  print(f"min {x['min']} ø{x['avg']:.0f} {x['sh']:.1%} n{x['n']} | {x['a']}→{x['b']} | {x['km']:.0f}/{x['mkm']:.0f} km ({x['mkm']/x['km']:.2f}) auto {x['ch']*60:.0f}/{x['cmh']*60:.0f} kam {x['h']*60:.0f}/{x['mh']*60:.0f} mýto {x['toll']:.0f}/{x['mtoll']:.0f} úsp {x['sav']:.0f} plošně {x['uni']:.0f} bez mýta {x['free']:.0f} | {x['minr']} | {' '.join(f'{a}:{k:.0f}' for a,k in x['seq'] if k>3)} || {' '.join(f'{a}:{k:.0f}' for a,k in x['mseq'] if k>5)}")
