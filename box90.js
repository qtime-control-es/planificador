// Shelf-by-shelf carton bays (adapted from the QTime_Packing90 study the owner sent).
// Extra proposals for rigid cartons. All dimensions in cm. A bay has one
// depth, but may have different carton widths and heights on every shelf.
// The caller must certify each proposal with check18, order18, mass18 and
// strapPlan like every other candidate. No rating or margin is overridden.
import {dims} from './space11.js?v=44';
import {orientations,topLimit} from './rules11.js?v=44';
import {EPS,gap18,inset18,wall,mass18} from './limits18.js?v=44';

const round=x=>Math.round(x*1e5)/1e5;
const volume=a=>a.L*a.W*a.H;
function catalogue(items,V){
 const groups=[],seen=new Map(),byDepth=new Map();
 for(const i of items){
  if(i.kind!=='box'||i.interlock||i.form||i.wallOnly||i.requiresLift||
    ![i.L,i.W,i.H].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(i.kg)||i.kg<0)return null;
  const os=orientations(i).filter(o=>!i.askOrientations?.[o]);
  const cap=topLimit(i);
  const key=[i.def,i.L,i.W,i.H,i.kg,cap,i.maxLayers,i.maxStackCm,i.floorOnly,i.fragile,os.join('/')].join(':');
  if(!seen.has(key)){
   const type={index:groups.length,items:[],i,cap,volume:volume(i)};
   groups.push(type);seen.set(key,type);
   const visited=new Set();
   for(const o of os){
    const d=dims(i,o),{du,dv,dw}=d;
    if(du>V.hold.L-2*wall+EPS||dv>V.hold.W-2*wall+EPS||dw>120||
      dw>V.doorRear.h||dv+10>V.doorRear.w)continue;
    const k=[du,dv,dw].join(':');
    if(visited.has(k))continue;
    visited.add(k);
    if(!byDepth.has(du))byDepth.set(du,[]);
    byDepth.get(du).push({...d,o,type})
   }
  }
  seen.get(key).items.push(i)
 }
 return {groups,byDepth}
}

// For a level, longitudinal overlap is its full depth. Resolve contacts
// across widths and propagate the accumulated kg down through each support.
function supports(prev,layer){
 if(!prev)return true;
 const base=prev.layer;
 if(base.type.cap<=0||layer.type.i.floorOnly)return false;
 const transfer=[];
 for(let j=0;j<layer.n;j++){
  const left=layer.v+j*layer.pitch;
  let overlap=0;
  const shares=[];
  const first=Math.max(0,Math.floor((left-base.v)/base.pitch));
  for(let k=first;k<base.n;k++){
   const x=base.v+k*base.pitch;
   if(x>=left+layer.dv)break;
   const w=Math.min(x+base.dv,left+layer.dv)-Math.max(x,left);
   if(w>EPS){shares.push([k,w]);overlap+=w}
  }
  if(overlap+EPS<layer.dv*.7)return false;
  for(const [k,w] of shares)transfer.push([j,k,w/overlap])
 }
 layer.transfer=transfer;
 let loads=new Array(layer.n).fill(layer.type.i.kg);
 for(let child=layer,p=prev;p;p=p.parent){
  const b=p.layer,extra=new Array(b.n).fill(0);
  for(const [j,k,f] of child.transfer){
   if(f*child.type.i.kg>b.type.i.kg+EPS)return false;
   extra[k]+=f*loads[j];
   if(extra[k]>b.type.cap+EPS)return false
  }
  child=b;loads=extra.map(x=>x+b.type.i.kg)
 }
 return true
}

