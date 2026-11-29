import json,subprocess,time,os
from csd import hill,near,sample
V=json.load(open('selv.json')) if os.path.exists('selv.json') else {}
def vh(g):
  T=g[-1][2];t=k=0
  # po 3 castech, vic bodu
  n=18;pts=[g[0]]+[min(g,key=lambda p:abs(p[2]-T*i/n)) for i in range(1,n)]+[g[-1]]
  for s in(0,9):
    P=pts[s:s+10]
    req={"locations":[{"lat":p[1],"lon":p[0],"type":"break" if i in(0,9) else "through","radius":20} for i,p in enumerate(P)],"costing":"truck","costing_options":{"truck":{"top_speed":85,"weight":12,"length":16.5,"height":3.9,"axle_load":9}},"directions_type":"none"}
    o=subprocess.run(['curl','-s','-m','60','-A','route-analysis/1.0','-H','Content-Type: application/json','-d',json.dumps(req),'https://valhalla1.openstreetmap.de/route'],capture_output=True,text=True).stdout;time.sleep(1.3)
    try:v=json.loads(o)['trip']['summary'];k+=v['length'];t+=v['time']/60
    except Exception:return None
  return [round(k),round(t)]
out=[]
for r in json.load(open('sel.json')):
  n=r['a']+' – '+r['b'];c,m=r['c'],r['m']
  for t,q in(('c',c),('m',m)):
    if n+t not in V: V[n+t]=vh(q['geo']);json.dump(V,open('selv.json','w'))
  hc=hill('s'+n+'c',c);hm=hill('s'+n+'m',m);F=44.68/1.21
  save=m['total']-c['total']+(hm[1]-hc[1])*F+(hm[2]-hc[2])*10
  seg={};
  for p in sample(c,.5):
    if p[4] or p[3]==0: continue
    a=near(p[0],p[1],.08)
    if a: s=seg.setdefault(a['CIS_SU'],[a['NSN']+a['TNP'],0,a]);s[1]+=.5
  w=sorted(seg.values(),key=lambda x:x[0]);L=sum(x[1] for x in w);ac=0;mn=None
  for x in w:
    ac+=x[1]
    if ac>=3: mn=x;break
  avg=sum(x[0]*x[1] for x in w)/L;ix=sum(x[1]*(x[0]/max(1,sum(x[2][k] for k in('SN','SNP','TN','TNP','NSN')))) for x in w)/L
  un=(c['uni']-m['uni'])
  print(f"{n}: cela {c['km']:.0f}/{m['km']:.0f} km, {c['h']*60:.0f}/{m['h']*60:.0f} min (kopce +{hc[2]:.0f}/+{hm[2]:.0f}) VALH {V[n+'c']}/{V[n+'m']} myto {c['toll']:.0f}/{m['toll']:.0f} úspora {m['total']-c['total']:.0f}→{save:.0f} plošně dálnice lepší o {un:.0f} (s kopci {un-(save-(m['total']-c['total'])):.0f}) | rozdíl {r['dc']['km']:.0f}/{r['dm']['km']:.0f} km bez mýta {r['dc']['free']:.0f} obce {r['dc']['town']:.0f} | soupr min {mn[0]} ({mn[2]['PSILNICE'].strip()} {mn[2]['ZU'].strip()}) prum {avg:.0f} idx {ix:.2f}\n    {' '.join(f'{a}:{k:.0f}' for a,k in r['dc']['seq'] if k>3)} || {' '.join(f'{a}:{k:.0f}' for a,k in r['dm']['seq'] if k>3)}")
