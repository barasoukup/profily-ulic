import{snap,tree,path,sum,towns,W,E,lat,lon}from'./route.mjs';import fs from'fs';
const G={Lovosice:[50.5115,14.0455],Liberec:[50.767,15.056],Humpolec:[49.541,15.359],'Písek':[49.309,14.147]};const out=[];
for(const[a,b,kc]of[['Lovosice','Liberec','cheap'],['Humpolec','Písek','fast']]){const r={a,b};const i=snap(...G[a])[0],j=snap(...G[b])[0];
 for(const[k,w]of[['cheap',kc],['mw2','mw2']]){const p=path(tree(i,W[w]),j),s=sum(p);s.uniTotal=s.oper+s.km*5.9644;s.towns=towns(p);s.geo=[];let acc=0;for(const e of p){acc+=E.km[e];s.geo.push([+lon[E.b[e]].toFixed(5),+lat[E.b[e]].toFixed(5),+acc.toFixed(2),E.cls[e]])}r[k]=s}
 for(const k of['fast','mw1','mw3'])r[k]=r.mw2;out.push(r)}
fs.writeFileSync('two.json',JSON.stringify(out));
