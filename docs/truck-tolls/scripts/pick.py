import json
def pick(r):
  c=r['cheap'];best=None
  for k in('fast','mw1','mw2','mw3'):
    m=r[k]
    if m['c'][0]-c['c'][0]<25:continue
    if m['c'][0]/m['km']<.35:continue
    if best is None or m['total']<best['total']:best=m;best['k']=k
  return c,best
if __name__=='__main__':
  for r in json.load(open('c0.json')):
    c,m=pick(r)
    if not m: print(r['a'],r['b'],'-- zadna');continue
    s=lambda q:' '.join(f"{a}:{k:.0f}" for a,k in q['seq'] if k>3)
    print(f"{r['a']}–{r['b']} [{m['k']}] km {c['km']:.0f}/{m['km']:.0f} min {c['h']*60:.0f}/{m['h']*60:.0f} obce {c['town']:.0f}/{m['town']:.0f} myto {c['toll']:.0f}/{m['toll']:.0f} celk {c['total']:.0f}/{m['total']:.0f} plosne {c['uniTotal']:.0f}/{m['uniTotal']:.0f}; {s(c)} || {s(m)}")
