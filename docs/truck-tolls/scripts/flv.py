import json,subprocess,time
from csd import hill
F=44.68/1.21;S={(x['a'],x['b']):x for x in json.load(open('fl.json'))}
def cu(a):return subprocess.run(['curl','-s','-m','40','-A','route-analysis/1.0']+a,capture_output=True,text=True).stdout
def osrm(P):
  try:o=json.loads(cu(['https://router.project-osrm.org/route/v1/driving/'+';'.join(f'{p[0]},{p[1]}' for p in P)+'?overview=false']))['routes'][0];return round(o['distance']/1000),round(o['duration']/60)
  except Exception:return None
def val(P):
  try:o=json.loads(cu(['-d',json.dumps({"locations":[{"lon":p[0],"lat":p[1]} for p in P],"costing":"auto","directions_type":"none"}),'https://valhalla1.openstreetmap.de/route']))['trip']['summary'];return round(o['length']),round(o['time']/60)
  except Exception:return None
out=[]
for r in json.load(open('fl27.json')):
  c,m=r['c'],r['m'];n=r['a']+r['b'];hc=hill('fl'+n+'c',c);hm=hill('fl'+n+'m',m);sv=m['total']-c['total']+(hm[1]-hc[1])*F+(hm[2]-hc[2])*10
  g=c['geo'];T=g[-1][2];V=[min(g,key=lambda p:abs(p[2]-T*i/4)) for i in(1,2,3)]
  A=[r and g[0][:2],g[-1][:2]];o1=osrm(A);time.sleep(1.3);o2=osrm([A[0]]+[v[:2] for v in V]+[A[1]]);time.sleep(1.3);v1=val(A);time.sleep(1.2)
  x=S[r['a'],r['b']];un=sv-(7.0691*c['km']-c['toll'])+(7.0691*m['km']-m['toll'])
  print(f"{r['a']} – {r['b']}: {c['km']:.0f}/{m['km']:.0f} km ({m['km']/c['km']:.2f}) auto {c['car']*60:.0f}/{m['car']*60:.0f} OSRM nejr {o1} silnice {o2} VALH {v1} kam {c['h']*60:.0f}/{m['h']*60:.0f} mýto {c['toll']:.0f}/{m['toll']:.0f} úsp s kopci {sv:.0f} plošně {un:.0f} min {x['min']} ø{x['avg']:.0f} {x['sh']:.1%} | {' '.join(f'{a}:{k:.0f}' for a,k in c['seq'] if k>5)}")
