// Bounded row search for identical cartons, flat bags or masonry units.
// The grid proposes candidates only. Every accepted piece still passes
// the shared geometry, load-bearing, aisle, animation and restraint checks.
import {dims} from './space11.js?v=39';
import {orientations,topLimit} from './rules11.js?v=39';
import {EPS,wall,reserve18,reserveF18,inset18,gap18,check18,mass18,body18,consent18} from './limits18.js?v=39';
import {route18} from './access18.js?v=39';
import {strapPlan} from './strapplan17.js?v=39';

function compatible(pieces){
 const x=pieces[0];
 if(!x||!['sack','block','box'].includes(x.kind)||!Number.isFinite(x.kg)||x.kg<=0||
    ![x.L,x.W,x.H].every(n=>Number.isFinite(n)&&n>0))return false;
 const fields=['kind','def','L','W','H','kg','maxStackCm','maxLayers','floorOnly'];
 const os=orientations(x).join();
 return new Set(pieces.map(i=>i.id)).size===pieces.length&&pieces.every(i=>
  !i.fragile&&!i.wallOnly&&!i.form&&!i.interlock&&!i.requiresLift&&!i.parentId&&
  fields.every(k=>i[k]===x[k])&&topLimit(i)===topLimit(x)&&orientations(i).join()===os)
}

// Build rows from the partition to the sill, with exactly aligned columns.
// Each new section accounts for both arches and the taper at stack height.
function grid(x,n,V,d,layers,start,align){
 const {L,W}=V.hold,{du,dv,dw}=d,g=gap18(x,x);
 const cells=[],stride=dv+g;
 for(let u=start;cells.length<n;u+=du+g){
  if(u+du>L-wall+EPS)return null;
  const margin=inset18(V,u,0,{du,dw:dw*layers});
  const count=Math.floor((W-2*margin+g+EPS)/stride);
  if(!count)return null;
  const columns=Math.min(count,Math.ceil((n-cells.length)/layers));
  const center=(W+g-columns*stride)/2;
  // An aligned half-row lets a strap reach adjacent banded parcels.
  // A centred row is also tried for better left/right balance.
  const v0=center+(align&&count!==columns&&(count-columns)%2?stride/2:0);
  for(let h=0;h<layers&&cells.length<n;h++){
   const width=Math.min(columns,n-cells.length);
   const begin=Math.floor((columns-width)/2);
   for(let k=0;k<width;k++)cells.push({u,v:v0+(begin+k)*stride,w:h*dw})
  }
 }
 return cells
}

// Columns across the row: as many as the floor allows; each column is as tall
// as the sloping roof lets it be at its place (taller in the middle).
function grid2(x,n,V,d,maxLayers,start){
 const {L,W}=V.hold,{du,dv,dw}=d,g=gap18(x,x),stride=dv+g,cells=[];
 for(let u=start;cells.length<n;u+=du+g){
  if(u+du>L-wall+EPS)return null;
  const floor=inset18(V,u,0,{du,dw});
  const count=Math.floor((W-2*floor+g+EPS)/stride);
  if(!count)return null;
  const v0=(W+g-count*stride)/2,cols=[];
  for(let k=0;k<count;k++){
   const v=v0+k*stride,room=Math.min(v,W-v-dv);
   let h=0;while(h<maxLayers&&inset18(V,u,0,{du,dw:dw*(h+1)})<=room+EPS)h++;
   cols.push({v,h})
  }
  if(!cols.some(c=>c.h))return null;
  for(let layer=0;layer<maxLayers&&cells.length<n;layer++)
   for(const c of cols)if(layer<c.h&&cells.length<n)cells.push({u,v:c.v,w:layer*dw})
 }
 return cells
}
function candidates(pieces,V){
 const x=pieces[0],n=pieces.length,{H}=V.hold;
 const list=[],seen=new Set(),kg=x.kg*n;
 const front=V.axle.maxF-V.axle.emptyF-reserveF18(V);
 const minX=100*((1-front/kg)*(V.scene.xf-V.scene.xr)-V.scene.xf+V.scene.x0);
 for(const o of orientations(x)){
  const d=dims(x,o),{du,dv,dw}=d;
  const key=[du,dv,dw].join('/');
  if(seen.has(key)||x.askOrientations?.[o]||dw>120)continue;
  seen.add(key);
  const height=Math.min(H-wall,x.maxStackCm??Infinity);
  const max=Math.min(n,1+Math.floor((topLimit(x)+EPS)/x.kg),
   Math.floor((height+EPS)/dw),x.maxLayers??Infinity,x.floorOnly?1:Infinity);
  for(let layers=1;layers<=max;layers++){
   for(const align of [false,true]){
    let start=wall;
    for(let pass=0;pass<3;pass++){
     const cells=grid(x,n,V,d,layers,start,align);
     if(!cells)break;
     const cg=cells.reduce((s,b)=>s+b.u+du/2,0)/n;
     if(cg<minX+EPS){
      // Translate the grid just far enough to satisfy the front axle.
      // Recompute it because crossing an arch can remove a column.
      start=Math.ceil(10*(start+minX+EPS-cg))/10;continue
     }
     const tail=cells.at(-1).u+du;
     const cgZ=cells.reduce((s,b)=>s+b.w+dw/2,0)/n;
     const cost=cg+.55*tail+1.65*cgZ;
     list.push({o,cells,cost});break
    }
   }
  }
 }
 return list.sort((a,b)=>a.cost-b.cost)
}

