// Approximate a compressible load by one or more axis-aligned volumes.
// A soft item may change shape, never disappear, lose kg or gain capacity.
// All returned pieces go through the ordinary load/route/support validator.
import {parts} from './shape11.js?v=20';
import {dims} from './space11.js?v=20';
import {topLimit} from './rules11.js?v=20';
const EPS=1e-6;
const volume=b=>(b.x-b.u)*(b.y-b.v)*(b.z-b.w);
const contains=(a,b)=>a.u<=b.u+EPS&&a.v<=b.v+EPS&&a.w<=b.w+EPS&&
 a.x>=b.x-EPS&&a.y>=b.y-EPS&&a.z>=b.z-EPS;

// Free prisms can overlap in order to retain both long thin slots and
// wide low voids across adjacent boxes. Re-carve after each accepted piece.
function carve(cells,solid){
 const untouched=[],cut=[];
 for(const c of cells){
  if(solid.x<=c.u+EPS||solid.u>=c.x-EPS||solid.y<=c.v+EPS||
   solid.v>=c.y-EPS||solid.z<=c.w+EPS||solid.w>=c.z-EPS){
   untouched.push(c);continue
  }
  if(c.u+EPS<solid.u)cut.push({...c,x:solid.u});
  if(c.x-EPS>solid.x)cut.push({...c,u:solid.x});
  if(c.v+EPS<solid.v)cut.push({...c,y:solid.v});
  if(c.y-EPS>solid.y)cut.push({...c,v:solid.y});
  if(c.w+EPS<solid.w)cut.push({...c,z:solid.w});
  if(c.z-EPS>solid.z)cut.push({...c,w:solid.z})
 }
 if(!cut.length)return untouched;
 cut.sort((a,b)=>volume(b)-volume(a));
 for(const b of cut)if(!untouched.some(a=>contains(a,b)))untouched.push(b);
 // Limit fragmentation on large manifests. Truncating candidate spaces
 // can only make this search more conservative, never permit an overlap.
 if(untouched.length>192)untouched.sort((a,b)=>volume(b)-volume(a)).length=192;
 return untouched
}
const obstacle=({u,v,w,du,dv,dw})=>({u:u-2,v:v-2,w:w-2,x:u+du+2,y:v+dv+2,z:w+dw});
function freeVolumes(prior,V){
 const faces=[];
 const {L,W,H,arches}=V.hold;
 let spaces=[{u:3,v:3,w:0,x:L-3,y:W-3,z:H-3}];
 function sides(u,x,w,z,border){
  spaces=carve(spaces,{u,x,v:0,y:border+3,w,z});
  spaces=carve(spaces,{u,x,v:W-border-3,y:W,w,z})
 }
 if(V.arch&&arches<W)sides(V.arch.u0-3,V.arch.u1+3,0,V.arch.h+3,(W-arches)/2);
 if(V.rearPost)sides(L-V.rearPost.depth-3,L,0,H,V.rearPost.inset);
 for(const [z,edge] of V.taper||[])sides(0,L,z-3,H,edge);
 for(const candidate of prior){
  const support=topLimit(candidate)>0;
  for(const part of parts(candidate,dims)){
   spaces=carve(spaces,obstacle(part));
   if(support)faces.push(part)
  }
 }
 // Above the floor, prefer the actual support footprint. Tops of arches,
 // unsupported air and fragile surfaces must not consume the route budget.
 const usable=[];
 for(const c of spaces){
  if(c.w<EPS){usable.push(c);continue}
  let surfaces=0;
  for(const f of faces){
   if(Math.abs(f.w+f.dw-c.w)>EPS)continue;
   const u=Math.max(c.u,f.u),v=Math.max(c.v,f.v);
   const x=Math.min(c.x,f.u+f.du),y=Math.min(c.y,f.v+f.dv);
   if(x-u<EPS||y-v<EPS)continue;
   usable.push({...c,u,v,x,y});surfaces++
  }
  if(surfaces>1)usable.push(c)
 }
 return usable
}

