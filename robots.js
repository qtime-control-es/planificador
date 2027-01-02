// QTime crew, GLB joint hierarchy in metres. Each job uses a rigid validated
// cargo path. Both workers are outside the vehicle's drive rig.
import {survey} from './think11.js?v=43';
let planning=null,afterPlan=false;
const PI=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
let job=null,workers=[],clock=0,enabled=true,boarding=null;
import {prepareRelay,relayFrame} from './relay.js?v=43';
import {assist} from './assist11.js?v=43';
import {worker} from './rig.js?v=43';
import {canPair,station,steps,carrySolo} from './porter.js?v=43';
import {prepareTeam,teamFrame} from './team11.js?v=43';
let treads=[];
const currentPose=w=>[w.root.position.x,w.root.position.z,w.root.rotation.y];
function jobs(j){
 const pairs=[j,...(j.partner?[{...j.partner.route,obj:j.partner.obj,dim:j.partner.dim}]:[])];
 const twin=pairs.length===2&&pairs[0].door===pairs[1].door;
 j.routes=pairs.map(p=>{
  const index=twin?(p.path[1].z>0?0:1):(p.worker??(p.door==='side'?0:1));
  const part=station(p,p.dim,index,twin);
  part.obj=p.obj;part.base=p.obj.quaternion.clone();
  return part
 });
 j.side=j.routes[0].side;j.base=j.obj.quaternion.clone();
 j.mixed=!!j.partner&&!twin;
 j.starts=workers.map(currentPose);
 for(const s of j.routes){
  j.duration=Math.max(j.duration,(s.side?1.83:2.24)/.8/.145,s.goal.distanceTo(s.enter)/.8/.28);
  const from=j.starts[s.index],pos=s.pickup;
  const path=[from];
  if(s.side){
   if(from[0]<-3.4&&from[1]<1.42)path.push([from[0]-.07,1.65,.33]);
   if(from[0]<-.66)path.push([-1.10,2.20,1.24]);
   const sign=from[0]>pos.x?1:-1;
   if(from[1]<pos.z-.42)path.push([pos.x+sign*.89,pos.z+.04,sign>0?-.43:.55]);
  }else if(j.draft?.position){
   if(from[0]>-3.32)path.push([-3.65,2.41,-1.57],[-4.54,.69,-2.57]);
   if(from[1]>1.14&&from[0]>pos.x)path.push([Math.max(-4.57,from[0]),.55,-2.41]);
   path.push([pos.x-.04,.48,0])
  }else if(from[1]<-.24&&from[0]<-4.2){
   path.push([from[0],-1.47,-PI],[pos.x-.14,-1.47,-PI/2])
  }else if(from[1]>1.4||from[0]>-4.38||from[0]>pos.x+.06){
   if(from[0]>-2.92)path.push([-2.88,2.38,-1.59]);
   if(from[0]<-4.22&&from[1]<1.32)path.push([from[0],1.39,-.42]);
   path.push([pos.x-(s.index?.56:.03),1.40,-2.30]);
   if(s.index&&s.twin)path.push([pos.x-.75,pos.z,2.44]);
  }
  path.push([pos.x,pos.z,s.angle]);s.approach=path;
  // Give a worker walking round the van time to reach their own pile.
  // A partner already at the rear gets a head start with the next box.
  const distance=path.slice(1).reduce((sum,b,i)=>sum+Math.hypot(path[i][0]-b[0],path[i][1]-b[1]),0);
  s.walkIn=Math.max(0,distance/1.20-j.duration*.14);
  s.walkOut=Math.max(0,(s.goal.distanceTo(s.enter)+1.42)/1.20-j.duration*.189);
 }
 const longest=Math.max(...j.routes.map(s=>s.walkIn));
 for(const s of j.routes){
  s.offset=s.walkIn;
  s.run=j.duration+longest-s.walkIn;
  s.total=s.run+s.walkOut
 }
 j.duration=Math.max(...j.routes.map(s=>s.offset+s.total));
 j.portChange=longest>1.1;
 j.boxStart=j.routes.map(s=>s.offset+.192*s.run).sort((a,b)=>a-b)[0]/j.duration;
 j.boxStop=Math.max(...j.routes.map(s=>s.offset+.773*s.run))/j.duration;
}
function soloClock(j,s,t){
 const time=t*j.duration;
 const arrive=s.offset+.14*s.run;
 if(time<=arrive)return .14*clamp(time/arrive);
 const leave=s.offset+s.run*.811;
 if(time<=leave)return (time-s.offset)/s.run;
 return .811+.189*clamp((time-leave)/(.189*s.run+s.walkOut))
}
function workerFrames(j,t){
 for(const s of j.routes){
  const f=soloClock(j,s,t);
  const w=enabled?workers[s.index]:null;
  carrySolo(w,s,f);
  if(w&&f<.14)approach(w,s.approach,f/.14,0,.2,s.angle)
 }
}
function soloFrame(j,t){
 for(const [i,step] of treads.entries())step.visible=enabled&&j.routes.some(s=>s.side===!!i);
 workerFrames(j,t);
 if(enabled&&!j.partner){
  const idle=1-j.routes[0].index,from=j.starts[idle];
  if(!from)return;
  const target=rest[idle];
  const line=[from];
  if(from[0]<-4&&from[1]<1.4)line.push([from[0]-.25,1.50,.01]);
  if(idle===0&&from[0]<-3.2)line.push([-2.7,1.77,1.43]);
  line.push(target);
  approach(workers[idle],line,clamp(t/.51),.25*arc(t,.46,.86),.41,target[2]);
 }
}
const turn=(a,b,q)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*q;
const phase=(t,a,b)=>clamp((t-a)/(b-a));
const arc=(t,a,b)=>Math.sin(PI*phase(t,a,b));
const rest=[[1.06,1.65,-.89],[-3.51,1.94,-.35]];
let atRear=false;
import {rearRest,finishPaths,salute} from './salute11.js?v=43';
let spill=0,speed=1,paused=false,returning=null,ready=null,gesture=null;
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function home(){
 if(workers.length!==2)return;
 for(const [i,person] of workers.entries()){
  const [x,z,yaw]=(atRear?rearRest:rest)[i];
  person.pose(x,0,z,yaw,0,0)
 }
}
// Walking is driven by distance along a polyline, including level changes.
// Ease into and out of each stance. Use shortest turns at the +/-pi seam.
function walk(w,t,points,base=0,options={}){
 let elapsed=base;
 for(let i=1;i<points.length;i++){
  const [t0,x0,z0,a0,y0=0]=points[i-1],[t1,x,z,a,y=0]=points[i];
  const d=Math.hypot(x-x0,z-z0,y-y0);
  if(t<=t1||i===points.length-1){
   const k=phase(t,t0,t1),p=k*k*(3-2*k),q=.57*p+.43*k;
   const stride=Math.min(1,d*3)*Math.min(1,Math.sin(PI*phase(t,points[0][0],points.at(-1)[0]))*3);
   const yy=mix(y0,y,ease(0,1,k));
   const heading=turn(a0,a,ease(0,.85,k));
   const direction=(x-x0)*Math.sin(heading)+(z-z0)*Math.cos(heading);
   const wave=(options.wave||0),reach=options.reach||0;
   w.pose(mix(x0,x,q),yy,mix(z0,z,q),heading,(elapsed+d*q)*7.6*(direction<0?-1:1),stride*.92,reach,
    Math.sin(PI*k)*Math.abs(y-y0)*.55,options.nod||0,wave);
   return
  }
  elapsed+=d
 }
}
function animate(j){
 for(const w of workers)w.assist.clear();
 const t=clamp(j.t/j.duration);
 j.onProgress?.(t);
 if(j.relay)relayFrame(j,t,workers,treads,enabled);
 else if(j.solo)soloFrame(j,t);
 else teamFrame(j,t,workers,treads,enabled);
 // Axis-aligned stacks move rigidly with the carrier; local mesh bases
 // already contain the catalogue rotations of the individual boxes.
 if(j.stack)for(const {obj,dy} of j.stack){
  obj.position.copy(j.obj.position);obj.position.y+=dy
 }
}
function complete(cancelled=false,skipped=false){
 if(!job)return;
 const j=job;job=null;for(const w of workers)w.assist.clear();
 if(!j.unload&&(!j.relay||!j.reverse)){j.obj.position.copy(j.path.at(-1));j.obj.quaternion.copy(j.base)}
 if(j.nextLift&&cancelled){
  const {obj,base}=j.nextLift;obj.visible=false;obj.quaternion.copy(base)
 }
 if(j.solo&&!j.relay&&!j.unload){
  for(const s of j.routes){s.obj.position.copy(s.goal);s.obj.quaternion.copy(s.base)}
 }
 if(j.solo||j.tandem)for(const t of treads)t.visible=false;
 if(!cancelled&&(!skipped||j.nextLift)&&!reduced()&&enabled&&workers.length===2){
  const w=workers[j.side?0:1].root;
  returning={elapsed:0,prepared:j.nextLift,onDeck:j.relay&&!j.relayEnd,starts:j.solo||j.tandem?workers.map(currentPose):null,side:j.side,point:[0,w.position.x,w.position.z,w.rotation.y]};
 }
 if(!cancelled)j.done?.(skipped);
 if(!returning&&!gesture&&!job&&enabled)home()
}
// Outside the loading bay, both workers walk around the open doors and
// stop before raising a hand. The paths share a clear strip of pavement
// beyond the slider and the open rear doors.

