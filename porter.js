// A worker follows the *trailing* face along the certified cargo path. Distances
// are metres. In this local frame d increases into the van and c is across it.
import * as T from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const q=(x,a,b)=>clamp((x-a)/(b-a));
const smooth=(x,a,b)=>{const t=q(x,a,b);return t*t*(3-2*t)};
const pi=Math.PI,deck=.559,reach=.407;
const door=side=>side?.8825:-2.93;
const across=(side,p)=>side?p.x:p.z;
const inward=(side,p)=>side?door(true)-p.z:p.x-door(false);
const world=(side,d,y,c)=>side?new T.Vector3(c,y,door(true)-d):new T.Vector3(door(false)+d,y,c);
const yaw=side=>side?pi:pi/2;
const halves=(side,dim)=>({along:(side?dim.dv:dim.du)/200,wide:(side?dim.du:dim.dv)/200,h:dim.dw/200});
const clip=(side,c)=>side?clamp(c,-.056,.388):clamp(c,-.39,.39);
// Two temporary wide non-slip treads for the 56 cm loading sill. The rear
// treads stand clear of the bumper, side ones clear the sliding door.
const risers=[-1.24,-.85,-.46];
export function steps(side){
 const obj=new T.Group();obj.name=side?'QTimeSideStep':'QTimeRearStep';
 const top=new T.MeshStandardMaterial({color:0x354455,roughness:.78});
 const edge=new T.MeshStandardMaterial({color:0xe4b646,roughness:.76});
 const w=side?1.19:1.54;
 const bar=(depth,h,width,d,y,c,mat)=>{
  const block=new T.Mesh(new T.BoxGeometry(depth,h,width),mat);
  block.position.set(d,y,c);block.castShadow=block.receiveShadow=true;obj.add(block)
 };
 obj.position.copy(world(side,0,0,side?.167:0));obj.rotation.y=side?pi/2:0;
 risers.forEach((start,i)=>{
  const len=i===2?.46:.39,level=(i+1)*deck/3;
  bar(len,.036,w,start+len/2,level-.018,0,top);
  bar(.031,.003,w-.014,start+.017,level,0,edge);
  for(const k of [-1,1])bar(.05,level-.03,.042,start+.065,(level-.03)/2,k*(w/2-.046),top)
 });
 for(const k of [-1,1])bar(1.20,.054,.043,-.64,.027,k*(w/2-.046),top);
 obj.visible=false;return obj
}
function stepHeight(d){
 let h=0;
 for(const lip of risers)h+=smooth(d,lip-.21,lip+.12)*deck/3;
 return h
}
function corridor(side,obstacles,d,c){
 const center=world(side,d,0,c);
 let low=side?-.056:-.39,high=side?.388:.39;
 // The wheel wells are below the forearms. Use the foot span for a low
 // obstruction and shoulder span for tall cargo. Keep a return aisle free.
 for(const b of obstacles){
  const a=side?center.z:center.x;
  const front=side?b.maxZ:b.maxX,back=side?b.minZ:b.minX;
  if(a<back-.2||a>front+.20)continue;
  const left=side?b.minX:b.minZ,right=side?b.maxX:b.maxZ;
  const clearance=b.maxY>deck+.75?.346:.278;
  if(c<(left+right)*.5)high=Math.min(high,left-clearance);
  else low=Math.max(low,right+clearance)
 }
 return low<=high?clamp(c,low,high):clip(side,c)
}
function segments(route,dim){
 const result=[];
 // Conservative swept AABB for each axis-aligned edge. Boxes with
 // different destinations must also be disjoint while approaching.
 for(let i=1;i<route.path.length;i++){
  const p=route.path[i-1],r=route.path[i];
  result.push([Math.min(p.x,r.x)-dim.du/200,Math.max(p.x,r.x)+dim.du/200,
               Math.min(p.y,r.y)-dim.dw/200,Math.max(p.y,r.y)+dim.dw/200,
               Math.min(p.z,r.z)-dim.dv/200,Math.max(p.z,r.z)+dim.dv/200])
 }
 return result
}
export function canPair(a,da,b,db){
 if(!a.solo||!b.solo||a.angles||b.angles||a.door==='side'&&b.door==='side')return false;
 const A=segments(a,da),B=segments(b,db);
 if(A.some(i=>B.some(j=>[0,2,4].every(k=>i[k+1]>j[k]+1e-5&&j[k+1]>i[k]+1e-5))))return false;
 if(a.door!==b.door){
  const s=a.door==='side'?a:b,r=a===s?b:a;
  if(s.path.at(-1).x<-.30||s.path.at(-1).z<.12||r.path.at(-1).z>s.path.at(-1).z-.35&&s.path.at(-1).x-r.path.at(-1).x<.74)return false;
  const y=s.path.at(-1),dz=(s===a?da:db).dv/200;
  // A box previously placed under the approach must not be stepped on.
  return !s.obstacles?.some(o=>o.maxX>y.x-.25&&o.minX<y.x+.25&&o.maxZ>y.z+dz+.18)
 }
 const left=a.path[1].z<b.path[1].z?a:b,right=left===a?b:a;
 if(left.path.slice(1).some(p=>p.z>-.115)||right.path.slice(1).some(p=>p.z<.115))return false;
 // Reject a pair where a wide object has reduced the aisle to one person.
 for(const r of [left,right]){
  const x=r.path.at(-1).x-(r===a?da:db).du/200-reach;
  if(r.obstacles?.some(o=>o.minX<x+.195&&o.maxX>door(false)&&
     (r===left?o.minZ<-.09:o.maxZ>.09)))return false
 }
 return true
}
// Derive a local station from the route. The carrier keeps the original
// validated path, including all detours and the final vertical placement.
export function station(route,dim,index,twin=false){
 const side=route.door==='side',{along,wide,h}=halves(side,dim);
 const enter=route.path[1],goal=route.path.at(-1),start=enter.clone();
 const c=across(side,enter),lane=twin?Math.sign(c)*.39:clip(side,c);
 const first=(side?-1.83:-2.24)-along,ground=route.draft?.position?.clone()||world(side,first,h,c);
 start.copy(ground);start.y=h+Math.min(.67,Math.max(.4,enter.y-h));
 const path=[enter,...route.path.slice(2)],end=path.pop();
 const land=path.at(-1);
 const stroke=Math.abs(land.y-end.y)>.001?.63:.14,distance=land.distanceTo(end);
 if(distance>stroke)path.push(end.clone().lerp(land,stroke/distance));
 // Keep the load low until the first step, then raise it to the entrance.
 const initial=first-along-reach,pickup=world(side,initial,0,route.draft?.position?across(side,ground):lane);
 const edges=[0];
 for(let i=1;i<path.length;i++)edges.push(edges.at(-1)+path[i-1].distanceTo(path[i]));
 return {index,side,along,wide,h,c,lane,twin,ground,start,enter,path,goal,edges,
  initial,pickup,obstacles:route.obstacles||[],angle:yaw(side)}
}
function polyline(s,f){
 const {edges,path}=s;
 let i=1;
 const x=f*edges.at(-1);
 for(;i<edges.length-1&&x>edges[i];i++);
 if(i>=edges.length)return path[0].clone();
 // Validation is per edge. Rounding a corner here could cross a stack.
 const p=q(x,edges[i-1],edges[i]||1);
 return path[i-1].clone().lerp(path[i],.65*p+.35*p*p*(3-2*p))
}
const motion=(t,a,b)=>.67*smooth(t,a,b)+.33*q(t,a,b);
function load(s,t){
 if(t<.28)return s.ground.clone().lerp(s.start,smooth(t,.192,.28));
 if(t<.425){
  const k=motion(t,.28,.425);
  const slide=Math.abs(across(s.side,s.start)-s.c)>.32;
  const p=s.start.clone().lerp(s.enter,slide?motion(k,.28,1):k);
  if(slide)p[s.side?'x':'z']=lerp(across(s.side,s.start),s.c,smooth(k,0,.59));
  p.y=lerp(s.start.y,s.enter.y,smooth(k,.27,1));
  return p
 }
 if(t<.708)return polyline(s,motion(t,.425,.708));
 return s.path.at(-1).clone().lerp(s.goal,smooth(t,.708,.773))
}
function state(s,t){
 const p=load(s,t),leave=motion(t,.811,1);
 let d=lerp(inward(s.side,p)-s.along-reach,Math.max(-1.78,s.initial),leave);
 for(const o of s.obstacles){
  const near=s.side?door(true)-o.maxZ:o.minX-door(false);
  const low=s.side?o.minX:o.minZ,high=s.side?o.maxX:o.maxZ;
  if(o.maxY<=deck+.13||s.lane<=low-.33||s.lane>=high+.33)continue;
  d=Math.min(d,near-.33)
 }
 const c=across(s.side,p);
 const lane=s.twin?s.lane:corridor(s.side,s.obstacles,d,lerp(clip(s.side,c),s.lane,smooth(leave,.03,.71)));
 const center=lerp(c,lane,smooth(d,-2.30,-1.75));
 const level=stepHeight(d),root=world(s.side,d,level,center);
 return {p,d,c,root,center,level,leave}
}
// The carrier cups the two near corners. Shift the grip up the face during
// the squat to keep all knuckles on the load, never through the floor.
export function carrySolo(w,s,t){
 const {p,d,c,root,center,level,leave}=state(s,t);
 s.obj.position.copy(p);
 if(!w||t<.14)return;
 const grip=smooth(t,.144,.192)*(1-smooth(t,.773,.812));
 const walking=Math.max(smooth(t,.276,.312)*(1-smooth(t,.657,.706)),smooth(t,.811,.85)*(1-smooth(t,.966,1)));
 // Rear-facing workers rotate toward positive Z with a smaller yaw.
 const facing=lerp(s.angle,s.angle-clamp((c-center)*1.17,-.36,.36),grip);
 const toHand=Math.max(0,s.h-.065);
 const targetH=clamp(.868,p.y-level-toHand,p.y-level+toHand);
 const sink=clamp((.895-targetH)/.566)*smooth(t,.135,.186)*(1-smooth(t,.795,.861));
 const shift=s.side?new T.Vector3(0,0,1):new T.Vector3(-1,0,0);
 const pt=p.clone().addScaledVector(shift,s.along);
 pt.y=level+targetH;
 const gap=clamp(Math.abs(c-center)-.06,0,.23);
 const offset=clamp((center-c)*.42,-Math.max(0,s.wide-.113),Math.max(0,s.wide-.113));
 if(s.side)pt.x+=offset;else pt.z+=offset;
 const contact={point:pt,normal:shift,half:clamp(s.wide-.047-.36*gap,.072,.237),weight:grip};
 const progress=d-s.initial;
 const knee=4*level/deck*(1-level/deck);
 const phase=progress*pi/.39+s.index*pi;
 const step=d>-1.65&&d<-.05?{d,level,edges:risers}:null;
 const gait={sink,step,compact:s.twin};
 w.pose(root.x,root.y,root.z,facing,phase,walking*.94,grip,.39*grip+.37*knee,grip*.8,0,contact.half,contact,gait);
 if(grip>.1){
  const lateral=new T.Vector3().crossVectors(shift,new T.Vector3(0,1,0));
  w.assist.connect(w,[1,-1].map(k=>({normal:shift,point:pt.clone().addScaledVector(lateral,k*contact.half)})),grip)
 }
}
