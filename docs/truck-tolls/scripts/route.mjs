import{load,hav}from'./graph.mjs';import fs from'fs';
const V={lat:null};
export const P={mw:5.9644,i:3.6509,fuelKm:(44.68/1.21)/100,wear:2.5,hour:600,...JSON.parse(process.env.P||'{}')};
const g=await load();const{lat,lon,ways,near}=g;
const N=lat.length;
const kmh=(s)=>s==='CZ:urban'?50:s==='CZ:rural'?90:s==='CZ:motorway'?130:parseInt(s)||0;
const E={a:[],b:[],km:[],h:[],cls:[],tol:[],town:[],w:[]};
let banned=0;
for(let wi=0;wi<ways.length;wi++){const w=ways[wi],t=w.t,h=t.highway;const base=h.replace('_link','');
 const acc=[t.access,t.vehicle,t.motor_vehicle,t.hgv,t.goods];
 let ban=false;for(const x of[t.access,t.vehicle,t.motor_vehicle])if(/^(no|private|agricultural|forestry|destination|delivery|customers|permit)/.test(x||''))ban=true;
 if(/^yes|designated/.test(t.motor_vehicle||'')&&!t.hgv)ban=false;
 const hg=t.hgv||'';if(/^(no|destination|delivery|local|private|permit|agricultural|discouraged)/.test(hg)||(/^[\d.]+$/.test(hg)&&+hg<40))ban=true;
 const single=Math.max(parseFloat(t['maxweight:total'])||0,parseFloat(t['maxweight:single'])||0,parseFloat(t['maxweight:single_vehicle'])||0,/vehicle/.test(t['maxweight:conditional']||'')?parseFloat(t['maxweight:conditional'])||0:0);
 const bridgeOk=/^(motorway|trunk|primary)/.test(h)&&parseFloat(t.maxweight)>=17&&!(single>0&&single<40)&&(t.bridge==='yes'||(t['toll:hgv']||'')==='yes');
 for(const k of['hgv:12t','hgv:6t','hgv:3.5t','hgv:7.5t'])if(/^(no|destination|delivery)/.test(t[k]||''))ban=true;
 if(single<40&&!bridgeOk)for(const k of['maxweight','maxweight:hgv','maxweightrating','maxweightrating:hgv','maxweight:conditional']){const v=parseFloat(t[k]);if(v&&v<40)ban=true}
 if(parseFloat(t.maxheight)<4||parseFloat(t.maxlength)<16.5||parseFloat(t.maxwidth)<2.55)ban=true;
 if(t['hgv:conditional']&&/no|destination|delivery/.test(t['hgv:conditional'])&&!/Mo|Tu|Fr|Sa|Su|:/.test(t['hgv:conditional']))ban=true;
 if(h==='road'||t.construction)ban=true;
 const soft=ban; // zakazane hrany uplne vynechat
 if(soft){banned++;continue}
 const ref=t.ref||'';const m=base==='motorway'||(base==='trunk'&&/(^|;)D\d/.test(ref));
 const th=t['toll:hgv'];let tol=th?th.startsWith('yes'):(base==='motorway'?!/link/.test(h)||t.toll==='yes':t.toll==='yes');
 if(/_link/.test(h)&&!th&&t.toll!=='yes')tol=false;
 const cls=m?0:base==='trunk'?1:base==='primary'?1:base==='secondary'?2:3;
 const ms=kmh(t['maxspeed:hgv']||t.maxspeed||t['maxspeed:forward']||'');const dual=base==='trunk'&&t.oneway==='yes';
 const ow=t.oneway==='-1'?-1:(t.oneway==='yes'||base==='motorway'||t.junction==='roundabout'||/motorway_link/.test(h))&&t.oneway!=='no'?1:0;
 for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i];const km=hav(lat[a],lon[a],lat[b],lon[b]);if(!km)continue;
  const town=ms?ms<=50:(cls>0&&near((lon[a]+lon[b])/2,(lat[a]+lat[b])/2));
  const built=cls>0&&near((lon[a]+lon[b])/2,(lat[a]+lat[b])/2);
  let v;if(m)v=Math.min(82,(ms||130)*0.95);else if(dual)v=Math.min(76,(ms||90)*0.92);
  else if(town)v=Math.min([0,37,34,29][cls],(ms||50)*0.88);else v=Math.min([0,64,54,43][cls],(ms||90)*0.92);
  if(/_link/.test(h))v=Math.min(v,45);if(t.junction==='roundabout')v=25;
  const add=(x,y)=>{E.a.push(x);E.b.push(y);E.km.push(km);E.h.push(km/v);E.cls.push(cls);E.tol.push(tol?(m?1:2):0);E.town.push(built&&!dual?1:0);E.w.push(wi)};
  if(ow>=0)add(a,b);if(ow<=0)add(b,a)}}
