import{ways,snap,snapRef,tree,path,sum,towns,W,places,lat,lon,E}from'./route.mjs';import{hav}from'./graph.mjs';import fs from'fs';
const B=[['Rozvadov (DE)',49.66,12.54,'^D5'],['Folmava (DE)',49.346,12.85,'(^|;)26'],['Cínovec D8 (DE)',50.80,13.97,'^D8'],['Hora Sv. Šebestiána (DE)',50.51,13.25,'(^|;)7(;|$)'],['Pomezí n. O. (DE)',50.08,12.27,'(^|;)(6|D6|606)(;|$)'],['Hrádek n. N. (DE/PL)',50.84,14.83,'(^|;)35'],['Habartice (PL)',51.0,15.06,'(^|;)13'],['Harrachov (PL)',50.78,15.39,'(^|;)10(;|$)'],['Královec (PL)',50.675,15.97,'(^|;)16'],['Náchod-Běloves (PL)',50.425,16.21,'(^|;)33'],['Dolní Lipka (PL)',50.09,16.71,'(^|;)43(;|$)'],['Mikulovice (PL)',50.305,17.32,'(^|;)44|(^|;)457'],['Bohumín D1 (PL)',49.95,18.36,'^D1'],['Chotěbuz (PL)',49.77,18.6,'D48'],['Mosty u J. (SK)',49.52,18.77,'(^|;)68|(^|;)11'],['Bílá-Bumbálka (SK)',49.41,18.42,'(^|;)35'],['Starý Hrozenkov (SK)',48.965,17.89,'(^|;)50'],['Lanžhot D2 (SK)',48.70,16.97,'^D2'],['Mikulov (AT)',48.785,16.63,'(^|;)(52|D52)'],['Hatě (AT)',48.77,16.07,'(^|;)38'],['Dolní Dvořiště (AT)',48.63,14.45,'(^|;)(3|D3)(;|$)'],['Halámky (AT)',48.85,14.92,'(^|;)24|(^|;)103'],['Strážný (DE)',48.90,13.73,'(^|;)4(;|$)'],['Železná Ruda (DE)',49.13,13.22,'(^|;)27']];
const C='Praha,Brno,Ostrava,Plzeň,Liberec,Olomouc,České Budějovice,Hradec Králové,Pardubice,Ústí nad Labem,Zlín,Karlovy Vary,Jihlava,Teplice,Most,Chomutov,Mladá Boleslav,Opava,Frýdek-Místek,Prostějov,Přerov,Cheb,Česká Lípa,Třebíč,Znojmo,Tábor,Písek,Příbram,Trutnov,Kolín,Kutná Hora,Břeclav,Uherské Hradiště,Hodonín,Šumperk,Svitavy,Havlíčkův Brod,Klatovy,Strakonice,Jičín,Náchod,Ústí nad Orlicí,Žďár nad Sázavou,Jindřichův Hradec,Pelhřimov,Nový Jičín,Vsetín,Krnov,Louny,Žatec,Litoměřice,Mělník,Nymburk,Beroun,Rakovník,Kladno,Domažlice,Humpolec'.split(',');
const Z=[];for(const c of C){const p=places.filter(o=>o.n===c).sort((a,b)=>(b.p==='city')-(a.p==='city')||(b.p==='town')-(a.p==='town')||b.pop-a.pop)[0];const s=snap(p.y,p.x);Z.push({n:c,i:s[0],d:s[1]})}
for(const b of B){const s=snapRef(b[1],b[2],new RegExp(b[3]));Z.push({n:b[0],i:s[0],d:s[1]})}
for(const z of Z)if(z.d>2)console.error(z.n,z.d.toFixed(1),lat[z.i],lon[z.i]);

