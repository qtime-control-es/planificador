// Rear-door relay. All the dimensions below are metres. One worker stays on
// the deck and receives successive parcels from the other at the top step.
// A delivery is a single continuous rigid transform, including the turn.
// Its inverse takes a blocking carton back out for a late addition.
import * as T from 'three';
const pi=Math.PI,lip=-2.93,deck=.559,reach=.34,edges=[-1.24,-.85,-.46];
const vec=(...args)=>new T.Vector3(...args),up=vec(0,1,0);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
const frac=(x,a,b)=>clamp((x-a)/(b-a));
const ease=(x,a,b)=>{const q=frac(x,a,b);return q*q*(3-2*q)};
const move=(x,a,b)=>.67*frac(x,a,b)+.33*ease(x,a,b);
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const level=x=>edges.reduce((h,d)=>h+deck/3*ease(x-lip,d-.21,d+.12),0);
const step=(x,yaw)=>x>lip-1.65&&x<lip-.05?{d:x-lip,level:level(x),edges,direction:Math.sin(yaw)}:null;
const stance=x=>clamp(x-.27,lip-.27,lip+.215);
const pickupZ=-.975,pickupX=lip-2.058;
function track(points){
 const edges=[0];
 for(let i=1;i<points.length;i++)edges.push(edges.at(-1)+Math.max(.001,points[i].distanceTo(points[i-1])));
 return {points,edges,len:edges.at(-1)}
}
function follow(path,t){
 const {points,edges,len}=path,d=move(t,0,1)*len;
 let i=1;while(i<edges.length-1&&d>edges[i])i++;
 const s=frac(d,edges[i-1],edges[i]);
 return points[i-1].clone().lerp(points[i],s*.79+s*s*(3-2*s)*.21)
}
function stride(t){return ease(t,0,.135)*(1-ease(t,.865,1))}
function feet(points){
 const path=track(points.map(([x,z])=>vec(x,0,z)));
 return {...path,yaw:points.map(p=>p[2])}
}
function walk(w,path,k,stairs=true){
 const p=follow(path,k),d=path.len*move(k,0,1);
 let i=1;while(i<path.edges.length-1&&d>path.edges[i])i++;
 const segment=n=>Math.atan2(path.points[n].x-path.points[n-1].x,path.points[n].z-path.points[n-1].z);
 const previous=i===1?path.yaw[0]:segment(i-1);
 const yaw=turn(turn(previous,segment(i),ease(d,path.edges[i-1],path.edges[i-1]+.32)),path.yaw.at(-1),ease(d,path.len-.39,path.len));
 const y=stairs?level(p.x)*(1-ease(Math.abs(p.z),.57,.895)):0;
 w.pose(p.x,y,p.z,yaw,d*8.1,stride(k)*.83*Math.min(1,path.len*3),0,stairs?.14:0,.25,0,.22,null,
   {compact:true,step:stairs&&p.z<.84?step(p.x,yaw):null})
}
function startWalk(w,index,dest,staged,street){
 const p=w.root.position,points=[[p.x,p.z,w.root.rotation.y]];
 if(Math.hypot(p.x-dest[0],p.z-dest[1])<.013)return feet([...points,dest]);
 if(!index){
  if(p.x>lip-.62&&p.z>1.20)points.push([Math.min(-2.52,p.x),p.x>-.50?2.64:2.25,-1.52]);
  if(p.z>1.20)points.push([-4.245,1.88,-2.4],[-4.39,.11,2.38]);
  else if(p.z>.780)points.push([-4.39,.46,2.38]);
  if(p.x<lip-.72||p.z>1.20)points.push([lip-.31,dest[1],pi/2]);
 }else if(street){
  if(Math.abs(p.x-dest[0])>.048){
   if(p.x<-4.2&&p.z<.14)points.push([Math.min(-5.47,dest[0]),p.z,-1.57]);
   else if(p.x>-3.3)points.push([-1.8,3.64,-1.57],[-4.94,3.14,-1.57],[-5.17,.76,pi]);
   points.push([dest[0],.79,pi])
  }
 }else if(staged&&Math.abs(p.x-dest[0])>.025){
  if(p.x>lip-.62)points.push([-3.1,1.75,-1.39]);
  if(p.z>.2)points.push([dest[0],.30,-2.72]);
  else points.push([p.x,.1,0],[dest[0],.1,pi]);
 }else if(p.x<lip-1.32&&p.z<.14){
  points.push([dest[0],-.27,-2.52])
 }else if(p.z>1.28||p.x>pickupX+.18){
  if(p.x>lip-.62)points.push([-3.1,1.75,-1.39]);
  points.push([dest[0]-.07,1.38,-2.48])
 }else if(p.x>dest[0]+.10&&p.z>pickupZ+.24){
  points.push([dest[0]-.06,p.z,-1.9])
 }
 points.push(dest);return feet(points)
}
// Keep the carton and both wrists clear of the aperture throughout the
// pivot. As the last row reaches the sill, give way onto the top tread.
export function prepareRelay(j,workers,prepared){
 const a=j.dim.du/200,b=j.dim.dv/200,h=j.dim.dw/200,r=a+reach;
 const entry=j.path[1],target=j.path.at(-1);
 const xFree=Math.min(...(j.obstacles||[]).map(o=>o.minX),.81);
 const lane=Math.min(-.24,.740-Math.hypot(r+a,b));
 const recv=stance(xFree),back=stance(Math.min(xFree,target.x-a));
 const staged=!!j.staging;
 const pass=vec(recv-r,1.153,lane),ground=j.staging?.clone()||vec(pickupX,h,pickupZ);
 const bend=j.path.slice(2).find(p=>p.z!==entry.z||p.y!==entry.y)?.x??target.x;
 const pivot=Math.min(recv,xFree-Math.hypot(r+a,b)-.025,target.x-r,bend-r);
 const endTurn=vec(pivot+r,Math.min(entry.y,level(pivot)+1.017),lane);
 const ready=endTurn.clone();ready.z=entry.z;ready.y=entry.y;
 const route=[endTurn,ready];
 for(const pt of j.path.slice(1,-1)){
  if(pt.x<ready.x-.001&&pt.z===ready.z&&pt.y===ready.y)continue;
  route.push(pt)
 }
 // Follow the final edge, leaving the last few centimetres of a slide
 // or the controlled descent to the set-down phase.
 const tip=route.at(-1),distance=tip.distanceTo(target);
 const stroke=Math.abs(tip.y-target.y)>.001?.63:.14;
 if(distance>stroke)route.push(target.clone().lerp(tip,stroke/distance));
 // When the entire floor in front is already occupied, stop at its
 // border. Slide the parcel onto its support while pushing from behind.
 const laneLow=Math.min(lane,target.z,...route.map(p=>p.z))-.255;
 const laneHigh=Math.max(lane,target.z,...route.map(p=>p.z))+.255;
 const outcrop=(j.obstacles||[]).filter(o=>o.minX<target.x-r+.265&&o.minZ<laneHigh&&o.maxZ>laneLow&&o.maxY>deck+.16);
 const limit=Math.min(.52,...outcrop.map(o=>o.minX-.32));
 const push=limit<target.x-r-.001;

 const travel=track(route);
 // A full-size sofa along a sidewall leaves one return lane. Stay in
 // that lane until the trailing edge clears the worker's shoulders.
 const solids=(j.obstacles||[]).filter(o=>o.maxY>deck+.12);
 const clearSide=(x,z)=>{
  const reach=staged?.545+.045*ease(x,-1.38,-1.14):.442;
  let low=-reach,high=reach;
  for(const ob of solids){
   if(x<ob.minX-.25||x>ob.maxX+.25)continue;
   const pad=(staged?.184:.287)*ease(x,ob.minX-.25,ob.minX-.18)*ease(ob.maxX+.25-x,0,.07);
   if(z>=(ob.minZ+ob.maxZ)/2)low=Math.max(low,ob.maxZ+pad);
   else high=Math.min(high,ob.minZ-pad)
  }
  return clamp(z,low,high)
 };
 const aisle=solids.filter(o=>o.minX<target.x-r+.256&&o.maxX>target.x-r-.216&&
     (o.maxZ<target.z-b+.01||o.minZ>target.z+b-.01));
 const endX=Math.min(target.x-r,limit);
 const bendBack=Math.min(endX,...aisle.map(o=>o.minX-.29));
 const leave=track([vec(endX,0,clearSide(endX,target.z)),
                    vec(bendBack,0,clearSide(endX,target.z)),vec(back,0,lane)]);
 const sourceR=j.streetSize?j.streetSize.width/2+reach+.1:r;
 const inside=[recv,lane,-pi/2],after=[back,lane,-pi/2],outside=staged?[ground.x,ground.z+sourceR,pi]:[pickupX-r,pickupZ,pi/2];
 const walkIn=[startWalk(workers[0],0,j.reverse?after:inside),startWalk(workers[1],1,outside,staged,j.street)];
 const exit=[j.reverse?inside:after,[lip-.73,.209,-pi/2]];
 // Keep the full foot on each tread until the last riser is clear.
 if(j.reverse)exit.push([lip-1.51,.49,-.50],[lip-1.69,1.43,.1]);
 else exit.push([lip-1.69,.555,-1.23]);
 const walkOut=[feet(exit),
  feet(j.street?[outside,[outside[0],-.51,0],[pickupX-r-.12,-.45,.8]]:
   [outside,[outside[0],j.reverse?.347:-1.01,0],[pickupX-r-.12,j.reverse?1.40:-1.27,.8]])];
 const first=Math.max(...walkIn.map(x=>x.len))/1.20;
 const extraIn=first>.012?Math.max(.2,first):0;
 const extraOut=j.relayEnd?Math.max(...walkOut.map(x=>x.len))/1.20:0;
 // Approach a temporarily set-aside pile face on. Withdraw the carton
 // clear of the stack before making the quarter turn toward the rear.
 const start=prepared?.obj===j.obj&&!j.reverse&&!staged ? .88 : 0;
 const pivotZ=j.street?Math.max(.19,ground.z+(j.streetSize?.width||2*b)*.5+Math.hypot(r+a,b)+.055):.17;
 const pick=.38,rise=.88,clearStack=rise+.17+Math.abs(ground.z+sourceR-pivotZ)/.80;
 const swing=clearStack+pi*r/1.60;
 const arrive=staged?swing+.17+Math.hypot(pass.x-ground.x-r,pass.z-pivotZ)/.80:rise+Math.hypot(pass.x-ground.x,pass.z-ground.z)/.80;
 const swap=arrive+.34,rotate=swap+.315,turnEnd=rotate+(pi*r+Math.abs(pivot-recv))/.8;
 const place=turnEnd+.25+travel.len/.8,stop=place+.50,letGo=stop+.293;
 const stock=j.nextStreet||ground;
 const rest=Math.max(letGo+.46+leave.len/1.20,j.street?rotate+(.85+Math.abs(pass.x-r-stock.x)+Math.abs(pivotZ-stock.z-sourceR))/1.20:0);
 const duration=extraIn+rest+extraOut-start;
 const times=[pick,arrive,swap,stop].map(v=>clamp((extraIn+(j.reverse?rest-v:v-start))/duration));
 if(j.reverse)times.reverse();
 const [boxStart,passStart,passEnd,boxStop]=times;
 const base=(j.finalQuaternion||(start&&prepared.base)||j.obj.quaternion).clone();
 if(j.nextParcelObj&&!j.reverse&&!staged){
  const obj=j.nextParcelObj;
  j.nextLift={obj,base:obj.quaternion.clone()}
 }
 Object.assign(j,{base,side:false,boxStart,boxStop,passStart,passEnd,duration,
   sequence:{a,b,h,r,lane,recv,back,pass,ground,pivot,endTurn,entry,target,travel,walkIn,walkOut,
    clearSide,limit,push,leave,extraIn,extraOut,staged,clearStack,swing,pivotZ,street:j.street,sourceR,stock,streetSize:j.streetSize,start,pick,rise,arrive,swap,rotate,turnEnd,place,stop,letGo,rest}})
}
function parcel(k,t){
 const {pass,ground,pivot,lane,r,recv,endTurn,travel,target,pick,rise,arrive,rotate,turnEnd,place,stop}=k;
 if(k.staged&&t<rotate){
  const lifted=ground.clone();lifted.y=Math.max(.854,ground.y+.055);
  if(t<rise)return {p:ground.clone().lerp(lifted,ease(t,pick,rise)),angle:pi/2};
  const pivotZ=k.pivotZ;
  if(t<k.clearStack){
   const u=move(t,rise,k.clearStack);
   lifted.z=mix(ground.z,pivotZ-k.sourceR,u);lifted.y=mix(lifted.y,.872,ease(u,.42,1));
   return {p:lifted,angle:pi/2}
  }
  if(t<k.swing){
   const spin=ease(t,k.clearStack,k.swing),angle=(1-spin)*pi/2;
   const radius=mix(k.sourceR,r,spin)+.075*Math.sin(Math.PI*spin);
   return {p:vec(ground.x+radius*Math.cos(angle),.872,pivotZ-radius*Math.sin(angle)),angle}
  }
  const u=move(t,k.swing,arrive);
  const p=vec(ground.x+r,.872,pivotZ).lerp(pass,u);
  p.y=mix(.872,pass.y,ease(u,.2,1));
  return {p,angle:0}
 }
 if(t<rise)return {p:ground.clone().lerp(vec(ground.x,.825,ground.z),ease(t,pick,rise)),angle:0};
 if(t<rotate){
  const u=move(t,rise,arrive),p=ground.clone().lerp(pass,u);
  p.y=mix(.825,pass.y,ease(u,.14,1));
  return {p,angle:0}
 }
 if(t<turnEnd){
  const angle=pi*ease(t,rotate,turnEnd);
  const u=frac(t,rotate,turnEnd),x=mix(recv,pivot,ease(u,0,.53));
  return {p:vec(x-r*Math.cos(angle),mix(pass.y,endTurn.y,ease(u,0,1)),lane+r*Math.sin(angle)),angle}
 }
 if(t<place)return {p:follow(travel,frac(t,turnEnd,place)),angle:pi};
 return {p:travel.points.at(-1).clone().lerp(target,ease(t,place,stop)),angle:pi}
}
function contact(w,k,p,x,z,normal,hold,phase,gait,down,street=0){
 const a=mix(k.a,(k.streetSize?.width||2*k.a)/2,street);
 const b=mix(k.b,(k.streetSize?.length||2*k.b)/2,street);
 const h=mix(k.h,(k.streetSize?.height||2*k.h)/2,street);
 const y=level(x),half=clamp(b-.052,.061,.233);
 const pt=p.clone().addScaledVector(normal,a);
 const limit=Math.max(0,h-.061);
 pt.y=clamp(y+.853,p.y-limit,p.y+limit);
 const sink=clamp((.887+y-pt.y)/.532)*hold;
 const lateral=clamp((z-p.z)*.54,-Math.max(0,k.b-.135),Math.max(0,k.b-.135));
 if(Math.abs(normal.z)<.0001)pt.z+=lateral;
 const yaw=Math.atan2(-normal.x,-normal.z)-clamp((p.z-z)*.915,-.35,.35)*(Math.abs(normal.z)<.0001?1:0);
 const grip={point:pt,normal,weight:hold,half:half-.38*Math.abs(lateral)};
 // The street carton may stand on a different face in the finished
 // stack. Follow both real faces during the turn, including a change
 // of supporting edge, rather than interpolating dimensions.
 if(street>0&&k.streetSize&&k.orientation){
  const d=k.streetSize,rot=k.orientation,inv=rot.clone().invert();
  const radius=vec(d.length/2,d.height/2,d.width/2),min=radius.clone().negate();
  const tangent=vec(-normal.z,0,normal.x);
  grip.pads=[1,-1].map(sign=>{
   const projected=pt.clone().sub(p).addScaledVector(normal,.14).addScaledVector(tangent,sign*grip.half).applyQuaternion(inv);
   const on=projected.clone().clamp(min,radius);
   const toward=projected.sub(on);
   if(toward.lengthSq()<.00001){
    const axis=normal.clone().applyQuaternion(inv);
    const axes=['x','y','z'].sort((a,b)=>Math.abs(axis[b])-Math.abs(axis[a]));
    const key=axes[0];
    on[key]=Math.sign(axis[key])*radius[key];toward.copy(axis)
   }
   return {point:on.applyQuaternion(rot).add(p),normal:toward.normalize().applyQuaternion(rot)}
  })
 }
 const stairs=step(x,yaw);
 w.pose(x,y,z,yaw,phase,gait,hold,down+.19*(stairs?1:0),.58,0,half,grip,
  {compact:true,sink,step:stairs});
 if(hold>.09){
  const side=vec(-normal.z,0,normal.x);
  const pads=grip.pads||[1,-1].map(sign=>({point:pt.clone().addScaledVector(side,sign*grip.half),normal}));
  w.assist.connect(w,pads,hold)
 }
}
function feed(w,k,t,p,angle,preview){
 const {ground,r,rise,arrive,pick,swap,rotate,pass,rest}=k;
 if(t<rotate){
  const hold=ease(t,.011,pick)*(1-ease(t,swap,rotate));
  if(k.staged){
   const normal=vec(-Math.cos(angle),0,Math.sin(angle));
   const source=angle/(pi*.5);
   const radius=mix(r,k.sourceR,source)+.075*Math.sin(Math.PI*source);
   const x=p.x+radius*normal.x,z=p.z+radius*normal.z;
   const progress=Math.hypot(x-ground.x,z-ground.z-r)+r*(pi/2-angle);
   contact(w,k,p,x,z,normal,hold,progress*8.05,.89*stride(frac(t,rise,arrive)),hold*(.38-.37*ease(t,rise,k.clearStack)*(1-ease(t,k.swing,arrive))),source);
   return
  }
  const distance=p.x-ground.x;
  contact(w,k,p,p.x-r,p.z,vec(-1,0,0),hold,distance*8.05,
   .89*stride(frac(t,rise,arrive)),hold*.38);
  return
 }
 const progress=frac(t,rotate,preview?rest-rise:rest);
 if(k.staged){
  const x=mix(pass.x-r,k.stock.x,move(progress,0,.64));
  const z=mix(pass.z,k.pivotZ,ease(progress,0,.48))+mix(0,k.stock.z+k.sourceR-k.pivotZ,ease(progress,.64,1));
  const yaw=pi/2+(k.street?pi*.69:pi)*ease(progress,0,.29)-(k.street?.19:.5)*pi*ease(progress,.51,.80);
  w.pose(x,level(x),z,yaw,Math.hypot(x-pass.x+r,z-pass.z)*8.15,.9*stride(progress),
    0,0,.32,0,.21,null,{compact:true,step:step(x,yaw)});
  return
 }
 if(preview&&t>=rest-rise){
  const time=t-rest+rise;
  const next=parcel(k,time);
  feed(w,k,time,next.p,0,false);return
 }
 const x=mix(pass.x-r,ground.x-r,move(progress,0,.585));
 const z=mix(pass.z,ground.z,ease(progress,.32,.848));
 const yaw=pi/2+pi*ease(progress,0,.29)-pi*ease(progress,.52,.90);
 const prep=ease(progress,.66,.91)*(1-ease(progress,.91,1));
 w.pose(x,level(x),z,yaw,(x-pass.x+r)*(-8.06),.9*stride(frac(progress,0,.848)),
   .19*prep,.25*prep,.34+.35*prep,0,.21,null,{compact:true,step:step(x,yaw)})
}
function receive(w,k,t,p,angle){
 const {a,recv,lane,r,back,arrive,rotate,turnEnd,place,stop,letGo,rest}=k;
 if(t<rotate){
  const hold=ease(t,arrive-.16,arrive+.06);
  const arm=hold+.45*ease(t,.3,arrive-.17)*(1-hold);
  const y=level(recv),grip=k.pass.clone();
  grip.y=Math.min(y+.853,k.pass.y+k.h-.061);
  w.pose(recv,y,lane,-pi/2,0,0,arm,.38*arm,.53,0,.195,
    {normal:vec(1,0,0),point:grip.add(vec(a,0,0)),half:clamp(k.b-.052,.061,.233),weight:hold},
    {compact:true,sink:clamp((.887+y-grip.y)/.532)*hold,step:step(recv,-pi/2)});
  return
 }
 const normal=vec(Math.cos(angle),0,-Math.sin(angle));
 const x=Math.min(k.limit,p.x+r*normal.x),z=k.clearSide(x,p.z+r*normal.z);
 const walk=frac(t,turnEnd,place),spin=frac(t,rotate,turnEnd);
 if(t<letGo){
  const hold=1-ease(t,stop+.096,letGo);
  contact(w,k,p,x,z,normal,hold,spin*2*pi+walk*k.travel.len*7.85,
   .51*stride(spin)+.84*stride(walk),hold*.38);
  return
 }
 const progress=frac(t,letGo,rest);
 const {x:xx,z:planned}=follow(k.leave,progress);
 // Keep the returning leg inside the clear width between the arches,
 // including when crossing from a wider aisle near the front.
 const clear=.545+.053*ease(xx,-1.42,-1.22);
 const zz=clamp(planned,-clear,clear);
 const yaw=pi/2-pi*ease(progress,.05,.89);
 const d=Math.hypot(xx-x,zz-z);
 w.pose(xx,level(xx),zz,yaw,d*8.11,.84*stride(progress),0,.14*progress,.31,0,.22,null,
  {compact:true,step:step(xx,yaw)})
}
export function relayFrame(j,t,workers,treads,enabled){
 const k=j.sequence,dt=t*j.duration-k.extraIn;
 const at=clamp(dt+k.start,0,k.rest),u=j.reverse?k.rest-at:at;
 const {p,angle}=parcel(k,u);
 j.obj.position.copy(p);
 if(k.street&&u<k.swing)j.obj.quaternion.identity().slerp(
   j.base.clone().premultiply(new T.Quaternion().setFromAxisAngle(up,-pi)),ease(u,k.clearStack,k.swing));
 else j.obj.quaternion.copy(j.base).premultiply(new T.Quaternion().setFromAxisAngle(up,angle-pi));
 k.orientation=k.street?j.obj.quaternion:null;
 // Pre-position the next actual mesh, never a proxy or duplicate.
 // Its first pose in the following job is the last pose of this job.
 if(j.nextLift){
  const {obj,base}=j.nextLift;
  const lead=u-k.rest+k.rise;
  obj.visible=lead>-.85;
  if(obj.visible){
   obj.position.copy(parcel(k,Math.max(0,lead)).p);
   obj.quaternion.copy(base).premultiply(new T.Quaternion().setFromAxisAngle(up,-pi))
  }
 }
 treads[0].visible=enabled;treads[1].visible=false;
 if(!enabled)return;
 if(dt<0||dt+k.start>k.rest&&k.extraOut){
  const getting=dt<0,paths=getting?k.walkIn:k.walkOut;
  const f=getting?1+dt/k.extraIn:(dt+k.start-k.rest)/k.extraOut;
  for(let i=0;i<2;i++)walk(workers[i],paths[i],f,i===0);
  return
 }
 feed(workers[1],k,u,p,angle,!!j.nextLift);
 receive(workers[0],k,u,p,angle)
}
