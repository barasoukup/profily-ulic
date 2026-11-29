import json,collections
F=json.load(open('csd.json'));U=dict((f,u) for f,u in json.load(open('uni.json'))['use']);T={o['id']:o for o in json.load(open('csdtoll.json'))}
O='/Users/barasoukupova/streetdesign/docs/truck-tolls/'
R=collections.defaultdict(list);feat=[];tot=0;S=collections.Counter()
for i,f in enumerate(F):
  a=f['attributes'];o=T.get(a['CIS_SU'])
  if not o or o['toll'] or o['k']=='1': continue
  t=a['SN']+a['SNP']+a['TN']+a['TNP']+a['NSN'];s=a['NSN']+a['TNP'];ix=s/t if t else 0;n=U.get(i,[0])[0]
  g='silny' if n>=5 and s>=300 and ix>=.65 else 'mozny' if n>=5 and s>=200 and ix>=.5 else 'zkratka bez kamionu' if n>=5 else 'ostatni'
  S[g]+=s*o['len'];S[g+' km']+=o['len']
  R[o['r']].append((g,o['len'],s,ix,n,o))
  if s>=100 or n>=5: feat.append({"type":"Feature","properties":dict(silnice=o['r'],od=o['zu'],do=o['ku'],soupravy_den=s,vsechna=a['SV'],podil_dalkovych=round(ix,2),dvojic_zkratkou=n,hodnoceni=g),"geometry":{"type":"MultiLineString","coordinates":f['geometry']['paths']}})
json.dump({"type":"FeatureCollection","features":feat},open(O+'sit_bez_myta_2025.geojson','w'),ensure_ascii=False)
print({k:round(v) for k,v in S.items()})
tab=[]
for r,L in R.items():
  st=[x for x in L if x[0]=='silny'];k=sum(x[1] for x in st)
  if k>=10: tab.append((sum(x[1]*x[2] for x in st),r,k,min(x[2] for x in st),max(x[2] for x in st),sum(x[1]*x[3] for x in st)/k,max(x[4] for x in st),sum(x[1] for x in L),sorted(st,key=lambda x:-x[1]*x[2])[:3]))
tab.sort(reverse=True)
for x in tab: print(x[1],f"silne {x[2]:.0f} km z {x[7]:.0f} bez myta, soupravy {x[3]}–{x[4]} prumer {x[0]/x[2]:.0f}, dalkove {x[5]:.2f}, dvojic az {x[6]}",' ; '.join(f"({y[5]['x']:.2f},{y[5]['y']:.2f}) {y[5]['zu']}→{y[5]['ku']}" for y in x[8]))
for r,box in (('14',(15.9,16.6)),('19',(14.5,15.6)),('29',(14,15)),('55',(16.8,17.6)),('27',(13.2,13.8)),('17',(15.3,16.2)),('602',(15,15.7)),('43',(16.4,16.7)),('13',(14.2,15)),('15',(13.9,14.6))):
  L=[x for x in R[r] if box[0]<x[5]['x']<box[1]];k=sum(x[1] for x in L)
  print(r,round(k),'km dalkove',round(sum(x[1]*x[3] for x in L)/k,2),'kategorie',dict(collections.Counter(x[0] for x in L)))
