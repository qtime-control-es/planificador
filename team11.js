// A team carries one rigid body along the exact certified entry polyline.
// The front handler walks backwards through the rear opening. Long loads
// keep a handler at each end even when the return aisle ends inside.
// Coordinates in metres. The local d-axis points into the chosen aperture.
import * as T from 'three';
const PI=Math.PI,deck=.559,lip=-2.93,slide=.8825,risers=[-1.24,-.85,-.46];
const V=(...p)=>new T.Vector3(...p),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const fraction=(v,a,b)=>clamp((v-a)/(b-a));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const step=(v,a,b)=>ease(fraction(v,a,b));
const smooth=t=>.84*clamp(t)+.16*ease(t);
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const height=d=>risers.reduce((y,x)=>y+deck/3*step(d,x-.21,x+.12),0);
const depth=(s,p)=>s?slide-p.z:p.x-lip;
const across=(s,p)=>s?p.x:p.z;
const world=(s,d,y,c)=>s?V(c,y,slide-d):V(lip+d,y,c);
const vector=(s,d,y,c)=>s?V(c,y,-d):V(d,y,c);
function trace(list){
 const edges=[0];
 for(let n=1;n<list.length;n++)edges.push(edges[n-1]+Math.max(.001,list[n].p.distanceTo(list[n-1].p)));
 return {list,edges,len:edges.at(-1)}
}
function between(path,k){
 const {list,edges,len}=path,l=len*smooth(k);
 let n=1;while(n<edges.length-1&&l>edges[n])n++;
 const a=list[n-1],b=list[n],u=fraction(l,edges[n-1],edges[n]);
 return {a,b,u,n,l,p:a.p.clone().lerp(b.p,u)}
}
function track(w,path,t,side){
 const {p,n,a,b,l}=between(path,t);
 const heading=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
 const angle=heading(a.p,b.p);
 const prev=n===1?path.list[0].yaw:heading(path.list[n-2].p,a.p);
 const yaw=turn(turn(prev,angle,step(l,path.edges[n-1],path.edges[n-1]+.36)),path.list.at(-1).yaw,step(l,path.len-.37,path.len));
 const d=depth(side,p),c=across(side,p),on=side?Math.abs(c-.17)<.66:Math.abs(c)<.84;
 const margin=side?Math.abs(c-.17)/.66:Math.abs(c)/.84;
 const y=height(d)*(path.onDeck?1:1-step(margin,.69,1)),stride=Math.min(1,path.len*2)*step(t,0,.1)*(1-step(t,.91,1));
 const stair=on&&d> -1.63&&d<-.04?{d,level:y,edges:risers,direction:side?-Math.cos(yaw):Math.sin(yaw)}:null;
 w.pose(p.x,y,p.z,yaw,l*8.1,.87*stride,0,stair?.16:0,.1,0,.19,null,{step:stair,compact:true})
}
function aisle(j){
 if(j.side||j.angles||j.yaws||j.setHeight>.08||j.b>.535||j.def==='rug')return 0;
 if(j.path.slice(1,-1).some(p=>Math.abs(p.z-j.target.z)>.34))return 0;
 const v=j.target.z;
 // A clear walking lane alongside the destination, not just a clear lane
 // for the cargo. Leave space to pivot before the partition.
 for(const sign of v>0?[-1,1]:[1,-1]){
  const edge=v+sign*j.b;
  if(sign*edge>.16)continue;
  const z=clamp(edge+sign*.412,-.48,.48);
  if(j.obstacles.some(b=>b.minX<j.target.x+j.a+.27&&b.maxZ>z-.285&&b.minZ<z+.285))continue;
  if(j.obstacles.some(b=>b.minX<j.target.x+j.a+.32&&b.maxZ>Math.min(z,v)-.23&&b.minZ<Math.max(z,v)+.23))continue;
  return sign
 }
 return 0
}
// A flat load can leave no return aisle at all. In that case the pair
// raises it until the lead can duck under it. Keep the same horizontal
// path, check the swept clearance, then lower to the original end pose.
function highCarry(j,path){
 const last=path.at(-1).p,span=Math.max(...path.filter(({p})=>p.x-lip+j.a>=-.15).map(({p})=>Math.abs(p.z)+j.b));
 // Master roof narrows above 1.51 and 1.75 m. Stay below the lintel.
 const top=span>.7525+1e-6?1.50:span>.7025+1e-6?1.74:1.80;
 const raise=Math.min(1.36,top-2*j.h);
 if(raise<1.035||last.x-lip-j.a<.88||!path.every(({p})=>p.x<=last.x+.001))return 0;
 const y=deck+raise+j.h;
 if(j.obstacles.some(o=>o.maxY>y-j.h+.001&&o.minY<y+j.h&&
   o.minX<last.x+j.a&&o.maxZ>-span&&o.minZ<span))return 0;
 for(let k=2;k<path.length;k++)path[k].p=path[k].p.clone().setY(Math.max(y,path[k].p.y));
 return raise
}
// Reserve the free stretch of the aisle for the front handler.
function tandemLane(j){
 const c=j.path[1].z,side=j.sign||(j.target.z>0?-1:1);
 const overhead=j.liftClear||(j.b>.535&&j.path[1].y-j.h-deck>=1.32);
 const lane=overhead?side*.21:side*clamp(side*c+j.b+.36,.16,side*c+j.b>.34?.66:.563);
 const z=clamp(c,-.47,.47);
 let limit=overhead?j.target.x-lip-j.a-.42:3.38;
 for(const o of j.obstacles){
  if(o.maxZ<Math.min(z,lane)-.25||o.minZ>Math.max(z,lane)+.25)continue;
  limit=Math.min(limit,o.minX-lip-.31)
 }
 j.sign=side;
 return {limit,lane,overhead}
}
function tandemPose(j,{p,rotation}){
 const {a,sign}=j,{limit,lane,overhead}=j.file;
 const yaw=j.yaws?2*Math.atan2(rotation.y,rotation.w):0;
 const offset=a*Math.sin(yaw),c=p.z-offset;
 const nose=p.x-lip+a*Math.cos(yaw)+j.b*Math.abs(Math.sin(yaw));
 // The lead crosses first, still backing up. Turn around the forward
 // corner only once inside, before reaching the earlier load or cab.
 const end=Math.min(limit-.20,j.target.x-lip+a-.1);
 const start=Math.min(.68,end-.94);
 const bend=step(nose,start,end);
 const x=Math.min(nose+.388,limit);
 const center=clamp(c,-.47,.47);
 const outside=clamp(lane,-.563,.563);
 const z=mix(mix(c,center,step(x,-1.65,-1.19)),mix(outside,lane,step(x,1.53,2.08)),bend);
 const theta=overhead?0:sign*PI/2*step(nose,start+.4,end+.38);
 const duck=overhead?step(nose,start,end)*(1-step(nose-2*a,x+.16,x+.39)):0;
 const rear=Math.min(nose-2*a-.376,x-(overhead?.78:.76));
 const tail=p.z+offset;
 const rz=mix(tail,overhead?-.21*sign:clamp(tail,-.47,.47),step(rear,-1.65,-1.19));
 return [
  {root:world(false,x,height(x),z),along:x,z,yaw:yaw-PI/2-theta,theta,co:Math.cos(theta),si:Math.sin(theta),s:sign,lead:true,duck},
  {root:world(false,rear,height(rear),rz),along:rear,z:rz,yaw:yaw+PI/2+clamp((rz-tail)*.56,-.31,.31),theta:PI,co:-1,si:0,s:-sign}
 ]
}
function carryPose(j,q){
 if(j.file)return tandemPose(j,q);
 const {a,b,h,side,sign}=j;
 const {p,rotation}=q,d=depth(side,p),c=across(side,p);
 const poses=[],d0=depth(side,j.target);
 // As the leading handler reaches the quarter point of the aisle, turn
 // around the forward corner to free the nose before the final push.
 const bend=sign?step(d+a,Math.min(.24,d0+a-1.95),Math.min(2.70,d0+a-.27)):0;
 const order=sign||1;
 for(let i=0;i<2;i++){
  const leading=!i&&sign,theta=leading?order*bend*PI/2:PI;
  const co=Math.cos(theta),si=Math.sin(theta);
  const s=i?-order:order;
  // Trace the outside of the rectangular corner, not its inscribed ellipse.
  const progress=2*bend;
  const along=leading?a*Math.min(1,2-progress)+.388*co:-(a+.376);
  const cross=leading?sign*b*Math.min(1,progress)+si*.383:sign?0:s*.397;
  const offset=vector(side,along,0,cross).applyQuaternion(rotation);
  let x=d+(side?-offset.z:offset.x),z=c+(side?offset.x:offset.z);
  const inDoor=step(x,-1.65,-1.19);
  if(!sign){
   const center=side?.161:0,half=side?.328:.391;
   const target=clamp(c,center-.08,center+.08)+s*half;
   z=mix(z,target,inDoor)
  }
  if(side)z=clamp(z,-.205,.524);
  else if(inDoor)z=mix(z,clamp(z,-.486,.486),inDoor);
  let end=x;
  for(const o of j.obstacles){
   const lo=side?o.minX:o.minZ,hi=side?o.maxX:o.maxZ;
   const block=side?slide-o.maxZ:o.minX-lip;
   if(z<lo-.25||z>hi+.25)continue;
   end=Math.min(end,block-.295)
  }
  // Prevent a handler from following a carton onto a machine or walking
  // through a sofa. Loaded goods already form a stable sliding support.
  x=Math.min(x,end);
  let y=height(x);
  const root=world(side,x,y,z);
  const goal=side?PI:PI/2;
  const yaw=leading?goal-PI-theta:goal+clamp((side?-1:1)*(z-c)*.56,-.31,.31);
  poses.push({root,along:x,z,yaw,theta,co,si,s,y})
 }
 return poses
}
function frame(j,u){
 const {a,b,k,p,n}=u;
 return {p,rotation:new T.Quaternion().slerpQuaternions(a.rotation,b.rotation,k)}
}
function poseAt(line,k){
 const {a,b,u,p}=between(line,k);
 return frame(null,{a,b,p,k:u})
}
function foot(pos){return {p:pos.root.clone().setY(0),yaw:pos.yaw}}
function routeTo(j,w,i,place,fromStreet){
 const p=w.root.position;
 const start={p:p.clone().setY(0),yaw:w.root.rotation.y},dest=foot(place);
 const pts=[start],q=dest.p;
 const cross=(x,z)=>pts.push({p:V(x,0,z)});
 if(j.side){
  if(p.x<-2.62)cross(i?-4.51:-3.95,i?3.04:2.12);
  if(fromStreet){
   const clear=j.start.x+(i?-1:1)*(j.b+.49);
   if(p.x<-2.62&&!i)cross(clear,1.86);
   else if(p.x<-2.62)cross(clear,2.93);
   else if(Math.abs(p.z-1.86)>.2)cross(p.x,1.86);
   cross(clear,1.94);cross(clear,q.z+.19)
  }else if(p.z<1.74||p.x<-.45)cross(q.x,2.45)
 }else{
  if(p.x>-3.60)cross(-3.61,2.38);
  if(fromStreet){
   if(j.draft?.position){
    // Approach the long edges from the aisle, outside the rectangle
    // occupied by the item. Both workers reach their own end first.
    const rear=i||!j.pivot&&!j.sign;
    if(rear){
     if(p.z<-.45&&p.x>-5.04)cross(-4.75,.13);
     if(p.z>j.start.z-j.b-.22&&p.x>-4.95)cross(-4.55,.31);
     cross(q.x-.04,Math.min(.38,q.z-.47))
    }else if(p.x<-4.95||p.z<.44)cross(-4.61,.38);
   }else if(j.park){
    // The nearest parked load leaves first. Walk around its rear edge,
    // keeping the clear strip between the van and the lay-down area.
    if(p.z>j.start.z+j.b+.32)cross(p.x+.01,j.start.z+j.b+.32);
    if(i||!j.pivot&&!j.sign)cross(q.x-.23,Math.min(1.77,j.start.z-j.b-.58));
    else cross(-4.46,1.73);
    cross(q.x,q.z-.55)
   }else if(j.sign||j.pivot){
    if(i&&p.x>q.x+.13){
     const aisle=Math.max(1.47,j.start.z+j.b+.65);
     if(p.z<.25&&p.x<-4.36)cross(p.x-.26,-1.56),cross(q.x-.18,-1.56);
     else {
      if(p.x<-4&&p.z<1.44)cross(p.x,aisle);
      cross(q.x-.09,aisle)
     }
    }else if(p.x>-4.36||p.z>1.45)cross(q.x+.14,Math.max(1.3,q.z+.75));
   }else{
    const wide=Math.max(1.52,j.start.z+j.b+.65),rear=q.x-.15;
    if(i&&p.x>q.x+.1&&p.x<-4.28&&!j.park)cross(-4.43,-1.55),cross(rear,-1.55);
    else if(p.x>q.x+.1||p.z>1.45)cross(-4.40,wide),cross(rear,wide)
   }
  }else{
   const edge=j.sign&&i?-.36:j.sign?.36:i?-.391:.391;
   if(p.x>-4.27||Math.abs(p.z)>1.17)cross(i?-5.45:-4.54,1.67);
   cross(i?-5.35:-4.51,edge);
   cross(-3.48,edge);
   if(!i&&j.sign)cross(Math.min(-1.56,q.x),q.z)
  }
 }
 pts.push(dest);return trace(pts)
}
function retreat(j,i,stance){
 const list=[foot(stance)],side=j.side;
 const pt=(d,c,yaw)=>list.push({p:world(side,d,0,c),yaw});
 const d=stance.along,z=stance.z;
 const sign=j.sign||1,offset=j.file?(i?-1:1)*.31:(i?-sign:sign)*(side?.326:.391)+(side?.157:0);
 if(d>-.94){
  const lane=j.file?clamp(z,-.55,.55):z;
  if(j.sign&&!i)pt(d-.56,lane);
  const back=Math.min(d-.68,.97);
  pt(back,lane);
  pt(Math.min(back-.28,-.08),offset)
 }
 // Leave one worker on the lower step until the other has
 // crossed the sill. Stagger their stopping points as well.
 pt(Math.min(-1.71,d-.34),offset,side?0:-PI/2);
 if(j.file&&i)pt(Math.min(-1.93,d-.52),-.42,-PI/2);
 const path=trace(list);
 if(j.file&&!i&&Math.abs(z)>.57)path.onDeck=true;
 return path
}
export function prepareTeam(j,workers){
 const side=j.door==='side',a=(side?j.dim.dv:j.dim.du)/200,b=(side?j.dim.du:j.dim.dv)/200,h=j.dim.dw/200;
 const target=j.path.at(-1),entry=j.path[1],c=across(side,entry),base=(j.finalQuaternion||j.obj.quaternion).clone();
 const rot=n=>new T.Quaternion().setFromAxisAngle(j.yaws?Y:Z,j.yaws?.[n]??j.angles?.[n]??0);
 const d=side?-1.985-a:-2.06-a;
 const start=j.draft?.position?.clone()||world(side,d,h,j.park?(side?-3.80-(j.park-1)*2.70:3.65+(j.park-1)*2.70):c);
 const atGround=j.flip?new T.Quaternion().setFromAxisAngle(X,PI):j.angles||j.draft?.position?new T.Quaternion():rot(1);
 const out=world(side,d,h+Math.min(.51,Math.max(.35,entry.y-h-.21)),c);
 const begin={p:start.clone().setY(h+.5),rotation:j.flip?new T.Quaternion():atGround};
 const path=[begin];
 if(j.park||j.draft?.position)path.push({p:out,rotation:begin.rotation});
 const first=world(side,-1.56-a,out.y,c);
 path.push({p:first,rotation:begin.rotation});
 const y0=entry.y;
 const approach=world(side,-.14-a,y0,c);
 path.push({p:approach,rotation:rot(1)});
 for(let i=1;i<j.path.length;i++)path.push({p:j.path[i],rotation:rot(i)});
 // Before raising a high carton above the lintel, clear its inner lip.
 // Move the vertical leg 13 mm into the clear space that follows it.
 for(let i=1;i+2<path.length;i++){
  const low=path[i].p,high=path[i+1].p,next=path[i+2].p;
  if(side||j.angles||Math.abs(low.x-lip-a)>.00001||Math.abs(low.x-high.x)>.00001||
    high.y+h<=deck+1.82||high.y<=low.y||next.x-high.x<.013)continue;
  const dx=.013;
  const blocked=j.obstacles.some(o=>o.minX<low.x+a+dx-.00001&&o.maxX>low.x-a&&
    o.minY<high.y+h-.00001&&o.maxY>low.y-h+.00001&&
    o.minZ<low.z+b-.00001&&o.maxZ>low.z-b+.00001);
  if(!blocked){
   path[i].p=low.clone();path[i].p.x+=dx;
   path[i+1].p=high.clone();path[i+1].p.x+=dx
  }
 }
 // Overhead transport may raise the entire inside leg. Only then
 // split off the set-down stroke. A horizontal last push still needs
 // its own easing — don't reach the resting pose a beat before release.
 if(!side&&a>.60&&b>.535&&!j.angles&&!j.yaws&&entry.y-h-deck<1.32)
  j.liftClear=highCarry({a,b,h,obstacles:j.obstacles},path);
 if(path.length>3){
  const end=path.at(-1),last=path.at(-2);
  const toGoal=end.p.distanceTo(target);
  if(toGoal>.00001){
   if(toGoal>.59)path.at(-1).p=end.p.clone().lerp(target,1-.59/toGoal)
  }else if(end.rotation.angleTo(last.rotation)<.00001){
   const dist=end.p.distanceTo(last.p);
   const stroke=Math.abs(end.p.y-last.p.y)>.001?.59:.18;
   if(dist>stroke)end.p=end.p.clone().lerp(last.p,stroke/dist);
   else path.pop()
  }
 }
 const line=trace(path);
 const ground={p:start,rotation:atGround},stop={p:target,rotation:rot(j.path.length-1)};
 Object.assign(j,{tandem:true,side,a,b,h,target,base,start,ground,stop,line});
 j.sign=aisle(j);
 // A tall, compact cabinet can have a shorter footprint than a
 // sofa but also needs a front handler. A turn is permitted only to
 // clear the end of the aisle, not to approach the door abreast.
 if(!side&&!j.angles&&(a>.60||Math.max(b,h)>.60&&j.def!=='fridge'||
     ['sofa','wardrobe','mattress','bed','fridge','dresser','washer'].includes(j.def)))j.file=tandemLane(j);
 j.pivot=j.flip||(!j.sign&&!j.side&&!j.angles&&!j.yaws&&
   (j.kg>40||Math.max(a,b,h)>.60||j.def==='washer'||j.def==='mattress'));
 const firstPose=j.pivot?turnStance(j,0):carryPose(j,ground);
 const lastPose=carryPose(j,stop);
 const baseStance=j.unload?lastPose:firstPose,endStance=j.unload?firstPose:lastPose;
 const paths=workers.map((w,i)=>routeTo(j,w,i,baseStance[i],!j.unload));
 const exits=endStance.map((stance,i)=>{
  if(!j.side&&j.park&&j.unload){
   const p=stance.root.clone().setY(0);
   // Clear the parked item at the same end from which it was held.
   const rear=i||(!j.sign&&!j.pivot),x=p.x+(rear?-.29:.08);
   return trace([foot(stance),{p:V(x,0,p.z)},{p:V(x,0,1.61),yaw:PI}])
  }
  if(j.pivot&&j.unload)return trace([foot(stance),{p:stance.root.clone().setY(0).add(V(i?-.39:.03,0,i?-.72:.78)),yaw:i?-PI:0}]);
  return retreat(j,i,stance)
 });
 const approachTime=Math.max(.33,...paths.map(x=>x.len/1.20));
 const roll=j.flip?3.7:0,relocate=j.pivot&&!j.file?(j.a*2+j.b+1.38)/.83:0;
 const travel=line.len/.50;
 const exitTime=Math.max(.33,...exits.map(x=>x.len/1.20))+(j.file?.28:0);
 const gripStart=approachTime,boxStart=gripStart+.38,carryStart=boxStart+.5+(j.unload?0:roll+relocate);
 const carryStop=carryStart+travel,boxStop=carryStop+.5+(j.unload?roll+relocate:0),release=boxStop+.36;
 const duration=release+exitTime;
 if(j.pivot){
  const starts=j.unload?carryStop+relocate:boxStart+.5;
  j.pivotStart=starts/duration;j.pivotEnd=(starts+roll)/duration;
  if(j.flip){j.flipStart=j.pivotStart;j.flipEnd=j.pivotEnd;j.turnCenter=begin.p.clone()}
 }
 Object.assign(j,{paths,exits,duration,gripStart:gripStart/duration,boxStart:boxStart/duration,carryStart:carryStart/duration,carryStop:carryStop/duration,boxStop:boxStop/duration,release:release/duration});
}
// Roll the sofa about its long axis with one mover at either end.
// Long items stay between the workers after the flip.
function turnStance(j,k){
 const a=j.a,b=j.b,c=j.start.z,x=j.start.x;
 const total=2*a+b+1.38,advance=total*smooth(k);
 const first=fraction(advance,0,b+.60),last=fraction(advance,total-.78,total);
 const co=Math.cos(first*PI/2+last*PI/2),si=Math.sin(first*PI/2+last*PI/2);
 const along=mix(a,-a,fraction(advance,b+.60,total-.78))+(co>0?.388:.376)*co;
 const reach=first*b+si*.41+last*(.397-b);
 return [0,1].map(i=>{
  const theta=i?PI:first*PI/2+last*PI/2;
  const root=V(x+(i?-a-.376:along),0,c+(i?-.397*step(k,.02,.67):reach));
  const yaw=i?PI/2+clamp((root.z-c)*.56,-.31,.31):
    turn(-PI/2-theta,PI/2+.397*.56,last);
  return {root,yaw,theta,co:Math.cos(theta),si:Math.sin(theta),s:i?-1:1,
    y:0,along:root.x-lip,z:root.z,turning:true,lead:!i,advance:i?-root.z:advance}
 })
}
function cargo(j,t){
 const {ground,stop,line,unload}=j;
 if(j.pivot&&(unload?t>=j.carryStop:t<=j.carryStart)){
  const high=line.list[0].p;
  const rise=unload?1-step(t,j.pivotEnd,j.boxStop):step(t,j.boxStart,j.pivotStart);
  const roll=!j.flip?0:unload?step(t,j.flipStart,j.flipEnd):1-step(t,j.flipStart,j.flipEnd);
  const shift=j.file?0:unload?1-fraction(t,j.carryStop,j.pivotStart):fraction(t,j.pivotEnd,j.carryStart);
  return {p:ground.p.clone().lerp(high,rise),rotation:new T.Quaternion().setFromAxisAngle(X,roll*PI),shift}
 }
 if(t<j.carryStart){
  const p=unload?stop:ground,upper=unload?line.list.at(-1):line.list[0];
  return {p:p.p.clone().lerp(upper.p,step(t,j.boxStart,j.carryStart)),rotation:p.rotation}
 }
 if(t<=j.carryStop){
  const u=fraction(t,j.carryStart,j.carryStop);
  return poseAt(line,unload?1-u:u)
 }
 const p=unload?ground:stop,upper=unload?line.list[0]:line.list.at(-1);
 return {p:upper.p.clone().lerp(p.p,step(t,j.carryStop,j.boxStop)),rotation:p.rotation}
}
function carry(w,j,pose,stance,t,i){
 const {p,rotation}=pose,{a,b,h,side}=j,{co,si,s,root,yaw,along}=stance;
 const hold=step(t,j.gripStart,j.boxStart)*(1-step(t,mix(j.boxStop,j.release,.37),j.release));
 const progress=fraction(t,j.carryStart,j.carryStop);
 const stride=stance.turning?(i?.34:1)*step(pose.shift,0,.08)*(1-step(pose.shift,.92,1)):Math.min(1,Math.sin(progress*PI)*7);
 const feet=along>-1.65&&along<-.05?{d:along,level:root.y,edges:risers,direction:side?-Math.cos(yaw):Math.sin(yaw)}:null;
 const offered=p.y-h-root.y;
 const closeSide=stance.lead&&j.file&&!stance.turning&&Math.abs(stance.z-p.z)<b+.25?Math.abs(si):0;
 const sink=clamp((.48-offered)/.47)*hold*(1-closeSide);
 const weight=clamp((offered-.72)/.52);
 const wantY=clamp(root.y+.92+weight*.55-p.y,-Math.max(0,h-.059),Math.max(0,h-.059));
 const shift=stance.turning?i?clamp(stance.z-p.z,-.30,0):0:(!i&&j.sign)?0:!j.sign?s*clamp(b-.15,.045,.36):clamp(stance.z-across(side,p),-.13,.13);
 const half=clamp(b*(j.sign?.60:.3),.033,.194);
 const local=j.file&&j.yaws?root.clone().sub(p).applyQuaternion(rotation.clone().invert()):null;
 const pads=[-half,half].map(g=>{
  let px,pz,dx,dz;
  if(stance.lead&&j.file?.overhead&&!stance.turning){
   // Guide a high, flat load from underneath when neither flank is clear.
   const u=clamp(root.x-p.x,-a,a),v=clamp(root.z-p.z-g,-b,b);
   return {normal:V(0,-1,0),point:V(p.x+u,p.y-h,p.z+v)}
  }
  if(stance.lead&&co>-.999){
   const x=(local?.x??root.x-p.x)+si*g,z=(local?.z??root.z-p.z)-co*g;
   px=clamp(x,-a,a);pz=clamp(z,-b,b);
   dx=x-px;dz=z-pz
  }else if(co<-.999){
   px=-a;pz=clamp(shift+g,-b+.02,b-.02);dx=-1;dz=0
  }else{
   const q=Math.abs(stance.theta)*4/PI;
   const x=a*Math.min(1,2-q)+co*.28+si*g,z=Math.sign(si)*b*Math.min(1,q)+si*.28-co*g;
   px=clamp(x,-a,a);pz=clamp(z,-b,b);
   dx=x-px;dz=z-pz
  }
  const normal=vector(side,dx,0,dz).applyQuaternion(rotation).normalize();
  let point=vector(side,px,wantY,pz);
  if(j.shell){
   // Project each hand onto an actual seat, arm or back surface.
   // Reposition the fingers as the upholstered side rotates past them.
   if(stance.turning)point.applyQuaternion(rotation.clone().invert());
   let best=null,dist=Infinity;
   for(const s of j.shell){
    const pad=V(clamp(point.x,s.xmin,s.xmax),clamp(point.y,s.ymin,s.ymax),clamp(point.z,s.zmin,s.zmax));
    const d=point.distanceToSquared(pad);
    if(d<dist){dist=d;best=pad}
   }
   if(best)point=best
  }
  point.applyQuaternion(rotation).add(p);
  return {normal,point}
 });

 const k=stance.turning?(stance.advance*8.2):(j.sign&&!i?-1:1)*(along+Math.abs(stance.z))*8.2;
 const down=(.3+.32*sink+.26*(feet?1:0))*(1-weight)*(1-closeSide);

 const duck=stance.duck||0;
 const crouch=duck*(1+Math.max(0,1.30-(j.liftClear||1.30))*12);
 w.pose(root.x,root.y,root.z,yaw,k,.82*stride,hold,Math.max(duck,down*hold),.34,0,half,{point:pads[0].point,pads,weight:hold},{sink:Math.max(crouch,sink*.81),step:feet,compact:true});
 if(hold>.05)w.assist.connect(w,pads,hold,.57)
}
export function teamFrame(j,t,workers,treads,enabled){
 const f=cargo(j,t);
 j.obj.position.copy(f.p);j.obj.quaternion.copy(j.base).premultiply(f.rotation);
 // owner: big cabinets go in like movers carry them: one at each end,
 // tipped back a little on the way, set down upright inside
 if(['fridge','dresser','wardrobe','washer'].includes(j.def)&&t>j.gripStart&&t<j.release){
  const k=fraction(t,j.gripStart,j.release),tip=.2*step(k,.04,.2)*(1-step(k,.78,.96));
  if(tip>1e-4)j.obj.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(j.side?X:Z,j.side?tip:-tip))
 }
 treads[0].visible=enabled&&!j.side;treads[1].visible=enabled&&j.side;
 if(!enabled)return;
 const stance=f.shift!=null?turnStance(j,f.shift):carryPose(j,f);
 for(const [i,w] of workers.entries()){
  if(t<j.gripStart){
   const k=t/j.gripStart;
   // When both take a high box from the near side, the inside worker
   // walks around it first. Keep the other out of that corner.
   const same=j.draft?.position&&!j.side&&!j.sign&&!j.pivot;
   track(w,j.paths[i],same?(i?fraction(k,.32,1):fraction(k,0,.79)):k,j.side)
  }
  else if(t>j.release){
   // Let the rear carrier clear the shared aisle after a tall stack.
   const file=j.file&&!j.unload;
   const wait=file&&!i?.115:j.stack&&j.sign&&!i?.15:0;
   const stop=file&&i?.76:1;
   track(w,j.exits[i],fraction(fraction(t,j.release,1),wait,stop),j.side)
  }
  else carry(w,j,f,stance[i],t,i)
 }
}