// semafory a kruhace: postih vnitrniho mesta je v rychlosti
// velka silne souvisla komponenta
const M=E.a.length;const deg=new Int32Array(N+1);for(let e=0;e<M;e++)deg[E.a[e]+1]++;for(let i=0;i<N;i++)deg[i+1]+=deg[i];const off=deg.slice(),pos=deg.slice(),adj=new Int32Array(M);for(let e=0;e<M;e++)adj[pos[E.a[e]]++]=e;
const rd=new Int32Array(N+1);for(let e=0;e<M;e++)rd[E.b[e]+1]++;for(let i=0;i<N;i++)rd[i+1]+=rd[i];const rp=rd.slice(),radj=new Int32Array(M);for(let e=0;e<M;e++)radj[rp[E.b[e]]++]=e;
function reach(s,rev){const vis=new Uint8Array(N),st=[s];vis[s]=1;while(st.length){const u=st.pop();const o=rev?rd:off,A=rev?radj:adj;for(let k=o[u];k<o[u+1];k++){const x=rev?E.a[A[k]]:E.b[A[k]];if(!vis[x]){vis[x]=1;st.push(x)}}}return vis}
let seed=0,bd=1e9;for(let i=0;i<N;i++){const d=Math.abs(lat[i]-49.3)+Math.abs(lon[i]-15.6);if(d<bd&&off[i+1]-off[i]>0){bd=d;seed=i}}
const f=reach(seed,false),r=reach(seed,true);let ok=0;const scc=new Uint8Array(N);for(let i=0;i<N;i++)if(f[i]&&r[i]){scc[i]=1;ok++}
console.error('N',N,'M',M,'scc',ok,'ban',banned);
const major=new Uint8Array(N);for(let e=0;e<M;e++)if(E.cls[e]>0&&E.cls[e]<3&&!/_link/.test(ways[E.w[e]].t.highway)){major[E.a[e]]=1;}
export function snapRef(la,lo,re){const c=Math.cos(la*Math.PI/180);let b=-1,bd=1e9;for(let e=0;e<M;e++){const i=E.a[e];if(!scc[i]||!re.test(ways[E.w[e]].t.ref||''))continue;const d=(lat[i]-la)**2+((lon[i]-lo)*c)**2;if(d<bd){bd=d;b=i}}return[b,Math.sqrt(bd)*111]}
export function snap(la,lo,any){let b=-1,bd=1e9;const c=Math.cos(la*Math.PI/180);for(let i=0;i<N;i++){if(!scc[i]||!(any||major[i]))continue;const d=(lat[i]-la)**2+((lon[i]-lo)*c)**2;if(d<bd){bd=d;b=i}}return[b,Math.sqrt(bd)*111]}
// naklady
const fl=[27,30,31,33];
export const oper=e=>E.km[e]*(fl[E.cls[e]]*P.fuelKm+P.wear)+E.h[e]*P.hour+(E.town[e]?E.km[e]*4*P.fuelKm/1:0);
export const toll=e=>E.tol[e]===1?E.km[e]*P.mw:E.tol[e]===2?E.km[e]*P.i:0;
export const W={cheap:e=>oper(e)+toll(e),
 uniform:e=>oper(e)+E.km[e]*P.mw, // plosne stejne na vsech
 fast:e=>E.h[e]+E.km[e]*1e-4,
 mw1:e=>(oper(e)+toll(e)*0.3)*(E.cls[e]===0?1:E.cls[e]===1?1.5:2),
 mw2:e=>(oper(e)+toll(e)*0.3)*(E.cls[e]===0?1:E.cls[e]===1?2.2:3),
 mw3:e=>(oper(e)+toll(e)*0.3)*(E.cls[e]===0?1:E.cls[e]===1?3.5:5)};
