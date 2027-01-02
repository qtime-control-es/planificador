// One door reservation belongs to a single item, including team lifts.
// Pending cargo cannot be used as a support or as an obstacle yet.
import {lowerFrame,planEntry} from './entry.js?v=42';
import {tiltedEntry} from './tilt.js?v=42';
import {yawEntry} from './yaw11.js?v=42';
import {parts,sofaRoute} from './shape11.js?v=42';
import {supportCheck} from './rules11.js?v=42';
const team=new Set(['sofa','fridge','washer','wardrobe','bed','mattress']);
export function oneWorker(it,d) {
 return it.kg>0 && it.kg<=40 && Math.max(d.du,d.dv,d.dw)<=120 &&
  (it.w||0)<=120 && !team.has(it.def);
}
function bounds(a,d,V){
 const x=V.scene.x0-a.u/100, y=V.scene.y0+a.w/100, z=(a.v-V.hold.W/2)/100;
 return {minX:x-d.du/100,maxX:x,minY:y,maxY:y+d.dw/100,minZ:z,maxZ:z+d.dv/100};
}
export function nextCycle(queue,items,V,dims,toWorld){
 const first=queue[0],it=first?.it;
 if(!it?.in||!first.ent)return null;
 // v28: a folded mattress is carried in bent lower than the door and stood up inside
 if(it.bend18&&it.o>=4&&V.doorRear){const d0=dims;dims=(i,o)=>{const d=d0(i,o);return i.id===it.id?{...d,dw:Math.min(d.dw,V.doorRear.h-2)}:d}}
 const pending=new Set(queue.map(e=>e.it.id));
 const settled=items.filter(x=>x.in&&x.trip===it.trip&&!pending.has(x.id));
 if(!supportCheck(it,settled,dims))return null;
 const obstacles=settled.flatMap(i=>parts(i,dims).map(p=>bounds(p,p,V)));
 const dim=dims(it),solo=oneWorker(it,dim);
 const small=(i,d)=>oneWorker(i,d)&&Math.max(d.du,d.dv,d.dw)<=65&&Math.min(d.du,d.dv,d.dw)>=8;
 const options={...first.ent,solo,onlyDoor:'rear'};
 if(first.staging)options.lane=it.v;
 if(it.def==='washer'){
  const offset=obstacles.some(o=>o.maxY>V.scene.y0+.35&&o.minX<V.scene.x0-(it.u+dim.du)/100-.01);
  options.lane=offset?it.v:(V.hold.W-dim.dv)/2
 }
 let route=lowerFrame(it,settled,V,dims,{...options,onlyDoor:null},toWorld)||sofaRoute(it,settled,V,dims,toWorld);
 if(!route&&it.flip&&it.def==='sofa')return null;
 route=route||yawEntry(it,settled,V,dims,toWorld)||planEntry(it,settled,V,dims,options,toWorld);
 if(!route&&it.def==='fridge'&&it.tiltDeg>0&&it.tiltDeg<=45.00001){
  route=tiltedEntry(it,settled,V,dims,toWorld);
  if(route&&(route.blocked||route.angles.some(a=>Math.abs(a)*180/Math.PI>it.tiltDeg+.001)))return null
 }
 if(!route)route=planEntry(it,settled,V,dims,{...first.ent,solo,onlyDoor:'side'},toWorld);
 if(!route||route.blocked)return null;
 Object.assign(route,{def:it.def,solo,kg:it.kg,obstacles,worker:route.door==='side'?0:1,
  nextWasher:queue[1]?.it.def==='washer',nextSide:queue[1]?.it.port==='side',tiltDeg:it.tiltDeg||0,
  setHeight:it.w/100});
 if(it.def==='sofa'||it.form?.openBottom||it.def==='table'){
  route.flip=!!it.flip;
  route.shell=parts({...it,u:0,v:0,w:0},dims).map(p=>({
   xmin:(dim.du/2-p.u-p.du)/100,xmax:(dim.du/2-p.u)/100,
   ymin:(p.w-dim.dw/2)/100,ymax:(p.w+p.dw-dim.dw/2)/100,
   zmin:(p.v-dim.dv/2)/100,zmax:(p.v+p.dv-dim.dv/2)/100
  }))
 }
 if(small(it,dim)&&route.door==='rear'){
  const next=queue[1],b=next?.it;
  const ahead=b?.in&&b.trip===it.trip&&small(b,dims(b))&&planEntry(b,[...settled,it],V,dims,
    {...next.ent,onlyDoor:'rear',solo:true},toWorld);
  const keep=!!(ahead&&!ahead.blocked);
  Object.assign(route,{relay:true,relayStart:!first.continuing,relayEnd:!keep});
  if(keep){
   next.continuing=true;
   route.nextParcel=!first.staging&&!next.staging&&['def','L','W','H','o'].every(k=>it[k]===b[k])
  }
 }
 return {it,dim,route,empty:!settled.length}
}
