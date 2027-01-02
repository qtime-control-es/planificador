// Centimetres. The legacy swept-solid check can lift cargo over a floor
// obstruction. Require a connected carrying aisle as well, up to the near
// face of the load. No aisle is needed *through* its eventual support.
import {dims} from './space11.js?v=37';
import {tick18} from './clock18.js?v=37';
import {parts} from './shape11.js?v=37';
import {supportItems} from './rules11.js?v=37';
import {nextCycle} from './loading.js?v=37';
import {niche18} from './limits18.js?v=37';

const EPS=1e-6;
const intersect=(a,b)=>a[0]<=b[1]+EPS&&b[0]<=a[1]+EPS;
const world=(...xyz)=>xyz;
const frame=i=>i.o<2&&(i.form?.openBottom||i.def==='table');

// The centre of a square of side width+5 must be able to move from the
// opening to the unloading face. Inflate in BOTH directions: two staggered
// obstacles cannot be passed simply by switching lanes at a common corner.
// Every free transverse interval is connected within its longitudinal slab.
function aisle(it,d,prior,V,door){
 tick18(4,'aisle');
 const rear=door==='rear',p=rear?V.doorRear:V.doorSide;
 if(!p||(!rear&&p.side==='left'))return null;
 const {L,W,arches}=V.hold,depth=rear?L:W,span=rear?W:L;
 const width=(rear?d.dv:d.du)+5,r=width/2;
 const x=rear?it.u+d.du:it.v+d.dv,y=rear?it.v+d.dv/2:it.u+d.du/2;
 const lo=rear?(W-p.w)/2:(p.u0??0),hi=rear?lo+p.w:Math.min(lo+p.w,p.u1??L);
 if(width>hi-lo+EPS||d.dw>p.h+EPS&&!(rear&&it.def==='fridge'&&it.tiltDeg>0)&&!(it.bend18&&it.o>=4))return null;
 // At the sill the handler may stay outside. Only the final lateral slide
 // (at most an arm's reach) is delegated to the swept 3D placement test.
 const source=[Math.max(lo,0)+r,Math.min(hi,span)-r],goal=[y-30,y+30];
 const start=depth+r,end=x+r;
 const blocks=[],cuts=[start,end];
 function add(u,v,a,b){
  const left=(rear?u:v)-r,right=(rear?u+a:v+b)+r;
  if(right<=end+EPS||left>=start-EPS)return;
  const low=(rear?v:u)-r,high=(rear?v+b:u+a)+r;
  blocks.push({left,right,low,high});
  if(left>end+EPS)cuts.push(left);
  if(right<start-EPS)cuts.push(right);
 }
 if(V.arch&&arches<W){
  const {u0,u1}=V.arch,w=(W-arches)/2;
  add(u0,0,u1-u0,w);add(u0,W-w,u1-u0,w)
 }
 if(V.rearPost){
  const {depth:a,inset:b}=V.rearPost;
  add(L-a,0,a,b);add(L-a,W-b,a,b)
 }
 for(const z of prior){
  const q=dims(z);
  if((rear?z.u+q.du:z.v+q.dv)<=x+EPS)continue;
  // A short final push onto a protruding shelf is allowed only on the
  // actual support, never over an unrelated stack in front of the target.
  if(it.w>0&&(rear?z.u+q.du:z.v+q.dv)<=x+30+EPS&&
    (z.id===it.inside||z.id===it.nestedOn||supportItems(it,[z],dims).includes(z)))continue;
  for(const f of parts(z,dims))if(f.w<170-EPS)add(f.u,f.v,f.du,f.dv);
 }
 const proof={door,width};
 if(!blocks.length&&intersect(source,goal))return proof;
 blocks.sort((a,b)=>a.low-b.low||a.high-b.high);
 cuts.sort((a,b)=>b-a);
 let reachable=[source];
 for(let k=1;k<cuts.length;k++){
  if(cuts[k-1]-cuts[k]<EPS)continue;
  const mid=(cuts[k-1]+cuts[k])/2;
  const available=[];
  let edge=r;
  function gap(last){
   if(edge<=last+EPS){
    const interval=[edge,last];
    if(reachable.some(b=>intersect(b,interval)))available.push(interval)
   }
  }
  for(const b of blocks)if(mid>b.left&&mid<b.right){
   gap(b.low);edge=Math.max(edge,b.high);
   if(edge>span-r+EPS)break
  }
  gap(span-r);
  if(!available.length)return null;
  reachable=available
 }
 return reachable.some(a=>intersect(a,goal))?proof:null
}

