import{ways,snap,snapRef,tree,path,sum,towns,W,places,lat,lon,E}from'./route.mjs';import{hav}from'./graph.mjs';import fs from'fs';
const B=[['Rozvadov (DE)',49.66,12.54,'^D5'],['Folmava (DE)',49.346,12.85,'(^|;)26'],['Cínovec D8 (DE)',50.80,13.97,'^D8'],['Hora Sv. Šebestiána (DE)',50.51,13.25,'(^|;)7(;|$)'],['Pomezí n. O. (DE)',50.08,12.27,'(^|;)(6|D6|606)(;|$)'],['Hrádek n. N. (DE/PL)',50.84,14.83,'(^|;)35'],['Habartice (PL)',51.0,15.06,'(^|;)13'],['Harrachov (PL)',50.78,15.39,'(^|;)10(;|$)'],['Královec (PL)',50.675,15.97,'(^|;)16'],['Náchod-Běloves (PL)',50.425,16.21,'(^|;)33'],['Dolní Lipka (PL)',50.09,16.71,'(^|;)43(;|$)'],['Mikulovice (PL)',50.305,17.32,'(^|;)44|(^|;)457'],['Bohumín D1 (PL)',49.95,18.36,'^D1'],['Chotěbuz (PL)',49.77,18.6,'D48'],['Mosty u J. (SK)',49.52,18.77,'(^|;)68|(^|;)11'],['Bílá-Bumbálka (SK)',49.41,18.42,'(^|;)35'],['Starý Hrozenkov (SK)',48.965,17.89,'(^|;)50'],['Lanžhot D2 (SK)',48.70,16.97,'^D2'],['Mikulov (AT)',48.785,16.63,'(^|;)(52|D52)'],['Hatě (AT)',48.77,16.07,'(^|;)38'],['Dolní Dvořiště (AT)',48.63,14.45,'(^|;)(3|D3)(;|$)'],['Halámky (AT)',48.85,14.92,'(^|;)24|(^|;)103'],['Strážný (DE)',48.90,13.73,'(^|;)4(;|$)'],['Železná Ruda (DE)',49.13,13.22,'(^|;)27']];
const C='Praha,Brno,Ostrava,Plzeň,Liberec,Olomouc,České Budějovice,Hradec Králové,Pardubice,Ústí nad Labem,Zlín,Karlovy Vary,Jihlava,Teplice,Most,Chomutov,Mladá Boleslav,Opava,Frýdek-Místek,Prostějov,Přerov,Cheb,Česká Lípa,Třebíč,Znojmo,Tábor,Písek,Příbram,Trutnov,Kolín,Kutná Hora,Břeclav,Uherské Hradiště,Hodonín,Šumperk,Svitavy,Havlíčkův Brod,Klatovy,Strakonice,Jičín,Náchod,Ústí nad Orlicí,Žďár nad Sázavou,Jindřichův Hradec,Pelhřimov,Nový Jičín,Vsetín,Krnov,Louny,Žatec,Litoměřice,Mělník,Nymburk,Beroun,Rakovník,Kladno,Domažlice,Humpolec'.split(',');
const Z=[];for(const c of C){const p=places.filter(o=>o.n===c).sort((a,b)=>(b.p==='city')-(a.p==='city')||(b.p==='town')-(a.p==='town')||b.pop-a.pop)[0];const s=snap(p.y,p.x);Z.push({n:c,i:s[0],d:s[1]})}
for(const b of B){const s=snapRef(b[1],b[2],new RegExp(b[3]));Z.push({n:b[0],i:s[0],d:s[1]})}
const have=new Set(Z.map(z=>z.n));for(const p of places.filter(o=>o.p==='town'&&o.pop>=7000&&!have.has(o.n))){const q=snap(p.y,p.x);if(q[1]<2&&!Z.some(z=>z.i===q[0]))Z.push({n:p.n,i:q[0],d:q[1]})}
for(const z of Z)if(z.d>2)console.error(z.n,z.d.toFixed(1),lat[z.i],lon[z.i]);

const F=JSON.parse(fs.readFileSync('csd.json')),TT=new Map(JSON.parse(fs.readFileSync('csdtoll.json')).map(o=>[o.id,o]));
const CC=.01,G=new Map();F.forEach((f,fi)=>{const a=f.attributes;if(!a.SV||!f.geometry)return;for(const p of f.geometry.paths)for(let k=1;k<p.length;k++){const[x1,y1]=p[k-1],[x2,y2]=p[k];for(let i=Math.floor(Math.min(x1,x2)/CC);i<=Math.floor(Math.max(x1,x2)/CC);i++)for(let j=Math.floor(Math.min(y1,y2)/CC);j<=Math.floor(Math.max(y1,y2)/CC);j++){const K=i+','+j;(G.get(K)||G.set(K,[]).get(K)).push([x1,y1,x2,y2,fi])}}});
const cache=new Map();
function census(e){if(cache.has(e))return cache.get(e);const x=(lon[E.a[e]]+lon[E.b[e]])/2,y=(lat[E.a[e]]+lat[E.b[e]])/2;const refs=(ways[E.w[e]].t.ref||'').split(';').map(r=>r.match(/\d+/)?.[0]);let b=-1,bd=.09;const i=Math.floor(x/CC),j=Math.floor(y/CC);
 for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const[x1,y1,x2,y2,fi]of G.get((i+a)+','+(j+c))||[]){const ux=(x2-x1)*71.6,uy=(y2-y1)*111.2,vx=(x-x1)*71.6,vy=(y-y1)*111.2,L=ux*ux+uy*uy||1e-12;const t=Math.max(0,Math.min(1,(ux*vx+uy*vy)/L));let d=Math.hypot(vx-t*ux,vy-t*uy);if(!refs.includes(F[fi].attributes.PSILNICE.match(/\d+/)?.[0]))d+=.04;if(d<bd){bd=d;b=fi}}
 cache.set(e,b);return b}

