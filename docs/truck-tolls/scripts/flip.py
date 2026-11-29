import json
B=json.load(open('flip.json'))
print(len(B),[(t,sum(x['min']>=t for x in B)) for t in(50,100,150,200,300)])
B.sort(key=lambda x:-x['min']);seen=[]
for x in B:
  if x['min']<100 or x['dc']['km']<15: continue
  s={a:k for a,k in x['dc']['seq'] if k>4}
  if any(sum(min(s.get(a,0),t.get(a,0)) for a in s)/max(1,sum(s.values()))>.6 for t in seen): continue
  seen.append(s)
  print(f"min {x['min']} prum {x['avg']:.0f} idx {x['ix']:.2f} | {x['a']} → {x['b']} (n={x['n']}) cela {x['km']:.0f}/{x['mkm']:.0f} km {x['h']*60:.0f}/{x['mh']*60:.0f} min usp {x['sav']:.0f} plosne vyhraje dalnice o {x['ui']:.0f} | ROZDIL {x['dc']['km']:.0f}/{x['dm']['km']:.0f} km {x['dc']['h']*60:.0f}/{x['dm']['h']*60:.0f} min myto {x['dc']['toll']:.0f}/{x['dm']['toll']:.0f} bez myta {x['dc']['free']:.0f} obce {x['dc']['town']:.0f} | {x['minr']} | {' '.join(f'{a}:{k:.0f}' for a,k in x['dc']['seq'] if k>2)} || {' '.join(f'{a}:{k:.0f}' for a,k in x['dm']['seq'] if k>3)} | {', '.join(x['towns'][:14])}")