// Fit exactly the requested volume, constraining each dimension to the
// void and distributing the rest proportionally over unconstrained axes.
function conform(sizes,max,portion){
 const free=[0,1,2],result=[];
 let required=portion;
 while(free.length){
  const scale=(required/free.reduce((a,k)=>a*sizes[k],1))**(1/free.length);
  const j=free.findIndex(k=>sizes[k]*scale>max[k]);
  if(j===-1){for(const k of free)result[k]=sizes[k]*scale;break}
  const [axis]=free.splice(j,1);
  result[axis]=max[axis];required/=max[axis]
 }
 return result
}
function compare(a,b){return a.priority-b.priority}
function options(i,V,cells,remaining,prior){
 const ideas=new Map(),half=V.hold.W/2;
 const moment=prior.reduce((m,p)=>m+(p.v+dims(p).dv/2-half)*p.kg,0);
 for(const c of cells){
  const max=[c.x-c.u,c.y-c.v,c.z-c.w];
  const capacity=volume(c),portion=Math.min(remaining,capacity);
  if(portion<=EPS)continue;
  const split=portion<remaining-EPS;
  // Explore a footprint matching the original and a compact alternative
  // for narrow ways in. Preserve one-item solutions whenever available.
  for(const target of [[i.L,i.W,i.H],[1,1,1],[i.W,i.L,i.H]]){
   const [L,W,H]=conform(target,max,portion);
   if(![L,W,H].every(n=>Number.isFinite(n)&&n>0))continue;
   const positions=[c.v,c.y-W];
   const balanceV=half-W/2-(i.kg?moment/i.kg:0);
   if(balanceV>c.v&&balanceV<c.y-W)positions.push(balanceV);
   for(const v of positions){
    const key=[c.u,v,c.w,L,W,H].map(x=>Math.round(x*1e5)).join('/');

    const deformation=Math.log(L/i.L)**2+Math.log(W/i.W)**2+Math.log(H/i.H)**2;
    const priority=split?1e5-1e4*portion/remaining:
     (c.u+L)*.2+c.w*.05+9*Math.log(capacity/portion)+12*deformation;
    if(!ideas.has(key)||ideas.get(key).priority>priority)ideas.set(key,{L,W,H,u:c.u,v,w:c.w,portion,priority,split})
   }
  }
 }
 return [...ideas.values()].sort(compare)
}

// accept(candidate,earlierPieces) closes over the original prior items.
// The tentative pieces are local until all of the original volume fits.
export function fill18(i,prior,V,accept){
 const total=i.volumeCm3??i.L*i.W*i.H;
 if(!Number.isFinite(total)||total<=EPS||![i.L,i.W,i.H].every(n=>n>0))return null;
 const origin18=i.origin18??{...i,def:i.sourceDef??i.def};
 const placed=[];
 let cells=freeVolumes(prior,V),remaining=total,kg=i.kg,attempts=60;
 while(remaining>EPS&&attempts>0){
  let best=null,hits=0;
  const list=options(i,V,cells,remaining,prior.concat(placed));
  const k=placed.length;
  let wholeBudget=list.some(c=>c.split)?Math.ceil(attempts*.5):attempts;
  for(const choice of list){
   if(!attempts||hits>=6)break;
   const {L,W,H,u,v,w,portion,split}=choice;
   if(split&&best&&!best.split)break;
   if(!split&&wholeBudget--<=0)continue;
   const changed=split||k||Math.abs(L-i.L)+Math.abs(W-i.W)+Math.abs(H-i.H)>EPS;
   const candidate={...i,L,W,H,u,v,w,o:0,in:true,
    id:k===0?i.id:-1000000-256*Math.abs(i.id)-k,
    volumeCm3:portion,kg:split?i.kg*(portion/total):kg,
    ...(changed?{origin18,parentId:i.id}:{})};
   attempts--;
   const result=accept(candidate,placed);
   if(!result)continue;
   const score=result.score+(split?1e4*(1-portion/remaining):0);
   if(!best||score<best.score)best={it:result.it,score,split,portion};
   hits++
  }
  if(!best)return null;
  placed.push(best.it);
  if(!best.split)return placed;
  kg-=best.it.kg;
  remaining-=best.portion;
  cells=carve(cells,{...obstacle({...best.it,...dims(best.it)}),z:Infinity})
 }
 return null
}
