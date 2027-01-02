// Measurement conventions: cm, kilograms. Seated faces must touch their
// supports. The blanket is a 15 mm bearing layer, not an air gap.
import {dims} from './space11.js?v=44';
import {tick18} from './clock18.js?v=44';
import {parts} from './shape11.js?v=44';
import {supportShape,supportCheck,permission,topLimit,orientations,fragile} from './rules11.js?v=44';
import {tiltedEntry} from './tilt.js?v=44';

export const EPS=1e-5,wall=3;
const compact=new Set(['box','sack','sheet']);
// owner: movers put things flush, no gaps; soft things are pressed in
export const gap18=()=>0;
export const pad18=()=>0;
const near=(x,y)=>Math.abs(x-y)<EPS;
const crosses=(x,l,y,m,g=0)=>x+l+g>y+EPS&&y+m+g>x+EPS;
export function inset18(V,u,w,d){
 let margin=0;
 if(V.arch&&w<V.arch.h-EPS&&crosses(u,d.du,V.arch.u0,V.arch.u1-V.arch.u0,wall))margin=(V.hold.W-V.hold.arches)/2;
 if(V.rearPost&&u+d.du>V.hold.L-V.rearPost.depth-wall+EPS)margin=Math.max(margin,V.rearPost.inset);
 for(const [height,delta] of V.taper||[])if(w+d.dw>height-wall+EPS)margin=Math.max(margin,delta);
 return margin+wall
}
// Niche over the cab (Master only, V.niche): a long piece may hang under
// the roof with its front end pushed into the niche. Lengths in cm.
export function niche18(i,d,V){
 const n=V.niche;
 if(!n||i.kind!=='long'||i.u>=wall-EPS)return false;
 const {W,H}=V.hold,v0=(W-n.w)/2;
 return i.u>=wall-n.depth-EPS&&i.w>=H-n.h-EPS&&i.w+d.dw<=H-wall+EPS&&
  i.v>=v0-EPS&&i.v+d.dv<=v0+n.w+EPS&&i.u+d.du<=V.hold.L-wall+EPS&&i.kg<=60+EPS
}
export function limits18(i,d,V){
 if(niche18(i,d,V))return true;
 const {u,v,w}=i,{L,W,H}=V.hold;
 if(![u,v,w,d.du,d.dv,d.dw].every(Number.isFinite)||u<wall-EPS||w< -EPS||
    u+d.du>L-wall+EPS||w+d.dw>H-wall+EPS)return false;
 // the cab bulkhead leans back above a height (Trafic): [height, setback] in cm
 for(const [h,s] of V.bulk||[])if(w+d.dw>h+EPS&&u<wall+s-EPS)return false;
 const side=inset18(V,u,w,d);
 if(v<side-EPS||v+d.dv>W-side+EPS)return false;
 const lateral=near(v,side)||near(v+d.dv,W-side);
 const atWall=lateral||near(u,wall),edge=i.o>=2;
 // a bed or mattress on edge, a TV or a bike may also lean on a firm upright neighbour (stable18)
 if((d.dw>120||i.wallOnly&&!((i.def==='bike'||i.def==='tv')&&edge)||i.def==='mattress'&&edge)&&!atWall&&!leanable18(i,d))return false;
 if(i.floorOnly&&w>EPS||i.maxStackCm&&w+d.dw>i.maxStackCm+EPS)return false;
 if((i.kind==='sack'||i.kind==='block')&&w>EPS&&w+d.dw>(i.maxStackCm??d.dw*i.maxLayers)+EPS)return false;
 // A loose length leans on a side wall. A strapped pack may lie anywhere on the floor.
 // A wide flat length (a ladder, a plank lying flat) cannot roll: it may lie anywhere.
 const flatLong=i.o===0&&d.dw*3<=Math.min(d.du,d.dv);
 // a single length on its edge (a ladder on its side) stands only on the floor
 if(i.kind==='long'&&i.o===2&&w>EPS&&!(i.pack19>1||i.pieces>1)&&d.dw>d.dv*2)return false;
 if(i.kind==='long'&&(![0,2].includes(i.o)||!w&&!lateral&&!flatLong&&i.o!==2&&!(i.pack19>1||i.pieces>1)))return false;
 // a panel on edge stands on the floor at a side wall, or leans on such panels (stable18)
 if(i.kind==='panel'&&edge&&w>EPS)return false;
 // sheets stand on edge at a side wall, or lean on sheets already there (stable18)
 if(i.kind==='sheet'&&w>EPS&&i.o>=2)return false;
 if(i.kind==='liquid'&&edge)return false; // owner: a closed bucket stands anywhere upright
 return true
}
export function body18(i){tick18(.4,'body');return {i,...dims(i),u:i.u,v:i.v,w:i.w,faces:parts(i,dims)}}
function apart(a,b,g,pad){
 if(!crosses(a.u,a.du,b.u,b.du,g)||!crosses(a.v,a.dv,b.v,b.dv,g))return true;
 const z=Math.max(a.w-b.w-b.dw,b.w-a.w-a.dw);
 // Touching two load-bearing planes is intentional. Corners at the
 // same height as the supporting surface do not need a lateral gap.
 if(z>=g-EPS||near(z,pad))return true;
 return false
}
export function clear18(a,bs){
 for(const b of bs){
  const g=gap18(a.i,b.i),pad=pad18(a.i,b.i);
  if(apart(a,b,g,pad))continue;
  if(a.faces.length===1&&b.faces.length===1)return false;
  for(const p of a.faces)for(const q of b.faces)if(!apart(p,q,g,pad))return false
 }
 return true
}
// A panel on edge away from the wall leans, face to face, on a panel on edge
// standing between it and the nearer side wall (a stack of panels at the wall).
const flatEdge18=b=>(b.kind==='panel'||b.kind==='sheet'||b.def==='bed'||b.def==='mattress'||b.def==='table')&&b.o>=2;
const firm18=b=>flatEdge18(b)||['wardrobe','fridge','dresser','washer'].includes(b.def)&&!b.flexibleFlat;
function leanable18(i,d){return i.w<=EPS&&(i.o>=2&&(i.def==='bed'||i.def==='mattress'||i.def==='table')||!!i.wallOnly&&!((i.def==='bike'||i.def==='tv')&&i.o>=2))}
function leans18(i,prior,V){
 const d=dims(i),side=inset18(V,i.u,i.w,d),W=V.hold.W;
 if(near(i.v,side)||near(i.v+d.dv,W-side))return true;
 if(leanable18(i,d)&&near(i.u,wall))return true;
 const left=i.v+d.dv/2<W/2;
 return prior.some(b=>{
  if(b.in===false||b.w>EPS)return false;
  const e=dims(b);
  // owner: boards, a ladder, long lengths on edge stand one against another at the wall
  const upright=(b.kind==='panel'||b.kind==='sheet')&&b.o>=2||(b.kind==='long'||b.kind==='tool')&&e.du>=150&&e.dw>e.dv*2;
  if(!(leanable18(i,d)?firm18(b):upright))return false;
  const g=gap18(i,b)+1;
  const touch=left?b.v+e.dv<=i.v+EPS&&b.v+e.dv>=i.v-g:b.v>=i.v+d.dv-EPS&&b.v<=i.v+d.dv+g;
  const along=Math.min(i.u+d.du,b.u+e.du)-Math.max(i.u,b.u);
  return touch&&along>=.6*d.du&&e.dw>=.5*d.dw
 })
}
export function stable18(i,prior,V){
 if(!orientations(i).includes(i.o))return false;
 if(V&&(i.kind==='panel'||i.kind==='sheet')&&i.o>=2&&!leans18(i,prior,V))return false;
 // a length on edge on the floor stands at the wall or leans on sheets/panels on edge
 if(V&&i.kind==='long'&&i.o===2&&i.w<=EPS&&!(i.pack19>1||i.pieces>1)&&!leans18(i,prior,V))return false;
 if(V&&leanable18(i,dims(i))&&!leans18(i,prior,V))return false;
 // hung under the roof and pushed into the niche: no support below needed
 if(V&&niche18(i,dims(i),V))return true;
 if(i.w>EPS){
  const s=supportShape(i,prior,dims);
  if(!s.ok)return false;
  let level=0;
  for(const [base,area] of s.shares){
   const ownLoad=i.kg*area/s.area;
   // a length or sheet lying flat passes the load down to the floor: it may be lighter than its load
   const flat=(base.kind==='long'||base.kind==='sheet')&&base.o===0;
   if(!flat&&base.kg+EPS<ownLoad||topLimit(base)+EPS<ownLoad||fragile(base))return false;
   // sheets lying flat on the floor take more sheets and lengths lying flat on them;
   // a sheet itself lies only on the floor or on other sheets
   if(i.kind==='sheet'&&base.kind!=='sheet')return false;
   if(base.kind==='sheet'&&(base.o>=2||i.o>=2||i.kg>15&&i.kind!=='sheet'&&i.kind!=='long'))return false;
   // a flat panel may lie on any firm flat top; nothing goes on a panel on edge
   if(i.kind==='panel'&&(i.o>=2||base.flexibleFlat)&&base.kind!=='panel'||base.kind==='panel'&&base.o>=2)return false;
   if(i.kind==='sack'||i.kind==='block'){
    // owner: sacks and blocks also go on boards, a ladder or sheets lying flat
    if(flat){}
    else if(base.kind!==i.kind)return false;
    else level=Math.max(level,base.layer18||1)
   }
  }
  if(level+1>(i.maxLayers||Infinity))return false;
  i.layer18=level+1
 }
 // Nested furniture is checked even with a floor-level origin.
 return supportCheck(i,prior,dims)
}
// The kerb mass in the registration document can exceed the sum of
// unladen axle readings. Guard each limit for that unallocated difference
// independently. It is never counted twice in the displayed gross mass.
export const reserve18=V=>Math.max(0,V.mass.kerb-V.axle.emptyF-V.axle.emptyR);
// v28: the difference between the real kerb mass and the COC axle loads
// (driver, fuel, equipment) is counted once, split over the two axles by
// where it sits (V.crewX, scene metres; the cab seat row by default).
const crewShare=V=>{const {xf,xr}=V.scene,x=V.crewX??xf-1;return Math.min(1,Math.max(0,(xf-x)/(xf-xr)))};
export const reserveR18=V=>reserve18(V)*crewShare(V);
export const reserveF18=V=>reserve18(V)-reserveR18(V);
export function mass18(cargo,V){
 const {xf,xr,x0}=V.scene;
 let F=V.axle.emptyF,R=V.axle.emptyR,kg=0,moment=0,z=0,long=0,tail=0;
 for(const i of cargo){
  if(!i.in)continue;
  const d=dims(i),x=i.u+d.du/2;
  const rear=i.kg*((xf-x0)+x/100)/(xf-xr);
  F+=i.kg-rear;R+=rear;kg+=i.kg;
  moment+=i.kg*((i.v+d.dv/2)*2/V.hold.W-1);
  z+=i.kg*(i.w+d.dw/2);long+=i.kg*x;tail=Math.max(tail,i.u+d.du)
 }
 const balance=Math.abs(moment)/(kg||1);
 const reserve=reserve18(V);
 const axes=F+reserveF18(V)<=V.axle.maxF+EPS&&R+reserveR18(V)<=V.axle.maxR+EPS&&kg<=V.payload+EPS&&kg+V.mass.kerb<=V.mass.gvw+EPS;
 return {kg,F,R,reserve,gross:kg+V.mass.kerb,moment,left:(kg-moment)/2,right:(kg+moment)/2,
  // Lateral balance: 15 % of the load, but never stricter than 50 kg of
 // difference between the sides (one passenger weighs more than that).
 balance,axes,ok:axes&&(balance<=.3+1e-9||Math.abs(moment)<=120+1e-9),tail,cgZ:z/(kg||1),cgX:long/(kg||1)}
}
export function tilt18(i,prior,V){
 if(i.def!=='fridge'||dims(i).dw<=V.doorRear.h)return true;
 const path=tiltedEntry(i,prior,V,dims,(...p)=>p);
 if(!path||path.blocked)return false;
 i.tiltDeg=Math.max(...path.angles.map(a=>Math.abs(a)))*180/Math.PI;
 return i.tiltDeg<=45+EPS
}
export function consent18(i,prior){
 const bases=i.w>0?[...supportShape(i,prior,dims).shares.keys()]:[];
 const req=permission(i,bases);
 // v29 (owner): a pallet needs a forklift or pallet truck: say so and ask whether to load it
 if(i.requiresLift)req.push({key:'lift18',id:i.id,title:{
  ru:'Загрузить поддон?',es:'¿Cargamos el palé?',en:'Load the pallet?'}});
 if(i.kind==='panel'&&i.parent){
  const {def,id}=i.parent;
  const noun={bed:['кровать','la cama','the bed'],wardrobe:['шкаф','el armario','the wardrobe'],table:['стол','la mesa','the table']}[def]||[i.parent.name,i.parent.name,i.parent.name];
  req.push({key:'disassemble18-'+def,id,title:{
   ru:'Можно разобрать '+noun[0]+'?',es:'¿Podemos desmontar '+noun[1]+'?',en:'Can we take '+noun[2]+' apart?'}})
 }
 return req
}
export function check18(i,prior,V,bs=prior.map(body18)){
 tick18(.5,'check');
 if(!i.in||!limits18(i,dims(i),V)||!clear18(body18(i),bs)||!tilt18(i,prior,V))return false;
 return stable18(i,prior,V)
}
