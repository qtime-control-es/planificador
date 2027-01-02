// Geometric coverage only. Never change the load or reserve the legacy it.strap flag.
// Master III bodywork guide V440-010 §1.5.1, L3 FWD panel van, X62.
// X, Y left/right, Z in mm relative to the front axle. 1–10 floor,
// 11–12 rear pillars. The optional high side rail kit isn't assumed.
// These marks illustrate a configuration, not a restraint calculation.
import {parts,nestValid} from './shape11.js?v=39';

const masterL3 = [
 [1667, -777.5, 772.5, 251.75],
 [2341, -793, 793, 251.75],
 [3040.5, -775, 775, 251.75],
 [3491, -775, 775, 251.75],
 [3871.5, -775, 775, 251.75],
 [5004.5, -790, 790, 392]
];
function anchors(V){
 if(V.id!=='master')return (V.rings||[]).map(u=>({u,left:3,right:V.hold.W-3,w:0}));
 const offset=(V.scene.xf-V.scene.x0)*100;
 return masterL3.map(([x,y0,y1,z])=>({
  u:x/10-offset,left:V.hold.W/2+y0/10,right:V.hold.W/2+y1/10,w:(z-masterL3[0][3])/10
 }))
}

// The item is directly under a band only if its real shape reaches the
// taut upper envelope. A nearby band, or one bridging a void above an
// unrelated item, must not be presented as covering it.
const EPS=1e-5,halfBand=3.5;
const nearArch=(a,V)=>V.arch&&a.u>=V.arch.u0-halfBand&&a.u<=V.arch.u1+halfBand;
function topAt(u,rows,V){
 const pts=[];
 for(const p of rows){
  if(u+halfBand<p.u||u-halfBand>p.u+p.du)continue;
  const z=Math.min(p.w+p.dw+1.25,V.hold.H-.2);
  const owner=u>=p.u-EPS&&u<=p.u+p.du+EPS?p.it.id:null;
  pts.push({v:Math.max(.1,p.v-.75),z,owner},{v:Math.min(V.hold.W-.1,p.v+p.dv+.75),z,owner})
 }
 if(!pts.length)return null;
 if(V.arch&&u+3>=V.arch.u0&&u-3<=V.arch.u1){
  const inset=(V.hold.W-V.hold.arches)/2+1;
  for(const v of [inset,V.hold.W-inset])pts.push({v,z:V.arch.h+1,owner:null})
 }
 return pts.sort((a,b)=>a.v-b.v||b.z-a.z)
}
function contact(points,u,r,V){
 const first={v:Math.min(r.left,points[0].v),z:r.w+2};
 const last={v:Math.max(r.right,points.at(-1).v),z:r.w+2};
 const hull=[first];
 let prev=-Infinity;
 for(const p of [...points,last]){
  if(p!==last&&p.v===prev)continue;
  prev=p.v;
  while(hull.length>1){
   const a=hull.at(-2),b=hull.at(-1);
   if((b.v-a.v)*(p.z-a.z)<(b.z-a.z)*(p.v-a.v))break;
   hull.pop()
  }
  hull.push(p)
 }
 if(hull.length<3)return null;
 // Stations beneath the load need to be led out before placing the load.
 // Exclude shallow longitudinal leads, crossed wheel housings and rear
 // pillars above the load. These bounds are geometric, not strap ratings.
 const shift=Math.abs(u-r.u);
 for(const q of [hull[1],hull.at(-2)]){
  if(q.z-r.w<=shift+EPS)return null;
  if(V.arch&&shift>EPS){
   const rim=r.u<V.arch.u0?V.arch.u0-halfBand:V.arch.u1+halfBand;
   const t=(rim-r.u)/(u-r.u);
   if(t>=0&&t<=1&&r.w+t*(q.z-r.w)<V.arch.h+1)return null
  }
 }
 const members=new Set();
 let k=1;
 for(const p of points){
  if(p.owner==null)continue;
  while(k+1<hull.length&&p.v>hull[k].v+EPS)k++;
  const a=hull[k-1],b=hull[k];
  const z=b.v-a.v<EPS?Math.max(a.z,b.z):a.z+(b.z-a.z)*(p.v-a.v)/(b.v-a.v);
  if(p.z>=z-EPS)members.add(p.owner)
 }
 return members.size?members:null
}

