// Temporary meshes live outside the vehicle and are never included in its mass.
// Reuse unchanged entries as the list is edited, and let the existing model
// cache share the same meshes/textures between preview and delivery.
import * as T from 'three';
import {oneWorker} from './loading.js?v=21';
export function streetLoad({view,scene,makeInner,keyOf,dims,robots,look,shadow,active}){
 const group=new T.Group(),pile=[];
 group.name='QTimeStreetStock';
 const dispatch=new Map();
 let feed=[];
 scene.add(group);
 let first=null,previous=null,current=null;
 function arrange(list){
  feed=[];dispatch.clear();
  const slots=[];
  group.position.set(0,0,0);
  let row=0,edge=.14,width=0;
  for(const [k,it] of list.entries()){
   const d=dims(it),key=keyOf(it);
   let slot=slots.find(s=>s.key===key&&it.topKg>0&&!it.fragile&&s.height+d.dw<=145&&
    s.count*it.kg<=it.topKg&&s.count<4&&it.m==='box');
   if(!slot){
    if(edge-d.dv/100< -2.22&&width){row+=width+.12;edge=.14;width=0}
    const x=-5.30+(dims(list[0]).du-d.du)/200-row;
    slot={key,x,z:edge-d.dv/200,height:0,count:0};
    slots.push(slot);edge-=d.dv/100+.055;width=Math.max(width,d.du/100)
   }
   let ref=pile[k];
   if(!ref||ref.key!==key){
    if(ref)group.remove(ref.mesh);
    const mesh=makeInner(it);group.add(mesh);ref=pile[k]={mesh,key}
   }
   ref.mesh.position.set(slot.x,(slot.height+d.dw*.5)/100,slot.z);
   ref.mesh.quaternion.identity();
   ref.mesh.visible=true;
   slot.height+=d.dw;slot.count++;
   if(!k)first={focus:ref.mesh.position.clone(),dims:d}
  }
  while(pile.length>list.length)group.remove(pile.pop().mesh);
  if(!list.length)first=null;
  group.visible=!!list.length;shadow()
 }
 view.stageDraft=list=>{
  const start=!pile.length;
  arrange(list);
  if(first&&start&&!active())look('draft');
  if(!first&&!current&&previous==='draft')look('restore');
  if(!current)previous=first?'draft':null
 };
 view.think=state=>{
  if(active())return;
  if(!current)look('think');
  current=state;
  robots.think?.({...state,...first});
  shadow()
 };
 view.endThink=(preserve=false)=>{
  if(current)robots.stopThink?.();
  if(!preserve)arrange([]);
  if(previous||current)look(preserve?'hold':'restore');
  current=previous=null
 };
 // Move from the selection layout to a working stock on the pavement.
 // Keep the two paths apart: a carton stack on the left, a wide bay on
 // the right for a two-ended lift. Never put a reserve on the van floor.
 // A visible unit is withdrawn once, at the exact same transform as the
 // carrier's first frame. The next pickup waits until the bay is clear.
 // The heap stands along the van's left flank (the crew works on the right
 // and behind): rows along the van, boxes of one kind in stacks of up to 3.
 let heapRows=[];
 function heapSpot(it,d,key){
  const lx=d.du/100,lz=d.dv/100,h=d.dw/100;
  let col=heapRows.find(c=>c.key===key&&it.m==='box'&&!it.fragile&&c.n<3&&c.top+h<=1.3);
  if(!col){
   let row=heapRows.rows||(heapRows.rows=[{z:-1.42,x:-2.45,depth:0}]);
   let r=row.at(-1);
   if(r.x+lx>1.55){row.push(r={z:r.z-r.depth-.12,x:-2.45,depth:0})}
   col={key,x:r.x+lx/2,z:r.z-lz/2,top:0,n:0};r.x+=lx+.1;r.depth=Math.max(r.depth,lz);
   heapRows.push(col)
  }
  const p=new T.Vector3(col.x,col.top+h/2,col.z);col.top+=h;col.n++;
  return {p,q:new T.Quaternion()}
 }
 view.queueDraft=(queue,basis)=>{
  const list=queue.filter(q=>!q.reverse&&!q.staging&&!q.park&&q.it?.in).map(q=>q.it);
  if(!list.length){arrange([]);return}
  arrange(list);heapRows=[];
  const positions=new Map(),bins=[];
  for(const [i,it] of list.entries()){
   const d=dims(it),a=d.du/200,b=d.dv/200,h=d.dw/200;
   const ref=pile[i],mesh=ref.mesh;
   // owner: everything chosen waits in a heap by the van until its turn
   const heap=heapSpot(it,d,ref.key);
   const side=it.port==='side',solo=oneWorker(it,d);
   const relay=solo&&!side&&Math.max(d.du,d.dv,d.dw)<=65&&Math.min(d.du,d.dv,d.dw)>=14;
   mesh.visible=false;
   const slot=relay?'parcel':side?'side':solo?'solo':'team';
   const q=basis(it);
   if(it.flip)q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI));
   mesh.quaternion.copy(q);
   if(side)mesh.position.set(.16,h,.8825+(solo?1.83:1.985)+b);
   else if(relay){
    // For a parcel hand-off retain the original upright dimensions.
    // Order each column from its top, before opening the next column.
    mesh.quaternion.identity();
    let bin=bins.at(-1);
    if(!bin||it.m!=='box'||it.fragile||bin.key!==ref.key||bin.top+it.H>139||
       bin.kg>it.topKg||bin.refs.length>=3){
     bin={key:ref.key,refs:[],top:0,kg:0,x:-5.54-(bins.length%3)*.87};
     bins.push(bin)
    }
    bin.refs.push(ref);bin.kg+=it.kg;bin.top+=it.H;
    mesh.position.set(bin.x,it.H/200,-1.08-it.W/200);
    for(const prev of bin.refs)if(prev!==ref)prev.mesh.position.y+=it.H/100;
   }else if(solo)mesh.position.set(-5.17-a,h,1.59+b);
   else mesh.position.set(-4.99-a,h,1.59+b);
   const key=relay?slot+'/'+mesh.position.x:side?'side':'wide';
   const entry={mesh,slot,key,it,index:i,bin:relay?bins.at(-1):null,heap,pick:null};
   dispatch.set(it.id,entry);
   if(!positions.has(key))positions.set(key,[]);
   positions.get(key).push(entry)
  }
  feed=[...positions.values()];
  // park every unit on the heap; display() moves the next one to its pickup spot
  for(const line of feed)for(const e of line){
   e.pick={p:e.mesh.position.clone(),q:e.mesh.quaternion.clone()};
   if(!e.bin){e.mesh.position.copy(e.heap.p);e.mesh.quaternion.copy(e.heap.q);e.mesh.visible=true}
  }
  display(0)
 };
 function toPick(e){if(e.pick){e.mesh.position.copy(e.pick.p);e.mesh.quaternion.copy(e.pick.q)}}
 let cursor=0;
 function display(limit){
  for(const line of feed){
   const next=line[0];
   if(!next||!next.bin&&next.index>limit)continue;
   toPick(next);next.mesh.visible=true;
   if(next.bin)for(const ref of line){
    if(ref.bin!==next.bin)break;
    ref.mesh.visible=true
   }
  }
 }
 view.nextDraft=state=>{
  if(feed.length&&state?.t>=(state.carryStop??state.boxStop))display(cursor+1)
 };
 const nextItem=it=>dispatch.get(it?.id);
 view.peekDraft=it=>nextItem(it)?.mesh.position.clone();
 view.takeDraft=(it,route)=>{
  const ref=nextItem(it);
  if(!ref)return null;
  toPick(ref);ref.mesh.visible=false;const pos=ref.mesh.position.clone();
  cursor=ref.index;dispatch.delete(it.id);
  for(const line of feed){
   const index=line.indexOf(ref);
   if(index!==-1)line.splice(index,1)
  }
  if(route.relay)return pos;
  // Models staged for an exceptional side-door route use that door's
  // own centre line. A rear team turns the lift in the open first.
  return {position:pos}
 };
 return ()=>!!current
}
