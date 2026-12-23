const {Worker,isMainThread,parentPort,workerData}=require('worker_threads'),fs=require('fs');require('../docs/iso.js');const I=globalThis.Iso
const FW=160000,FH=80000,OY=-28800,Z=1024<<2
if(isMainThread){const J=[];for(let y=0;y<Math.ceil(FH/Z);y++)for(let x=0;x<Math.ceil(FW/Z);x++)if(I.need(x*Z,y*Z+OY,Z,Z,16,9).length)J.push([x,y]);console.log(J.length,'tiles');let n=0;const t=Date.now()
fs.rmSync('../l2',{recursive:true,force:true});fs.mkdirSync('../l2')
for(let k=0;k<6;k++){const w=new Worker(__filename,{resourceLimits:{maxOldGenerationSizeMb:3000}});const f=()=>{const j=J.shift();if(!j)return w.terminate();w.postMessage(j)};w.on('message',()=>{if(++n%80===0)console.log(n,Date.now()-t);f()});w.on('error',e=>{console.log(e);process.exit(1)});f()}
}else{const cache=new Map();const chunk=(i,j)=>{const k=i+'-'+j;let c=cache.get(k);if(!c){c=I.prep(i,j,JSON.parse(fs.readFileSync(`../docs/data/c${k}.json`)),fs.readFileSync(`../raw/g${k}.bin`));cache.set(k,c);if(cache.size>8)cache.delete(cache.keys().next().value)}return c}
parentPort.on('message',([x,y])=>{const o=new Uint32Array(1024*1024);const S=2048,m=S>>2
for(let b=0;b<2;b++)for(let a=0;a<2;a++){const ox=x*Z+a*S,oy=y*Z+OY+b*S,C=I.need(ox,oy,S,S,16,9).map(q=>chunk(...q));if(!C.length)continue;let p=I.render(ox,oy,S,S,C),w=S;for(let k=0;k<2;k++){p=I.half(p,w,w);w>>=1}for(let r=0;r<m;r++)o.set(p.subarray(r*m,r*m+m),(b*m+r)*1024+a*m)}
if(o.some(v=>v))fs.writeFileSync(`../l2/${x}-${y}.raw`,Buffer.from(o.buffer));parentPort.postMessage(1)})}
