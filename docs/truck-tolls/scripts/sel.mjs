import{snap,tree,path,sum,towns,W,E,lat,lon,places}from'./route.mjs';import fs from'fs';
const S=JSON.parse(process.env.S);const XY={'Cínovec (DE)':[50.7668,13.9674],'Dolní Dvořiště (AT)':[48.634,14.452],'Praha-východ':[50.083,14.61]};
const g=n=>{if(XY[n])return snap(...XY[n])[0];const p=places.filter(o=>o.n===n&&o.p!=='village').sort((a,b)=>(b.p==='city')-(a.p==='city')||b.pop-a.pop)[0];return snap(p.y,p.x)[0]};
const out=[];
for(const[a,b]of S){const i=g(a),j=g(b);const T={};for(const k of['cheap','fast','uniform','mw1','mw2'])T[k]=tree(i,W[k]);const p=path(T.cheap,j),c=sum(p);let M=null,pm;
 for(const k of['fast','uniform','mw1','mw2']){const q=path(T[k],j),s=sum(q);if(s.c[0]-c.c[0]<15||s.km>1.3*c.km||s.h>c.h*1.02)continue;if(!M||s.total<M.total){M=s;pm=q}}
 if(!M){console.error('zadna',a,b);continue}
 const pk=(p,s)=>{s.uni=s.oper+s.km*5.9644;s.geo=[];let acc=0;for(const e of p){acc+=E.km[e];s.geo.push([+lon[E.b[e]].toFixed(5),+lat[E.b[e]].toFixed(5),+acc.toFixed(2),E.cls[e],0])}s.towns=towns(p);return s};
 const inM=new Set(pm),inC=new Set(p);const dc=sum(p.filter(e=>!inM.has(e))),dm=sum(pm.filter(e=>!inC.has(e)));
 const C=pk(p,c),D=pk(pm,M);p.forEach((e,n)=>C.geo[n][4]=inM.has(e)?1:0);out.push({a,b,c:C,m:D,dc,dm,dt:towns(p.filter(e=>!inM.has(e))).map(t=>t.n)})}
fs.writeFileSync('sel.json',JSON.stringify(out));
