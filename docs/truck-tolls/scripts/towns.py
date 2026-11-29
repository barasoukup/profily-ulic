import json,math,collections
B=json.load(open('built.json'));A=dict(json.load(open('alt.json')));H=json.load(open('hist.json'))
pl=[]
for l in open('pl.geojsonl'):
  if not l.strip():continue
  f=json.loads(l.lstrip('\x1e'));p=f['properties']
  if p.get('place') in('city','town','village'):
    try:pop=int(p.get('population',0))
    except:pop=0
    pl.append((p.get('name'),p['place'],pop,*f['geometry']['coordinates']))
s=lambda d:(d['NSN'] or 0)+(d['TNP'] or 0) if d and d['SV'] else None
G={}
for b in B:
  # km-vazeny usek mezi uzly; nejblizsi sidlo
  c=min(pl,key=lambda p:math.hypot((p[3]-b['x'])*71.6,(p[4]-b['y'])*111.2)/(1.8 if p[1]=='town' else 3 if p[1]=='city' else 1))
  d=math.hypot((c[3]-b['x'])*71.6,(c[4]-b['y'])*111.2)
  if d>(1.3 if c[1]=='village' else 3): continue
  k=(c[0],round(c[3],2),b['r'].split()[0]);g=G.setdefault(k,dict(pop=c[2],pl=c[1],L=[]));g['L'].append(b)
R=[]
for (n,x,r),g in G.items():
  if g['pl']=='city': continue
  L=g['L'];bt=sum(b['built'] for b in L)
  if bt<.6: continue
  m=sum(b['s']*b['built'] for b in L)/bt;sv=sum(b['sv']*b['built'] for b in L)/bt
  al=[A[b['fi']] for b in L if b['fi'] in A];N=max((a[0] for a in al),default=0);sh=sum(a[1] for a in al)/sum(a[0] for a in al) if al else None
  h=[]
  for y in('2010','2016','2020','2025'):
    v=[(s(H[y].get(b['id'])),b['built']) for b in L];v=[(a,w) for a,w in v if a is not None];h.append(round(sum(a*w for a,w in v)/sum(w for _,w in v)) if v else None)
  R.append(dict(n=n,r=r,km=bt,s=m,sv=sv,tot=sum(b['tot'] for b in L),pop=g['pop'],n_od=N,alt=sh,h=h,toll=sum(b['built'] for b in L if b['toll'])/bt,x=L[0]['x'],y=L[0]['y'],score=m*bt,bf=bt/sum(b['tot'] for b in L)))
R.sort(key=lambda o:-o['s'])
json.dump(R,open('towns.json','w'),ensure_ascii=False)
print(len(R));i=0
for o in R:
  if o['km']<1.0 or o['bf']<.3 and o['km']<1.5: continue
  i+=1
  if i>95:break
  print(f"{o['s']:.0f} {o['n']} ({o['pop']}) {o['r']} zástavba {o['km']:.1f}/{o['tot']:.1f} km SV {o['sv']:.0f} {o['h']} dvojic {o['n_od']} s dálnicí {'-' if o['alt'] is None else round(o['alt'],2)} mýto {o['toll']:.1f} {o['x']:.2f},{o['y']:.2f}")
