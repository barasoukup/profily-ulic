import fs from 'fs';import rl from 'readline';
export const unesc=s=>s.replace(/%([0-9a-f]+)%/g,(_,h)=>String.fromCodePoint(parseInt(h,16)));
export async function load(){
 const idx=new Map(),lat=[],lon=[];const ways=[];
 for(const F of process.env.NET==='2027'?['r2.opl','con.opl']:['r2.opl'])for await(const l of rl.createInterface({input:fs.createReadStream(F)})){
  if(l[0]==='n'){if(idx.has(+l.slice(1,l.indexOf(' '))))continue;const p=l.split(' ');let x,y;for(const q of p){if(q[0]==='x')x=+q.slice(1);if(q[0]==='y')y=+q.slice(1)}idx.set(+p[0].slice(1),lat.length);lat.push(y);lon.push(x)}
  else if(l[0]==='w'){const p=l.split(' ');const t={};let n;for(const q of p){if(q[0]==='T')for(const kv of q.slice(1).split(',')){const i=kv.indexOf('=');t[kv.slice(0,i)]=unesc(kv.slice(i+1))}if(q[0]==='N')n=q.slice(1).split(',').map(s=>idx.get(+s.slice(1)))}
   ways.push({id:+p[0].slice(1),t,n:n.filter(a=>a!==undefined)})}
 }

 if(process.env.NET==='2027'){const log={};
  const BB=[['D35 Homole–Janov',16.0,49.84,16.4,50.0],['D35 Sadová–Plotiště',15.6,50.2,15.8,50.362],['D3',14.4,48.65,14.5,48.78],['D6',12.98,50.1,13.36,50.18],['D7',13.9,50.2,14.15,50.3],['I/27 Přeštice',13.28,49.55,13.34,49.61],['I/20 Vrbné',14.34,49.0,14.45,49.05],['I/14',16.2,50.18,16.26,50.22],['I/45',17.44,49.95,17.52,50.02]];
  const keep=[];
  for(const w of ways){const t=w.t,i=w.n[0];const b=i===undefined?null:BB.find(b=>lon[i]>b[1]&&lat[i]>b[2]&&lon[i]<b[3]&&lat[i]<b[4]);
   let d=0;for(let k=1;k<w.n.length;k++)d+=hav(lat[w.n[k-1]],lon[w.n[k-1]],lat[w.n[k]],lon[w.n[k]]);
   const add=k=>log[b[0]+' '+k]=(log[b[0]+' '+k]||0)+d;
   if(t.highway==='construction'){if(!b||!/^(motorway|trunk|primary)/.test(t.construction||''))continue;
     const c=t.construction;if(/^D/.test(b[0])?false:!/^(primary|trunk)/.test(c))continue;
     w.t={highway:c,ref:t.ref||(b[0].startsWith('D')&&c==='motorway'?b[0].split(' ')[0]:''),oneway:t.oneway||(c==='motorway'?'yes':''),'toll:hgv':c==='motorway'||/I\/2[70]/.test(b[0])?'yes':'no'};
     if(/D7/.test(b[0])&&c==='motorway'&&!t.oneway)w.t.oneway='no';
     if(!w.t.oneway)delete w.t.oneway;add('nove '+c);keep.push(w);continue}
   if(b&&/^motorway/.test(t.highway)&&t.access==='no'&&/^D/.test(b[0])){delete t.access;t['toll:hgv']='yes';add('otevreno '+t.highway)}
   if(b&&b[0]==='D7'&&/^(trunk|primary)$/.test(t.highway)&&/^7(;|$)/.test(t.ref||'')&&((lon[i]<14.06&&lon[i]>13.93)||lon[i]>14.06)){t['toll:hgv']='yes';t.highway='trunk';t.ref='D7';add('I/7 na D7')}
   keep.push(w)}
  ways.length=0;for(const w of keep)ways.push(w);
  // spojit konce rozestavenych useku
  const okw=w=>!/^(no|private|destination)/.test(w.t.access||'')&&!/^no/.test(w.t.motor_vehicle||'')&&!/^no|dest/.test(w.t.hgv||'');
  const C=BB.filter(b=>/^D/.test(b[0]));const inB=i=>C.find(b=>lon[i]>b[1]-.01&&lat[i]>b[2]-.01&&lon[i]<b[3]+.01&&lat[i]<b[4]+.01);
  const ed=[],O=new Map(),I=new Map();
  for(const w of ways){if(!okw(w))continue;const o=w.t.oneway,ow=o==='-1'?-1:((o==='yes'||/motorway/.test(w.t.highway)||w.t.junction)&&o!=='no')?1:0;
   for(let k=1;k<w.n.length;k++){const a=w.n[k-1],b2=w.n[k];if(!inB(a))continue;const mw=/^motorway/.test(w.t.highway);const p=(x,y)=>{ed.push([x,y,mw,w]);O.set(x,1);I.set(y,1)};if(ow>=0)p(a,b2);if(ow<=0)p(b2,a)}}
  const vec=(a,b)=>{const c=Math.cos(lat[a]*Math.PI/180);return[(lon[b]-lon[a])*c*111.2,(lat[b]-lat[a])*111.2]};
  const cosv=(u,v)=>(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1);
  const nw=[];
  const join=(x,y,w)=>{nw.push({id:-1,t:{highway:/link/.test(w.t.highway)?'motorway_link':w.t.highway,ref:w.t.ref||'',oneway:'yes','toll:hgv':w.t['toll:hgv']||'yes'},n:[x,y]});console.error('spoj',(w.t.ref||'')+' '+w.t.highway,lon[x].toFixed(3),lat[x].toFixed(3),(hav(lat[x],lon[x],lat[y],lon[y])*1000).toFixed(0)+' m')};
  const done=new Set();
  for(const[a,b2,mw,w]of ed){if(!mw)continue;
   if(!O.get(b2)&&!done.has(b2)){done.add(b2);const d=vec(a,b2);let best,bd=.5;for(const[x,y,m2]of ed){if(x===b2||y===b2)continue;const u=vec(b2,x),h=Math.hypot(...u);if(h<bd&&h>0&&cosv(u,d)>.3&&cosv(vec(x,y),d)>.75&&(!m2||!I.get(x)||h<.06)){bd=h;best=x}}if(best!==undefined){join(b2,best,w);}}
   if(!I.get(a)&&!done.has(a)){done.add(a);const d=vec(a,b2);let best,bd=.5;for(const[x,y,m2]of ed){if(x===a||y===a)continue;const u=vec(y,a),h=Math.hypot(...u);if(h<bd&&h>0&&cosv(u,d)>.3&&cosv(vec(x,y),d)>.75){bd=h;best=y}}if(best!==undefined){join(best,a,w)}}}
  for(const w of nw)ways.push(w);
  console.error(Object.entries(log).map(([k,v])=>k+' '+v.toFixed(1)+' km').join('; '))}
 // residential grid
 const G=0.02,grid=new Map();
 for(const l of fs.readFileSync('lu.geojsonl','utf8').split('\n')){if(!l.trim())continue;const g=JSON.parse(l.replace(/^\x1e/,'')).geometry;
  for(const poly of g.coordinates){const r=poly[0];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of r){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}
   const o={r,a,b,c,d};for(let i=Math.floor(a/G);i<=Math.floor(c/G);i++)for(let j=Math.floor(b/G);j<=Math.floor(d/G);j++){const k=i+','+j;(grid.get(k)||grid.set(k,[]).get(k)).push(o)}}}
 const inR=(x,y)=>{for(const o of grid.get(Math.floor(x/G)+','+Math.floor(y/G))||[]){if(x<o.a||x>o.c||y<o.b||y>o.d)continue;let s=false;const r=o.r;for(let i=0,j=r.length-1;i<r.length;j=i++){if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])s=!s}if(s)return true}return false};
 const near=(x,y)=>inR(x,y)||inR(x+4e-4,y)||inR(x-4e-4,y)||inR(x,y+2.5e-4)||inR(x,y-2.5e-4);
 return{lat,lon,ways,near}}
export const hav=(a,b,c,d)=>{const R=6371.0088,k=Math.PI/180;const s=Math.sin((c-a)*k/2)**2+Math.cos(a*k)*Math.cos(c*k)*Math.sin((d-b)*k/2)**2;return 2*R*Math.asin(Math.sqrt(s))};
