// Whole-manifest, centimetre-based load planner. Positions are lower corners.
// The planner keeps existing trips fixed. No items are removed; an invalid
// item stays in the caller's list with in=false, so the caller can explain it.
import {planEntry} from './entry.js?v=26';
import {tiltedEntry} from './tilt.js?v=26';
import {oneWorker} from './loading.js?v=26';
const EPS=.000001;
const carton=it=>['boxS','boxM','boxL'].includes(it.def);
const kg=it=>+it.kg||0;
const massLimit=V=>Math.min(V.payload,V.mass?V.mass.gvw-V.mass.kerb:Infinity);
const center=b=>b.v+b.dv/2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=x=>Math.round(x*1000)/1000;
const box=(it,d)=>({u:it.u,v:it.v,w:it.w,...d,solid:carton(it),it});
const identity=(x,y,z)=>[x,y,z];
function arches(V){
 if(!V.arch)return [];
 const {u0,u1,h}=V.arch,aw=(V.hold.W-V.hold.arches)/2;
 return [0,V.hold.W-aw].map(v=>({u:u0,v,w:0,du:u1-u0,dv:aw,dw:h}));
}
function inset(V,high,end){
 let gap=V.rearPost&&end>V.hold.L-V.rearPost.depth+EPS?V.rearPost.inset:0;
 for(const [z,d] of V.taper||[])if(high>z+EPS)gap=Math.max(gap,d);
 return gap
}
function variants(it,{V,dims}){
 const list=[],{L,W,H}=V.hold;
 if(![it.L,it.W,it.H].every(t=>Number.isFinite(t)&&t>0)||kg(it)<0||kg(it)>massLimit(V))return list;
 for(let o=0;o<(it.up||carton(it)?2:6);o++){
  const d=dims(it,o),{du,dv,dw}=d;
  if(du>L||dv>W||dw>H||list.some(b=>b.du===du&&b.dv===dv&&b.dw===dw))continue;
  const rear=dv<=V.doorRear.w&&dw<=V.doorRear.h;
  const side=du<=V.doorSide.w&&dw<=V.doorSide.h;
  const tilt=!it.up&&dw>Math.max(V.doorRear.h,V.doorSide.h)&&Math.hypot(du,dw)+1<=H;
  if(!rear&&!side&&!tilt)continue;
  list.push({...d,o,tilt});
 }
 return list
}
function axle(V,bs){
 let m=0,u=0,v=0,z=0;
 for(const b of bs){
  if(!b.it)continue;
  const k=kg(b.it);m+=k;u+=k*(b.u+b.du/2);v+=k*center(b);z+=k*(b.w+b.dw/2)
 }
 const {emptyF,emptyR,maxF,maxR}=V.axle,{xf,xr,x0}=V.scene;
 const rear=((xf-x0)*m+u/100)/(xf-xr);
 return {ok:m<=massLimit(V)&&emptyF+m-rear<=maxF&&emptyR+rear<=maxR,
  m,u:u/(m||1),v:v/(m||1),z:z/(m||1)}
}
function path(item,present,{V,dims}){
 return planEntry(item,present,V,dims,{solo:oneWorker(item,dims(item))},identity)||
  (!item.up&&dims(item).dw>V.doorRear.h&&tiltedEntry(item,present,V,dims,identity))
}
export function loadOrder(a,b){
 return Number(!a.in)-Number(!b.in)||a.trip-b.trip||(a.loadRank??Infinity)-(b.loadRank??Infinity)||a.u-b.u||a.w-b.w||a.v-b.v||a.id-b.id
}
function sortBoxes(bs,V){
 const dist=b=>Math.abs(center(b)-V.hold.W*.5);
 return bs.sort((a,b)=>((a.seq??0)-(b.seq??0))||a.u-b.u||a.w-b.w||Number(!!b.tilt)-Number(!!a.tilt)||
  Number(a.solid)-Number(b.solid)||(a.solid?dist(b)-dist(a):b.du-a.du)||a.v-b.v)
}
// Try a common shift towards the centre without changing any stack alignment,
// rechecking the wheel wells, roof profile, pillars and individual axle loads.
function balance(bs,env){
 const {V,free}=env,{L,W}=V.hold;
 const a=axle(V,bs),fixed=arches(V);
 let maxU=L,minU=-L,maxV=W,minV=-W;
 for(const b of bs){
  minU=Math.max(minU,-b.u);maxU=Math.min(maxU,L-b.u-b.du);
  const gap=inset(V,b.w+b.dw,b.u+b.du);
  minV=Math.max(minV,gap-b.v);maxV=Math.min(maxV,W-gap-b.v-b.dv);
 }
 const idealU=clamp(L*.46-a.u,minU,maxU),idealV=clamp(W*.5-a.v,minV,maxV);
 let best=null,score=Infinity;
 const us=new Set([idealU,0,maxU,minU]),vs=new Set([idealV,0,minV,maxV]);
 // If a row is wider than the space between arches, its limiting forward
 // and aft translations occur exactly at the two wheel-well edges.
 if(V.arch){
  const {u0,u1,h}=V.arch,aw=(W-V.hold.arches)/2;
  for(const b of bs){
   if(b.w>=h)continue;
   if(b.v+idealV<aw||b.v+b.dv+idealV>W-aw){
    for(const du of [u0-b.u-b.du,u1-b.u])if(du>=minU&&du<=maxU)us.add(du);
   }
   if(b.u+b.du+idealU>u0&&b.u+idealU<u1){
    for(const dv of [aw-b.v,W-aw-b.v-b.dv])if(dv>=minV&&dv<=maxV)vs.add(dv)
   }
  }
 }
 for(const du of us)for(const dv of vs){
  const val=Math.abs(a.u+du-L*.46)*.45+Math.abs(a.v+dv-W*.5);
  if(val>=score)continue;
  if(bs.some(b=>!free(round(b.u+du),round(b.v+dv),b.w,b,b.it,fixed)))continue;
  const moved=bs.map(b=>({...b,u:round(b.u+du),v:round(b.v+dv)}));
  if(!axle(V,moved).ok)continue;
  best=moved;score=val;
 }
 return best
}
// Verify actual access, in load order. Never rely on unresolved collisions
// during playback. Each level rests on a carton with the same footprint.
function verify(bs,fixed,tr,env){
 const {V,dims,free,supported}=env;
 const present=fixed.slice(),solids=arches(V).concat(fixed.map(i=>box(i,dims(i))));
 const out=[];
 for(const b of sortBoxes(bs,V)){
  const {u,v,w,o,it}=b,pose={...it,u,v,w,o,trip:tr,in:true};
  if(!free(u,v,w,b,it,solids)||!supported(it,u,v,w,b,solids))continue;
  const route=path(pose,present,env);
  if(!route||route.blocked)continue;
  present.push(pose);solids.push(b);out.push(b)
 }
 if(!axle(V,solids).ok)return [];
 return out
}
// Dense single-layer case: a bounded exact-cover search on a common carton
// grid. It discovers staggered horizontal turns near the arches; cartons
// never lie on their sides just to squeeze in an extra row.
function mosaic(group,env){
 const {V,free}=env,{L,W}=V.hold;
 const {it,opts}=group[0];
 const gcd=(x,y)=>y?gcd(y,x%y):x;
 if(![it.L,it.W].every(Number.isInteger))return null;
 let unit=gcd(it.L,it.W);if(unit<8||W/unit>28)return null;
 const nx=Math.floor(L/unit),ny=Math.floor(W/unit);
 if(nx*ny>1200||group.length*it.L*it.W>L*W)return null;
 const delta=Math.min(.08,Math.max(0,(L-unit*nx-1)/nx)),step=unit+delta;
 const ox=(L-step*nx)/2,oy=(W-unit*ny)/2,blocked=arches(V);
 const cells=[],all=(1<<ny)-1;
 for(let x=0;x<nx;x++){
  let row=0;
  for(let y=0;y<ny;y++){
   if(!free(ox+x*step,oy+y*unit,0,{du:unit,dv:unit,dw:it.H},it,blocked))row|=1<<y;
  }
  cells.push(row)
 }
 let slack=-group.length*(it.L/unit)*(it.W/unit);
 for(const cell of cells)for(let y=0;y<ny;y++)slack+=1-((cell>>y)&1);
 const options=opts.map(d=>({...d,n:d.du/unit,k:d.dv/unit}));
 const path=[];
 let budget=48000;
 function walk(x,y,left){
  if(left<0||--budget<0)return false;
  if(path.length===group.length)return true;
  while(x<nx&&cells[x]===all){x++;y=0}
  if(x>=nx)return false;
  while(cells[x]>>y&1)y++;
  for(const d of options){
   if(x+d.n>nx||y+d.k>ny)continue;
   const mask=((1<<d.k)-1)<<y;
   let ok=true;
   for(let i=x;i<x+d.n;i++)if(cells[i]&mask){ok=false;break}
   if(!ok)continue;
   for(let i=x;i<x+d.n;i++)cells[i]|=mask;
   path.push({...d,it:group[path.length].it,u:round(ox+x*step),v:round(oy+y*unit),w:0,solid:true});
   if(walk(x,y,left))return true;
   path.pop();
   for(let i=x;i<x+d.n;i++)cells[i]^=mask;
  }
  cells[x]|=1<<y;
  if(walk(x,y,left-1))return true;
  cells[x]^=1<<y;
  return false
 }
 return walk(0,0,slack)?path:null
}
// Regular rows are preferable to the exact-cover search when there is room
// for a symmetric arrangement. Incomplete rows remain centred.
function rows(group,env){
 const {V}=env,{W,L}=V.hold;
 const {it,opts}=group[0];
 for(const gap of [1,.3])for(const d of opts){
  let idx=0;const res=[];
  for(let u=gap;u+d.du<=L&&idx<group.length;u=round(u+d.du+gap)){
   const onArch=V.arch&&u+d.du>V.arch.u0&&u<V.arch.u1;
   const width=Math.min(onArch?V.hold.arches:W,W-2*inset(V,d.dw,u+d.du));
   const count=Math.min(group.length-idx,Math.floor((width-gap)/(d.dv+gap)));
   const v0=(W-count*d.dv-(count-1)*gap)/2;
   for(let k=0;k<count;k++)res.push({...d,u,v:round(v0+k*(d.dv+gap)),w:0,solid:true,it:group[idx++].it})
  }
  if(idx===group.length){
   const turns=opts.find(a=>a.o!==d.o);
   if(turns&&gap===1&&V.arch){
    const tail=res.filter(b=>b.u+b.du>V.arch.u0);
    const n=tail.length,base=tail[0]?.u;
    if(n>0&&n%2===0&&2*turns.dv+3*gap<V.hold.arches&&base+n/2*(turns.du+gap)<=L){
     const v0=V.hold.W/2-turns.dv-gap/2;
     for(let i=0;i<n;i++)Object.assign(tail[i],turns,{u:base+Math.floor(i/2)*(turns.du+gap),v:v0+i%2*(turns.dv+gap)});
    }
   }
   return res
  }
 }
 return null
}
// Place large and heavy floor loads first; reserve matching carton columns,
// then fill them bottom-up. No overhang, mismatched footprints, loading on
// furniture, or heavy cartons placed above a lighter carton.
function columns(group,levels){
 const result=[];
 for(const row of group){
  const {it}=row;
  let col=null;
  if(carton(it)&&kg(it)<=35&&levels>1){
   col=result.find(c=>c.it.def===it.def&&c.it.L===it.L&&c.it.W===it.W&&c.it.H===it.H&&
    c.members.length<levels&&kg(c.members.at(-1))>=kg(it))
  }
  if(col)col.members.push(it);
  else result.push({...row,members:[it]})
 }
 return result
}
function place(group,fixed,env,levels,mode){
 const {V,dims,free}=env,{L,W,H}=V.hold;
 const solids=arches(V).concat(fixed.map(i=>box(i,dims(i))));
 const added=[];
 let weight=fixed.reduce((s,i)=>s+kg(i),0);
 const gap=mode===2?0:1;
 const cols=columns(group,levels),full=new Set();
 let offset=0;
 for(const b of solids)if(b.it)offset+=kg(b.it)*(center(b)-W*.5);
 for(const {it,opts,members} of cols){
  let best=null,score=Infinity;
  const count=members.length;
  const m=members.reduce((s,i)=>s+kg(i),0);
  const key=it.def+':'+[it.L,it.W,it.H,it.up,m,count].join();
  if(weight+m>massLimit(V)||full.has(key))continue;
  for(const variant of opts){
   const {du,dv,dw,o,tilt}=variant;
   const high=dw*count,cart=carton(it);
   if(high>Math.min(H,cart?V.doorRear.h:H)||tilt&&solids.some(b=>b.it))continue;
   const d={du,dv,dw:high};
   // Additional requests may use an existing unstrapped carton as
   // support without changing that carton's position or orientation.
   if(fixed.length&&cart&&kg(it)<=35){
    for(const base of solids){
     if(!base.solid||base.it.strap||base.it.def!==it.def||kg(base.it)<kg(it)||
        base.du!==du||base.dv!==dv||base.dw!==dw)continue;
     const {u,v}=base,w=base.w+base.dw;
     if(w+high>Math.min(H,3*dw,V.doorRear.h)||!free(u,v,w,d,it,solids))continue;
     const value=1500+w*3-u+Math.abs(offset+m*(center(base)-W*.5))*.03;
     if(value>=score)continue;
     best={...variant,u,v,w,solid:true};score=value
    }
   }
   const low=inset(V,high,0);
   const us=new Set([gap,L-gap-du,L*.46-du/2,0]);
   const vs=new Set([low+gap,W-low-gap-dv,(W-dv)/2,low,W-low-dv]);
   for(const b of solids){
    us.add(b.u+b.du+gap);
    vs.add(b.v+b.dv+gap);vs.add(b.v-gap-dv)
   }
   if(V.rearPost){
    const g=V.rearPost.inset+gap;
    vs.add(g);vs.add(W-dv-g)
   }
   const sideways=o>1;
   const penalty=(sideways?(mode===1?24:160):0)+(o===1?(cart&&(mode===0||mode===3)?25:2):0)+(tilt?250:0);
   for(let u of us){
    u=round(u);
    if(u<0||u+du>L+EPS)continue;
    for(let v of vs){
     v=round(v);
     if(v<0||v+dv>W+EPS)continue;
     const clearance=(u<gap||v<low+gap-EPS||v+dv>W-low-gap+EPS)?18:0;
     const lateral=mode===1?W-v-dv:v;
     const placement=cols.length===1&&!fixed.length?Math.abs(u+du/2-L*.46)+Math.abs(v+dv/2-W/2):
      3*u+lateral*.85+((mode===1?dv:du)*.3)+clearance;
     const moment=offset+m*(v+dv/2-W*.5);
     const correction=mode===3&&cart?Math.abs(moment)*.09:0;
     const value=placement+penalty+correction;
     if(value>=score||!free(u,v,0,d,it,solids))continue;
     best={...variant,u,v,w:0,solid:cart};score=value
    }
   }
  }
  if(!best){full.add(key);continue}
  weight+=m;
  offset+=m*(center(best)-W*.5);
  for(let i=0;i<count;i++){
   const b={...best,it:members[i],w:best.w+i*best.dw};added.push(b);solids.push(b)
  }
 }
 return added
}
// When a long load leaves only one walking lane, reserve two independent
// lanes behind the furniture, filling the remaining space at the front.
function paired(group,env){
 const {V}=env,{L,W,arches}=V.hold;
 const cargo=group.filter(x=>!carton(x.it)),boxes=group.filter(x=>carton(x.it));
 if(!cargo.length||boxes.length<6)return null;
 const first=boxes[0].it;
 if(!boxes.every(({it})=>it.def===first.def&&it.L===first.L&&it.W===first.W&&it.H===first.H&&kg(it)===kg(first)&&kg(it)<=35))return null;
 const fixed=place(cargo,[],env,1,0);
 if(fixed.length!==cargo.length)return null;
 const end=Math.max(...fixed.map(b=>b.u+b.du))+1;
 if(end<L*.45)return null;
 const grid=columns(boxes,3);
 const d=boxes[0].opts[0];
 if(d.dv*2+3>arches||d.dw*3>V.doorRear.h)return null;
 const pairs=Math.min(Math.floor(grid.length/2), Math.floor((L-end)/(d.du+1)));
 if(pairs<1)return null;
 const left=grid.slice(0,grid.length-2*pairs).flatMap(col=>col.members);
 const front=place(cargo.concat(boxes.filter(b=>left.includes(b.it))),[],env,3,0);
 if(front.length!==fixed.length+left.length||front.some(b=>b.u+b.du>end))return null;
 const filled=axle(V,front),rear=grid.slice(grid.length-2*pairs);
 const k=rear.reduce((n,col)=>n+col.members.length*kg(first),0);
 const limit=(W-arches)*.5+1,mid=W*.5;
 const desired=mid+(mid-filled.v)*filled.m/(k||1);
 const minSep=Math.max(12,d.dv*.5+1);
 const v1=clamp(desired-d.dv*.5-18,limit+d.dv*.5,mid-minSep);
 const v2=clamp(2*desired-v1,mid+minSep,W-limit-d.dv*.5);
 for(const [j,col] of rear.entries()){
  const u=end+Math.floor(j*.5)*(d.du+1),v=round((j%2?v2:v1)-d.dv*.5);
  col.members.forEach((it,i)=>front.push({...d,it,u,v,w:i*d.dw,solid:true}));
 }
 return front
}
// Aisle for bringing appliances in and walking back out. Once the
// machines are in place, work from the bulkhead back, filling each row
// from the outside towards the middle. The receiver stands behind it.
function applianceRows(group,tr,env){
 const {V}=env,{L,W,arches}=V.hold,half=W/2;
 const units=group.filter(x=>x.it.def==='washer'),boxes=group.filter(x=>carton(x.it));
 if(!units.length||units.length+boxes.length!==group.length)return null;
 const unit=units[0].opts[0],d=boxes[0]?.opts[0],rows=Math.ceil(units.length/2);
 if(units.some(b=>b.opts[0].du!==unit.du||b.opts[0].dv!==unit.dv||b.opts[0].dw!==unit.dw))return null;
 if(unit.dv*2+2+48>W||unit.du>75||unit.dv<48||unit.dw>110)return null;
 if(boxes.some(x=>x.it.def!==boxes[0].it.def||x.it.L!==boxes[0].it.L||x.it.W!==boxes[0].it.W||
  x.it.H!==boxes[0].it.H||!oneWorker(x.it,d)||kg(x.it)!==kg(boxes[0].it)))return null;
 const apart=unit.du+2,occupied=rows*apart;
 const height=!d?1:kg(boxes[0].it)>35?1:Math.min(3,Math.floor(Math.min(V.hold.H,V.doorRear.h-5)/d.dw));
 if(!height||d&&d.dv*2+4>arches)return null;
 const limit=Math.min(V.arch.u0-occupied,45+(2-rows)*20);
 const offsets=[...new Set([limit,30,16,6,1].filter(g=>g>=0&&g<=limit))];
 let best=null,score=Infinity;
 // Prefer leaving the strip beside the washers accessible to bulky
 // additions. A transverse last row makes better use of the sill.
 for(const reserve of [true,false])for(const gap of offsets){
  const plan=[];
  function add(it,dim,u,v,level,port){
   plan.push({...dim,it,u:round(u),v:round(v),w:level*dim.dw,port,seq:plan.length,solid:carton(it)})
  }
  for(const [j,{it}] of units.entries()){
   const single=j===units.length-1&&j%2===0;
   const v=single?half-unit.dv/2:1+Math.max(0,W-2*unit.dv-51.5)+(j%2)*(unit.dv+1);
   add(it,unit,gap+apart*Math.floor(j/2),v,0,'team')
  }
  let next=0,u=gap+occupied;
  const offset=axle(V,plan);
  const correction=boxes.length?(half-offset.v)*offset.m/(boxes.length*kg(boxes[0].it)):0;
  while(next<boxes.length){
   const dim=u+d.du<L-1?d:boxes[0].opts.find(x=>u+x.du<L-1);
   if(!dim)break;
   const arch=u+dim.du>V.arch.u0&&u<V.arch.u1;
   const width=Math.min(arch?arches:W,W-2*inset(V,dim.dw*height,u+dim.du));
   const extra=reserve&&!arch?Math.max(0,W-2*unit.dv-10):0;
   const count=Math.min(Math.floor((width-extra-1)/(dim.dv+1)),Math.ceil((boxes.length-next)/height));
   if(!count)break;
   const clearance=(width-count*(dim.dv+1)+1)/2;
   const desired=reserve?(arch?0:-extra/2+4):correction;
   const center=half+clamp(desired,1-clearance,clearance-1-extra/2);
   const lanes=Array.from({length:count},(_,i)=>i-(count-1)/2).sort((a,b)=>Math.abs(b)-Math.abs(a)||b-a);
   for(let h=0;h<height;h++)for(const lane of lanes){
    if(next>=boxes.length)break;
    const shift=reserve&&arch&&count>1&&lane!==0?Math.sign(lane)*Math.max(0,clearance-1):0;
    add(boxes[next++].it,dim,u,center+lane*(dim.dv+1)-dim.dv/2+shift,h,'rear')
   }
   u+=dim.du+1
  }
  if(next!==boxes.length)continue;
  const mass=axle(V,plan),space=L-u;
  if(!mass.ok)continue;
  const blocked=plan.filter(b=>b.solid&&b.v+b.dv>W-44&&b.u<200).length;
  const value=Math.abs(mass.u-L*.46)+Math.abs(mass.v-half)*2+Math.max(0,64-space)*.5+
    (reserve?0:boxes.length>=18?106:0)+blocked*14+(Math.abs(mass.v-half)>19?210:0);
  if(value>=score)continue;
  const checked=verify(plan,[],tr,env);
  if(checked.length===group.length){best=checked;score=value}
 }
 return best
}
// When long furniture shares a load with a washing machine, centre the
// passage beside the furniture on the usable portion of the rear door.
// Do not centre the whole group over a wheel arch and close the return path.
function furnitureLane(group,tr,env){
 const {V}=env;
 const long=group.find(x=>x.it.def==='sofa'),units=group.filter(x=>x.it.def==='washer');
 const tall=group.filter(x=>x.it.def==='fridge');
 if(!long||!units.length||1+units.length+tall.length!==group.length)return null;
 const seat=long.opts[0],v=seat.dv+2;
 const plan=[{...seat,it:long.it,u:Math.max(0,Math.min(24,V.arch.u0-seat.du-1)),v:1,w:0,seq:0}];
 let u=tall.length?0:plan[0].u;
 for(const item of [...tall,...units]){
  const dim=item.opts[0];
  if(v+dim.dv>V.hold.W-inset(V,dim.dw,u+dim.du)||u+dim.du>V.arch.u0)return null;
  plan.push({...dim,it:item.it,u,v,w:0,seq:plan.length});
  u+=dim.du+1
 }
 const valid=verify(plan,[],tr,env);
 return valid.length===group.length?valid:null
}
function trip(available,fixed,tr,env){
 const {V,dims}=env;
 let best=[],bestValue=Infinity;
 const mixed=available.some(x=>!carton(x.it))||fixed.some(i=>!carton(i));
 const fixedBs=fixed.map(i=>box(i,dims(i)));
 const tryPlan=raw=>{
  if(!raw?.length||raw.length<best.length)return;
  const candidate=fixed.length?raw:balance(raw,env);
  if(!candidate?.length)return;
  const a=axle(V,fixedBs.concat(candidate));
  const p=candidate;
  const end=Math.max(...p.map(b=>b.u+b.du));
  const area=p.reduce((n,b)=>n+(b.w?0:b.du*b.dv),0);
  const high=p.filter(b=>b.w>0).length;
  // Score comparable layouts by handling, mass distribution and the amount
  // of free floor. A pure carton load stays low if one layer is possible.
  const perRow=new Map();
  for(const b of p)if(b.solid)perRow.set(b.u+','+b.w,(perRow.get(b.u+','+b.w)||0)+1);
  const singles=[...perRow.values()].filter(n=>n%2).length;
  const value=Math.abs(a.v-V.hold.W*.5)*7+Math.abs(a.u-V.hold.L*.46)+a.z*.7+
   p.filter(b=>b.o>1).length*95+(mixed?area/210+end*.33+singles*2:high*110);
  if(p.length===best.length&&value>=bestValue)return;
  const checked=verify(p,fixed,tr,env);
  if(checked.length>best.length||checked.length===best.length&&value<bestValue){best=checked;bestValue=value}
 };
 if(!fixed.length&&!mixed){
  const first=available[0].it;
  if(available.every(({it})=>first.def===it.def&&first.L===it.L&&first.W===it.W&&first.H===it.H&&kg(it)===kg(first))){
   const count=Math.min(available.length,Math.floor(massLimit(V)/Math.max(.001,kg(first))));
   const group=available.slice(0,count);
   for(let height=1;height<=3; height++){
    if(height>1&&(kg(first)>35||height*first.H>Math.min(V.hold.H,V.doorRear.h)))break;
    const floor=group.slice(0,Math.ceil(group.length/height));
    const grid=rows(floor,env)||mosaic(floor,env);
    if(!grid)continue;
    // Fill every bottom cell first, then matching upper cells. This makes
    // each stack differ by at most one layer from its neighbours.
    const plan=group.map(({it},i)=>({...grid[i%floor.length],it,w:first.H*Math.floor(i/floor.length)}));
    tryPlan(plan);
    if(best.length===count)return best
   }
  }
 }
 if(!fixed.length&&mixed){
  const crewPlan=applianceRows(available,tr,env)||furnitureLane(available,tr,env);
  if(crewPlan)return crewPlan
 }
 const haveCartons=available.some(x=>carton(x.it));
 if(mixed&&haveCartons&&!fixed.length)tryPlan(paired(available,env));
 const order=haveCartons?(mixed?[3,2,1]:[1,2,3]):[1];
 for(const levels of order){
  for(const mode of mixed&&haveCartons?[0,3,1,2]:[0,1,2]){
   tryPlan(place(available,fixed,env,levels,mode));
   if(!mixed&&best.length===available.length)return best
  }
 }
 return best
}
export function packBatch(added,env){
 const {items,MAXT=6}=env;
 const ids=new Set(added.map(i=>i.id));
 const fixed=items.filter(i=>i.in&&!ids.has(i.id));
 let remaining=[];
 for(const it of added){
  Object.assign(it,{u:0,v:0,w:0,o:0,trip:1,in:false});delete it.loadRank;delete it.port;
  const opts=variants(it,env);
  if(opts.length)remaining.push({it,opts})
 }
 remaining.sort(({it:a},{it:b})=>Number(carton(a))-Number(carton(b))||
  Math.max(b.L,b.W)-Math.max(a.L,a.W)||b.H-a.H||kg(b)-kg(a)||a.id-b.id);
 for(let tr=1;tr<=MAXT&&remaining.length;tr++){
  const prior=fixed.filter(i=>i.trip===tr);
  const plan=trip(remaining,prior,tr,env);
  if(!plan.length&&!prior.length)break;
  let n=prior.reduce((v,p)=>Math.max(v,p.loadRank??0),0);
  for(const {it,u,v,w,o,port} of plan)Object.assign(it,{port,in:true,trip:tr,u,v,w,o,loadRank:++n});
  remaining=remaining.filter(x=>!x.it.in);
 }
 return added.slice().sort(loadOrder)
}
export function canLoad(it,env){
 const copy={...it};
 return packBatch([copy],{...env,items:[copy],MAXT:1})[0].in
}
