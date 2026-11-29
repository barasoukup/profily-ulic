import{snap,tree,path,sum,towns,W,places,lat,lon,E,P}from'./route.mjs';import fs from'fs';
const g=n=>{const X={'Náchod (hranice PL)':[50.4235,16.214],'Cínovec (hranice DE)':[50.7668,13.9674],'Folmava (hranice DE)':[49.346,12.86],'Rozvadov (hranice DE)':[49.6784,12.6052],'Dolní Dvořiště (hranice AT)':[48.634,14.452],'Krnov':[50.09,17.70]}[n];if(X)return snap(...X)[0];const p=places.filter(o=>o.n===n&&o.p!=='village').sort((a,b)=>(b.p==='city')-(a.p==='city')||b.pop-a.pop)[0];return snap(p.y,p.x)[0]};
const L=JSON.parse(process.env.L);const out=[];
for(const[a,b,via]of L){const i=g(a),j=g(b),v=via?g(via):null;const r={a,b};
 for(const k of Object.keys(W)){let p;if(v&&/mw/.test(k))p=[...path(tree(i,W[k]),v),...path(tree(v,W[k]),j)];else p=path(tree(i,W[k]),j);
  const s=sum(p);s.uniTotal=s.oper+s.km*P.mw;s.t27=s.oper+s.toll/1;s.towns=towns(p);s.geo=[];let acc=0;for(const e of p){acc+=E.km[e];s.geo.push([+lon[E.b[e]].toFixed(5),+lat[E.b[e]].toFixed(5),+acc.toFixed(2),E.cls[e]])}r[k]=s}
 out.push(r)}
fs.writeFileSync(process.env.O,JSON.stringify(out));
