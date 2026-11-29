import json,math
from pick import pick
from csd import near
C={o['n']:o for o in json.load(open('csdr.json'))};B=json.load(open('base.json'))
st=json.load(open('/Users/barasoukupova/streetdesign/pilot/public/staty.json'))['cesko']
def rings(x):
  if isinstance(x,dict):
    for v in x.values(): yield from rings(v)
  elif isinstance(x,list):
    if x and isinstance(x[0],list) and x[0] and isinstance(x[0][0],(int,float)): yield x
    else:
      for v in x: yield from rings(v)
cz=[r for r in rings(st) if len(r)>200]
fix=lambda p:(p[0],p[1]) if p[0]<30 and p[1]>40 else (p[1],p[0])
def simp(P,tol):
  if len(P)<3:return P
  keep=[0]*len(P);keep[0]=keep[-1]=1;S=[(0,len(P)-1)];k=.645
  while S:
    a,b=S.pop();x1,y1=P[a][:2];dx=(P[b][0]-x1)*k;dy=P[b][1]-y1;L=dx*dx+dy*dy or 1e-12;md=0;mi=-1
    for i in range(a+1,b):
      px=(P[i][0]-x1)*k;py=P[i][1]-y1;t=max(0,min(1,(px*dx+py*dy)/L));d=math.hypot(px-t*dx,py-t*dy)
      if d>md:md=d;mi=i
    if md>tol:keep[mi]=1;S+=[(a,mi),(mi,b)]
  return [p for p,q in zip(P,keep) if q]
cz=[[[round(a,3),round(b,3)] for a,b in simp([fix(p) for p in r],.003)] for r in cz]
print('cz',len(cz),[len(r) for r in cz][:4])
def segs(q):
  out=[];g=q['geo']
  for a,b in zip(g,g[1:]):
    if b[3]==0: k=('D',None,'')
    else:
      c=near((a[0]+b[0])/2,(a[1]+b[1])/2,.08);k=(c['PSILNICE'].strip(),c['NSN']+c['TNP'],c['CIS_SU']) if c and c['SV'] else ('',None,'')
    if out and out[-1][0]==k: out[-1][1].append(b[:2])
    else: out.append([k,[a[:2],b[:2]]])
  r=[]
  for k,p in out:
    r.append([k[0],k[1],[[round(x,4),round(y,4)] for x,y in simp(p,.0004)]])
  return r
def rn(a): 
  if not a or a[0] in'DM':return a
  d=''.join(x for x in a if x.isdigit());return (('I/' if int(d)<100 else 'II/' if len(d)<=3 else 'III/')+a)
def roads(q): return list(dict.fromkeys(rn(a) for a,k in q['seq'] if k>=8 and a!='MO'))
R=[]
def add(n,g,c,m,sc,sm,note,vc,vm,save,mn):
  R.append(dict(n=n,g=g,c=dict(km=round(c['km']),min=round(c['h']*60),toll=round(c['toll']),roads=roads(c),segs=segs(c)),m=dict(km=round(m['km']),min=round(m['h']*60),toll=round(m['toll']),roads=roads(m),line=[[round(x,4),round(y,4)] for x,y in simp([p[:2] for p in m['geo']],.0006)]),vc=vc,vm=vm,save=save,min=mn,note=note))
t=json.load(open('two.json'))
add('Lovosice – Liberec','a',t[0]['cheap'],t[0]['mw2'],0,0,'Souvislý proud souprav, na I/15 u Úštěku z 375 (2020) na 650 (2025). V růstu může být i objížďka. Cesta bez mýta kromě krátkého úseku u Liberce. Most v Litoměřicích a podjezd 4 m u Terezína jsou na hraně pro 40t soupravu.',122,None,1300,414)
add('Humpolec – Písek','a',t[1]['cheap'],t[1]['mw2'],0,0,'I/19 Pelhřimov – Tábor 767–1 493 souprav denně, I/29 je stabilní od roku 2010. I/19 má na části mýto, jen nižší než dálnice.',128,163,2700,445)
V=json.load(open('val.json'))
N={'Brno – Uherské Hradiště':('b','I/50 z větší části mýto má (3,65 proti 5,96 Kč/km), takže jde o levnější mýto, ne o žádné.'),
'Plzeň – Chomutov':('c','Uprostřed trasy na I/27 jezdí jen 146–149 souprav denně, zbytek je místní provoz u Plzně.'),
'Zlín – Břeclav':('c','Spojka II/426 u Strážnice má jen 85–106 souprav denně.'),
'Kutná Hora – Svitavy':('c','Po otevření D35 na I/17 soupravy ubyly (u Hrochova Týnce 932 → 379).'),
'Liberec – Most':('c','Až po Lovosice stejná jako Lovosice – Liberec, dál přes starou I/8 jen asi 108 souprav denně.'),
'Jihlava – Písek':('c','Hlavní proud přijíždí z D1 po I/34, po II/602 jede jen 243–476 souprav. Nahrazuje ji Humpolec – Písek.')}
for r in json.load(open('c0.json')):
  n=r['a'].replace(' (hranice ',' (')+' – '+r['b'].replace(' (hranice ',' (')
  if n.startswith('Náchod'): continue
  c,m=pick(r)
  if not m or n.startswith('Hodonín') or n not in C: continue
  g,note=N.get(n,('c','Souprav je málo nebo jen na části trasy, sčítání zkratku nepodporuje.'))
  o=C[n];vc=V[r['a']+'|'+r['b']+'|c'];vm=V[r['a']+'|'+r['b']+'|m']
  add(n,g,c,m,0,0,note,round(vc[1]),round(vm[1]),round((o['m']['total']-o['c']['total'])/50)*50,o['c']['min'][0])
R.sort(key=lambda x:(x['g'],-x['save']))
city=[('Praha',14.43,50.08,1),('Brno',16.61,49.2,1),('Ostrava',18.27,49.83,1),('Plzeň',13.38,49.75,1),('Liberec',15.05,50.77,1),('Olomouc',17.25,49.6,1),('České Budějovice',14.47,48.97,1),('Hradec Králové',15.83,50.21,1),('Ústí n. L.',14.03,50.66,1),('Pardubice',15.78,50.03,2),('Zlín',17.67,49.22,1),('Jihlava',15.59,49.4,1),('Karlovy Vary',12.87,50.23,1),('Humpolec',15.36,49.54,2),('Písek',14.15,49.31,2),('Tábor',14.66,49.41,2),('Pelhřimov',15.22,49.43,2),('Lovosice',14.05,50.51,2),('Litoměřice',14.13,50.53,3),('Úštěk',14.34,50.585,3),('Česká Lípa',14.54,50.685,2),('Svitavy',16.47,49.756,2),('Znojmo',16.05,48.86,2),('Břeclav',16.88,48.76,2),('Uherské Hradiště',17.46,49.07,2),('Chomutov',13.42,50.46,2),('Krnov',17.7,50.09,2),('Šumperk',16.97,49.97,3),('Mladá Boleslav',14.91,50.41,2),('Jičín',15.35,50.44,3),('Kutná Hora',15.27,49.95,3),('Most',13.64,50.5,3),('Rakovník',13.73,50.1,3),('Louny',13.8,50.36,3),('Pacov',15.0,49.47,3),('Milevsko',14.36,49.45,3),('Mikulov',16.64,48.805,3),('Jindřichův Hradec',15.0,49.144,2),('Beroun',14.07,49.96,3)]
json.dump(dict(cz=cz,D=B['D'],I=B['I'],R=R,city=city),open('page/data.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(len(R),[(x['n'],x['g'],x['save']) for x in R],os.path.getsize('page/data.json'))
