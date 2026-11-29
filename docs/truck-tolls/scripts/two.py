import json,subprocess,time
from csd import hill,census
for r in json.load(open('two.json')):
  for tag,q in(('c',r['cheap']),('m',r['mw2'])):
    g=q['geo'];T=g[-1][2];pts=[g[0]]+[min(g,key=lambda p:abs(p[2]-T*i/9)) for i in range(1,9)]+[g[-1]]
    req={"locations":[{"lat":p[1],"lon":p[0],"type":"break" if i in(0,9) else "through","radius":15} for i,p in enumerate(pts)],"costing":"truck","costing_options":{"truck":{"top_speed":85,"weight":40,"length":16.5,"height":4,"axle_load":11.5}},"directions_type":"none"}
    o=subprocess.run(['curl','-s','-m','60','-A','route-analysis/1.0','-H','Content-Type: application/json','-d',json.dumps(req),'https://valhalla1.openstreetmap.de/route'],capture_output=True,text=True).stdout
    try:v=json.loads(o)['trip']['summary'];v=(round(v['length']),round(v['time']/60))
    except Exception:v=o[:150]
    asc,l,mi,st=hill('two'+r['a']+r['b']+tag,q);S,seg=census(q)
    nd=[(g[2]['NSN']+g[2]['TNP'],g[1],g[2]['PSILNICE'].strip()) for g in seg if g[1]>=1.5 and not g[2]['PSILNICE'].startswith('D')]
    print(r['a'],r['b'],tag,round(q['km'],1),round(q['h']*60),'toll',round(q['toll']),'total',round(q['total']),'VALH',v,'asc',round(asc),'+l',round(l,1),'+min',round(mi,1),'s kopci',round(q['total']+l*44.68/1.21+mi*10),'steep',st,'min',sorted(nd)[:4] if tag=='c' else '')
    time.sleep(1.5)
