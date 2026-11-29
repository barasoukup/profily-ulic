import json,subprocess,time
from pick import pick
import os
V=json.load(open('val.json')) if os.path.exists('val.json') else {}
for r in json.load(open('c0.json')):
  c,m=pick(r)
  if not m: continue
  for tag,q in(('c',c),('m',m)):
    k=r['a']+'|'+r['b']+'|'+tag
    if V.get(k): continue
    g=q['geo'];T=g[-1][2];n=9;pts=[g[0]]
    for i in range(1,n): 
      pts.append(min((p for p in g),key=lambda p:abs(p[2]-T*i/n)))
    pts.append(g[-1])
    loc=[{"lat":p[1],"lon":p[0],"type":"break" if i in(0,len(pts)-1) else "through","radius":15} for i,p in enumerate(pts)]
    req={"locations":loc,"costing":"truck","costing_options":{"truck":{"top_speed":85,"weight":40,"length":16.5,"height":4,"axle_load":11.5}},"directions_type":"none"}
    o=subprocess.run(['curl','-s','-m','60','-A','route-analysis/1.0','-H','Content-Type: application/json','-d',json.dumps(req),'https://valhalla1.openstreetmap.de/route'],capture_output=True,text=True).stdout
    try:
      s=json.loads(o)['trip']['summary'];V[k]=[s['length'],s['time']/60]
    except Exception: V[k]=None;print(k,o[:150])
    time.sleep(1.5)
json.dump(V,open('val.json','w'))
