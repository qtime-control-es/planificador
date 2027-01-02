import {tick18} from './clock18.js?v=38';
import {parts} from './shape11.js?v=38';
// Motion planning for a rigid, axis-aligned load. Positions in this file are
// the lower (u,v,w) corner in centimetres, including the exterior approach.
// Convert to Three.js world-space centres only after validating every segment.
const TOL=1e-7;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const inside=(x,a,b)=>x>a+TOL&&x<b-TOL;
const valid=p=>p.every(Number.isFinite);
const same=(a,b)=>a.every((v,k)=>Math.abs(v-b[k])<TOL);
const length=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);

// A body's corner must not enter an expanded obstacle's open interval.
// Touching a wall, a resting support or an adjacent box is allowed.
function clear(a,b,solids){
 for(const {lo,hi} of solids){
  if(Math.max(a[0],b[0])>lo[0]+TOL && Math.min(a[0],b[0])<hi[0]-TOL &&
     Math.max(a[1],b[1])>lo[1]+TOL && Math.min(a[1],b[1])<hi[1]-TOL &&
     Math.max(a[2],b[2])>lo[2]+TOL && Math.min(a[2],b[2])<hi[2]-TOL)return false;
 }
 return true;
}
function portal(door,V,extent,cap,goal,carry){
 const rear=door==='rear',a=rear?0:1,c=1-a;
 const d=rear?V.doorRear:V.doorSide;
 if(!d||(!rear&&d.side==='left'))return null;
 const origin=rear?(V.hold.W-d.w)*.5:d.u0??0;
 const end=rear?origin+d.w:Math.min(origin+d.w,d.u1??Infinity);
 const low=Math.max(0,origin),high=Math.min(cap[c],end-extent[c]),top=Math.min(cap[2],d.h-extent[2]);
 if(!valid([low,high,top])||low>high||top<0)return null;
 const gap=Math.min(4,(high-low)/2);
 const lane=clamp(goal[c],low+gap,high-gap);
 const lift=Math.min(top,Math.max(carry?58:38,(rear&&V.arch?V.arch.h+4:0),goal[2]+5));
 const point=(along,across,z)=>rear?[along,across,z]:[across,along,z];
 const threshold=rear?V.hold.L:V.hold.W;
 const fits=p=>p[a]>=cap[a]-TOL&&p[c]>=low-TOL&&p[c]<=high+TOL&&p[2]<=top+TOL;
 return {door,a,c,low,high,top,lane,lift,point,threshold,fits};
}
// Fast path. First carry straight in, then slide across and set down. Try
// switching lanes just inside the sill as well, to avoid obstacles farther in.
function direct(p,goal,cap,solids){
 const {point,a,c,low,high,lane,lift}=p;
 for(const v of new Set([lane,(low+high)/2,clamp(goal[c],low,high)])){
  const start=point(cap[a],v,lift),over=point(goal[a],goal[c],lift);
  if(!clear(over,goal,solids))continue;
  for(const elbow of [point(goal[a],v,lift),point(cap[a],goal[c],lift)]){
   if(clear(start,elbow,solids)&&clear(elbow,over,solids))return [start,elbow,over,goal];
  }
 }
 return null;
}
// Queue for the uncommon case in which a direct route is blocked.
function push(q,x){
 let i=q.length;q.push(x);
 while(i){const p=(i-1)>>1;if(q[p].f<=x.f)break;q[i]=q[p];i=p}
 q[i]=x;
}
function pop(q){
 const first=q[0],last=q.pop();
 if(q.length){
  let i=0;
  while(i*2+1<q.length){
   let j=i*2+1;
   if(j+1<q.length&&q[j+1].f<q[j].f)j++;
   if(last.f<=q[j].f)break;
   q[i]=q[j];i=j;
  }
  q[i]=last;
 }
 return first;
}
// Reverse A* over available lanes delimited by obstacle faces. Each edge
// travels entirely on one axis, stopping at the nearest blocking plane.
// A bounded search may decline a difficult animation, never the user's plan.
function detour(p,goal,cap,solids){
 const {a,c,low,high,top,lane,lift,fits}=p;
 // Reject a solid partition separating the target from this door without
 // exploring the many distinct box coordinates on the other side.
 for(const {lo,hi} of solids){
  if(goal[a]<=lo[a]+TOL&&cap[a]>lo[a]+TOL&&lo[c]<-TOL&&hi[c]>cap[c]+TOL&&lo[2]<-TOL&&hi[2]>cap[2]+TOL)return null;
 }
 const axes=cap.map((end,k)=>{
  const xs=new Set([0,end,goal[k]]);
  if(k===c)for(const x of [low,high,lane,(low+high)/2])xs.add(x);
  if(k===2){xs.add(top);xs.add(lift)}
  for(const {lo,hi} of solids){
   for(const x of [lo[k],hi[k]])if(x>0&&x<end)xs.add(x);
   if(k===2&&hi[k]+3<end)xs.add(hi[k]+3);
  }
  return [...xs].sort((x,y)=>x-y);
 });
 const queue=[],costs=new Map();
 const index=axes.map(values=>new Map(values.map((x,k)=>[x,k])));
 const ny=axes[1].length,nz=axes[2].length;
 const add=(pt,g,prev)=>{
  tick18(.12,'detourAdd');
  const key=(index[0].get(pt[0])*ny+index[1].get(pt[1]))*nz+index[2].get(pt[2]);
  if((costs.get(key)??Infinity)<=g+TOL)return;
  costs.set(key,g);
  const h=cap[a]-pt[a]+Math.abs(pt[c]-clamp(pt[c],low,high))+Math.max(pt[2]-top,0);
  const preference=Math.abs(pt[2]-lift)*.28+Math.abs(pt[c]-lane)*.12;
  push(queue,{pt,g,f:g+h+preference,key,prev});
 };
 add(goal,0,null);
 let budget=36000;
 for(let n=0;queue.length&&n<800&&costs.size<12000;n++){
  const node=pop(queue),u=node.pt;
  if(node.g>costs.get(node.key))continue;
  if(fits(u)){
   const out=[];
   for(let k=node;k;k=k.prev)out.push(k.pt);
   return out;
  }
  for(let k=0;k<3;k++){
   const b=(k+1)%3,d=(k+2)%3;
   let min=0,max=cap[k];
   for(const {lo,hi} of solids){
    if(!inside(u[b],lo[b],hi[b])||!inside(u[d],lo[d],hi[d]))continue;
    if(u[k]<=lo[k]+TOL)max=Math.min(max,lo[k]);
    else if(u[k]>=hi[k]-TOL)min=Math.max(min,hi[k]);
   }
   for(const x of axes[k]){
    if(--budget<0)return null;
    if(x<min-TOL||Math.abs(x-u[k])<TOL)continue;
    if(x>max+TOL)break;
    const v=u.slice();v[k]=x;
    add(v,node.g+Math.abs(x-u[k])+8,node);
   }
  }
 }
 return null;
}
export function planEntry(it,items,V,dims,entry,toWorld){
 tick18(130,'planEntry');
 if(!it?.in||!entry||!V?.hold)return null;
 const {L,W,H,arches}=V.hold,{du,dv,dw}=dims(it);
 const extent=[du,dv,dw],goal=[it.u,it.v,it.w],cap=[L-du,W-dv,H-dw];
 const validPose=q=>valid(q)&&q.every((x,k)=>x>=-TOL&&x<=cap[k]+TOL);
 if(!valid(extent)||!valid(cap)||extent.some(x=>x<=0)||!validPose(goal))return null;
 const solids=[];
 const block=(u,v,w,l,b,h)=>{
  const lo=[u-du,v-dv,w-dw],hi=[u+l,v+b,w+h];
  if(!valid(lo)||!valid(hi)||!(l>0&&b>0&&h>0))return false;
  solids.push({lo,hi});return true;
 };
 if(V.arch){
  const {u0,u1,h}=V.arch,width=(W-arches)/2;
  if(!Number.isFinite(width)||width<0)return null;
  if(width>0)for(const v of [0,W-width])if(!block(u0,v,0,u1-u0,width,h))return null;
 }
 // The right-hand sliding door retracts during loading.
 for(const [z,gap] of V.taper||[]){
  block(0,0,z,L,gap,H-z);
  const edge=V.doorSide?.u1||0;
  block(edge,W-gap,z,L-edge,gap,H-z);
 }
 if(V.rearPost){
  const {depth,inset}=V.rearPost;
  for(const v of [0,W-inset])block(L-depth,v,0,depth,inset,H)
 }
 for(const i of items){
  if(i===it||(it.id!=null&&i.id===it.id)||!i.in||i.trip!==it.trip)continue;
  for(const d of parts(i,dims))if(!block(d.u,d.v,d.w,d.du,d.dv,d.dw))return null;
 }
 if(!clear(goal,goal,solids))return null;
 const large=it.def==='sofa'||Math.max(du,dv)>=120;
 const openings=['rear','side'].filter(d=>!entry.onlyDoor||entry.onlyDoor===d).map(d=>portal(d,V,extent,cap,goal,entry.solo)).filter(Boolean);
 // Approach empty apertures on their centreline, leaving walking space
 // and keeping the receiver in line with the lift, away from the jambs.
 const solo=!items.some(i=>i!==it&&i.in&&i.trip===it.trip&&it.id!==i.id);
 for(const p of openings){
  if(Number.isFinite(entry.lane))p.lane=clamp(entry.lane,p.low,p.high);
  else if(solo&&!entry.solo)p.lane=(p.low+p.high)/2;
  else if(entry.solo){
   const center=(p.low+p.high)*.5,limit=p.door==='side'?15:39;
   p.lane=clamp(p.lane,Math.max(p.low,center-limit),Math.min(p.high,center+limit))
  }
 }
 const effort=p=>length(p.point(cap[p.a],p.lane,p.lift),goal)+(large&&p.door==='side'?500:0);
 openings.sort((a,b)=>effort(a)-effort(b));
 for(const route of [direct,detour])for(const p of openings){
  const inner=route(p,goal,cap,solids);
  if(!inner||!p.fits(inner[0])||!inner.every(validPose))continue;
  const start=inner[0],lead=p.point(p.threshold,start[p.c],start[2]);
  const outside=p.point(p.threshold+260,start[p.c],start[2]);
  const path=[outside,lead,...inner].filter((pt,i,arr)=>!i||!same(pt,arr[i-1]));
  // Validate the entire swept hull, including the external approach.
  if(!path.every((pt,i)=>!i||clear(path[i-1],pt,solids)))continue;
  return {door:p.door,path:path.map(([u,v,w])=>toWorld(u+du/2,v+dv/2,w+dw/2))};
 }
 return null;
}