function bayOptions(u,du,poses,stock,V,g,budget){
 const {L,W,H}=V.hold;
 if(u+du>L-wall+EPS)return [];
 // A full-height box at the sill cannot be hoisted inside before it
 // passes the jamb. Keep those last shelves below the door header.
 let ceiling=Math.min(H-wall,u+du>L-du-wall?V.doorRear.h:Infinity);
 for(const [h,sb] of V.bulk||[])if(u<wall+sb-EPS)ceiling=Math.min(ceiling,h);
 let open=[null];
 const best=[];
 for(let z=0;z<16&&open.length&&budget.left>0;z++){
  const next=new Map();
  for(const prev of open){
   const w=prev?.h||0;
   for(const p of poses){
    if(--budget.left<0)break;
    const {type:t,dv,dw}=p,i=t.i;
    const h=round(w+dw),left=(prev?.stock||stock)[t.index];
    if(!left||h>ceiling+EPS||h>(i.maxStackCm??Infinity)+EPS||z+1>(i.maxLayers??Infinity))continue;
    const width=W-2*inset18(V,u,w,p),pitch=dv+g;
    const fit=Math.min(left,Math.floor((width+g+EPS)/pitch));
    if(!fit)continue;
    const nMax=prev?Math.min(fit,Math.floor((prev.layer.n*prev.layer.dv+EPS)/(.7*dv))):fit;
    for(const n of nMax>1&&prev?[nMax,nMax-1]:[nMax]){
     if(!n)continue;
     const layer={...p,n,w,pitch,v:(W+g-n*pitch)/2};
     if(!supports(prev,layer))continue;
     const available=(prev?.stock||stock).slice();available[t.index]-=n;
     const vol=(prev?.vol||0)+n*t.volume;
     const choice={layer,parent:prev,h,vol,stock:available,du};
     const key=[h,t.index,p.o,n,available.join('_')].join(':');
     if(!next.has(key))next.set(key,choice)
    }
   }
  }
  open=[...next.values()].sort((a,b)=>b.vol-a.vol||b.layer.n*b.layer.dv-a.layer.n*a.layer.dv).slice(0,14);
  best.push(...open)
 }
 return best.sort((a,b)=>b.vol-a.vol||a.h-b.h).slice(0,3)
}

function append(out,bay,u,stock){
 const layers=[];
 for(let r=bay;r;r=r.parent)layers.push(r.layer);
 for(const {type:t,n,o,v,pitch,w} of layers.reverse()){
  for(let k=0;k<n;k++){
   const item=t.items[t.items.length-stock[t.index]];
   stock[t.index]--;
   out.push({...item,in:true,trip:1,u,v:round(v+k*pitch),w,o})
  }
 }
}

// Sweep from cab to rear. Keep a bounded beam of different bay depths,
// including mixed-depth layouts around the wheel wells.
export function box90(items,V,start=wall){
 if(items.length<2||items.length>360||new Set(items.map(i=>i.id)).size!==items.length)return [];
 const data=catalogue(items,V);
 if(!data||!data.byDepth.size||data.groups.length>24)return [];
 const {groups,byDepth}=data,g=gap18(items[0],items[0]);
 const stock=groups.map(t=>t.items.length),L=V.hold.L-wall;
 const budget={left:36000};
 const depths=[...byDepth.keys()].sort((a,b)=>b-a);
 const answer=[],keys=new Set();
 let beam=[{u:start,vol:0,stock,rows:[]}];
 for(let j=0;j<40&&beam.length&&budget.left>0;j++){
  const next=[],seen=new Set();
  for(const a of beam){
   for(const du of depths){
    if(budget.left<=0)break;
    const options=bayOptions(a.u,du,byDepth.get(du),a.stock,V,g,budget);
    for(const b of options){
     const u=round(a.u+du+g),vol=a.vol+b.vol;
     const key=[u,b.stock.join('/')].join(':');
     if(seen.has(key))continue;
     seen.add(key);
     const rows=a.rows.concat({u:a.u,bay:b});
     const left=b.stock.some(Boolean);
     const rank=vol+(L-u+g)*Math.min(V.hold.W*(V.hold.H-wall),vol/(u-wall));
     const candidate={u,vol,rows,stock:b.stock,rank};
     answer.push(candidate);
     if(left&&u+depths.at(-1)<=L+EPS)next.push(candidate)
    }
   }
  }
  beam=next.sort((a,b)=>b.rank-a.rank||b.vol-a.vol).slice(0,7);
  if(answer.some(a=>!a.stock.some(Boolean)))break
 }
 const plans=[];
 for(const a of answer.sort((a,b)=>b.vol-a.vol||a.u-b.u).slice(0,18)){
  const out=[],count=stock.slice();
  for(const {u,bay} of a.rows)append(out,bay,u,count);
  const key=out.map(x=>[x.id,x.o,x.u,x.v,x.w].join(',')).join('|');
  if(keys.has(key)||!mass18(out,V).ok)continue;
  keys.add(key);plans.push(out);
  if(plans.length>=4)break
 }
 return plans
}
