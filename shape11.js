import {forms,furnitureParts} from './forms11.js?v=40';
// A seat, a back and two arms share faces but do not overlap. Only
// material counts for collisions, support and volume.
export function seatProfile(i){
 return i.def==='sofa'||!!(i.interlock&&(i.seatHeight||i.interlock.seatHeight)&&(i.backDepth||i.interlock.backDepth))
}
export function profile(i){
 if(typeof i.interlock==='object'&&i.interlock)i={...i,...i.interlock};
 const seat=Math.min(i.H,Math.max(1,Number(i.seatHeight)||45));
 const back=Math.min(i.W,Math.max(1,Number(i.backDepth)||25));
 const arm=Math.min(i.H,Math.max(seat,Number(i.armHeight)||seat+5));
 const width=Math.min(i.L*.5,Math.max(0,Number(i.armWidth) || Math.min(13,i.L*.08)));
 return {seat,back,arm,width}
}
export function sofaVolume(i){
 if(Number.isFinite(i.reportCm3))return i.reportCm3;
 if(!seatProfile(i)){
  if(!i.form&&!forms[i.def])return i.L*i.W*i.H;
  return furnitureParts(i,()=>({du:i.L,dv:i.W,dw:i.H})).reduce((n,p)=>n+p.du*p.dv*p.dw,0)
 }
 const {seat,back,arm,width}=profile(i);
 return i.L*(i.W*seat+(i.H-seat)*back)+2*width*(arm-seat)*(i.W-back)
}
export function parts(i,dims){
 // chairs in a stack: the stack is one solid block, the chairs on it have none
 if(i.stackOf!=null)return [];
 if(i.stack18)return [{it:i,u:i.u,v:i.v,w:i.w,...dims(i)}];
 const {u,v,w,o}=i;
 if(!seatProfile(i))return furnitureParts(i,dims);
 const {seat:s,back:b,arm,width}=profile(i),{L,W,H}=i;
 const hull=[];
 function add(x,y,z,a,d,h){
  if(a<=0||d<=0||h<=0)return;
  const base=[x,z,y],ext=[a,h,d],map=[[0,1,2],[2,1,0],[0,2,1],[1,2,0],[1,0,2],[2,0,1]][o];
  hull.push({it:i,u:u+base[map[0]],v:v+base[map[2]],w:w+base[map[1]],du:ext[map[0]],dv:ext[map[2]],dw:ext[map[1]]})
 }
 add(0,0,i.flip?H-s:0,L,W,s);
 add(0,i.mirror?W-b:0,i.flip?0:s,L,b,H-s);
 for(const x of [0,L-width])add(x,i.mirror?0:b,i.flip?H-arm:s,width,W-b,arm-s);
 return hull
}
const crosses=(a,l,b,m)=>a+l>b+.00001&&b+m>a+.00001;
export function touch3(a,b){
 return crosses(a.u,a.du,b.u,b.du)&&crosses(a.v,a.dv,b.v,b.dv)&&crosses(a.w,a.dw,b.w,b.dw)
}
export function contactArea(a,b,dims){
 const top=parts(a,dims),bottom=parts(b,dims);
 let sum=0;
 for(const p of top)for(const q of bottom){
  if(Math.abs(q.w+q.dw+(a.bedding18||0)-p.w)>.01)continue;
  const l=Math.max(0,Math.min(p.u+p.du,q.u+q.du)-Math.max(p.u,q.u));
  const h=Math.max(0,Math.min(p.v+p.dv,q.v+q.dv)-Math.max(p.v,q.v));
  sum+=l*h
 }
 return sum
}
export function nestValid(top,base,dims){
 if(!top.flip||!seatProfile(top)||!base||!seatProfile(base)||base.flip||
  top.o!==0||base.o!==0||!!top.mirror===!!base.mirror||top.nestedOn!==base.id||
  top.trip!==base.trip)return false;
 const a=profile(top),b=profile(base);
 if(Math.abs(top.w-base.w-b.arm-(top.bedding18||0))>.01||Math.abs(top.w+top.H-a.arm-base.w-base.H-(top.bedding18||0))>.01)return false;
 // The inverted sofa rests on two separated load-bearing rails at two
 // heights. Each rail has to make at least 70% contact along its own face.
 const [seat,back,...arms]=parts(top,dims),[seatB,backB,...armsB]=parts(base,dims);
 if(!back||!backB||touch3(back,backB))return false;
 const area=(p,q)=>Math.max(0,Math.min(p.u+p.du,q.u+q.du)-Math.max(p.u,q.u))*
  Math.max(0,Math.min(p.v+p.dv,q.v+q.dv)-Math.max(p.v,q.v));
 if(!arms.length&&!armsB.length)return area(back,seatB)+.001>=.7*back.du*back.dv&&area(seat,backB)+.001>=.7*backB.du*backB.dv;
 // The two crossed backs bear on opposite arm ends. All four contact
 // patches must overlap, not just the combined area or an empty seat.
 return arms.length===2&&armsB.length===2&&
  arms.every(p=>area(p,backB)+.001>=.7*p.du*backB.dv)&&
  armsB.every(p=>area(p,back)+.001>=.7*p.du*back.dv)
}
// Carry the rigid profile at a constant height through the rear opening,
// clear the rear jamb completely, shift sideways and lower. Every swept
// part is tested independently on each orthogonal movement.
export function sofaRoute(i,prior,V,dims,toWorld){
 if(!seatProfile(i)||!i.in)return null;
 const {du,dv,dw}=dims(i),{L,W,H,arches}=V.hold,port=V.doorRear;
 if(dv>port.w||dw>port.h||i.u+du>L||i.w+dw>H)return null;
 const walls=prior.filter(p=>p.id!==i.id&&p.in&&p.trip===i.trip).flatMap(p=>parts(p,dims));
 const solid=(u,v,w,du,dv,dw)=>walls.push({u,v,w,du,dv,dw});
 if(V.arch){
  const a=V.arch;
  for(const v of [0,(W+arches)*.5])solid(a.u0,v,0,a.u1-a.u0,(W-arches)*.5,a.h)
 }
 if(V.rearPost){
  const {inset,depth}=V.rearPost;
  for(const v of [0,W-inset])solid(L-depth,v,0,depth,inset,H)
 }
 for(const [z,r] of V.taper||[])for(const v of [0,W-r])solid(0,v,z,L,r,H-z);
 const lo=(W-port.w)/2,hi=W-dv-lo,clamp=v=>Math.max(lo,Math.min(v,hi));
 const rel=parts({...i,u:0,v:0,w:0},dims);
 function check(a,b){
  for(const p of rel){
   const swept={u:Math.min(a[0],b[0])+p.u,v:Math.min(a[1],b[1])+p.v,w:Math.min(a[2],b[2])+p.w,
    du:p.du+Math.abs(a[0]-b[0]),dv:p.dv+Math.abs(a[1]-b[1]),dw:p.dw+Math.abs(a[2]-b[2])};
   if(swept.v<-.0001||swept.v+swept.dv>W+.0001||swept.w<-.0001||swept.w+swept.dw>H+.0001||
     swept.u<-.0001||walls.some(b=>touch3(swept,b)))return false
  }
  return true
 }
 for(const y of new Set([Math.max(i.w+1,38),Math.max(i.w,34.5),i.w,port.h-dw,...walls.map(p=>p.w+p.dw+.3),...walls.map(p=>p.w+p.dw-Math.max(0,i.H-profile(i).arm)+.3)])){
  if(y+dw>port.h+.0001||y<i.w)continue;
  const gap=Math.max(lo,...(V.taper||[]).filter(([z])=>y+dw>z).map(([,r])=>r));
  for(const v of new Set([clamp(i.v),clamp((W-dv)*.5),lo,hi,gap,W-dv-gap])){
   if(v<lo||v>hi)continue;
   for(const elbow of [[i.u,i.v,y],[i.u,v,i.w]]){
   const pts=[[L+260,v,y],[L,v,y],[i.u,v,y],elbow,[i.u,i.v,i.w]];
   const clean=pts.filter((p,k)=>!k||p.some((x,n)=>Math.abs(pts[k-1][n]-x)>.00001));
   if(clean.every((p,k)=>!k||check(clean[k-1],p))){
    return {door:'rear',path:clean.map(([x,z,h])=>toWorld(x+du/2,z+dv/2,h+dw/2))}
   }
   }
  }
 }
 return null
}