for(const k in W){const A=new Float64Array(M);for(let e=0;e<M;e++)A[e]=W[k](e)*(E.cls[e]===3?1.6:1);W[k]=A}
const heapN=new Int32Array(M+10),heapK=new Float64Array(M+10);
export function tree(s,A){const D=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1);let n=0;
 const push=(k,v)=>{let i=n++;while(i>0){const p=(i-1)>>1;if(heapK[p]<=k)break;heapK[i]=heapK[p];heapN[i]=heapN[p];i=p}heapK[i]=k;heapN[i]=v};
 D[s]=0;push(0,s);while(n){const k=heapK[0],u=heapN[0];n--;if(n){const kk=heapK[n],vv=heapN[n];let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&heapK[c+1]<heapK[c])c++;if(heapK[c]>=kk)break;heapK[i]=heapK[c];heapN[i]=heapN[c];i=c}heapK[i]=kk;heapN[i]=vv}
  if(k>D[u])continue;for(let j=off[u];j<off[u+1];j++){const e=adj[j],x=E.b[e],d=k+A[e];if(d<D[x]){D[x]=d;prev[x]=e;push(d,x)}}}
 return prev}
export function path(prev,t){const p=[];let u=t;while(prev[u]>=0){p.push(prev[u]);u=E.a[prev[u]]}return p.reverse()}
export function sum(p){const s={km:0,h:0,mwkm:0,tollKm:0,free:0,town:0,toll:0,oper:0,c:[0,0,0,0]};const R={};for(const e of p){const k=E.km[e];s.km+=k;s.h+=E.h[e];s.c[E.cls[e]]+=k;if(E.tol[e])s.tollKm+=k;else s.free+=k;if(E.town[e])s.town+=k;s.toll+=toll(e);s.oper+=oper(e);const r=(ways[E.w[e]].t.ref||'?').split(';')[0];R[r]=(R[r]||0)+k}
 s.total=s.toll+s.oper;
 // poradi silnic
 const seq=[];for(const e of p){const r=(ways[E.w[e]].t.ref||'').split(';')[0];if(!r)continue;const l=seq[seq.length-1];if(l&&l[0]===r)l[1]+=E.km[e];else seq.push([r,E.km[e]])}
 const q=[];for(const[x,k]of seq){if(k<1.2)continue;const l=q[q.length-1];if(l&&l[0]===x)l[1]+=k;else q.push([x,k])}s.seq=q;return s}
const places=fs.readFileSync('pl.geojsonl','utf8').split('\n').filter(x=>x.trim()).map(l=>JSON.parse(l.replace(/^\x1e/,''))).map(f=>({n:f.properties.name,p:f.properties.place,pop:+f.properties.population||0,x:f.geometry.coordinates[0],y:f.geometry.coordinates[1]})).filter(o=>/city|town|village/.test(o.p));
export function towns(p){const out=[];const seen=new Set();const G=new Map();for(const o of places){const k=Math.floor(o.x*50)+','+Math.floor(o.y*50);(G.get(k)||G.set(k,[]).get(k)).push(o)}
 for(const e of p){if(!E.town[e])continue;const y=lat[E.b[e]],x=lon[E.b[e]];const a=Math.floor(x*50),b=Math.floor(y*50);let best,bd=1e9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of G.get((a+i)+','+(b+j))||[]){const d=hav(y,x,o.y,o.x);if(d<bd){bd=d;best=o}}
  if(best&&bd<(best.p==='village'?1.2:2.2)){const k=best.n+best.x;best.km=(seen.has(k)?best.km:0)+E.km[e];if(!seen.has(k)){seen.add(k);out.push(best)}}}
 return out.filter(o=>o.km>0.3).map(o=>({n:o.n,p:o.p,pop:o.pop,km:+o.km.toFixed(1)}))}
export{E,lat,lon,places};