// An upright frame may pass OVER a group of parcels that are already
// on the floor. The approach treats the raised frame as a full cuboid.
// Only the final vertical stroke can use the void between its legs.
export function lowerFrame(it,items,V,dims,entry,toWorld){
 if(!(it.form?.openBottom||it.def==='table')||it.o>1||!it.in)return null;
 const {du,dv,dw}=dims(it),solids=[];
 let top=it.w;
 const overlap=(a,b)=>a.u<b.u+b.du-TOL&&b.u<a.u+a.du-TOL&&a.v<b.v+b.dv-TOL&&b.v<a.v+a.dv-TOL;
 const footprint={u:it.u,v:it.v,du,dv};
 for(const other of items){
  if(!other.in||other.id===it.id||other.trip!==it.trip)continue;
  for(const p of parts(other,dims)){
   if(!overlap(footprint,p)||p.w+p.dw<=it.w+TOL)continue;
   top=Math.max(top,p.w+p.dw);solids.push(p)
  }
 }
 if(!solids.length)return null;
 const lift=top+3;
 if(lift+dw>V.hold.H+TOL)return null;
 // A vertical sweep expands each separate leg upwards, never sideways.
 for(const part of parts(it,dims)){
  if(solids.some(p=>overlap(part,p)&&p.w+p.dw>part.w+TOL&&p.w<part.w+part.dw+lift-it.w-TOL))return null
 }
 const raised={...it,w:lift};
 const route=planEntry(raised,items,V,dims,entry,toWorld);
 if(!route||route.blocked)return null;
 route.path.push(toWorld(it.u+du/2,it.v+dv/2,it.w+dw/2));
 route.lowerOver=true;
 return route
}
