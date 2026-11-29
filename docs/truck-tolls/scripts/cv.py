import json,subprocess,time
B=json.load(open('car26.json'));B27=json.load(open('car27.json'))
W=[('Brno','Mladá Boleslav'),('Mělník','Hradec Králové'),('Brno','Liberec'),('Brno','Náchod'),('Praha','Napajedla'),('České Budějovice','Česká Lípa'),('Česká Lípa','Domažlice'),('Bohumín D1 (PL)','Třinec'),('Brno','Šumperk'),('Liberec','Ústí nad Orlicí'),('Jičín','Litoměřice'),('Hradec Králové','Halámky (AT)'),('Opava','Valašské Meziříčí'),('Brno','Strakonice'),('Liberec','Žďár nad Sázavou'),('Tábor','Ústí nad Orlicí'),('Náchod','Vysoké Mýto'),('Třeboň','Praha'),('Cínovec D8 (DE)','Karlovy Vary'),('Hradec Králové','Veselí nad Moravou')]
def v(p,q,c):
  o=subprocess.run(['curl','-s','-m','40','-A','route-analysis/1.0','-d',json.dumps({"locations":[{"lat":p[0],"lon":p[1]},{"lat":q[0],"lon":q[1]}],"costing":c,"directions_type":"none"}),'https://valhalla1.openstreetmap.de/route'],capture_output=True,text=True).stdout;time.sleep(1.2)
  try:s=json.loads(o)['trip']['summary'];return round(s['length']),round(s['time']/60),s['has_highway']
  except Exception:return None
out=[]
for a,b in W:
  c=[x for x in B if x['a']==a and x['b']==b]
  if not c: print('chybi',a,b);continue
  x=max(c,key=lambda x:x['min']);va=v(x['p0'],x['p1'],'auto');x['va']=va;out.append(x)
  ok=va and abs(va[0]-x['mkm'])<.12*x['mkm']
  c7=[y for y in B27 if y['a']==a and y['b']==b];y=max(c7,key=lambda y:y['min']) if c7 else None
  print(f"{a}–{b}: {x['km']:.0f}/{x['mkm']:.0f} km kamion {x['h']*60:.0f}/{x['mh']*60:.0f} auto {x['ch']*60:.0f}/{x['cmh']*60:.0f} mýto {x['toll']:.0f}/{x['mtoll']:.0f} úsp {x['mtot']-x['tot']:.0f} min {x['min']} | VALH auto {va} {'OK dálnice' if ok else 'JINAK'} | 2027 {y and (round(y['km']),round(y['mkm']),round(y['mh']*60),round(y['cmh']*60))}")
json.dump(out,open('cv.json','w'))
