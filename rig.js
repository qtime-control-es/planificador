// QTime robot rig. All distances are in metres, +Y up, +Z faces the load.
// Limb lengths and pivot offsets come straight from the authored GLB.
import * as T from 'three';
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const mix=(a,b,t)=>a+(b-a)*t;
const V=(...args)=>new T.Vector3(...args),Q=()=>new T.Quaternion();
const downAxis=V(0,-1,0),upAxis=V(0,1,0),sideAxis=V(1,0,0);
const sole=.154,glove=.1495;
// Analytic two-bone solver in the robot's local reference frame. The bend
// pole fixes the elbow/knee side and avoids flipping at full extension.
function limb(first,second,last){
 const a=second.position.length(),b=last.position.length();
 const dir=V(),bend=V(),start=V(),end=V(),q0=Q(),q1=Q(),q2=Q();
 return (origin,goal,pole,bodyQ,endQ,weight=1)=>{
  dir.subVectors(goal,origin);
  const distance=dir.length();
  if(distance<1e-6)return;
  dir.multiplyScalar(1/distance);
  const d=clamp(distance,Math.abs(a-b)+1e-5,a+b);
  const along=(d*d+a*a-b*b)/(2*d);
  const across=Math.sqrt(Math.max(0,a*a-along*along));
  bend.copy(pole).addScaledVector(dir,-pole.dot(dir));
  if(bend.lengthSq()<1e-7){
   const basis=Math.abs(dir.y)<.9?upAxis:sideAxis;
   bend.copy(basis).addScaledVector(dir,-dir.dot(basis))
  }
  bend.normalize();
  start.copy(dir).multiplyScalar(along).addScaledVector(bend,across);
  end.copy(dir).multiplyScalar(d).sub(start).normalize();
  q0.setFromUnitVectors(downAxis,start.normalize());
  q1.setFromUnitVectors(downAxis,end);
  first.quaternion.slerp(q2.copy(bodyQ).invert().multiply(q0),weight);
  second.quaternion.slerp(q2.copy(q0).invert().multiply(q1),weight);
  last.quaternion.slerp(q2.copy(q1).invert().multiply(endQ),weight);
 }
}
export function worker(model,index){
 const root=model.clone(true);root.name='QTimeWorker'+index;
 const j={};root.traverse(n=>{if(n.name)j[n.name]=n;if(n.isMesh)n.castShadow=n.receiveShadow=true});
 root.visible=false;
 const body=j.body,head=j.head;
 const pairs=['L','R'].map((s,i)=>{
  const hip=j['thigh'+s],knee=j['shin'+s],foot=j['foot'+s];
  const up=j['upperArm'+s],lo=j['foreArm'+s],hand=j['hand'+s],thumb=j['thumb'+s];
  return {k:i?-1:1,hip,knee,foot,up,lo,hand,thumb,
   leg:limb(hip,knee,foot),arm:limb(up,lo,hand),
   reach:knee.position.length()+foot.position.length(),ankle:V(),hipOffset:V(),tilt:Q()}
 });
 const fkQ=Q(),fkElbow=V(),fkWrist=V(),fkHand=Q(),fkPole=V(),wristTarget=Q();
 const inv=Q(),wrist=Q(),mat=new T.Matrix4(),normal=V(),lateral=V(),thumbUp=V(),center=V(),origin=V(),goal=V(),pole=V();
 function pose(x,y,z,yaw,phase,stride,reach=0,down=0,nod=0,wave=0,grip=.24,target=null,gait=null){
  root.visible=true;root.position.set(x,y,z);root.rotation.y=yaw;
  const contact=target?.point?clamp(target.weight??1):0;
  stride=clamp(stride,-1,1);down=clamp(down);reach=clamp(reach);
  const swing=Math.sin(phase)*stride,support=Math.cos(phase),sway=swing*(1-.6*contact);
  // A carrier flexes its knees and hips rather than stretching the arms
  // down beyond their authored reach. Narrow the elbow arc in a shared lane.
  const sink=gait?.sink||0,compact=gait?.compact;
  body.rotation.set(.108*down+.022*reach+.188*sink,.046*sway,.018*sway);
  head.rotation.set(.11*reach+.075*nod,-.055*sway,.063*wave);
  // While the torso dips, solve both legs around the same level ground.
  // The supporting foot stays flat, the trailing foot clears the surface.
  let pelvis=Math.max(.243,.68-.167*down-.031*swing*swing-.375*sink);
  for(const s of pairs){
   const flight=Math.max(0,s.k*support),step=Math.abs(stride)*flight*flight;
   const advance=.168*s.k*swing*(1-.25*down);
   // Couple the IK soles to the entrance treads. Each leading toe
   // clears a riser before the hip passes it; the other leg bears weight.
   let rise=0;
   if(gait?.step){
    const {d,level,edges,direction=1}=gait.step;
    for(const lip of edges){
     const r=clamp((d+direction*advance-lip+.273)/.169);
     rise+=r*r*(3-2*r)*.559/3
    }
    rise-=level
   }
   s.ankle.set(s.hip.position.x,sole+.085*step+rise,advance-.04*sink);
   s.hipOffset.copy(s.hip.position).applyQuaternion(body.quaternion);
   const dx=s.ankle.x-s.hipOffset.x,dz=s.ankle.z-s.hipOffset.z;
   pelvis=Math.min(pelvis,s.ankle.y-s.hipOffset.y+Math.sqrt(Math.max(0,s.reach*s.reach-dx*dx-dz*dz)));
   s.tilt.setFromAxisAngle(sideAxis,-.115*step*s.k*swing)
  }
  body.position.y=pelvis;
  function gripFrame(pad){
   inv.copy(root.quaternion).invert();
   center.copy(pad.point).sub(root.position).applyQuaternion(inv);
   if(pad.normal)normal.copy(pad.normal).applyQuaternion(inv).normalize();
   else normal.set(0,0,-1);
   if(normal.lengthSq()<1e-6)normal.set(0,0,-1);
   lateral.crossVectors(normal,upAxis);
   if(lateral.lengthSq()<1e-6)lateral.copy(sideAxis);
   lateral.normalize();
   thumbUp.crossVectors(lateral,normal).normalize();
   wrist.setFromRotationMatrix(mat.makeBasis(lateral,normal,thumbUp));
   // With the thumb curled 0.33 rad the padded knuckles reach 149 mm
   // beyond the wrist along -Y. Leave 0.5 mm for rounded mesh edges.
   center.addScaledVector(normal,glove)
  }
  if(contact&&!target.pads)gripFrame(target);
  for(const s of pairs){
   const {up,lo,hand,thumb,k}=s;
   origin.copy(s.hipOffset).add(body.position);
   pole.set(k*(.045+.207*sink),0,1);
   s.leg(origin,s.ankle,pole,body.quaternion,s.tilt);
   const hello=k===1?wave:0;
   const extend=target?reach*.4:reach;
   up.rotation.set(mix(.16+swing*k*.34,-.99+.23*down,extend)-hello*.65,0,k*mix(compact?-.006:.265,(grip-.291)*1.8,extend)+hello*.22);
   lo.rotation.set(mix(-.34,-1.02-.27*down,extend)-1.85*hello,0,-k*.11*(1-extend));
   hand.rotation.set(.31*extend,0,0);
   if(thumb)thumb.rotation.set(mix((.95-.28*extend)*(1-hello),.33,contact),0,0);
   if(contact){
    origin.copy(up.position).applyQuaternion(body.quaternion).add(body.position);
    if(target.pads)gripFrame(target.pads[k>0?0:1]);
    goal.copy(center).addScaledVector(lateral,target.pads?0:k*(target.half??grip));
    pole.set((compact?-.17:.41)*k,-.84,-.16);
    wristTarget.copy(wrist);
    if(contact<1){
     // Blend the wrist position, not joint angles. Interpolating each
     // segment independently can drive the glove through the surface.
     fkQ.copy(body.quaternion).multiply(up.quaternion);
     fkElbow.copy(lo.position).applyQuaternion(fkQ).add(origin);
     fkQ.multiply(lo.quaternion);
     fkWrist.copy(hand.position).applyQuaternion(fkQ).add(fkElbow);
     fkHand.copy(fkQ).multiply(hand.quaternion);
     wristTarget.slerp(fkHand,1-contact);
     goal.lerp(fkWrist,1-contact);
     // The side of a bent thumb projects slightly past the knuckles.
     const guard=.155*Math.sin(Math.min(1.57,wristTarget.angleTo(wrist)))+.04*(1-contact);
     goal.addScaledVector(normal,Math.max(0,guard-fkPole.subVectors(goal,center).dot(normal)));
     fkPole.subVectors(fkElbow,origin).normalize();
     pole.lerp(fkPole,1-contact)
    }
    s.arm(origin,goal,pole,body.quaternion,wristTarget,1-Math.pow(1-clamp(contact/.65),2))
   }
  }
 }
 // The inner edge of the glove is 81 mm from the wrist. Hold the hand
 // upright, with the two inner pads parallel and the thumbs clear.
 function five(k,point,face,weight){
  const s=pairs[k===1?0:1];
  head.rotation.y=.43*k*weight;
  inv.copy(root.quaternion).invert();
  origin.copy(s.up.position).applyQuaternion(body.quaternion).add(body.position);
  goal.copy(point).sub(root.position).applyQuaternion(inv);
  normal.copy(face).applyQuaternion(inv).normalize();
  lateral.copy(normal).multiplyScalar(k);
  thumbUp.crossVectors(lateral,downAxis);
  wrist.setFromRotationMatrix(mat.makeBasis(lateral,downAxis,thumbUp));
  pole.set(k,-.36,.16);
  s.arm(origin,goal,pole,body.quaternion,wrist,weight);
  if(s.thumb)s.thumb.rotation.x=mix(s.thumb.rotation.x,.16,weight)
 }
 function present(weight){
  const {up,lo,hand,thumb}=pairs[1];
  up.rotation.set(mix(up.rotation.x,-.31,weight),0,mix(up.rotation.z,-1.59,weight));
  lo.rotation.set(mix(lo.rotation.x,-.39,weight),0,mix(lo.rotation.z,-.16,weight));
  hand.rotation.x=.15*weight;
  if(thumb)thumb.rotation.x=mix(thumb.rotation.x,.03,weight);
  head.rotation.y=-.64*weight
 }
 function waveOut(weight,t){
  const {up,lo,hand,thumb}=pairs[1];
  const sway=Math.sin(t*8.2);
  up.rotation.x=mix(up.rotation.x,-.49,weight);
  up.rotation.z=mix(up.rotation.z,-1.91-.16*sway,weight);
  lo.rotation.x=mix(lo.rotation.x,-.08,weight);
  lo.rotation.z=mix(lo.rotation.z,-.77-.23*sway,weight);
  hand.rotation.z=mix(hand.rotation.z,-.42-.21*sway,weight);
  if(thumb)thumb.rotation.x=mix(thumb.rotation.x,-.13,weight)
 }
 function approve(weight){
  const {up,lo,hand,thumb}=pairs[1];
  up.rotation.x=mix(up.rotation.x,-.67,weight);
  up.rotation.z=mix(up.rotation.z,-.22,weight);
  lo.rotation.x=mix(lo.rotation.x,-1.66,weight);
  lo.rotation.z=mix(lo.rotation.z,.27,weight);
  hand.rotation.x=mix(hand.rotation.x,.63,weight);
  hand.rotation.z=mix(hand.rotation.z,-1.22,weight);
  if(thumb){thumb.rotation.x=mix(thumb.rotation.x,-.3,weight);thumb.rotation.z=-.22*weight}
 }
 function refuse(weight){
  for(const {up,lo,hand,k} of pairs){
   up.rotation.x=mix(up.rotation.x,-.56,weight);
   up.rotation.z=mix(up.rotation.z,k*.98,weight);
   lo.rotation.x=mix(lo.rotation.x,-1.44,weight);
   lo.rotation.z=mix(lo.rotation.z,k*.67,weight);
   hand.rotation.x=mix(hand.rotation.x,-.54,weight)
  }
  head.rotation.z=-.13*weight
 }
 // The planning gestures use the same calibrated two-link solver as
 // cargo grips. The target is the fingertip, not the wrist pivot.
 function touch(k,point,tip,weight,poleDir){
  const s=pairs[k===1?0:1];
  origin.copy(s.up.position).applyQuaternion(body.quaternion).add(body.position);
  inv.copy(root.quaternion).invert();
  normal.copy(tip).applyQuaternion(inv).normalize();
  goal.copy(point).sub(root.position).applyQuaternion(inv).addScaledVector(normal,-glove);
  wrist.setFromUnitVectors(downAxis,normal);
  pole.copy(poleDir||V(.46*k,-1,.22));
  s.arm(origin,goal,pole,body.quaternion,wrist,weight);
  if(s.thumb)s.thumb.rotation.x=mix(s.thumb.rotation.x,.33,weight)
 }
 return {root,pose,five,present,approve,refuse,waveOut,touch}
}
