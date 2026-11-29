import json,math,collections,subprocess,time,os
from pick import pick
F=json.load(open('csd.json'));G=collections.defaultdict(list);C=.01
for f in F:
  a=f['attributes']
  if a['NSN'] is None or not a['SV']: continue
  for p in f.get('geometry',{}).get('paths',[]):
    for (x1,y1),(x2,y2) in zip(p,p[1:]):
      for i in range(int(min(x1,x2)/C),int(max(x1,x2)/C)+1):
        for j in range(int(min(y1,y2)/C),int(max(y1,y2)/C)+1): G[i,j].append((x1,y1,x2,y2,a))
KX=71.6;KY=111.2
def near(x,y,tol):
  b=None;bd=tol;i,j=int(x/C),int(y/C)
  for di in(-1,0,1):
    for dj in(-1,0,1):
      for x1,y1,x2,y2,a in G.get((i+di,j+dj),()):
        ux,uy=(x2-x1)*KX,(y2-y1)*KY;vx,vy=(x-x1)*KX,(y-y1)*KY;L=ux*ux+uy*uy or 1e-12
        t=max(0,min(1,(ux*vx+uy*vy)/L));d=math.hypot(vx-t*ux,vy-t*uy)
        if d<bd: bd=d;b=a
  return b
def sample(q,step):
  g=q['geo'];out=[];t=0;k=0
  while t<=g[-1][2]:
    while k<len(g)-1 and g[k][2]<t:k+=1
    out.append(g[k]);t+=step
  return out
def census(q):
  S=[];
  for p in sample(q,.5):
    a=near(p[0],p[1],.08)
    S.append((p,a))
  seg=[]
  for p,a in S:
    if a is None: continue
    k=a['CIS_SU']
    if seg and seg[-1][0]==k: seg[-1][1]+=.5
    else: seg.append([k,.5,a])
  return S,seg
H=json.load(open('h.json')) if os.path.exists('h.json') else {}
def heights(key,q):
  if key in H: return H[key]
  s=sample(q,.25);out=[]
  for i in range(0,len(s),600):
    r=subprocess.run(['curl','-s','-m','60','-A','route-analysis/1.0','-H','Content-Type: application/json','-d',json.dumps({"shape":[{"lat":p[1],"lon":p[0]} for p in s[i:i+600]]}),'https://valhalla1.openstreetmap.de/height'],capture_output=True,text=True).stdout
    h=json.loads(r)['height'];out+=h;time.sleep(1.2)
  H[key]=out;json.dump(H,open('h.json','w'));return out
def hill(key,q):
  h=heights(key,q);s=sample(q,.25);n=min(len(h),len(s));h=h[:n]
  h=[sum(h[max(0,i-2):i+3])/len(h[max(0,i-2):i+3]) for i in range(n)]
  V=[82/3.6,64/3.6,54/3.6,43/3.6];asc=0;fuel=0;tm=0;steep=0
  for i in range(1,n):
    c=s[i][3];v=V[c];sl=(h[i]-h[i-1])/250;lim=.045 if c==0 else .09;sl=max(-lim,min(lim,sl));asc+=max(0,sl*250);
    if sl>.04: steep+=.25
    mg=40000*9.81;f=lambda v,sl:mg*(.0055+sl)+.5*1.2*5.5*v*v
    e=f(v,sl);fuel+=(max(0,e)-max(0,f(v,0)))*250
    vv=v
    if e*v>300000:
      vv=v
      while vv>5 and f(vv,sl)*vv>300000: vv-=.2
    if sl<-.05: vv=min(vv,50/3.6)
    tm+=250/vv-250/v
  l=max(0,fuel)/.42/35.8e6
  return asc,l,tm/60,steep
if __name__=='__main__':
  R=[]
  for r in json.load(open('c0.json')):
    c,m=pick(r)
    if not m or r['a']=='Hodonín':continue
    n=r['a'].replace(' (hranice ',' (')+' – '+r['b'].replace(' (hranice ',' (');o=dict(n=n,c0=m['total']-c['total'])
    for t,q in(('c',c),('m',m)):
      asc,l,mi,st=hill(n+t,q);S,seg=census(q)
      nd=[g for g in seg if g[1]>=1.5 and not g[2]['PSILNICE'].startswith('D')] if t=='c' else [g for g in seg if g[2]['PSILNICE'].startswith('D') and g[1]>=2]
      w=sorted((g[2]['NSN']+g[2]['TNP'],g[1],g[2]['PSILNICE'],g[2]['ZU'],g[2]['KU'],g[2]['SV']) for g in nd);T=sum(x[1] for x in w);ac=0;med=None
      for x in w:
        ac+=x[1]
        if ac>=T/2: med=x[0];break
      o[t]=dict(asc=asc,l=l,mi=mi,st=st,min=w[0] if w else None,max=w[-1] if w else None,med=med,cov=sum(1 for p,a in S if a)/len(S),total=q['total']+l*44.68/1.21+mi/60*600,min_=q['h']*60+mi)
      rd=collections.defaultdict(list)
      for g in nd: rd[g[2]['PSILNICE']].append((g[2]['NSN']+g[2]['TNP'],g[1]))
      o[t]['rd']={k:(min(a for a,b in v),round(sum(a*b for a,b in v)/sum(b for a,b in v)),max(a for a,b in v),round(sum(b for a,b in v))) for k,v in rd.items() if sum(b for a,b in v)>=5}
    R.append(o);print(f"{n}\n  úspora {o['c0']:.0f}→{o['m']['total']-o['c']['total']:.0f} stoupání {o['c']['asc']:.0f}/{o['m']['asc']:.0f} m  +l {o['c']['l']:.1f}/{o['m']['l']:.1f}  min {o['c']['min_']:.0f}/{o['m']['min_']:.0f} (+{o['c']['mi']:.0f}/+{o['m']['mi']:.0f}) strmé km {o['c']['st']:.0f}/{o['m']['st']:.0f} cov {o['c']['cov']:.2f}\n  soupravy mimo: min {o['c']['min']} med {o['c']['med']} max {o['c']['max'][:3] if o['c']['max'] else ''}; D med {o['m']['med']}\n  {o['c']['rd']}")
  json.dump(R,open('csdr.json','w'))
