// All geometry calculations are in cm. The world rotation is about +Z,
// tipping the top toward the rear of the van. Apply it to the original
// orientation, never incrementally. Use the SAME lerp factor for both
// the angle and position on each individual segment.
export function tiltedEntry(it,items,V,dims,toWorld){
 if(!it?.in||!V?.doorRear||!V?.hold||it.strap||it.w!==0)return null;
 const {du:d,dv:b,dw:h}=dims(it),{u,v}=it;
 const {L,W,H,arches}=V.hold,{h:lintel,w:opening}=V.doorRear;
 if(![d,b,h,u,v,L,W,H,lintel,opening].every(Number.isFinite)
    ||Math.min(d,b,lintel,opening)<=0||h<=lintel||h>H||u<0||u+d>L||v<0||v+b>W)return null;
 const path=[],angles=[];
 const route={door:'rear',path,angles};
 const mid=W/2;
 const lift=1; // handling allowance over the floor
 const rearClearance=26; // allow space for the bumper before the first contact
 const radius=Math.hypot(d,h),peak=Math.atan2(d,h);
 // Pivot is the rear (outside) bottom edge. With this sign convention the
 // rotated footprint extends from pivot-d*cos(a) to pivot+h*sin(a).
 function at(pivot,a,across=mid,z=lift){
  const c=Math.cos(a),s=Math.sin(a);
  path.push(toWorld(pivot+(h*s-d*c)/2,across,z+(d*s+h*c)/2));
  angles.push(a)
 }
 // A short tilt outside the sill illustrates the first overhead limit.
 // This is not an assertion that no other manual manoeuvre could work.
 if(radius+lift>H){
  const limit=peak-Math.acos(Math.min(1,(H-lift)/radius));
  const angle=Math.max(0,Math.min(peak,.18,limit));
  const pivot=L+rearClearance+d;
  at(pivot+260,0);
  at(pivot,0);
  at(pivot,angle);
  at(pivot,0);
  return {...route,blocked:true,reason:'tilt'}
 }
 // Only replay a completed entry when both the route and the goal fit.
 if(items.some(x=>x!==it&&(it.id==null||x.id!==it.id)&&x.in&&x.trip===it.trip))return null;
 const posts=V.rearPost;
 const depth=posts?.depth??0;
 const taper=Math.max(0,...(V.taper||[]).filter(([height])=>height<radius+lift).map(([,gap])=>gap));
 const laneWidth=Math.min(opening,W-2*taper,W-2*(posts?.inset??0),V.arch?arches:W);
 if(!Number.isFinite(laneWidth)||laneWidth<b+2||u+d>L-depth)return null;
 const overArch=V.arch&&u+d>V.arch.u0&&u<V.arch.u1;
 const gap=Math.max(taper,overArch?(W-arches)/2:0);
 if(v<gap||v+b>W-gap)return null;
 // Full vertical projection h*cos(a)+d*sin(a) = radius*cos(a-peak).
 // Use the descending branch, leaving 1 cm at each side of the header.
 if(d>=lintel-lift-1)return null;
 const angle=peak+Math.acos((lintel-lift-1)/radius);
 if(angle>Math.PI/3)return null;
 // Rotate only after the trailing edge is well inside the door frame.
 const pivot=Math.min(.62*L,L-depth-12-h*Math.sin(angle));
 if(pivot<d+4)return null;
 const staging=L+rearClearance+d*Math.cos(angle);
 at(staging+260,angle);
 at(staging,angle);
 at(pivot,angle);
 // Chord sag of the centre between samples is at most
 // radius/2 * deltaAngle^2 / 8. Keep it below a third of the lift.
 const steps=Math.ceil(angle/Math.sqrt(16*lift/(3*radius)));
 for(let i=1;i<=steps;i++)at(pivot,angle*(1-i/steps));
 if(pivot!==u+d)at(u+d,0);
 if(v+b/2!==mid)at(u+d,0,v+b/2);
 at(u+d,0,v+b/2,0);
 return route
}