const F=JSON.parse(fs.readFileSync('csd.json')),TT=new Map(JSON.parse(fs.readFileSync('csdtoll.json')).map(o=>[o.id,o]));
const CC=.01,G=new Map();F.forEach((f,fi)=>{const a=f.attributes;if(!a.SV||!f.geometry)return;for(const p of f.geometry.paths)for(let k=1;k<p.length;k++){const[x1,y1]=p[k-1],[x2,y2]=p[k];for(let i=Math.floor(Math.min(x1,x2)/CC);i<=Math.floor(Math.max(x1,x2)/CC);i++)for(let j=Math.floor(Math.min(y1,y2)/CC);j<=Math.floor(Math.max(y1,y2)/CC);j++){const K=i+','+j;(G.get(K)||G.set(K,[]).get(K)).push([x1,y1,x2,y2,fi])}}});
const cache=new Map();
function census(e){if(cache.has(e))return cache.get(e);const x=(lon[E.a[e]]+lon[E.b[e]])/2,y=(lat[E.a[e]]+lat[E.b[e]])/2;const refs=(ways[E.w[e]].t.ref||'').split(';').map(r=>r.match(/\d+/)?.[0]);let b=-1,bd=.09;const i=Math.floor(x/CC),j=Math.floor(y/CC);
 for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const[x1,y1,x2,y2,fi]of G.get((i+a)+','+(j+c))||[]){const ux=(x2-x1)*71.6,uy=(y2-y1)*111.2,vx=(x-x1)*71.6,vy=(y-y1)*111.2,L=ux*ux+uy*uy||1e-12;const t=Math.max(0,Math.min(1,(ux*vx+uy*vy)/L));let d=Math.hypot(vx-t*ux,vy-t*uy);if(!refs.includes(F[fi].attributes.PSILNICE.match(/\d+/)?.[0]))d+=.04;if(d<bd){bd=d;b=fi}}
 cache.set(e,b);return b}

const ST=new Map();
for(let a=0;a<Z.length;a++){const T={};for(const k of['cheap','fast','mw1','mw2','mw3'])T[k]=tree(Z[a].i,W[k]);
 for(let b=a+1;b<Z.length;b++){if(hav(lat[Z[a].i],lon[Z[a].i],lat[Z[b].i],lon[Z[b].i])<30)continue;
  const p=path(T.cheap,Z[b].i),c=sum(p);let alt=0;for(const k of['fast','mw1','mw2','mw3']){const q=sum(path(T[k],Z[b].i));if(q.c[0]-c.c[0]<20||q.c[0]/q.km<.35)continue;if(q.km<=1.4*c.km&&q.h<=1.1*c.h){alt=1;break}}
  const g=new Map();for(const e of p){if(E.cls[e]===0)continue;const f=census(e);if(f>=0)g.set(f,(g.get(f)||0)+E.km[e])}
  for(const[f,km]of g){if(km<.5)continue;const u=ST.get(f)||[0,0];u[0]++;u[1]+=alt;ST.set(f,u)}}}
fs.writeFileSync('alt.json',JSON.stringify([...ST]));
// zastavba po useku
const{near}=await(await import('./graph.mjs')).load();
const out=[];
F.forEach((f,fi)=>{const a=f.attributes;if(!a.SV||!f.geometry||a.PKOD_TR_K==='1')return;const o=TT.get(a.CIS_SU);let built=0,tot=0,cx=0,cy=0;
 for(const p of f.geometry.paths)for(let k=1;k<p.length;k++){const[x1,y1]=p[k-1],[x2,y2]=p[k];const km=Math.hypot((x2-x1)*71.6,(y2-y1)*111.2);const n=Math.max(1,Math.ceil(km/.05));for(let q=0;q<n;q++){const x=x1+(x2-x1)*(q+.5)/n,y=y1+(y2-y1)*(q+.5)/n;tot+=km/n;if(near(x,y)){built+=km/n;cx+=x*km/n;cy+=y*km/n}}}
 if(built<.15)return;out.push({id:a.CIS_SU,fi,r:a.PSILNICE.trim(),k:a.PKOD_TR_K,s:a.NSN+a.TNP,sv:a.SV,toll:o?.toll,built,tot,x:cx/built,y:cy/built,zu:a.ZU.trim(),ku:a.KU.trim()})});
fs.writeFileSync('built.json',JSON.stringify(out));console.log(out.length,ST.size);