function groupEdges(nodes,dims){
 const links=new Map(nodes.map(n=>[n.it.id,[]]));
 const join=(a,b)=>links.get(a.it.id).push(b);
 const overlap=(a,b,x,dx)=>Math.min(a[x]+a[dx],b[x]+b[dx])-Math.max(a[x],b[x]);
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
  const a=nodes[i],b=nodes[j];
  if(a.it.trip!==b.it.trip)continue;
  // The two saddle contacts of a validated inverted pair lie at different
  // heights. A single flat-patch percentage cannot represent both rails.
  if(a.it.flip&&nestValid(a.it,b.it,dims))join(a,b);
  if(b.it.flip&&nestValid(b.it,a.it,dims))join(b,a);
  for(const p of a.shape)for(const q of b.shape){
   const x=overlap(p,q,'u','du'),y=overlap(p,q,'v','dv'),z=overlap(p,q,'w','dw');
   const base=p.w>q.w?b:a,top=base===b?a:b;
   const pad=top.it.bedding18||0;
   if(x<-2-EPS||y<-2-EPS||z< -pad-EPS)continue;
   // The downward load path can include a solid support under a stack,
   // not an arbitrary neighbour below the upper item's bounding box.
   if(Math.abs(z+pad)<EPS&&x>EPS&&y>EPS&&x*y>=.7*Math.min(p.du*p.dv,q.du*q.dv)
      &&base.d.dw<=120&&!base.it.fragile&&base.it.def!=='tv'){
    join(top,base);
    if(top.it.kind==='filler'&&top.it.kg<=10&&base.small)join(base,top)
   }
   // A soft piece alongside a parcel can be included in its wrapping if
   // the centre faces touch and neither piece is fragile or liquid.
   if(a.small&&b.small&&(a.it.kind==='filler'||b.it.kind==='filler')&&
      z>.65*Math.min(p.dw,q.dw)&&((x<=EPS&&y>.7*Math.min(p.dv,q.dv))||
      (y<=EPS&&x>.7*Math.min(p.du,q.du)))){
    if(b.it.kind==='filler'&&b.it.kg<=10)join(a,b);
    if(a.it.kind==='filler'&&a.it.kg<=10)join(b,a)
   }
   // Unitised small rows: an adjacent face, aligned in both dimensions,
   // same handling class. A large or critical item needs its own contact.
   const sameLiquids=a.it.kind==='liquid'&&b.it.kind==='liquid'&&a.it.name===b.it.name&&
     a.it.kg<=40&&b.it.kg<=40&&a.d.dw<=90&&b.d.dw<=90&&!a.it.fragile&&!b.it.fragile;
   if(!sameLiquids&&(!a.small||!b.small||a.group!==b.group))continue;
   if(z<.7*Math.max(p.dw,q.dw)-EPS)continue;
   if((x<=EPS&&y>=.7*Math.max(p.dv,q.dv)-EPS)||
      (y<=EPS&&x>=.7*Math.max(p.du,q.du)-EPS)){join(a,b);join(b,a)}
  }
 }
 return links
}
function collective(direct,links,u){
 const group=new Set();
 const todo=[...direct],extents=new Map();
 for(let i=0;i<todo.length;i++)for(const n of links.get(todo[i])){
  const id=n.it.id;
  if(group.has(id)||direct.has(id))continue;
  // Keep adjacent parcels in compact, pre-banded units; never let
  // transitive adjacency extend across the entire hold. The limit is
  // about one pallet length (plus clearances), for each handling class.
  if(n.small||n.it.kind==='liquid'){
   const [a,b]=extents.get(n.group)||[u,u];
   const lo=Math.min(a,n.it.u),hi=Math.max(b,n.it.u+n.d.du);
   if(hi-lo>130+EPS||u<n.it.u-90||u>n.it.u+n.d.du+90)continue;
   extents.set(n.group,[lo,hi])
  }else if(u<n.it.u-35||u>n.it.u+n.d.du+35)continue;
  group.add(id);todo.push(id)
 }
 return group
}
function sections(nodes,rows,stations,V,dims){
 if(!nodes.length)return [];
 const links=groupEdges(nodes,dims);
 const byID=new Map(nodes.map(n=>[n.it.id,n]));
 const candidates=[],places=new Set();
 const available=stations.filter(r=>!nearArch(r,V));
 for(const p of rows){
  const gap=Math.min(5,p.du*.3);
  places.add(p.u+gap);places.add(p.u+p.du-gap);places.add(p.u+p.du*.5);
  for(const r of available)if(r.u>=p.u+gap&&r.u<=p.u+p.du-gap)places.add(r.u)
 }
 for(const u of [...places].sort((a,b)=>a-b)){
  const pts=topAt(u,rows,V);
  if(!pts)continue;
  for(const anchor of available){
   const shift=Math.abs(anchor.u-u);
   if(shift>80)continue;
   const direct=contact(pts,u,anchor,V);
   if(!direct)continue;
   const grouped=collective(direct,links,u);
   let cost=shift;
   for(const id of direct){
    const n=byID.get(id);
    cost+=Math.max(0,Math.abs(u-n.center)-n.d.du*.32)*.25
   }
   candidates.push({anchor,u,direct:[...direct],grouped:[...grouped],cost})
  }
 }
 // All usable floor stations have the same bearing elevation. A pillar
 // can change the upper envelope, so only rematch runs with identical
 // contacts. Allow already chosen leads to move to another station if
 // that opens up a valid uncrossed assignment for a missing high item.
 const choices=new Map();
 for(const c of candidates){
  const key=c.u+'|'+c.direct.join(',');
  if(!choices.has(key))choices.set(key,new Map());
  choices.get(key).set(c.anchor,c)
 }
 function assign(groups){
  const ordered=groups.slice().sort((a,b)=>a.u-b.u);
  if(ordered.some((b,i)=>i>0&&b.u-ordered[i-1].u<2*halfBand+1))return null;
  let best=null;
  function visit(index,start,cost,selected){
   if(best&&cost>=best.cost)return;
   if(index===ordered.length){best={cost,selected};return}
   for(let k=start;k<available.length;k++){
    const candidate=ordered[index].options.get(available[k]);
    if(!candidate)continue;
    const former=selected.at(-1);
    // A pre-rigged pair may carry two opposite diagonals. Do not send
    // parallel leads through the same eye or reuse a pair a third time.
    const shared=former?.anchor===candidate.anchor;
    if(shared&&!(former.u<candidate.anchor.u-halfBand&&candidate.u>candidate.anchor.u+halfBand))continue;
    visit(index+1,k,cost+candidate.cost+(shared?100:0),selected.concat(candidate))
   }
  }
  visit(0,0,0,[]);
  return best
 }
 const options=[];
 for(const map of choices.values()){
  const item=map.values().next().value;
  options.push({...item,options:map})
 }
 const selected=[],seen=new Map();
 let runs=[];
 while(runs.length<2*available.length){
  let best=null,score=0;
  for(const c of options){
   let gain=0;
   for(const id of c.direct){
    const n=byID.get(id),old=seen.get(id);
    if(old==null)gain+=n.d.dw>120?1e6:n.critical?10000:n.small?12:80;
    else if(!old.second&&n.d.du>120&&Math.abs(old.u-c.u)>n.d.du*.35)gain+=3
   }
   for(const id of c.grouped)if(!seen.has(id))gain+=10;
   if(!gain||gain<score)continue;
   const fit=assign(selected.concat(c));
   if(fit&&gain<=3&&fit.selected.some((x,k,a)=>k>0&&x.anchor===a[k-1].anchor))continue;
   if(fit&&(gain>score||!best||fit.cost<best.cost)){best={...fit,c};score=gain}
  }
  if(!best)break;
  selected.push(best.c);runs=best.selected;
  for(const id of [...best.c.direct,...best.c.grouped])seen.set(id,{u:best.c.u,second:seen.has(id)})
 }
 for(const run of runs)run.sharedAnchor=runs.some(other=>other!==run&&other.anchor===run.anchor);
 return runs.sort((a,b)=>a.u-b.u)
}