export function rowPlan18(pieces,V){
 if(!compatible(pieces)||pieces.length*pieces[0].kg>V.payload+EPS)return null;
 const seen=new Set();
 for(const {o,cells} of candidates(pieces,V)){
  const key=o+'/'+cells.map(b=>b.u+','+b.v+','+b.w).join(';');
  if(seen.has(key))continue;
  seen.add(key);
  const ordered=pieces.map((i,k)=>({...i,...cells[k],o,in:true,trip:1,loadRank:k+1,
   flip:false,mirror:false,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,
   bedding18:0,consents:[]}));
  const m=mass18(ordered,V);
  if(!m.ok)continue;
  const ties=strapPlan(ordered,V,dims);
  // owner: no straps
  const prior=[],bodies=[];
  for(const it of ordered){
   if(!check18(it,prior,V,bodies)||consent18(it,prior).length)break;
   const proof=route18(it,prior,V);
   if(!proof)break;
   it.port=proof.door;it.tie18=ties.info(it.id).numbers;
   // owner: no straps
   prior.push(it);bodies.push(body18(it))
  }
  if(prior.length===ordered.length)return {ordered,m,unbound:[],questions:[],valid:true}
 }
 return null
}

// owner: moving boxes of several sizes, row by row from the cab as movers do:
// the biggest size first, each size in its own columns to the roof, then the next.
export function mixedRows18(pieces,V){
 if(pieces.length<12||!pieces.every(i=>i.kind==='box'||i.kind==='sack'))return null;
 if(pieces.reduce((s,i)=>s+i.kg,0)>V.payload+EPS)return null;
 const groups=new Map();
 for(const i of pieces){const k=[i.kind,i.def,i.L,i.W,i.H,i.kg].join('/');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
 const list=[...groups.values()];
 if(list.length<2||!list.every(compatible))return null;
 const vol=g=>g[0].L*g[0].W*g[0].H;
 let best=null;
 // a few group orders: biggest first, and heaviest first
 const orders=[list.slice().sort((a,b)=>vol(b)-vol(a)),list.slice().sort((a,b)=>b[0].kg-a[0].kg),list.slice().sort((a,b)=>vol(a)-vol(b))];
 for(const gs of orders){
  let start=wall,cells=[],ok=true;
  for(const g of gs){
   const x=g[0],n=g.length,{H}=V.hold;
   let pick=null;
   for(const o of orientations(x)){
    const d=dims(x,o);if(d.dw>120)continue;
    const max=Math.min(n,1+Math.floor((topLimit(x)+EPS)/x.kg),Math.floor((Math.min(H-wall,x.maxStackCm??Infinity)+EPS)/d.dw),x.maxLayers??Infinity);
    for(let layers=max;layers>=1;layers--){
     const c=grid2(x,n,V,d,layers,start);
     if(globalThis.process?.env?.DBG>1&&!c)console.log('  o',o,'layers',layers,'null');
     if(!c)continue;
     const tail=Math.max(...c.map(b=>b.u))+d.du;
     if(globalThis.process?.env?.DBG>1)console.log('  o',o,d.du,d.dv,d.dw,'layers',layers,'tail',tail);
     if(!pick||tail<pick.tail-EPS)pick={o,c,tail};
     break
    }
   }
   if(globalThis.process?.env?.DBG)console.log('group',x.def,n,pick&&('o'+pick.o+' tail '+pick.tail+' rows '+new Set(pick.c.map(b=>b.u)).size+' layers '+Math.max(...pick.c.map(b=>b.w))));
   if(!pick){ok=false;break}
   for(const [k,it] of g.entries())cells.push({it,o:pick.o,...pick.c[k]});
   start=pick.tail+gap18(x,x)
  }
  if(!ok)continue;
  const ordered=cells.map(({it,o,u,v,w},k)=>({...it,u,v,w,o,in:true,trip:1,loadRank:k+1,
   flip:false,mirror:false,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,bedding18:0,consents:[]}));
  const m=mass18(ordered,V);
  if(!m.ok)continue;
  const ties=strapPlan(ordered,V,dims);
  const prior=[],bodies=[];
  for(const it of ordered){
   if(!check18(it,prior,V,bodies)||consent18(it,prior).length)break;
   const proof=route18(it,prior,V);
   if(!proof)break;
   it.port=proof.door;it.tie18=ties.info(it.id).numbers;
   prior.push(it);bodies.push(body18(it))
  }
  if(prior.length===ordered.length){
   const tail=Math.max(...ordered.map(i=>i.u+dims(i).du));
   if(!best||tail<best.tail)best={tail,r:{ordered,m,unbound:[],questions:[],valid:true}}
  }else if(globalThis.process?.env?.DBG)console.log('mixedRows fail at',prior.length,'of',ordered.length)
 }
 return best?.r||null
}

// pushed in from the rear: nothing loaded stands behind it in its way
function slideIn(it,prior){
 const d=dims(it),end=it.u+d.du;
 return !prior.some(b=>{if(b.in===false||(b.trip||1)!==(it.trip||1))return false;const e=dims(b);
  return b.u+e.du>end+EPS&&Math.min(it.v+d.dv,b.v+e.dv)-Math.max(it.v,b.v)>EPS&&Math.min(it.w+d.dw,b.w+e.dw)-Math.max(it.w,b.w)>EPS})
}
// Row by row, each row a mix of columns chosen to fill the width (60+60+50 …);
// every column as tall as the roof lets it be where it stands.
function rowMix(groups,V,start){
 const {L,W,H}=V.hold;
 const left=groups.map(g=>g.length),cells=[];
 const opts=[];
 groups.forEach((g,t)=>{const x=g[0],seen=new Set();
  for(const o of orientations(x)){const d=dims(x,o),k=[d.du,d.dv,d.dw].join();if(seen.has(k)||d.dw>120)continue;seen.add(k);
   const max=Math.min(1+Math.floor((topLimit(x)+EPS)/x.kg),Math.floor((H-wall+EPS)/d.dw),x.maxLayers??Infinity);
   opts.push({t,o,d,max})}});
 const depths=[...new Set(opts.map(p=>p.d.du))];
 let u=start;
 while(left.some(n=>n>0)){
  let best=null;
  for(const D of depths){
   if(u+D>L-wall+EPS)continue;
   // over the wheel arches the columns stand on the arch tops
   const A=V.arch,overArch=A&&u<A.u1+wall&&u+D>A.u0-wall,lift=overArch?A.h:0;
   // (a column mostly over the arch top stands on it; otherwise the arch narrows the floor)
   const floor=inset18(V,u,0,{du:D,dw:1}),width=W-2*floor,band=0;
   const cand=opts.filter(p=>p.d.du<=D+EPS&&p.d.du>=D*.75&&left[p.t]>0);
   const caps=opts.filter(p=>p.d.du<=D+EPS&&left[p.t]>0).sort((a,b)=>b.d.dw*b.d.dv*b.d.du-a.d.dw*a.d.dv*a.d.du);
   // depth-first over column sequences
   const seq=[];
   const evalSeq=()=>{
    if(!seq.length)return;
    const used=left.slice(),placed=[];let v=floor,vol=0;
    const total=seq.reduce((s,p)=>s+p.d.dv,0),v0=floor+(width-total)/2;v=v0;
    for(const p of seq){
     const room=Math.min(v,W-v-p.d.dv),base=band&&(v<band-EPS||v+p.d.dv>W-band+EPS)?lift:0;let h=0;
     while(h<p.max&&used[p.t]>0&&base+p.d.dw*(h+1)<=H-wall+EPS&&inset18(V,u,base,{du:p.d.du,dw:p.d.dw*(h+1)})<=room+EPS){h++;used[p.t]--}
     if(!h)return;
     for(let k=0;k<h;k++)placed.push({t:p.t,o:p.o,u,v,w:base+k*p.d.dw});
     vol+=h*p.d.du*p.d.dv*p.d.dw;
     // a cap of smaller boxes on top, up to the roof
     let z=base+h*p.d.dw;
     for(const q of caps){
      if(q.d.dv>p.d.dv+EPS||q.d.du>p.d.du+EPS)continue;
      while(used[q.t]>0&&z+q.d.dw<=H-wall+EPS&&inset18(V,u,base,{du:q.d.du,dw:z+q.d.dw-base})<=room+EPS){
       placed.push({t:q.t,o:q.o,u,v:v+(p.d.dv-q.d.dv)/2,w:z});used[q.t]--;z+=q.d.dw;vol+=q.d.du*q.d.dv*q.d.dw
      }
     }
     v+=p.d.dv
    }
    const score=vol/D;
    if(!best||score>best.score+EPS)best={score,D,placed}
   };
   const dfs=(w)=>{
    evalSeq();
    if(seq.length>=6)return;
    for(const p of cand){if(p.d.dv>width-w+EPS)continue;
     const need=seq.filter(q=>q.t===p.t).length;if(need>=left[p.t])continue;
     seq.push(p);dfs(w+p.d.dv);seq.pop()}
   };
   dfs(0)
  }
  if(globalThis.process?.env?.DBG>1)console.log('row u',u,best&&best.D,best&&best.placed.length,'opts',opts.length,'left',left.join());
  if(!best)break;
  for(const c of best.placed){if(left[c.t]<=0)continue;const it=groups[c.t][groups[c.t].length-left[c.t]];left[c.t]--;cells.push({it,o:c.o,u:c.u,v:c.v,w:c.w})}
  u+=best.D+gap18(groups[0][0],groups[0][0])
 }
 return cells
}
export function mixedRows2(pieces,V,{start=wall,fixed=[]}={}){
 if(pieces.length<12||!pieces.every(i=>i.kind==='box'||i.kind==='sack'))return null;
 const groups=new Map();
 for(const i of pieces){const k=[i.kind,i.def,i.L,i.W,i.H,i.kg].join('/');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
 const list=[...groups.values()];
 if(!list.every(compatible))return null;
 // heavier kinds first: they go low and to the front
 list.sort((a,b)=>b[0].kg-a[0].kg||b[0].L*b[0].W*b[0].H-a[0].L*a[0].W*a[0].H);
 const cells=rowMix(list,V,start);
 if(globalThis.process?.env?.DBG)console.log('rowMix',cells?cells.length+' tail '+Math.max(...cells.map(c=>c.u)):'null');
 if(!cells)return null;
 // the column under a box carries everything above it: heaviest kinds at the bottom is the caller's order
 const ordered=cells.map(({it,o,u,v,w},k)=>({...it,u,v,w,o,in:true,trip:1,loadRank:k+1,
  flip:false,mirror:false,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,bedding18:0,consents:[]}));
 return certify18(ordered,V,fixed)
}
// Check a proposal in loading order: geometry, support, the way in (carried
// or pushed in from the rear); keep the prefix that passes and the weight allows.
export function certify18(ordered,V,fixed=[]){
 const ties=strapPlan(fixed.concat(ordered),V,dims);
 const prior=fixed.slice(),bodies=fixed.map(body18);
 for(const it of ordered){
  if(!check18(it,prior,V,bodies)||consent18(it,prior).length){globalThis.ROWFAIL={it,prior:prior.slice(),why:'check'};break}
  const proof=route18(it,prior,V)||(slideIn(it,prior)&&{door:'rear'});
  if(!proof){globalThis.ROWFAIL={it,prior:prior.slice(),why:'route'};break}
  it.port=proof.door;it.tie18=ties.info(it.id).numbers;
  prior.push(it);bodies.push(body18(it))
 }
 if(globalThis.process?.env?.DBG&&prior.length<ordered.length)console.log('check stop at',prior.length,'of',ordered.length,JSON.stringify(ordered[prior.length]).slice(0,200));
 // keep the prefix that passed; the weight limit cuts it too
 let kg=fixed.reduce((s,i)=>s+i.kg,0),keep=[];
 for(const it of prior.slice(fixed.length)){if(kg+it.kg>V.payload+EPS)break;kg+=it.kg;keep.push(it)}
 if(!keep.length)return null;
 const mk=mass18(fixed.concat(keep),V);
 if(!mk.ok)return null;
 return {ordered:keep,m:mk,unbound:[],questions:[],valid:true,count:keep.length}
}