console.error('uzlu',Z.length);

// osobni auto
const Mx=E.a.length,CH=new Float64Array(Mx),CW=new Float64Array(Mx);const pk=x=>x==='CZ:urban'?50:x==='CZ:rural'?90:x==='CZ:motorway'?130:parseInt(x)||0;
for(let e=0;e<Mx;e++){const t=ways[E.w[e]].t,c=E.cls[e],ms=pk(t.maxspeed||t['maxspeed:forward']||''),link=/_link/.test(t.highway),dual=/^trunk/.test(t.highway)&&t.oneway==='yes';let v;
 if(c===0)v=Math.min(115,(ms||130)*.9);else if(dual)v=Math.min(92,(ms||110)*.88);else if(ms?ms<=50:E.town[e])v=Math.min([0,35,33,30][c],(ms||50)*.88);else v=Math.min([0,69,60,48][c],(ms||90)*.92);
 if(link)v=Math.min(v,55);if(t.junction==='roundabout')v=28;CH[e]=E.km[e]/v;CW[e]=CH[e]*(c===3?1.1:1)}
const test=process.env.TEST;
if(test){for(const[a,b]of JSON.parse(test)){const i=snap(...a)[0],j=snap(...b)[0];for(const[n,A]of[['auto',CW],['kamion',W.cheap]]){const p=path(tree(i,A),j),q=sum(p);console.log(n,q.km.toFixed(0)+' km, autem',(p.reduce((s,e)=>s+CH[e],0)*60).toFixed(0)+' min, kamionem',(q.h*60).toFixed(0),'D',q.c[0].toFixed(0),q.seq.filter(x=>x[1]>3).map(x=>x[0]+':'+x[1].toFixed(0)).join(' '))}}process.exit()}
const best=new Map();let pairs=0,div=0;
for(let a=0;a<Z.length;a++){const tc=tree(Z[a].i,W.cheap),ta=tree(Z[a].i,CW);
 for(let b=0;b<Z.length;b++){if(a===b)continue;const d=hav(lat[Z[a].i],lon[Z[a].i],lat[Z[b].i],lon[Z[b].i]);if(d<30||d>280)continue;pairs++;
  const p=path(tc,Z[b].i),q=path(ta,Z[b].i);const inQ=new Set(q),inP=new Set(p);
  // souvisle rozdilne bloky kamionu
  let B=[],cur=[],gap=0;for(const e of p){if(!inQ.has(e)){cur.push(e);gap=0}else if(cur.length){gap+=E.km[e];if(gap>4){B.push(cur);cur=[]}else cur.push(e)}}if(cur.length)B.push(cur);
  let any=false;
  for(const bl of B){const sc=sum(bl);if(sc.km<15||sc.c[0]>.3*sc.km)continue;
   // odpovidajici cast auta: mezi stejnymi uzly
   const s0=E.a[bl[0]],s1=E.b[bl[bl.length-1]];let x=q.findIndex(e=>E.a[e]===s0),y=q.findIndex(e=>E.b[e]===s1);if(x<0)x=0;if(y<0)y=q.length-1;if(y<=x)continue;const qm=q.slice(x,y+1);const sm=sum(qm);if(sm.c[0]<.5*sm.km||sm.c[0]-sc.c[0]<15)continue;if(sm.km>1.8*sc.km)continue;
   const cb=bl.reduce((s,e)=>s+CH[e],0),cm=qm.reduce((s,e)=>s+CH[e],0);if(cb-cm<2/60)continue;any=true;
   const g=new Map();for(const e of bl){if(E.cls[e]===0)continue;const f=census(e);if(f>=0)g.set(f,(g.get(f)||0)+E.km[e])}
   const w=[...g].map(([f,km])=>[F[f].attributes.NSN+F[f].attributes.TNP,km,f]).sort((x,y)=>x[0]-y[0]);let ac=0,mn=null;for(const z of w){ac+=z[1];if(ac>=2.5){mn=z;break}}if(!mn)continue;
   const tot=w.reduce((s,z)=>s+z[1],0),avg=w.reduce((s,z)=>s+z[0]*z[1],0)/tot;
   const key=[...g].filter(([f,km])=>km>=2).map(([f])=>F[f].attributes.PSILNICE.trim()+F[f].attributes.CIS_SU).sort().join('_').slice(0,90);
   const o={a:Z[a].n,b:Z[b].n,min:mn[0],avg,minr:F[mn[2]].attributes.PSILNICE.trim()+' '+F[mn[2]].attributes.ZU.trim(),km:sc.km,mkm:sm.km,h:sc.h,mh:sm.h,ch:cb,cmh:cm,toll:sc.toll,mtoll:sm.toll,tot:sc.total,mtot:sm.total,free:sc.free,town:sc.town,seq:sc.seq,mseq:sm.seq,tn:towns(bl).map(t=>t.n),p0:[lat[s0],lon[s0]],p1:[lat[s1],lon[s1]],n:1};
   const r=best.get(key);if(!r)best.set(key,o);else r.n++}
  if(any)div++}
 if(a%20===0)process.stderr.write(a+' ')}
fs.writeFileSync(process.env.O,JSON.stringify([...best.values()]));console.log('dvojic',pairs,'kamion jinak nez osobak po dalnici',div,'useku',best.size);
