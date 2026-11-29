import json
from csd import near
D=json.load(open('hist.json'));F=json.load(open('csd.json'))
s=lambda d:(d['NSN'] or 0)+(d['TNP'] or 0) if d and d['SV'] else None
for r,box,axis in (('38',(14.8,15.7,49.4,50.45),1),('16',(14.4,15.5,50.3,50.5),0),('35',(15.0,15.8,50.2,50.65),0),('9',(14.4,14.6,50.3,50.75),1),('67',(18.3,18.6,49.75,49.95),1)):
  L=[]
  for f in F:
    a=f['attributes']
    if a['PSILNICE'].strip()!=r or not a['SV'] or not f.get('geometry'):continue
    p=f['geometry']['paths'][0];x=sum(q[0] for q in p)/len(p);y=sum(q[1] for q in p)/len(p)
    if box[0]<x<box[1] and box[2]<y<box[3] and a['DELKA_SU']>1500:L.append((-y if axis else x,a))
  print('##',r)
  for _,a in sorted(L,key=lambda q:q[0]):
    t=a['SN']+a['SNP']+a['TN']+a['TNP']+a['NSN'];print(f"  {a['DELKA_SU']/1000:.1f} km {[s(D[y].get(a['CIS_SU'])) for y in('2010','2016','2020','2025')]} {(a['NSN']+a['TNP'])/t:.2f} {a['ZU'].strip()} → {a['KU'].strip()}")
