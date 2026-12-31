// Use a shallow diagonal through the rear jamb, straighten once the
// trailing corner is inside, then lower beside an existing long item.
// Coordinates in cm. All angular motion is about the +Y world axis.
export function yawEntry(it,items,V,dims,toWorld){
 if(!it?.in||it.w!==0||it.def!=='sofa'||!V.doorRear)return null;
 const {du:a,dv:b,dw:h}=dims(it),{L,W}=V.hold;
 const opening=V.doorRear,post=L-(V.rearPost?.depth||0);
 if(a<=b||it.u+a>(V.arch?.u0??post)||b>opening.w)return null;
 const lift=(V.arch?.h||0)+.4;
 if(lift+h>opening.h||lift+h>V.hold.H||(V.taper||[]).some(([z,g])=>g&&lift+h>z))return null;
 const sign=it.v+b/2>W/2?1:-1;
 const left=(p,width)=>sign===1?p.v:W-p.v-width;
 const v=left(it,b);
 let edge=0,tail=0;
 for(const obj of items){
  if(!obj.in||obj.trip!==it.trip||obj.id===it.id)continue;
  const d=dims(obj);
  if(obj.w>=lift+h)continue;
  edge=Math.max(edge,left(obj,d.dv)+d.dv);
  tail=Math.max(tail,obj.u+d.du)
 }
 if(!tail||edge>v||tail>=post||v+b>W)return null;
 const rim=Math.max((W-opening.w)/2,V.rearPost?.inset||0);
 // During insertion the inner edge follows a single line
 //     v = entry + (post - u) * slope.
 // Its minimum over the old load is at tail. The outer edge at the
 // jamb is entry + b/cos(angle). Hence all intermediate poses clear.
 const entry=W-rim-b-.48;
 if(entry>edge||entry<=rim)return null;
 const slope=(edge+.45-entry)/(post-tail);
 if(slope>.12)return null;
 const angle=Math.atan(slope),c=Math.cos(angle),s=Math.sin(angle);
 if(entry+b/c>=W-rim-.16||entry-(L-post)*slope<=rim+.25)return null;
 const cut=post-a-b*s-1,near=entry+(post-cut)*slope;
 if(cut<it.u+.5||near<edge+.35||near+b/c>W-.25)return null;
 const path=[],yaws=[];
 const add=(u,x,y,t)=>{
  path.push(toWorld(u,sign===1?x:W-x,y+h*.5));
  yaws.push(-sign*t)
 };
 const slide=f=>add(f+(a*c+b*s)*.5,entry+(post-f)*slope+(b*c-a*s)*.5,lift,angle);
 slide(L+260);slide(L);slide(cut);
 // Pivot on the forward inside corner. Bound each interpolated chord's
 // sagitta by 0.02 cm, smaller than the safety margin above.
 const n=Math.ceil(angle*Math.sqrt(Math.hypot(a,b)/.32));
 for(let i=1;i<=n;i++){
  const t=angle*(1-i/n),q=Math.cos(t),r=Math.sin(t);
  add(cut+(a*q+b*r)*.5,near+(b*q-a*r)*.5,lift,t)
 }
 add(it.u+a*.5,near+b*.5,lift,0);
 if(Math.abs(near-v)>.000001)add(it.u+a*.5,v+b*.5,lift,0);
 add(it.u+a*.5,v+b*.5,0,0);
 return {door:'rear',path,yaws}
}
