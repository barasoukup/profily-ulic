import{snap,tree,path,sum,W,E,places}from'./route.mjs';
const g=n=>n==='Praha-východ'?snap(50.083,14.61)[0]:(p=>snap(p.y,p.x)[0])(places.filter(o=>o.n===n&&o.p!=='village').sort((a,b)=>(b.p==='city')-(a.p==='city')||b.pop-a.pop)[0]);
const M=W.cheap.length;const nd=new Float64Array(M);for(let e=0;e<M;e++)nd[e]=W.cheap[e]*(E.cls[e]===0?4:1);
for(const[a,b]of JSON.parse(process.env.S)){const i=g(a),j=g(b);const c=sum(path(tree(i,nd),j)),m=sum(path(tree(i,W.mw1),j));console.log(`${a}–${b}: mimo ${c.km.toFixed(0)} km ${(c.h*60).toFixed(0)} min mýto ${c.toll.toFixed(0)} celk ${c.total.toFixed(0)} | D ${m.km.toFixed(0)} km ${(m.h*60).toFixed(0)} min mýto ${m.toll.toFixed(0)} celk ${m.total.toFixed(0)} => dálnice levnější o ${(c.total-m.total).toFixed(0)}`)}
