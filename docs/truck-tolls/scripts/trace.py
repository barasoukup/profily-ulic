import json
from pick import pick
from csd import near,sample
D=json.load(open('hist.json'))
s=lambda d:(d['NSN'] or 0)+(d['TNP'] or 0) if d and d['SV'] else None
want=[('Jihlava','Písek'),('Zlín','Břeclav'),('Plzeň','Chomutov'),('Liberec','Most'),('Kutná Hora','Svitavy')]
for r in json.load(open('c0.json')):
  if (r['a'],r['b']) not in want: continue
  c,m=pick(r);print('\n##',r['a'],'–',r['b'],f"{c['km']:.0f}/{m['km']:.0f} km")
  L=None;seg=[]
  for p in sample(c,.25):
    a=near(p[0],p[1],.08)
    if a is None: continue
    if seg and seg[-1][0]==a['CIS_SU']: seg[-1][1]+=.25
    else: seg.append([a['CIS_SU'],.25,a])
  for u,k,a in seg:
    if k<1: continue
    h=[s(D[y].get(u)) for y in('2010','2016','2020','2025')];t=a['SN']+a['SNP']+a['TN']+a['TNP']+a['NSN']
    print(f"{a['PSILNICE'].strip():8} {k:4.1f} km  {h}  podíl {(a['NSN']+a['TNP'])/max(1,t):.2f}  {a['ZU'].strip()} → {a['KU'].strip()}")
