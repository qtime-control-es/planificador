// Bounded row search for identical cartons, flat bags or masonry units.
// The grid proposes candidates only. Every accepted piece still passes
// the shared geometry, load-bearing, aisle, animation and restraint checks.
import {dims} from './space11.js?v=20';
import {orientations,topLimit} from './rules11.js?v=20';
import {EPS,wall,reserve18,inset18,gap18,check18,mass18,body18,consent18} from './limits18.js';
import {route18} from './access18.js?v=20';
import {strapPlan} from './strapplan17.js?v=20';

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

function candidates(pieces,V){
 const x=pieces[0],n=pieces.length,{H}=V.hold;
 const list=[],seen=new Set(),kg=x.kg*n;
 const front=V.axle.maxF-V.axle.emptyF-reserve18(V);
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
  if(ties.unsecured.length)continue;
  const prior=[],bodies=[];
  for(const it of ordered){
   if(!check18(it,prior,V,bodies)||consent18(it,prior).length)break;
   const proof=route18(it,prior,V);
   if(!proof)break;
   it.port=proof.door;it.tie18=ties.info(it.id).numbers;
   if(!it.tie18.length)break;
   prior.push(it);bodies.push(body18(it))
  }
  if(prior.length===ordered.length)return {ordered,m,unbound:[],questions:[],valid:true}
 }
 return null
}
