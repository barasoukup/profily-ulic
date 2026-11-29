import{load}from'./graph.mjs';import fs from'fs';const{lat,lon,ways}=await load();
// zakladni sit zjednodusena: dalnice a I. tridy
function simp(pts,tol){if(pts.length<3)return pts;const k=Math.cos(49.8*Math.PI/180);let keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const[x1,y1]=pts[a],[x2,y2]=pts[b];const dx=(x2-x1)*k,dy=y2-y1,L=dx*dx+dy*dy||1e-12;for(let i=a+1;i<b;i++){const px=(pts[i][0]-x1)*k,py=pts[i][1]-y1;const t=Math.max(0,Math.min(1,(px*dx+py*dy)/L));const d=Math.hypot(px-t*dx,py-t*dy);if(d>md){md=d;mi=i}}if(md>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}return pts.filter((_,i)=>keep[i])}
const out={D:[],I:[],II:[]};
for(const w of ways){const h=w.t.highway;const c=h==='motorway'?'D':(h==='trunk'||h==='primary')?'I':null;if(!c||w.n.length<2)continue;out[c].push(w.n.map(i=>[lon[i],lat[i]]))}
// spojit navazujici cary
for(const c of['D','I']){const L=out[c];const start=new Map();const key=p=>p[0]+','+p[1];L.forEach((l,i)=>{const k=key(l[0]);(start.get(k)||start.set(k,[]).get(k)).push(i)});const used=new Uint8Array(L.length),ends=new Map();L.forEach(l=>{const k=key(l.at(-1));ends.set(k,(ends.get(k)||0)+1)});const res=[];const go=i=>{let p=L[i].slice();used[i]=1;for(;;){const n=(start.get(key(p.at(-1)))||[]).find(j=>!used[j]);if(n===undefined)break;used[n]=1;p=p.concat(L[n].slice(1))}return p};
 L.forEach((l,i)=>{if(!used[i]&&!ends.get(key(l[0])))res.push(go(i))});L.forEach((l,i)=>{if(!used[i])res.push(go(i))});
 out[c]=res.map(p=>simp(p,0.0012).map(([x,y])=>[+x.toFixed(3),+y.toFixed(3)])).filter(p=>p.length>1)}
fs.writeFileSync('base.json',JSON.stringify({D:out.D,I:out.I}));console.log(out.D.length,out.I.length,fs.statSync('base.json').size)
