import json
from xl import rows
M={2000:dict(NSN='P',TNP='O',TN='N',SV='X',TV='U'),2005:dict(NSN='P',TNP='O',TN='N',SV='X',TV='U'),2010:dict(TN='O',TNP='P',NSN='Q',SV='Y',TV='V'),2016:dict(TN='O',TNP='P',NSN='Q',SV='Y',TV='V'),2020:dict(TN='O',TNP='P',NSN='Q',SV='Y',TV='V'),2025:dict(TN='P',TNP='Q',NSN='R',SV='X',TV='U')}
D={}
def f(x):
  try:return round(float(x))
  except:return None
for y,m in M.items():
  D[y]={}
  for sh,o in rows(f'xl/{y}.xlsx'):
    u=o.get('E','')
    if len(u)>=6 and u[1]=='-' and u not in D[y]:
      D[y][u]=dict(sil=o.get('D','').strip(),zu=o.get('H',''),ku=o.get('I',''),kraj=o.get('C',''),**{k:f(o.get(c)) for k,c in m.items()})
json.dump(D,open('hist.json','w'))
print({y:len(d) for y,d in D.items()})
for u,n in [('5-0688','I/43 Svitavy–Třebovice'),('5-0750','I/14 ČT–Třebovice'),('5-0762','I/14 v ČT'),('5-0761','I/14 v ČT sever'),('5-0760','I/14 ČT–Ústí'),('5-0780','I/14 Ústí–Libchavy'),('5-0800','I/14 Libchavy–Vamberk'),('5-0820','I/14 Vamberk–Rychnov'),('5-0836','I/14 Rychnov–Solnice'),('5-4400','I/14 Solnice–Podbřezí'),('5-0840','I/14 u Dobrušky'),('5-0859','I/14 Dobruška–Nové Město'),('5-0860','I/14 Nové Město–Náchod'),('5-0130','I/33 hranice Náchod'),('5-1440','I/11 Častolovice–Kostelec'),('5-0670','I/43 Svitavy jih'),('5-0570','I/35 Litomyšl–Svitavy'),('5-0700','I/43 Třebovice–Lanškroun')]:
  print(n,u,' | '.join(f"{y}: "+(f"soupr {(d['NSN'] or 0)+(d['TNP'] or 0)} TV {d['TV']} SV {d['SV']}" if (d:=D[y].get(u)) and d['SV'] else '-') for y in D))
  for y in(2010,2016,2020,2025):
    d=D[y].get(u)
    if d:print('    ',y,d['sil'],d['zu'],'→',d['ku'])
for y in(2000,2005,2010,2016,2020):
  print(y,[(u,d['zu'],d['ku'],(d['NSN'] or 0)+(d['TNP'] or 0),d['TV'],d['SV']) for u,d in D[y].items() if d['sil']=='14' and any(w in d['zu']+d['ku'] for w in('Třeb','Ústí','Ústi','Libch','Vamb'))])