// Shared by the worker, 3D scene and fallback floor view. Coordinates in cm.
// Coverage is an illustration. Collective groups require actual unitisation;
// no coefficient of friction, rated tension or anchor capacity is assumed.
export function strapPlan(items,V,dims){
 // lengths hung under the roof with the front end in the niche over the cab
 // are held there: they are not under the straps and do not lift them
 items=items.filter(it=>!(it.kind==='long'&&it.u<-1e-6&&V.niche));
 const stations=anchors(V),nodes=items.map(it=>{
  const d=dims(it),shape=parts(it,dims);
  const critical=d.dw>120||it.fragile||it.def==='tv'||it.kg>40||
   ['liquid','pallet','sheet','long'].includes(it.kind);
  const small=!critical&&Math.max(d.du,d.dv,d.dw)<=90;
  const group=it.kind&&it.kind!=='ordinary'&&it.kind!=='furniture'?it.kind:it.def;
  return {it,d,shape,critical,small,group,center:it.u+d.du/2}
 });
 const rows=nodes.flatMap(n=>n.shape);
 const runs=sections(nodes,rows,stations,V,dims);
 const refs=new Map(),unsecured=[];
 for(const {it,center} of nodes){
  const numbers=[],direct=[],grouped=[];
  let nearest=null,dist=Infinity;
  runs.forEach(({u,direct:owners,grouped:members},i)=>{
   if(owners.includes(it.id)){direct.push(i+1);numbers.push(i+1)}
   else if(members.includes(it.id)){grouped.push(i+1);numbers.push(i+1)}
   const q=Math.abs(center-u);if(q<dist){nearest=i+1;dist=q}
  });
  if(!numbers.length&&it.needsStrap!==false)unsecured.push(it.id);
  refs.set(it.id,{numbers,direct,grouped,nearest})
 }
 function info(id){
  return {count:runs.length,...(refs.get(id)||{numbers:[],direct:[],grouped:[],nearest:null})}
 }
 // owner: straps are not planned or checked; customers secure the load themselves
 return {stations,rows,runs,info,unsecured:STRAPS_OFF?[]:unsecured}
}
export const STRAPS_OFF=true;