export function route18(it,prior,V,{fast=false}={}){
 tick18(1.5,'route');
 if(!it?.in||!V?.hold)return null;
 const d=dims(it),{L,W,H}=V.hold;
 // A long piece for the niche is lifted over the load and slid in along the roof.
 if(niche18(it,d,V)){
  const present=prior.filter(b=>b.in&&b.trip===it.trip&&b.id!==it.id);
  return aisle(it,d,present.filter(b=>b.w+dims(b).dw>it.w-1e-6),V,'rear')
 }
 if(![it.u,it.v,it.w,d.du,d.dv,d.dw].every(Number.isFinite)||
    Math.min(d.du,d.dv,d.dw)<=0||Math.min(it.u,it.v,it.w)<-EPS||
    it.u+d.du>L+EPS||it.v+d.dv>W+EPS||it.w+d.dw>H+EPS)return null;
 const present=prior.filter(b=>b.in&&b.trip===it.trip&&b.id!==it.id);
 const rear=aisle(it,d,present,V,'rear');
 if(fast)return rear||aisle(it,d,present,V,'side');
 const side=!rear&&aisle(it,d,present,V,'side');
 if(!rear&&!side)return null;
 // supportCheck annotates its argument. Use a scratch copy, preserving the
 // caller's geometry and permissions while matching the actual replay code.
 const candidate={...it,port:rear?'rear':'side'};
 const cycle=nextCycle([{it:candidate,ent:{door:candidate.port}}],present.concat(candidate),V,dims,world);
 if(!cycle)return null;
 return cycle.route.door==='rear'?rear:side||aisle(it,d,present,V,'side')
}

// Try the existing order first when possible. Preserve every support and
// load the contents of open frames before the legs surround them. Fallback
// peels accessible items from the rear, with the rest already in position.
export function order18(placed,fixed=[],V){
 const pending=placed.filter(i=>i.in),all=fixed.concat(pending);
 const after=new Map(pending.map(i=>[i,new Set()]));
 const used=new Map(pending.map(i=>[i,0]));
 function before(a,b){
  if(!a||!b||a===b||!after.has(a)||!after.has(b)||after.get(a).has(b))return;
  after.get(a).add(b);used.set(b,used.get(b)+1)
 }
 const byId=new Map(pending.map(i=>[i.id,i]));
 for(const item of pending){
  if(item.w>0)for(const base of supportItems(item,all,dims))before(base,item);
  before(byId.get(item.inside),item);before(item,byId.get(item.underFrame));
  if(!frame(item))continue;
  const d=dims(item);
  for(const other of pending){
   if(other===item||other.trip!==item.trip||other.inside===item.id)continue;
   const s=dims(other);
   if(other.u>=item.u-EPS&&other.u+s.du<=item.u+d.du+EPS&&
      other.v>=item.v-EPS&&other.v+s.dv<=item.v+d.dv+EPS&&
      other.w>=item.w-EPS&&other.w+s.dw<item.w+d.dw-EPS)before(other,item)
  }
 }
 const preferred=[],remaining=new Set(pending);
 while(remaining.size){
  const ready=pending.find(i=>remaining.has(i)&&!used.get(i));
  if(!ready)return null;
  preferred.push(ready);remaining.delete(ready);
  for(const j of after.get(ready))used.set(j,used.get(j)-1)
 }
 function finish(list){
  let rank=fixed.reduce((v,b)=>Math.max(v,b.loadRank||0),0);
  const result=[];
  for(const [it,proof] of list){it.port=proof.door;it.loadRank=++rank;result.push(it)}
  return result.concat(placed.filter(i=>!i.in))
 }
 const prior=fixed.slice(),valid=[];
 for(const it of preferred){
  const proof=route18(it,prior,V);
  if(!proof)break;
  prior.push(it);valid.push([it,proof])
 }
 if(valid.length===pending.length)return finish(valid);
 const tail=it=>it.u+dims(it).du;
 const candidates=pending.slice().sort((a,b)=>b.trip-a.trip||tail(b)-tail(a)||b.w-a.w);
 const left=new Set(candidates),reverse=[];
 let attempts=3*pending.length+16;
 while(left.size){
  let found=false;
  const present=fixed.concat([...left]);
  for(const item of left){
   if([...after.get(item)].some(i=>left.has(i)))continue;
   if(--attempts<0)return null;
   const proof=route18(item,present,V);
   if(!proof)continue;
   reverse.push([item,proof]);left.delete(item);found=true;break
  }
  if(!found)return null
 }
 return finish(reverse.reverse())
}
