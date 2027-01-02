import {tick18} from './clock18.js?v=34';
import {forms,furnitureVoids} from './forms11.js?v=34';
import {contactArea,nestValid,parts} from './shape11.js?v=34';
// Dimensions in cm, rated load in kg. The numeric ratings are planning
// defaults, not manufacturer ratings. All support limits apply cumulatively.
const all=[0,1,2,3,4,5],up=[0,1],back=[0,1,2,3];
const caps={
 sofa:145,fridge:30,washer:30,wardrobe:40,boxS:30,boxM:45,boxL:50,
 mattress:10,rug:0,tv:0,bike:0,armchair:20,chair:0,microwave:0,
 table:35,bed:90,dresser:40,suitcase:15,pallet:1000,own:0
};
export const fragile=i=>!!i.fragile||i.def==='tv';
export function orientations(i){
 if(Array.isArray(i.allowed))return i.allowed.filter(o=>all.includes(o));
 switch(i.def){
  case 'fridge':case 'washer':case 'microwave':return up;
  // a TV stands upright; lying flat on boxes, wrapped in a blanket, only if the owner agrees
  case 'tv':return back;
  case 'rug':return [0,1];
  // A wardrobe may also lie on its side (the strong side panel), as movers do.
  case 'wardrobe':return all;
  case 'bike':case 'mattress':return back;
  case 'sofa':case 'boxS':case 'boxM':case 'boxL':return all;
  default:return i.up?up:all
 }
}
// A wardrobe lying on its back or face: on top is the thin back panel (3 mm
// fibreboard) or the doors, so only light things go there. On its side the
// 16–18 mm side panel rests on the whole carcass and keeps the usual 40 kg.
const lyingFlat=i=>(i.def==='wardrobe'||i.def==='dresser')&&(i.o===2||i.o===3);
export const topLimit=i=>fragile(i)?0:Math.max(0,Math.min(caps[i.def]??Infinity,i.topKg??caps[i.def]??0,lyingFlat(i)?10:Infinity));
export function properties(i){
 return {flexibleFlat:soft(i),allowed:orientations(i),topKg:topLimit(i),fragile:fragile(i),
  form:i.form||forms[i.def],wallOnly:i.wallOnly??(i.def==='tv'||i.def==='bike'),
  interlock:i.interlock??(i.def==='sofa'),askOrientations:i.askOrientations||{}}
}
export function permission(it,supports=[]){
 const out=[],ask=(key,base)=>out.push({key,id:it.id,...(base?{base:base.id}:{})});
 if(it.inside&&it.closedInside)ask('cabinetInside',supports.find(x=>x.id===it.inside)||{id:it.inside});
 if(it.askOrientations?.[it.o])ask('position-'+it.def+'-'+it.o);
 if(it.def==='sofa'&&it.o>=4)ask('sofaEnd');
 if(it.def==='wardrobe'&&it.o>=4)ask('wardrobeSide');
 else if(it.def==='wardrobe'&&it.o>=2)ask('wardrobeBack');
 if(it.def==='bike'&&it.o>=2)ask('bikeFlat');
 if(it.def==='tv'&&it.o>=2)ask('tvFlat');
 if(it.def==='fridge'&&it.tiltDeg>0)ask('fridgeTilt');
 const sofa=supports.find(b=>b.def==='sofa');
 if(it.flip)ask('sofaFlip',supports.find(i=>i.id===it.nestedOn));
 else if(sofa&&(it.def==='sofa'||it.kg>40))ask(it.def==='sofa'?'sofaStack':'heavySofa',sofa);
 return out
}
const overlap=(a,w,b,h)=>Math.max(0,Math.min(a+w,b+h)-Math.max(a,b));
export function overlapArea(a,b,dims){
 const da=dims(a),db=dims(b);
 return overlap(a.u,da.du,b.u,db.du)*overlap(a.v,da.dv,b.v,db.dv)
}
// All heights are centimetres. Rest on the highest face and accept
// neighbouring faces up to 3 cm lower. Never sink into a taller support.
export const soft=i=>!fragile(i)&&(i.flexibleFlat??(i.soft===true||['mattress','rug','blanket','duvet'].includes(i.def)));
export const LEVEL=3;
// the van whose wheel arches can carry load (set by the solver for its vehicle)
let HOLD18=null;
// owner: things stand on the wheel arches, up to 100 kg on each
export function hold18(V){HOLD18=V?.arch?V:null}
export const ARCH18=Object.freeze({id:-918,def:'arch',kind:'fixture',kg:1e6,topKg:100,o:0,u:0,v:0,w:0,L:1,W:1,H:1,in:true});
export const ARCH18R=Object.freeze({...ARCH18,id:-919});
const eps=.0001;
function measure(rects){
 // A projection can cover the same area twice, e.g. a cabinet door
 // and its internal shelf. Assign each patch to its highest face once.
 const shares=new Map();
 let area=0;
 function credit(r,n){area+=n;shares.set(r.owner,(shares.get(r.owner)||0)+n)}
 if(rects.length===1){
  const r=rects[0];credit(r,(r.x1-r.x0)*(r.y1-r.y0))
 }else if(rects.length){
  const xs=[...new Set(rects.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b);
  for(let k=1;k<xs.length;k++){
   const strip=rects.filter(r=>r.x0<xs[k]&&r.x1>xs[k-1]).sort((a,b)=>b.z-a.z);
   const ys=[...new Set(strip.flatMap(r=>[r.y0,r.y1]))].sort((a,b)=>a-b);
   for(let j=1;j<ys.length;j++){
    const face=strip.find(r=>r.y0<ys[j]&&r.y1>ys[j-1]);
    if(face)credit(face,(xs[k]-xs[k-1])*(ys[j]-ys[j-1]))
   }
  }
 }
 return {shares,area}
}
// The support of a piece depends only on its own pose and on the pieces
// directly under it. Cache the result per piece for that exact set, since
// the stack-load check asks again for every piece on every new placement.
const shapeCache=new WeakMap();
export function supportShape(it,prior,dims){
 tick18(2,'support');
 if(it.w<.01||it.flip||typeof it!=='object')return supportShapeRaw(it,prior,dims);
 const d=dims(it);let key=it.u+'|'+it.v+'|'+it.w+'|'+it.o+'|'+(it.bedding18||0)+'|'+(it.trip||1)+'|'+d.du+'|'+d.dv;
 for(const b of prior){
  if(b===it||it.id!=null&&it.id===b.id||b.in===false||(it.trip||1)!==(b.trip||1)||b.w>=it.w-.001)continue;
  const q=dims(b);
  if(b.w+q.dw<it.w-LEVEL-eps||it.u+d.du<=b.u||it.v+d.dv<=b.v||it.u>=b.u+q.du||it.v>=b.v+q.dv)continue;
  key+='|'+b.id+':'+b.u+':'+b.v+':'+b.w+':'+b.o
 }
 let m=shapeCache.get(it);
 if(!m){m=new Map();shapeCache.set(it,m)}
 const hit=m.get(key);
 if(hit&&[...hit.shares.keys()].every(b=>prior.includes(b)))return hit;
 const r=supportShapeRaw(it,prior,dims);
 if(m.size>64)m.clear();
 m.set(key,r);
 return r
}
function supportShapeRaw(it,prior,dims){
 const d=dims(it),bottom=parts(it,dims).filter(p=>Math.abs(p.w-it.w)<.001);
 let base=0;
 for(const p of bottom)base+=p.du*p.dv;
 if(it.w<.01)return {area:base,base,shares:new Map(),ok:it.w>=-.001&&!it.flip,overhang:[0,0,0,0],maxOverhang:0};
 if(it.flip){
  // Paired seats contact two rails at different elevations. Their
  // bearing faces and arm geometry are checked separately by nestValid.
  const parent=prior.find(p=>p.id===it.nestedOn&&p.in!==false);
  const ok=nestValid(it,parent,dims),area=ok?contactArea(it,parent,dims):0;
  return {area,base:area,ok:ok&&area>0,shares:ok?new Map([[parent,area]]):new Map(),overhang:[0,0,0,0],maxOverhang:0}
 }
 const rects=[],feet=it.form?.feet&&it.o<2?new Set():null;
 let back=d.du,front=d.du,left=d.dv,right=d.dv,grounded=false;
 for(const b of prior){
  if(b===it||it.id!=null&&it.id===b.id||b.in===false||(it.trip||1)!==(b.trip||1)||b.w>=it.w-.001)continue;
  const q=dims(b);
  if(b.w+q.dw<it.w-LEVEL-eps||it.u+d.du<=b.u||it.v+d.dv<=b.v||it.u>=b.u+q.du||it.v>=b.v+q.dv)continue;
  const lid=b.form?.closed&&(b.o===2||b.o===3)&&Math.abs(b.w+q.dw-it.w)<=LEVEL+eps;
  const faces=lid?[{...q,u:b.u,v:b.v,w:b.w}]:parts(b,dims);
  for(const f of faces){
   const pad=it.bedding18&&b.kind==="furniture"?it.bedding18:0;
   const z=f.w+f.dw+pad;
   // Rounded upholstery at the top of a backrest is not a shelf.
   if(b.form?.seatSupport&&(b.o>1||Math.abs(z-pad-b.w-b.form.seatSupport*b.H/b.form.size[2])>.001))continue;
   if(z>it.w+eps||z<it.w-LEVEL-eps)continue;
   for(const p of bottom){
    const x0=Math.max(p.u,f.u),x1=Math.min(p.u+p.du,f.u+f.du);
    const y0=Math.max(p.v,f.v),y1=Math.min(p.v+p.dv,f.v+f.dv);
    if(x1-x0<=eps||y1-y0<=eps)continue;
    if(feet&&x0<=p.u+p.du/2&&x1>=p.u+p.du/2&&y0<=p.v+p.dv/2&&y1>=p.v+p.dv/2)feet.add(p);
    if(z>=it.w-eps)grounded=true;
    back=Math.min(back,x0-it.u);front=Math.min(front,it.u+d.du-x1);
    left=Math.min(left,y0-it.v);right=Math.min(right,it.v+d.dv-y1);
    rects.push({x0,x1,y0,y1,z,owner:b})
   }
  }
 }
 // owner: the tops of the wheel arches carry boxes like any shelf
 const A=HOLD18?.arch;
 if(A&&Math.abs(it.w-A.h)<=LEVEL+eps){
  const band=(HOLD18.hold.W-HOLD18.hold.arches)/2,W=HOLD18.hold.W;
  for(const [y0a,y1a] of [[0,band],[W-band,W]])for(const p of bottom){
   const x0=Math.max(p.u,A.u0),x1=Math.min(p.u+p.du,A.u1),y0=Math.max(p.v,y0a),y1=Math.min(p.v+p.dv,y1a);
   if(x1-x0<=eps||y1-y0<=eps)continue;
   grounded=true;back=Math.min(back,x0-it.u);front=Math.min(front,it.u+d.du-x1);
   left=Math.min(left,y0-it.v);right=Math.min(right,it.v+d.dv-y1);
   rects.push({x0,x1,y0,y1,z:A.h,owner:y0a?ARCH18R:ARCH18})
  }
 }
 const {area,shares}=measure(rects),overhang=[back,front,left,right].map(n=>Math.max(0,n));
 const flexible=soft(it),maxOverhang=Math.max(...overhang);
 // An irregular item supported only at one end can meet the numeric
 // threshold on a narrow rail and still tip. Check its shape centre.
 let balanced=true;
 if(!flexible&&base<d.du*d.dv-eps&&rects.length){
  let m=0,cx=0,cy=0;
  for(const p of parts(it,dims)){
   const v=p.du*p.dv*p.dw;m+=v;cx+=v*(p.u-it.u+p.du/2);cy+=v*(p.v-it.v+p.dv/2)
  }
  balanced=cx/m>=back-eps&&cx/m<=d.du-front+eps&&cy/m>=left-eps&&cy/m<=d.dv-right+eps
 }
 // owner: a plank, a ladder or a board lying flat bridges two supports, as movers lay them
 const bridge=(it.kind==='long'||it.kind==='sheet'||it.kind==='panel')&&it.o===0&&d.du>=120&&rects.length>0&&
  Math.min(...rects.map(r=>r.x0))-it.u<=d.du*.3&&it.u+d.du-Math.max(...rects.map(r=>r.x1))<=d.du*.3&&area+eps>=base*.15;
 const ok=(!feet||feet.size===bottom.length)&&balanced&&grounded&&base>0&&(bridge||area+eps>=base*(flexible?.4:.7))&&(!flexible||maxOverhang<=30+eps)&&[...shares.keys()].every(i=>topLimit(i)>0);
 return {area,base,ok,shares,overhang,maxOverhang}
}
// Legacy/manual insertion passes cuboids with no catalogue handles.
// Keep the same levels, coverage and overhang checks on that path too.
export function patchSupport(it,u,v,w,d,boxes){
 const faces=boxes.filter(b=>b.solid).map((b,index)=>({
   id:-2000-index,u:b.u,v:b.v,w:b.w,L:b.du,W:b.dv,H:b.dw,o:0,trip:1,topKg:1
 }));
 const box={id:0,u,v,w,L:d.du,W:d.dv,H:d.dw,o:0,trip:1,flexibleFlat:soft(it)};
 return supportShape(box,faces,b=>({du:b.L,dv:b.W,dw:b.H})).ok
}
export function supportItems(it,prior,dims){
 if(it.w<.01)return [];
 return [...supportShape(it,prior,dims).shares.keys()]
}
export function supportCheck(it,prior,dims){
 if(!orientations(it).includes(it.o)||it.tiltDeg>45.00001||it.tiltDeg<0)return false;
 if(it.w<-.01)return false;
 // Recover the geometric owner even when the candidate came from the
 // ordinary corner list. A second search path never bypasses a consent.
 const d=dims(it);
 for(const p of prior){
  if(p.id===it.id||p.in===false||p.trip!==it.trip)continue;
  const q=dims(p);
  if(it.u>=p.u+q.du-.001||it.u+d.du<=p.u+.001||it.v>=p.v+q.dv-.001||it.v+d.dv<=p.v+.001)continue;
  const closed=p.form?.closed||p.def==='wardrobe'||p.def==='dresser';
  if(p.w+q.dw<=it.w+.001||it.w+d.dw<=p.w+.001)continue;
  const contained=it.w>=p.w-.001&&it.w+d.dw<=p.w+q.dw+.001&&it.u>=p.u-.001&&it.u+d.du<=p.u+q.du+.001&&it.v>=p.v-.001&&it.v+d.dv<=p.v+q.dv+.001;
  if(closed){
   const fits=furnitureVoids(p).some(v=>it.u>=v.u-.001&&it.v>=v.v-.001&&it.w>=v.w-.001&&
    it.u+d.du<=v.u+v.du+.001&&it.v+d.dv<=v.v+v.dv+.001&&it.w+d.dw<=v.w+v.dw+.001);
   if(!fits)return false;
   if((p.o===2||p.o===3)&&prior.some(b=>b.id!==p.id&&b.id!==it.id&&b.in!==false&&b.trip===p.trip&&
     Math.abs(b.w-p.w-q.dw)<.001&&overlapArea(b,p,dims)>.001))return false;
   it.closedInside=true;it.inside=p.id
  }else if(contained&&(p.form?.parts||p.interlock)&&!it.flip&&!p.flip)it.inside=p.id;
  if(p.flip&&it.id!==p.nestedOn&&contained)return false
 }
 if(it.inside){
  const owner=prior.find(p=>p.id===it.inside);
  if(!owner||it.kg>20||fragile(it)||fragile(owner)||owner.flip)return false;
  it.closedInside=!!(owner.form?.closed||owner.def==='wardrobe'||owner.def==='dresser')
 }
 if(it.w<.01)return !it.flip;
 const below=prior.filter(b=>b.in!==false&&it.id!==b.id&&(it.trip||1)===(b.trip||1));
 if(below.some(b=>b.w<it.w&&fragile(b)&&overlapArea(it,b,dims)>.001))return false;
 const loads=new Map();
 // Distribute the entire stack load among all direct supports in
 // proportion to the actual contact patch. Never count empty overhang.
 for(const a of [it,...below].sort((a,b)=>b.w-a.w)){
  const extra=loads.get(a.id)||0;
  if(extra>topLimit(a)+1e-6)return false;
  if(a.w<.01)continue;
  const {area,shares,ok}=supportShape(a,below,dims);
  if(!ok)return false;
  for(const [b,surface] of shares){
   const load=(loads.get(b.id)||0)+(Math.max(0,+a.kg||0)+extra)*surface/area;
   if(load>topLimit(b)+1e-6)return false;
   loads.set(b.id,load)
  }
 }
 return true
}
export {parts,sofaVolume} from './shape11.js?v=34';
