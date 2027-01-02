// v28: dense rows of identical cartons. Rows go from the cab to the doors.
// In one row every carton has the row's depth, but columns may be turned
// (e.g. 34 wide × 40 high next to 40 wide × 34 high), and a column may change
// pose upwards (a narrower carton on a wider one, pushed inwards under the
// sloping roof). Each column is as tall as the roof slope, the arches (columns
// may stand on the arch tops, or on a layer between the arches), the rear
// pillars, the door header and the Trafic bulkhead allow. The row sequence is
// chosen by dynamic programming over the length of the hold.
// The grid only proposes a layout: certify18 (rows18.js) checks every carton
// for support, path through the doors, weight and axle loads.
import {dims} from './space11.js?v=32';
import {orientations,topLimit,LEVEL} from './rules11.js?v=32';
import {EPS,wall,inset18} from './limits18.js?v=32';

const same=(a,x)=>['kind','def','L','W','H','kg','maxStackCm','maxLayers','floorOnly','fragile'].every(k=>a[k]===x[k]);

// arrangements of at most two column widths across a span, one group in the middle
function combos(ps,span){
 const out=[],a=ps[0],b=ps.find(p=>p.dv!==a.dv);
 const maxA=Math.floor((span+EPS)/a.dv);
 for(let na=0;na<=maxA;na++){
  const nb=b?Math.floor((span-na*a.dv+EPS)/b.dv):0;
  if(!na&&!nb)continue;
  const la=Array(na).fill(a),lb=Array(nb).fill(b),ha=Math.floor(na/2),hb=Math.floor(nb/2);
  out.push([...la.slice(0,ha),...lb,...la.slice(ha)]);
  if(nb)out.push([...lb.slice(0,hb),...la,...lb.slice(hb)])
 }
 return out
}
export function dense28(pieces,V,starts=[wall]){
 const x=pieces[0],n=pieces.length;
 if(!x||n<2||x.kind!=='box'&&x.kind!=='sack'||!pieces.every(i=>same(i,x))||x.fragile||x.floorOnly)return [];
 const {L,W,H}=V.hold,A=V.arch;
 const stackMax=Math.min(1+Math.floor((topLimit(x)+EPS)/x.kg),x.maxLayers??Infinity);
 const poses=[],seen=new Set();
 for(const o of orientations(x)){const d=dims(x,o),k=[d.du,d.dv,d.dw].join();if(seen.has(k))continue;seen.add(k);poses.push({o,...d})}
 if(!poses.length)return [];
 const depths=[...new Set(poses.map(p=>p.du))];
 const ceilAt=(u,du)=>{let c=H-wall;if(u+du>L-du-wall)c=Math.min(c,V.doorRear.h);for(const [h,s] of V.bulk||[])if(u<wall+s-EPS)c=Math.min(c,h);return c};
 const overArch=(u,du)=>A&&u<A.u1+wall-EPS&&u+du>A.u0-wall+EPS;
 // one column in a slot [v, v+slot): layers bottom-up, each no wider than the one below;
 // side = -1 left wall, 1 right wall, 0 middle (narrower cartons go inwards)
 const colCache=new Map();
 const column=(u,du,v,slot,base,side,maxN=stackMax)=>{
  const key=[u,du,v,slot,base,side,maxN].join();if(colCache.has(key))return colCache.get(key);
  const ps=poses.filter(p=>p.du===du&&p.dv<=slot+EPS),ceil=Math.min(ceilAt(u,du),base+(x.maxStackCm??Infinity));
  let best=[];
  const go=(z,below,acc)=>{
   if(acc.length>best.length)best=acc.slice();
   if(acc.length>=maxN)return;
   for(const p of ps){
    if(p.dv>below+EPS||z+p.dw>ceil+EPS)continue;
    const pv=side<0?v+slot-p.dv:side>0?v:v+(slot-p.dv)/2;
    const m=inset18(V,u,z,{du,dw:p.dw});
    if(m>Math.min(pv,W-pv-p.dv)+EPS)continue;
    acc.push({p,v:pv,w:z});go(z+p.dw,p.dv,acc);acc.pop()
   }
  };
  go(base,slot,[]);
  colCache.set(key,best);return best
 };
 const rowCache=new Map();
 // one row: tiers from the floor up. A tier is k equal layers of one pose spread
 // across the width; the last tier is a set of columns (mixed poses). Every carton
 // is at least 70 % carried by the tier below, the floor or the arch tops.
 const row=(u,du)=>{
  const key=u+'/'+du;if(rowCache.has(key))return rowCache.get(key);
  const ps=poses.filter(p=>p.du===du),ceil=ceilAt(u,du),minH=Math.min(...ps.map(p=>p.dw));
  const arch=overArch(u,du),archW=arch?(W-V.hold.arches)/2:0;
  const uOver=arch?Math.max(0,Math.min(u+du,A.u1)-Math.max(u,A.u0))/du:0;
  const onArch=(v,dv)=>(Math.max(0,Math.min(v+dv,archW)-Math.max(v,0))+Math.max(0,Math.min(v+dv,W)-Math.max(v,W-archW)))*uOver;
  const within=arch&&u>=A.u0-EPS&&u+du<=A.u1+EPS;
  const support=(v,dv,z,tops)=>{
   let s=0;for(const [a0,a1] of tops)s+=Math.max(0,Math.min(v+dv,a1)-Math.max(v,a0));
   if(arch&&Math.abs(z-A.h)<=LEVEL+EPS)s+=onArch(v,dv);
   return s
  };
  const floor=arch?[[archW+wall,W-archW-wall]]:[[wall,W-wall]];
  const memo=new Map();
  const tier=(z,tops,below,depth)=>{
   const mk=z.toFixed(1)+'|'+tops.map(t=>t[0].toFixed(1)+'-'+t[1].toFixed(1)).join()+'|'+below;
   if(memo.has(mk))return memo.get(mk);
   let best=[];
   // last tier: columns
   for(const widths of combos(ps,W-2*wall)){
    const total=widths.reduce((q,p)=>q+p.dv,0);let v=(W-total)/2;const cells=[];
    widths.forEach((p,j)=>{
     let base=z;
     if(!z&&arch&&support(v,p.dv,0,floor)<p.dv-EPS){
      // a column at the side of an arch row stands on the arch top
      if(within&&onArch(v,p.dv)>=.7*p.dv-EPS)base=A.h;else{v+=p.dv;return}
     }else if(z&&support(v,p.dv,z,tops)<.7*p.dv-EPS){v+=p.dv;return}
     for(const c of column(u,du,v,p.dv,base,j===0?-1:j===widths.length-1?1:0,stackMax-below))cells.push(c);
     v+=p.dv
    });
    if(cells.length>best.length)best=cells
   }
   // a block tier, then more above
   if(depth<3)for(const p of ps){
    const span=!z?floor[0][1]-floor[0][0]:W-2*wall,max=Math.floor((span+EPS)/p.dv);
    for(const cnt of [max,max-1]){
     if(cnt<1)continue;
     const s0=(W-cnt*p.dv)/2;
     let cells=[];const slots=[];
     for(let c=0;c<cnt;c++){const v=s0+c*p.dv;if(support(v,p.dv,z,z?tops:floor)>=.7*p.dv-EPS)slots.push(v)}
     if(!slots.length)continue;
     for(let k=1;below+k<stackMax;k++){
      const top=z+k*p.dw;if(top>ceil-minH+EPS)break;
      let ok=true;const add=[];
      for(const v of slots){const m=inset18(V,u,top-p.dw,{du,dw:p.dw});if(m>Math.min(v,W-v-p.dv)+EPS){ok=false;break}add.push({p,v,w:top-p.dw})}
      if(!ok)break;
      cells=cells.concat(add);
      const rest=tier(top,slots.map(v=>[v,v+p.dv]),below+k,depth+1);
      if(cells.length+rest.length>best.length)best=cells.concat(rest)
     }
    }
   }
   memo.set(mk,best);return best
  };
  const best={cells:tier(0,floor,0,0),du};
  rowCache.set(key,best);return best
 };
 // DP over u (1 cm steps): most cartons from u to the doors
 const U=Math.floor(L-wall),memo=new Map();
 const dp=u=>{
  const k=Math.round(u);if(memo.has(k))return memo.get(k);
  let best={count:0,rows:[]};
  for(const du of depths){
   if(u+du>L-wall+EPS)continue;
   const r=row(u,du);if(!r||!r.cells.length)continue;
   const rest=dp(u+du);
   if(r.cells.length+rest.count>best.count)best={count:r.cells.length+rest.count,rows:[{u,...r},...rest.rows]}
  }
  if(u+1<U){const skip=dp(u+1);if(skip.count>best.count)best=skip}
  memo.set(k,best);return best
 };
 return starts.map(start=>{
  const plan=dp(start);
  const out=[];let id=0;
  for(const r of plan.rows){
   const cells=r.cells.slice().sort((a,b)=>a.w-b.w||a.v-b.v);
   for(const c of cells){
    if(id>=n)break;
    out.push({...pieces[id++],o:c.p.o,u:r.u,v:c.v,w:c.w,in:true,trip:1})
   }
  }
  return [out,plan.count,start]
 })
}