function approach(w,points,t,wave=0,nod=0,homeYaw=null){
 const q=.73*ease(0,1,t)+.27*t;
 let length=0;
 const distances=points.slice(1).map(([x,z],i)=>{
  length+=Math.hypot(x-points[i][0],z-points[i][1]);return length
 });
 const along=length*q;
 let i=0;while(i<distances.length-1&&along>distances[i])i++;
 const start=distances[i-1]||0;
 const a=points[i],b=points[i+1],k=distances[i]===start?1:phase(along,start,distances[i]);
 const stride=Math.min(1,length*3)*.89*ease(0,.15,t)*(1-ease(.86,1,t));
 const heading=turn(a[2],b[2],ease(0,.88,k));
 const yaw=homeYaw===null?heading:turn(heading,homeYaw,ease(.53,1,t));
 w.pose(mix(a[0],b[0],k),0,mix(a[1],b[1],k),yaw,along*7.6,stride,0,0,nod,wave)
}
function point(g){
 const t=g.elapsed;
 const a=ease(0,.49,t)*(1-ease(1.42,1.97,t));
 const b=ease(.23,.78,t)*(1-ease(1.31,1.88,t));
 home();
 workers[0].present(a);
 workers[1].root.getObjectByName('head').rotation.y=.56*b
}
function finishGesture(cancelled=false){
 if(!gesture)return;
 const g=gesture;gesture=null;paused=false;
 if(g.success||g.refused)atRear=true;
 if(enabled&&!g.refused)home();
 g.done?.(cancelled)
}
function idle(dt){
 if(!returning)return home();
 if(returning.onDeck)return;
 const {side,point}=returning;
 const t=clamp((returning.elapsed+=dt)/(side?.91:1.87));
 if(returning.starts){
  returning.starts.forEach((from,i)=>{
   const path=[from];
   if(from[0]<-4.0&&from[1]<1.35)path.push([from[0]-(i?.47:0),i?1.32:1.78,.03]);
   if(i===0&&from[0]<-3.6)path.push([-3.24,2.43,1.48]);
   path.push(rest[i]);
   approach(workers[i],path,t,0,0,rest[i][2])
  })
 }else if(side)walk(workers[0],t,[point,[1,...rest[0]]]);
 else walk(workers[1],t,[point,[.56,-4.54,1.70,.27],[1,...rest[1]]],0,{wave:ease(.62,1,t)});
 if(t>=1){returning=null;home()}
}
export const robots={
 canPair,
 init(scene,loader,env){
  planning=survey(scene);
  treads=[steps(false),steps(true)];scene.add(...treads);
  ready=new Promise(resolve=>loader.load('m/robot.glb',g=>{
   g.scene.traverse(n=>{if(n.isMesh&&n.material){n.material.envMap=env;n.material.envMapIntensity=n.material.name==='Display'?.19:.86}});
   workers=[worker(g.scene,1),worker(g.scene,2)];
   for(const w of workers){w.assist=assist(scene,w.root.name);scene.add(w.root)}
   if(enabled)home();resolve(true)
  },undefined,()=>resolve(false)))
 },
 ready:()=>ready,
 think(opts){
  if(!planning||job||!enabled||workers.length!==2||reduced())return false;
  if(gesture)finishGesture(true);
  returning=null;paused=false;afterPlan=false;
  planning.frame(workers,opts);return true
 },
 stopThink(){
  if(planning?.stop())afterPlan=true
 },
 visible(on){enabled=on;if(!on)for(const step of treads)step.visible=false;if(!enabled){finishGesture(true);returning=null;for(const w of workers)w.root.visible=false;}else if(!job)home()},
 celebrate(done){
  if(job||gesture||!returning||!enabled||workers.length!==2||reduced())return false;
  returning=null;paused=false;
  gesture=finishPaths(workers,false,done);
  gesture.playSeconds=2.5;
  salute(gesture,workers);return true
 },
 refuse(done){
  if(job||gesture||!enabled||workers.length!==2||reduced())return false;
  returning=null;paused=false;
  gesture=finishPaths(workers,true,done);
  salute(gesture,workers);return true
 },
 pointMaster(done){
  if(!enabled||job||returning||gesture||workers.length!==2||reduced())return false;
  gesture={elapsed:0,duration:2.04,done};paused=false;return true
 },
 moving(){return !!(job||returning||gesture||planning?.active)},
 gestureState(){
  const g=gesture;
  return g&&(g.success||g.refused)?{success:g.success,refused:g.refused,t:g.elapsed/g.duration,duration:g.playSeconds||g.duration,side:g.side,meet:g.meet*(g.playSeconds||g.duration)/g.duration}:null
 },
 carry(obj,route,dim,empty,duration,done){
  planning?.stop();afterPlan=false;
  const prepared=returning?.prepared;
  finishGesture(true);complete(true);returning=null;paused=false;job={obj,...route,dim,empty,duration,t:0,done};
  if(job.unload&&job.relay){job.reverse=true;job.relayStart=true;job.relayEnd=true}
  if(job.unload&&!job.relay)job.solo=false;
  if(job.relay)prepareRelay(job,workers,prepared);
  else if(job.solo)jobs(job);
  else prepareTeam(job,workers)
  animate(job)
 },
 // Both workers walk to the van's doors and get in (then hidden)
 // box: the van's outline on the ground {x0 rear, x1 front, z half width}; robots walk around it
 board(targets,seconds,done,box,cab){
  if(workers.length!==2){done?.();return false}
  planning?.stop();afterPlan=false;finishGesture(true);complete(true);returning=null;paused=false;
  const from=workers.map(currentPose);
  // v29: each robot takes the door on its own side (no one crosses the other's path)
  {const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
   if(d(from[0],targets[1])+d(from[1],targets[0])<d(from[0],targets[0])+d(from[1],targets[1]))targets=[targets[1],targets[0]]}
  const arrive=cab?.7:.88;
  boarding={t:0,seconds,done,paths:workers.map((w,i)=>{
   const [x0,z0,a0]=from[i],[x,z]=targets[i];
   const pts=[[x0,z0]];
   if(box){
    const side=Math.sign(z)||1,m=box.z+.45;
    // on the far side or alongside the van: go round behind it first
    if(Math.sign(z0)!==side||Math.abs(z0)<m){
     if(x0>box.x0-.6&&Math.sign(z0)!==side){pts.push([x0,Math.sign(z0||-1)*m]);pts.push([box.x0-.7,Math.sign(z0||-1)*m])}
     pts.push([Math.min(x0,box.x0-.7),side*m])
    }
    pts.push([x,side*m])
   }
   pts.push([x,z]);
   // split the walk by distance
   let total=0;const seg=[0];for(let k=1;k<pts.length;k++){total+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);seg.push(total)}
   const out=[[0,x0,z0,a0]];
   for(let k=1;k<pts.length;k++){
    const [px,pz]=pts[k-1],[qx,qz]=pts[k],a=Math.atan2(qx-px,qz-pz),f0=.08+(arrive-.08)*seg[k-1]/(total||1),f1=.08+(arrive-.08)*seg[k]/(total||1);
    out.push([f0+.001,px,pz,a]);out.push([f1,qx,qz,a])
   }
   const inward=Math.atan2(0,-Math.sign(z));
   if(cab){
    // v29: face the cab door, wait while it opens, climb in and sit facing forward
    out.push([.74,x,z,inward]);
    out.push([.8,x,z,inward]);
    out.push([.92,x,z-Math.sign(z)*.5,inward,cab.y*.9]);
    out.push([1,x,Math.sign(z)*cab.seatZ,Math.PI/2,cab.y]);
    return out
   }
   // turn to the door and step in
   out.push([.93,x,z,inward]);
   out.push([1,x,z-Math.sign(z)*.45,inward]);
   return out
  })};
  for(const w of workers)w.root.visible=true;
  return true
 },
 pause(on){paused=on},
 speed(multiplier){speed=multiplier},
 seek(percent){
  spill=0;
  if(job){job.t=clamp(percent)*job.duration;animate(job)}
  else if(gesture?.success){gesture.elapsed=clamp(percent)*gesture.duration;salute(gesture,workers)}
 },
 skip(){spill=0;if(job){job.t=job.duration;animate(job);complete(false,true)}else finishGesture()},
 state(){return job&&{t:job.t/job.duration,side:job.side,tandem:!!job.tandem,solo:!!job.solo,relay:!!job.relay,reverse:!!job.reverse,relayStart:job.relayStart,relayEnd:job.relayEnd,passStart:job.passStart,passEnd:job.passEnd,duo:!!job.partner,mixed:!!job.mixed,boxStart:job.boxStart,boxStop:job.boxStop,portChange:job.portChange,blocked:job.blocked,handoff:!!job.handoff,duration:job.playSeconds||job.duration,gripStart:job.gripStart,carryStart:job.carryStart,carryStop:job.carryStop,release:job.release,unload:job.unload,flipStart:job.flipStart,flipEnd:job.flipEnd,turnCenter:job.turnCenter}},
 cancel(obj){spill=0;finishGesture(true);if(job&&(!obj||obj===job.obj||job.stack?.some(p=>p.obj===obj)||obj===job.partner?.obj||obj===job.nextLift?.obj))complete(true);
  if(returning?.prepared){
   const {obj:next,base}=returning.prepared;next.visible=false;next.quaternion.copy(base)
  }
  returning=null;paused=false
 },
 busy(obj){return !!obj&&(job?.obj===obj||job?.stack?.some(p=>p.obj===obj)||job?.partner?.obj===obj||job?.nextLift?.obj===obj||returning?.prepared?.obj===obj)},any(){return !!job},
 update(dt){
  if(boarding){
   const b=boarding;b.t=Math.min(1,b.t+dt/b.seconds);
   workers.forEach((w,i)=>walk(w,b.t,b.paths[i]));
   if(b.t>=1){boarding=null;for(const w of workers)w.root.visible=false;enabled=false;b.done?.()}
   return
  }
  if(planning?.active)return;
  if(afterPlan&&!job&&!gesture)return;
  if(gesture&&reduced())finishGesture(true);
  if(paused&&(job||gesture?.success))return;
  if(gesture&&!gesture.success&&!gesture.refused){
   gesture.elapsed+=dt;point(gesture);
   if(gesture.elapsed>=gesture.duration)finishGesture();
   return
  }
  dt*=speed;clock+=dt;
  if(gesture){
   const scale=gesture.playSeconds?gesture.duration/gesture.playSeconds:1;
   gesture.elapsed=Math.min(gesture.duration,gesture.elapsed+dt*scale);salute(gesture,workers);
   if(gesture.elapsed>=gesture.duration-1e-7)finishGesture();
   return
  }
  if(!job){if(enabled)idle(dt);return}
  // Keep the route clock intact: feet, grip, passing and the mesh all
  // sample the very same pose. Carry fractional frames into the next leg.
  const seconds=job.playSeconds||job.duration;
  const next=seconds*job.t/job.duration+dt+spill;
  spill=Math.max(0,next-seconds);
  job.t=Math.min(1,next/seconds)*job.duration;animate(job);
  if(job.t>=job.duration-1e-7)complete()
 }
};
