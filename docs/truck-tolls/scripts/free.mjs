import{load,hav}from'./graph.mjs';import fs from'fs';const{lat,lon,ways}=await load();
const C=.01,G=new Map();const num=r=>(r||'').match(/\d+/)?.[0];
for(const w of ways){const t=w.t,th=t['toll:hgv'];if(/link/.test(t.highway))continue;const tol=th?th.startsWith('yes'):t.highway==='motorway'||t.toll==='yes';if(!tol)continue;
 for(let k=1;k<w.n.length;k++){const a=w.n[k-1],b=w.n[k];const n=Math.max(1,Math.ceil(hav(lat[a],lon[a],lat[b],lon[b])/.03));for(let q=0;q<=n;q++){const x=lon[a]+(lon[b]-lon[a])*q/n,y=lat[a]+(lat[b]-lat[a])*q/n;const K=Math.floor(x/C)+','+Math.floor(y/C);(G.get(K)||G.set(K,[]).get(K)).push(x,y)}}}
const near=(x,y,tol)=>{const i=Math.floor(x/C),j=Math.floor(y/C);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=G.get((i+a)+','+(j+b));if(l)for(let k=0;k<l.length;k+=2)if(Math.hypot((l[k]-x)*71.6,(l[k+1]-y)*111.2)<tol)return true}return false};
const F=JSON.parse(fs.readFileSync('csd.json'));const out=[];const ids=new Set();let dup=0;
for(const f of F){const a=f.attributes;if(!a.SV||!f.geometry)continue;if(ids.has(a.CIS_SU))dup++;ids.add(a.CIS_SU);
 const pts=[];for(const p of f.geometry.paths)for(let k=1;k<p.length;k++)for(let q=0;q<6;q++)pts.push([p[k-1][0]+(p[k][0]-p[k-1][0])*q/6,p[k-1][1]+(p[k][1]-p[k-1][1])*q/6]);if(!pts.length)continue;const st=Math.max(1,Math.floor(pts.length/24));let n=0,h=0;for(let k=0;k<pts.length;k+=st){n++;if(near(pts[k][0],pts[k][1],a.PSILNICE.startsWith('D')?.08:.05))h++}
 const mid=pts[pts.length>>1];
 out.push({id:a.CIS_SU,r:a.PSILNICE.trim(),k:a.PKOD_TR_K,len:a.DELKA_SU/1000,s:a.NSN+a.TNP,tn:a.TN,sv:a.SV,tv:a.TV,toll:h/n>.6,x:mid[0],y:mid[1],zu:a.ZU,ku:a.KU})}
console.log(out.length,'dup',dup);fs.writeFileSync('csdtoll.json',JSON.stringify(out));
const T={};for(const o of out){const k=(o.k==='1'?'D':o.k==='2'?'I':o.k==='3'?'II':'III')+(o.toll?' myto':' zdarma');const t=T[k]??={km:0,vkm:0,n:0};t.km+=o.len;t.vkm+=o.s*o.len;t.n++}
const S=Object.values(T).reduce((a,b)=>a+b.vkm,0);for(const[k,t]of Object.entries(T).sort())console.log(k,t.km.toFixed(0)+' km',(t.vkm/1e6).toFixed(2)+' mil souprava-km/den',(t.vkm/S*100).toFixed(1)+' %','prumer',(t.vkm/t.km).toFixed(0));
// silnice zdarma: souvisle useky podle cisla a kraje
const R={};for(const o of out){if(o.toll||o.k==='1')continue;const k=o.r;const t=R[k]??={km:0,vkm:0,max:0,L:[]};t.km+=o.len;t.vkm+=o.s*o.len;if(o.s>t.max)t.max=o.s;t.L.push(o)}
console.log('\nZDARMA podle celkove souprava-km');for(const[k,t]of Object.entries(R).sort((a,b)=>b[1].vkm-a[1].vkm).slice(0,30))console.log(k,t.km.toFixed(0)+' km','prum',(t.vkm/t.km).toFixed(0),'max',t.max);
console.log('\nZDARMA nejsilnejsi useky >=4 km');const seen={};for(const o of out.filter(o=>!o.toll&&o.k!=='1'&&o.len>=3).sort((a,b)=>b.s-a.s)){seen[o.r]=(seen[o.r]||0)+1;if(seen[o.r]>2)continue;console.log(o.r,o.s,o.len.toFixed(1)+' km','podil',(o.s/o.sv*100).toFixed(0)+'%',o.x.toFixed(2),o.y.toFixed(2),o.zu,'→',o.ku);if(Object.values(seen).reduce((a,b)=>a+b)>75)break}
