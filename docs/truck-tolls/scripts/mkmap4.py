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
from csd import hill,sample
X={('Svitavy','Náchod'):('Svitavy – Náchod (I/14)','b','Po dokončení D35 u Litomyšle je dálnice rychlejší i pro kamion. Strop tranzitu je 312 souprav, velká část proudu přes Třebovou končí u Solnice a Kvasin.'),
('Lovosice','Liberec'):('Lovosice – Liberec (I/15, I/9, I/13)','a','Skoro celá cesta bez mýta. Aspoň asi 410 souprav denně po celé délce, na I/15 u Úštěku 375 (2020) a 650 (2025); v růstu může být i objížďka. Dálnice přes Prahu je o 50 km delší, osobáku podle plánovače ušetří 7 až 30 minut.'),
('Mělník','Hradec Králové'):('D8 u Mělníka – Hradec Králové','a','I/16 a I/35. Nejsouvislejší proud: Mělník – Mladá Boleslav 790–1 066 souprav denně, od roku 2010 na části víc než dvojnásobek. I/16 a I/35 mýto mají, jen nižší než dálnice.'),
('Praha','Napajedla'):('Slavkov – Napajedla (I/50)','c','1 157 a víc souprav denně po celé I/50, která mýto má, jen nižší. Se stoupáním už vychází dálnice levněji, přesto tu jezdí.'),
('Bohumín D1 (PL)','Třinec'):('Bohumín – Třinec (I/67)','a','377–650 souprav denně přes Karvinou a Dolní Lutyni, bez mýta. Je tu i místní průmysl.'),
('České Budějovice','Česká Lípa'):('Praha – Česká Lípa (I/9)','a','332–812 souprav denně, bez mýta, proti I/38 a D10. Provoz se od roku 2010 skoro nezměnil.'),
('Česká Lípa','Domažlice'):('Mělník – Domažlice (I/16, I/27)','c','350–699 souprav na I/27, objezd Prahy a D5. Na I/27 provoz neroste.'),
('Brno','Mladá Boleslav'):('Jihlava – Mladá Boleslav (I/38)','b','Nymburk – Mladá Boleslav 979–1 124 souprav (2010 kolem 410). Mezi Golčovým Jeníkovem a Habry ale jen 264, takže průběžný tranzit je nejvýš asi tolik.'),
('Brno','Liberec'):('Brno – Liberec (I/43, I/35, I/16)','b','Velký provoz po kouskách (průměr přes 1 000), u Hradce ale jen 164. Průběžný tranzit nejde potvrdit.'),
('Brno','Šumperk'):('Brno – Šumperk (I/43, I/35)','c','I/43 840–1 090 souprav. Se stoupáním je dálnice pro kamion skoro stejně drahá nebo levnější.'),
('Náchod','Vysoké Mýto'):('Náchod – Vysoké Mýto (I/14, II/312)','b','Nejslabší úsek 183 souprav (II/312 u Chocně).'),
('Opava','Valašské Meziříčí'):('Fulnek – Valašské Meziříčí (I/57)','b','235 a víc souprav přes Nový Jičín, bez mýta, proti D1 a D48.'),
('Hradec Králové','Veselí nad Moravou'):('Svitavy – Veselí nad Moravou (I/43, I/54)','b','Nejslabší úsek 199 souprav (I/54).'),
('Hradec Králové','Halámky (AT)'):('Hradec Králové – Halámky (I/37, I/34)','c','Dálnice je o 29 % delší, pro kamion je i časově pomalejší.')}
F=44.68/1.21
for r in json.load(open('g27.json')):
  k=(r['a'],r['b'])
  if k not in X: continue
  nm,gr,note=X[k];c,m=r['c'],r['m'];hc=hill('y27'+nm+'c',c);hm=hill('y27'+nm+'m',m)
  sv=m['total']-c['total']+(hm[1]-hc[1])*F+(hm[2]-hc[2])*10
  un=sv-(7.0691*c['km']-c['toll'])+(7.0691*m['km']-m['toll'])
  add(nm,gr,c,m,0,0,note,round(c['car']*60),round(m['car']*60),round(sv/10)*10,r['min']);R[-1]['va']=None;R[-1]['un']=round(un/10)*10
  print(nm,f"{c['km']:.0f}/{m['km']:.0f} km kamion {c['h']*60:.0f}/{m['h']*60:.0f} auto {c['car']*60:.0f}/{m['car']*60:.0f}  mýto {c['toll']:.0f}/{m['toll']:.0f} úspora {m['total']-c['total']:.0f} s kopci {sv:.0f} plošně {un:.0f} min {r['min']} obce {', '.join(c['towns'][:12])}")
R.sort(key=lambda x:(x['g'],-x['save']))
city=[('Praha',14.43,50.08,1),('Brno',16.61,49.2,1),('Ostrava',18.27,49.83,1),('Plzeň',13.38,49.75,1),('Liberec',15.05,50.77,1),('Olomouc',17.25,49.6,1),('České Budějovice',14.47,48.97,1),('Hradec Králové',15.83,50.21,1),('Ústí n. L.',14.03,50.66,1),('Pardubice',15.78,50.03,2),('Zlín',17.67,49.22,1),('Jihlava',15.59,49.4,1),('Karlovy Vary',12.87,50.23,1),('Humpolec',15.36,49.54,2),('Písek',14.15,49.31,2),('Tábor',14.66,49.41,2),('Pelhřimov',15.22,49.43,2),('Lovosice',14.05,50.51,2),('Litoměřice',14.13,50.53,3),('Úštěk',14.34,50.585,3),('Česká Lípa',14.54,50.685,2),('Svitavy',16.47,49.756,2),('Znojmo',16.05,48.86,2),('Břeclav',16.88,48.76,2),('Uherské Hradiště',17.46,49.07,2),('Chomutov',13.42,50.46,2),('Krnov',17.7,50.09,2),('Šumperk',16.97,49.97,3),('Mladá Boleslav',14.91,50.41,2),('Jičín',15.35,50.44,3),('Kutná Hora',15.27,49.95,3),('Most',13.64,50.5,3),('Rakovník',13.73,50.1,3),('Louny',13.8,50.36,3),('Pacov',15.0,49.47,3),('Milevsko',14.36,49.45,3),('Mikulov',16.64,48.805,3),('Jindřichův Hradec',15.0,49.144,2),('Beroun',14.07,49.96,3)]
json.dump(dict(cz=cz,D=B['D'],I=B['I'],R=R,city=city),open('page/data.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(len(R),[(x['n'],x['g'],x['save']) for x in R],os.path.getsize('page/data.json'))
