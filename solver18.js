// Deterministic loading search. No product lists, preset coordinates or
// wall-clock based selection. An interrupted search never approves a plan.
import {normalize18,dismantle18,materialUnits18} from './materials18.js?v=44';
import {now18,COUNT18,tick18} from './clock18.js?v=44';
import {dims} from './space11.js?v=44';
import {profile,seatProfile} from './shape11.js?v=44';
import {furnitureVoids} from './forms11.js?v=44';
import {hold18,orientations,topLimit} from './rules11.js?v=44';
import {body18,clear18,gap18,inset18,limits18,mass18,reserve18,reserveF18,consent18,stable18,pad18,tilt18,check18,niche18,EPS,wall} from './limits18.js?v=44';
import {route18,order18} from './access18.js?v=44';
import {strapPlan} from './strapplan17.js?v=44';
import {rowPlan18,mixedRows18,mixedRows2,certify18} from './rows18.js?v=44';
import {dense28} from './dense28.js?v=44';
import {box90} from './box90.js?v=44';
import {fill18} from './filler18.js?v=44';
import {pack20,runOnce20} from './packer20.js?v=44';

const round=n=>Math.round(n*1e5)/1e5;
const sum=(list,f)=>list.reduce((s,i)=>s+f(i),0);
const volume=i=>i.volumeCm3??i.L*i.W*i.H;
const source=i=>i.parentId??i.id;
const byRank=(a,b)=>(a.loadRank||0)-(b.loadRank||0);
const fresh=i=>({...i,in:true,o:0,trip:1,u:0,v:0,w:0,inside:null,underFrame:null,closedInside:false,
 nestedOn:null,mirror:false,flip:false,tiltDeg:0,loadRank:undefined,bedding18:0,consents:[]});
function seed18(items){
 let x=0x811c9dc5;
 for(const s of items.map(i=>[i.def,i.kind,i.L,i.W,i.H,i.kg,i.fragile].join('/')).sort())
  for(let k=0;k<s.length;k++)x=Math.imul(x^s.charCodeAt(k),16777619);
 return n=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return Math.floor(x*n/4294967296)}
}
export function permissions(c,req,extra=c.ask){
 let n=extra.size;
 for(const q of req){
  if(c.ban.has(q.key))return false;
  if(!c.yes.has(q.key)&&!extra.has(q.key))n++
 }
 return n<=c.maxAsk
}
export function confirm(c,i,req){
 i.consents=req.map(q=>q.key);
 for(const q of req)if(!c.yes.has(q.key)&&!c.ask.has(q.key))c.ask.set(q.key,q)
}
export function candidates(i,V){
 const {L,W,H}=V.hold,seen=new Set(),out=[];
 for(const o of orientations(i)){
  let article=i;
  if(i.kind==='sheet'&&o===2){
   // Enclose a 3 degree lean in an outward-rounded rigid sweep. Retain
   // nominal volume and mass; adjacent cargo cannot enter the wedge.
   const angle=3*Math.PI/180;
   article={...i,W:Math.ceil(10*(i.W*Math.cos(angle)+i.H*Math.sin(angle)))/10,
    H:Math.ceil(10*(i.W*Math.sin(angle)+i.H*Math.cos(angle)))/10,lean18:3,
    origin18:i.origin18||{...i,def:i.sourceDef||i.def},parentId:i.id}
  }
  const d=dims(article,o);
  const reach=i.kind==='long'&&V.niche?V.niche.depth:0;
  if(d.du>L-6+reach+EPS||d.dv>W-6+EPS||d.dw>H-3+EPS)continue;
  if(!(d.dv+5<=V.doorRear.w+EPS&&(d.dw<=V.doorRear.h+EPS||i.def==='fridge'||i.bend18&&o>=4))&&
     !(V.doorSide&&d.du+5<=V.doorSide.w+EPS&&d.dw<=V.doorSide.h+EPS))continue;
  const key=i.form||i.interlock||i.askOrientations?.[o]?o:[d.du,d.dv,d.dw].join(',');
  if(seen.has(key))continue;
  seen.add(key);out.push({i:article,o,...d})
 }
 return out
}
function score(c,i,d,u,v,w){
 const {V,m,mode}=c,{W}=V.hold;
 const tail=u+d.du,mid=v+d.dv/2,x=u+d.du/2;
 const moment=m.moment+i.kg*(mid*2/W-1);
 const next=m.kg+i.kg,remain=c.total-next;
 const excess=Math.max(0,Math.abs(moment)-.3*c.total-.70*remain);
 const side=Math.min(v,W-v-d.dv);
 const penalty=excess*15000/(next||1);
 const T=globalThis.__T19||{};
 const slack=(T.slack??c.slack??0)*remain;
 const balance=Math.max(0,Math.abs(moment)-slack)*((mode%3===0?95:42)/Math.max(next,1));
 const stack=i.kind==='box'||i.kind==='sack'||i.kind==='block';
 const height=stack?(mode%4===1?1.05:mode%4===2?.12:.35):i.kg>35?1.6:.65;
 const axis=V.axle.maxF-reserveF18(V)-m.F-i.kg*(1-(V.scene.xf-V.scene.x0+x/100)/(V.scene.xf-V.scene.xr));
 const f=i.kind==='block'||i.kind==='sack';
 const target=round((V.scene.x0-V.scene.xr)*100);
 const inArch=V.arch&&u>=V.arch.u0-3&&u+d.du<=V.arch.u1+3;
 const rearPenalty=inArch&&w+d.dw<90&&f&&c.total>700?430:0;
 const frontLimit=(V.axle.maxF-V.axle.emptyF-reserveF18(V))*.9;
 const minCentre=((1-frontLimit/c.total)*(V.scene.xf-V.scene.xr)-V.scene.xf+V.scene.x0)*100;
 const dense=f&&c.total>700&&mode%3===1?Math.abs(x-minCentre)*3:0;
 const nearAxle=f?(mode%3===1?1.5:.25)*Math.min(x,Math.abs(x-target)):0;
 return penalty+dense+rearPenalty+balance+Math.max(0,-axis)*100+nearAxle+
  tail*(mode%4===3?.5:1)+Math.max(0,tail-m.tail)*.44+(w+d.dw/2)*height+
  (w&&!stack&&i.kind!=='filler'?15:0)+Math.min(40,side)*(mode%3===0?.17:.75)+
  (stack?0:Math.min(T.sideCap??80,side)*(T.side??1))
}
export function offer(c,it,d,earlier=[],base=0){
 const bodies=earlier.length?c.bodies.concat(earlier.map(body18)):c.bodies;
 const prior=earlier.length?c.prior.concat(earlier):c.prior;
 if(!limits18(it,d,c.V)||!clear18(body18(it),bodies)||!tilt18(it,prior,c.V)||!stable18(it,prior,c.V))return null;
 if(it.inside){
  const frame=prior.find(x=>x.id===it.inside);
  if(frame?.form?.openBottom&&frame.o<2&&!c.fixed.has(frame.id)){
   it.underFrame=it.inside;it.inside=null
  }
 }
 const req=consent18(it,prior);
 if(!permissions(c,req))return null;
 const obstacle=it.underFrame?prior.filter(x=>x.id!==it.underFrame):prior;
 const T=globalThis.__T19||{};
 if((c.strict||T.allRoute)&&!route18(it,obstacle,c.V,{fast:!T.full}))return null;
 const cost=req.filter(q=>!c.ask.has(q.key)&&!c.yes.has(q.key)).length;
 return {it,req,score:base+cost*(c.mode%3===0?5:85)}
}
function choose(c,item){
 tick18(150,'choose');
 const {V,bodies}=c,{L,W,H}=V.hold,arch=V.arch;
 const poses=candidates(item,V),short=[];
 const alternative=c.move?.id===item.id;
 let serial=0;
 function retain(r){
  if(!r)return;
  r.seq=serial++;
  const n=short.findIndex(b=>r.score<b.score-EPS);
  if(n<0)short.push(r);else short.splice(n,0,r);
  if(short.length>7)short.pop()
 }
 for(const d of poses){
  const {i,o,du,dv,dw}=d;
  const P=new Map();
  const move=alternative&&c.move.o===o?-105:0;
  // On a minimum-footprint pass, stand chairs on their feet and keep
  // wall-supported objects parallel to the long side of the van.
  const compact=c.mode===14?(i.form?.feet&&o<2?-150:0)+
    (i.kind==='box'&&du*dv===Math.min(i.L*i.W,i.L*i.H,i.W*i.H)?-170:0)+
    (i.wallOnly&&o===0?-160:0):0;
  const bias=move+compact+(i.def==='mattress'&&o>=2?32:0);
  function point(u,v,w=0,bonus=0,bedding18=0,other=null){
   tick18(.17,'point');
   u=round(u);v=round(v);w=round(w);
   if(v<wall-EPS||u<wall-EPS||u+du>L-wall+EPS||v+dv>W-wall+EPS||w+dw>H-wall+EPS)return;
   const s=score(c,i,d,u,v,w)+bias+bonus;
   const key=u+'_'+v+'_'+w+(other?.flip?'f':'');
   if(!P.has(key)||P.get(key).s>s)P.set(key,{u,v,w,s,bedding18,other})
  }
  const xs=new Set([wall]),ys=new Set(),cx=(W-dv)/2;
  const target=(V.scene.x0-V.scene.xr)*100;
  if(i.kind==='block'||i.kind==='sack'||i.kind==='liquid')for(const {u} of c.rings)xs.add(round(Math.max(wall,Math.min(u-du/2,L-wall-du))));
  if(item.kg>120||i.kind==='block'||i.kind==='sack'||c.total>725){
   xs.add(Math.min(L-du-wall,Math.max(wall,target-du/2)));
   // Minimum shift to satisfy the front axle if this column holds most mass.
   xs.add(Math.max(wall,Math.ceil(((V.scene.xf-V.scene.xr)*(1-(V.axle.maxF-V.axle.emptyF-reserveF18(V))/c.total)-(V.scene.xf-V.scene.x0))*100-du/2)))
  }
  if(arch)xs.add(arch.u1+wall);
  for(const b of bodies){
   const g=gap18(i,b.i),pad=pad18(i,b.i);
   xs.add(round(b.u+b.du+g));
   const left=b.v-dv-g,right=b.v+b.dv+g;
   if(left>=wall-EPS)ys.add(round(left));
   if(right+dv<=W-wall+EPS)ys.add(round(right));
   point(b.u,left);point(b.u,right);
   if(!i.floorOnly&&(!i.lowFlat||i.kind==="panel"&&o<2&&b.i.kind==="panel"&&b.i.o<2)&&topLimit(b.i)>0){
    const z=b.w+b.dw+pad;
    if(z+dw<=H-wall+EPS){
     point(b.u,b.v,z,-7,pad);
     point(b.u+b.du-du,b.v+b.dv-dv,z,-6,pad);
     point(b.u,b.v+b.dv-dv,z,-4,pad);
     if(b.du>du+10||b.dv>dv+10){
      point(b.u+(b.du-du)/2,b.v+(b.dv-dv)/2,z,0,pad);
      for(const a of bodies)if(Math.abs(a.w-z)<EPS){
       point(a.u+a.du+gap18(i,a.i),b.v,z,-4,pad);
       point(b.u,a.v+a.dv+gap18(i,a.i),z,-4,pad)
      }
     }
    }
    if(o===0&&seatProfile(i)&&seatProfile(b.i)&&b.i.o===0&&!b.i.flip){
     point(b.u,b.v,b.w+profile(b.i).arm+pad,-180,pad,{flip:true,nestedOn:b.i.id,mirror:!b.i.mirror})
    }
   }
   if(i.kg<=20&&!i.fragile&&!i.floorOnly&&!i.lowFlat){
    if(b.i.form&&b.i.o<4){
     for(const p of furnitureVoids(b.i)){
      if(du+2*g>p.du+EPS||dv+2*g>p.dv+EPS||dw+g>p.dw+EPS)continue;
      point(p.u+g,p.v+g,p.w,-120);point(p.u+p.du-g-du,p.v+g,p.w,-100);
      for(const a of bodies)if(a.u>=p.u&&a.u<p.u+p.du){
       point(a.u+a.du+gap18(i,a.i),p.v+g,p.w,-115)
      }
     }
    }
    if(seatProfile(b.i)&&b.i.o===0&&!b.i.flip){
     const {seat,back,width}=profile(b.i);
     point(b.u+width+g,b.v+back+g,b.w+seat,-140);
     point(b.u+b.du-width-du-g,b.v+back+g,b.w+seat,-128)
    }
    for(const f of b.faces)if(b.faces.length>1&&f.du>=du&&f.dv>=dv){
     point(f.u+g,f.v+g,f.w+f.dw+pad,-65,pad)
    }
   }
  }
  for(const u of xs){
   if(u+du>L-wall+EPS)continue;
   const m=inset18(V,u,0,d),edge=W-dv-m;
   point(u,m);point(u,edge);
   // Reserve a continuous strip for long pieces crossing the arch.
   if(c.mode!==2&&c.mode!==15)for(const size of c.channels){
    point(u,size);point(u,W-size-dv)
   }
   if(c.mode%4===1||c.total-c.m.kg-i.kg<Math.max(i.kg,.001)||i.wallOnly||i.kind==='panel'||i.kg>100){
    point(u,cx);
    if(i.kg)point(u,Math.min(edge,Math.max(m,cx-c.m.moment*W/(2*i.kg))))
   }
   for(const v of ys)point(u,v)
  }
  let tested=0;
  for(const p of [...P.values()].sort((a,b)=>a.s-b.s)){
   if(short.length>=7&&p.s>short[6].score+EPS)break;
   const it={...i,o,u:p.u,v:p.v,w:p.w,bedding18:p.bedding18,...p.other};
   if(it.lean18)it.lean18*=it.v<cx?-1:1;
   const r=offer(c,it,d,[],p.s);
   if(r){retain(r);if(++tested>=5)break}
  }
 }
 if(!short.length)return null;
 const k=alternative?Math.min(short.length-1,c.move.offset):0;
 return short[k]||short[0]
}

function trial(order,fixed,env,mode,move){
 const prior=fixed.slice(),ask=new Map(),bodies=prior.map(body18);
 const c={...env,mode,move,prior,bodies,ask,fixed:new Set(fixed.map(i=>i.id)),
  m:mass18(prior,env.V),strict:mode%4===0||mode%4===3};
 const append=(it,req)=>{
  confirm(c,it,req||consent18(it,prior));
  bodies.push(body18(it));prior.push(it);
  c.m=mass18(prior,c.V)
 };
 for(const item of order){
  if(item.kind==='filler'){
   const pieces=fill18(item,prior,c.V,(it,earlier)=>offer(c,it,dims(it),earlier,score(c,it,dims(it),it.u,it.v,it.w)));
   if(!pieces){if(c.skip)continue;break}
   for(const p of pieces)append(p)
  }else{
   const solution=choose(c,item);
   if(!solution){if(c.skip)continue;break}
   append(solution.it,solution.req)
  }
 }
 const load=prior.slice(fixed.length),m=c.m;
 const count=new Set(load.map(source)).size;
 const full=load.length>=order.length&&order.every(i=>load.some(j=>j.id===i.id));
 const merit=count*1000000+load.length*1000-(c.ask.size*4500+m.cgX+m.cgZ*2+m.tail+200*m.balance);
 if(!full||!m.ok)return {merit:merit-(!m.ok?180000+100000*m.balance:0),load};
 return validate18(load,fixed,c,merit)
}
// Final acceptance of a complete load: loading order, every placement
// re-checked in that order, questions within the limit, straps.
export function validate18(load,fixed,c,merit){
 const m=c.m,ask=c.ask;
 const sorted=order18(load,fixed,c.V);
 if(!sorted){if(globalThis.process?.env?.DBG)console.log('V: no order');return {merit:merit+50000,load}}
 const check=fixed.slice(),bs=fixed.map(body18);
 ask.clear();
 for(const i of sorted){
  if(!check18(i,check,c.V,bs)){if(globalThis.process?.env?.DBG)console.log('V: check',i.name,i.o,i.u,i.v,i.w);return {merit,load}}
  const req=consent18(i,check);
  if(!permissions(c,req)){if(globalThis.process?.env?.DBG)console.log('V: perm',i.name,JSON.stringify(req));return {merit,load}}
  confirm(c,i,req);check.push(i);bs.push(body18(i))
 }
 const ties=strapPlan(check,c.V,dims);
 // Light, low articles may be wedged by the load and the nearest strap.
 // Heavy, tall, fragile and long ones must each have their own strap.
 const must=id=>{const x=check.find(i=>i.id===id);if(!x)return true;const d=dims(x);
  if(niche18(x,d,c.V))return false; // hung under the roof, tied where it hangs
  return x.kg>25||d.dw>120||x.fragile||x.def==='tv'||['liquid','pallet','sheet','long'].includes(x.kind)};
 // owner: no straps; the customer secures the load (warned after loading)
 const unbound=[];void must;
 for(const i of sorted){
  const info=ties.info(i.id);
  i.tie18=info.numbers;
 }
 if(unbound.length)return {merit:merit+300000-5000*unbound.length,load};
 const questions=[...ask.values()];
 const cost=m.cgX+m.cgZ*1.4+m.tail*.7+240*m.balance+unbound.length*320+
  questions.length*1050+load.filter(i=>i.kind==='panel').length*12;
 return {merit:1e10-cost,load,valid:true,ordered:sorted,m,questions,unbound}
}
const ranks=[
 i=>volume(i),i=>i.H,i=>i.L*i.W,i=>Math.max(i.L,i.W,i.H),i=>i.kg,
 i=>i.wallOnly||i.kind==='long'||i.kind==='sheet'||i.kind==='panel'?1e8+volume(i):volume(i),
 i=>i.kg+Math.max(i.L,i.W,i.H)*2+(i.form?.openBottom?900:0)
];
function variations(pieces,env){
 const choices=[[]],allowed=new Map();
 for(const i of pieces){
  const key='disassemble18-'+i.def;
  if(env.ban.has(key)||!env.yes.has(key)&&!env.maxAsk)continue;
  const parts=dismantle18(i,env.V).map(fresh);
  if(!parts.length)continue;
  for(const p of parts)p.origin18=i.origin18||{...i,in:false,def:i.sourceDef||i.def};
  allowed.set(i.id,parts)
 }
 const mandatory=pieces.filter(i=>allowed.has(i.id)&&!candidates(i,env.V).length).map(i=>i.id);
 if(mandatory.length)choices[0]=mandatory;
 const optional=[...allowed.keys()].filter(id=>!mandatory.includes(id));
 for(const id of optional.slice(0,4))choices.push(mandatory.concat(id));
 if(optional.length>1)choices.push([...allowed.keys()]);
 return choices.map(ids=>pieces.flatMap(i=>ids.includes(i.id)?allowed.get(i.id):[i]))
}
let deadline19=Infinity;
const late19=()=>now18()>deadline19;
function search(pieces,fixed,env,budget){
 const variants=variations(pieces,env),random=seed18(pieces.concat(fixed));
 let best=null,leader=null,trials=0,stale=0;
 const seen=new Set();
 function run(order,mode,move){
  const key=mode+'|'+order.map(i=>i.id).join(',')+'|'+(move?JSON.stringify(move):'');
  if(seen.has(key)||(best&&late19()))return;
  seen.add(key);
  const result=trial(order,fixed,env,mode,move);
  trials++;
  if(!leader||result.merit>leader.merit)leader={order,mode,...result};
  if(result.valid&&(!best||result.merit>best.merit)){best=leader;stale=0}else stale++
 }
 for(let j=0;j<ranks.length&&trials<budget;j++){
  const rank=ranks[j];
  for(const v of variants){
   if(trials>=budget)break;
   const order=v.slice().sort((a,b)=>Number(a.kind==='filler')-Number(b.kind==='filler')||rank(b)-rank(a)||a.id-b.id);
   run(order,j)
  }
 }
 if(pieces.some(i=>i.form?.feet||i.wallOnly))for(const v of variants){
  if(trials<budget)run(v.slice().sort((a,b)=>b.kg-a.kg||a.id-b.id),14)
 }
 if(env.channels.length)for(const v of variants){
  if(trials<budget)run(v.slice().sort((a,b)=>b.L*b.W-a.L*a.W||a.id-b.id),15)
 }
 // Separate best-improvement passes: change the order, a rotation or a
 // corner. Seeds depend on the selection, never on CPU speed or session.
 for(let k=0;k<budget*2&&trials<budget&&leader&&!late19();k++){
  if(best&&stale>=6)break;
  const other=k%5===4,order=(other?variants[random(variants.length)]:leader.order).slice();
  if(!order.length)break;
  const idx=random(Math.min(order.length,leader.load.length+1)),at=order[idx];
  let move=null,mode=other?random(12):leader.mode;
  if(k%3===0||other){
   const j=random(order.length);
   [order[idx],order[j]]=[order[j],at];
   if(order.length===1||j===idx)mode=random(12)
  }else{
   const os=orientations(at);
   move={id:at.id,o:k%3===1?os[random(os.length)]:-1,offset:k%3===1?0:1+random(5)}
  }
  run(order,mode,move)
 }
 return {best,trials}
}
// Nothing fits in one trip: load the largest subset that passes every
// check and leave the rest outside, named, instead of loading nothing.
function partial19(pieces,before,env,budget){
 if(pieces.length<2)return null;
 const step=Math.max(30,Math.min(60,Math.ceil(budget/3)));
 const kind=i=>[i.def,i.L,i.W,i.H,i.kg].join('/');
 // First leave out a single article, the smallest that makes it fit.
 const types=[...new Map(pieces.map(i=>[kind(i),i])).values()].sort((a,b)=>volume(a)-volume(b)||a.id-b.id);
 for(const one of types.slice(0,7)){
  if(late19())break;
  const last=pieces.filter(i=>kind(i)===kind(one)).pop();
  const kept=pieces.filter(i=>i!==last);
  const r=search(kept,before,env,Math.max(step,budget));
  if(r.best)return {best:r.best,dropped:[last]};
  const r2=!late19()&&search(kept,before,{...env,slack:.5},step);
  if(r2&&r2.best)return {best:r2.best,dropped:[last]}
 }
 const sorts=[i=>volume(i),i=>i.kg,i=>Math.max(i.L,i.W,i.H),i=>i.L*i.W];
 let pick=null;
 for(const rank of sorts)for(const mode of [0,3,2]){
  const order=pieces.slice().sort((a,b)=>rank(b)-rank(a)||a.id-b.id);
  const t=trial(order,before,{...env,skip:true},mode);
  const ids=new Set(t.load.map(source));
  const kept=pieces.filter(i=>ids.has(i.id));
  const value=sum(kept,volume)+kept.length;
  if(kept.length&&kept.length<pieces.length&&(!pick||value>pick.value))pick={value,kept}
 }
 const grown=grow19(pieces,before,env);
 if(!pick)return grown;
 let kept=pick.kept;
 const loaded=g=>g?new Set(g.best.ordered.map(source)).size*1e7+sum(g.best.ordered,volume):0;
 for(let k=0;k<4&&kept.length&&!late19();k++){
  const r=search(kept,before,env,step);
  if(r.best){
   const found={best:r.best,dropped:pieces.filter(i=>!kept.includes(i))};
   return loaded(found)>=loaded(grown)?found:grown
  }
  // Leave out the bulkiest article: more of the user's things stay in.
  const big=kept.slice().sort((a,b)=>volume(b)-volume(a)||b.id-a.id)[0];
  kept=kept.filter(i=>i!==big)
 }
 return grown
}
// Add articles one at a time to an already validated load, exactly as the
// planner does when the user adds items later. Every step passes the full
// route, support and mass checks, so the result is always loadable.
function grow19(pieces,before,env){
 const a=grow19once(pieces,before,env,(a,b)=>volume(b)-volume(a)||b.kg-a.kg||a.id-b.id);
 const b=grow19once(pieces,before,env,(a,b)=>b.L*b.W-a.L*a.W||volume(b)-volume(a)||a.id-b.id);
 const v=g=>g?new Set(g.best.ordered.map(source)).size*1e7+sum(g.best.ordered,volume):0;
 return v(b)>v(a)?b:a
}
function grow19once(pieces,before,env,sorter){
 let cur=before.slice(),best=null;
 const asked=new Map(),dropped=[];
 const order=pieces.slice().sort(sorter);
 for(const item of order){
  const e={...env,yes:new Set([...env.yes,...asked.keys()]),maxAsk:Math.max(0,env.maxAsk-asked.size)};
  const r=search([item],cur,e,8);
  if(!r.best){dropped.push(item);continue}
  for(const q of r.best.questions)asked.set(q.key,q);
  cur=cur.concat(r.best.ordered);best=r.best
 }
 const load=cur.slice(before.length);
 if(!best||!load.length)return null;
 const ties=strapPlan(cur,env.V,dims);
 for(const i of load)i.tie18=ties.info(i.id).numbers;
 return {best:{ordered:load,questions:[...asked.values()],m:mass18(cur,env.V),unbound:[]},dropped}
}
export function prep18(added,V){
 const list=[];let id=Math.max(0,...added.map(i=>i.id||0))+1;
 for(const x of added){
  if(x.areaM2!=null||x.quantity!=null||x.qty!=null||x.count!=null){
   const more=materialUnits18(x,V,{startId:id});
   if(x.id&&more.length)more[0].id=x.id;
   id+=more.length;list.push(...more)
  }else{
   const i=normalize18({...x,id:x.id??id++},V);
   if(i.sourceDef==='own'&&i.def!=='own'&&!i.origin18)i.origin18={...x,id:i.id,def:'own'};
   list.push(i)
  }
 }
 return list.map(fresh)
}
// v28, movers' trick for three sofas: two lie face down side by side at the cab
// (their backs make one flat top), the third stands upright on them.
const bendable18=list=>list.map(i=>i.bend18&&!(i.allowed||[]).includes(4)?{...i,allowed:[...new Set([...(i.allowed||[0,1,2,3]),4,5])]}:i);
function sofaBlock18(pieces,env,V){
 const sofas=pieces.filter(i=>i.def==='sofa'&&seatProfile(i)).sort((a,b)=>b.L-a.L||a.id-b.id);
 if(sofas.length<3)return null;
 const [a,b,c]=sofas,prior=[],qs=new Map();
 const place=(it,o,mirror,u,v,w)=>{
  const x={...it,o,mirror,flip:false,u,v,w,in:true,trip:1,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,bedding18:0,consents:[],loadRank:prior.length+1};
  if(!check18(x,prior,V)){if(globalThis.process?.env?.DBG)console.log('sofaBlock check',it.id,o,u,v,w);return false}
  for(const r of consent18(x,prior)){if(env.ban.has(r.key))return false;if(!env.yes.has(r.key))qs.set(r.key,r)}
  let route=route18(x,prior,V);
  // the second sofa goes in beside the first one turned by a degree or two: it
  // passes the rear pillar only a few cm away from its place
  if(!route&&prior.length===1&&w<EPS&&V.rearPost&&route18(x,[],V)){
   const d=dims(x),need=Math.max(x.v+d.dv-(V.hold.W-V.rearPost.inset),V.rearPost.inset-x.v);
   if(need>0&&need/d.du<=Math.tan(3*Math.PI/180)){route={door:'rear',yaw18:need};x.yaw18=need}
  }
  if(!route){if(globalThis.process?.env?.DBG)console.log('sofaBlock route',it.id);return false}
  x.port=route.door;prior.push(x);return true
 };
 const da=dims({...a,o:2}),db=dims({...b,o:2}),v1=inset18(V,wall,0,da);
 if(!place(a,2,true,wall,v1,0)||!place(b,2,true,wall,v1+da.dv+gap18(a,b),0))return null;
 const top=Math.max(da.dw,db.dw),dc=dims({...c,o:0});
 if(!place(c,0,false,wall,(V.hold.W-dc.dv)/2,top))return null;
 if(qs.size>env.maxAsk)return null;
 return {prior,questions:[...qs.values()]}
}
// Each trip must pass the very same search and route checks. Never infer
// that half a manifest fits just because half its mass is permitted.
// Boxes only: rows of columns (rows18) or shelves across the width (box90);
// every proposal passes the same checks; the fuller one wins.
function boxes18(pieces,V,start,fixed=[]){
 let best=mixedRows2(pieces,V,start==null?{}:{start,fixed});
 // with a heavy load an empty strip at the cab moves weight off the front axle
 if(pieces.length>=2&&pieces.every(i=>i.kind==='box'))for(const s0 of start==null&&sum(pieces,i=>i.kg)>V.payload*.75?[wall,25,50]:[start??wall])for(const plan of box90(pieces,V,s0)){
  const c=certify18(plan.map((i,k)=>({...i,loadRank:k+1,flip:false,mirror:false,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,bedding18:0,consents:[]})),V,fixed);
  if(c&&(!best||c.count>best.count||c.count===best.count&&sum(c.ordered,volume)>sum(best.ordered,volume)))best=c
 }
 // v28: dense rows of identical cartons (columns turned within a row, tops of the arches).
 // A heavy load starts further from the cab so that the axles stay within their limits.
 if(pieces.length>=2){
  const heavy=start==null&&sum(pieces,i=>i.kg)>V.payload*.5;
  const starts=start!=null?[start]:heavy?Array.from({length:Math.floor((V.hold.L-wall)/10)},(_,k)=>wall+10*k):[wall];
  for(const [plan] of dense28(pieces,V,starts)){
   if(!plan?.length||best&&plan.length<=best.count)continue;
   const c=certify18(plan.map((i,k)=>({...i,loadRank:k+1,flip:false,mirror:false,tiltDeg:0,inside:null,nestedOn:null,underFrame:null,closedInside:false,bedding18:0,consents:[]})),V,fixed);
   if(c&&(!best||c.count>best.count||c.count===best.count&&sum(c.ordered,volume)>sum(best.ordered,volume)))best=c;
   if(best&&best.count>=pieces.length)break
  }
 }
 return best
}
function separate18(pieces,V,options,reason,capacity){
 const n=pieces.length;
 if(n<2||n>200||options.singleTripOnly)return null;
 const total=sum(pieces,i=>i.kg);
 if(total>2*Math.min(V.payload,V.mass.gvw-V.mass.kerb)+EPS)return null;
 const splits=[],byWeight=[[],[]],kg=[0,0],same=pieces.every(i=>i.kind===pieces[0].kind&&i.L===pieces[0].L&&i.W===pieces[0].W&&i.H===pieces[0].H&&i.kg===pieces[0].kg);
 for(const i of pieces.slice().sort((a,b)=>b.kg-a.kg||a.id-b.id)){
  const k=kg[0]<=kg[1]?0:1;byWeight[k].push(i);kg[k]+=i.kg
 }
 // owner: the first trip as full as it can be, the rest goes on the second
 // take the most volume per kg up to the payload and check that it all fits
 if(pieces.every(i=>i.kind==='box'||i.kind==='sack')){
  const pool=pieces.slice().sort((a,b)=>volume(b)/Math.max(b.kg,.1)-volume(a)/Math.max(a.kg,.1)||a.id-b.id);
  let take=[],w=0;
  for(const i of pool){if(w+i.kg>V.payload+EPS)break;take.push(i);w+=i.kg}
  for(let k=0;k<10&&take.length>=n/2;k++){
   const mix=boxes18(take,V);
   if(mix&&mix.count===take.length){const ids=new Set(take.map(i=>i.id));splits.push([take,pieces.filter(i=>!ids.has(i.id))]);break}
   take=take.slice(0,mix?.count>=n/2&&mix.count<take.length?mix.count:Math.floor(take.length*.95))
  }
 }
 // v28.2: any identical things (tile packs, blocks...): the first trip full up to the payload
 else if(same){
  let take=pieces.slice().sort((a,b)=>a.id-b.id),w=0;
  take=take.filter(i=>(w+=i.kg)<=Math.min(V.payload,V.mass.gvw-V.mass.kerb)+EPS);
  for(let k=0;k<6&&take.length>n/2;k++){
   const p=calculateRaw({added:take,V,options:{...options,singleTripOnly:true,maxTrials:12}});
   const inn=(p.ordered||[]).filter(i=>i.in!==false).length;
   if(p.ordered?.length&&inn===take.length){const ids=new Set(take.map(i=>i.id));splits.unshift([take,pieces.filter(i=>!ids.has(i.id))]);break}
   take=take.slice(0,Math.max(Math.ceil(n/2),Math.min(inn,Math.floor(take.length*.95))))
  }
 }
 splits.push(byWeight);
 if(!same&&n<=24){
  const random=seed18(pieces);
  // Preserve contiguous groups (e.g. a saved room) as well as a
  // weight-balanced cut and a few shuffled partitions.
  const cut=Math.ceil(n/2);
  splits.push([pieces.slice(0,cut),pieces.slice(cut)]);
  // Try actual group boundaries as well as a half cut. Repeated long
  // articles can travel together, leaving an independent lane for a
  // different load on the other trip. Keep the expensive cases bounded.
  const adjustable=pieces.filter(i=>dismantle18(i,V).length).length;
  const extra=n<=18&&adjustable<=1;
  for(let j=0;j<(extra?14:3);j++){
   const pair=[[],[]];
   for(const item of pieces)pair[random(2)].push(item);
   splits.push(pair)
  }
  const cuts=pieces.map((p,k)=>k>0&&p.def!==pieces[k-1].def&&
    Math.max(p.L,p.W,p.H)>V.hold.W?k:0).filter(Boolean);
  for(const k of cuts.slice(0,3))splits.push([pieces.slice(0,k),pieces.slice(k)])
 }
 let trials=0;
 for(const pair of splits){
  if(pair.some(batch=>!batch.length||sum(batch,i=>i.kg)>V.payload+EPS))continue;
  const plans=[],questions=new Map();
  for(const batch of pair){
   const p=calculateRaw({added:batch,V,options:{...options,singleTripOnly:true,maxTrials:12}});
   trials+=p.trials;
   if(!p.ordered?.length||p.ordered.some(i=>!i.in))break;
   for(const q of p.questions)questions.set(q.key,q);
   plans.push(p)
  }
  if(plans.length!==2||questions.size>Math.min(options.askLimit??3,3-asked18(options.denied)-asked18(options.approved)))continue;
  const ordered=plans.flatMap((p,k)=>p.ordered.map(i=>({...i,trip:k+1,reason})));
  return {ordered,reason,trials,questions:[...questions.values()],metrics18:{kg:total,volumePct:100*sum(ordered,volume)/capacity,unsecured:[],trips:plans.map(p=>p.metrics18)}}
 }
 return null
}
// Chairs travel in stacks of up to four: the 2nd upside down on the seat of the
// 1st (its back hangs in front), the 3rd upright on the legs of the 2nd, the
// 4th upside down again. Heights for a 90 cm chair: 2 → 90, 3–4 → 146 cm.
const STACK_BACK=13;
// Things that nest: chairs (every second one upside down), wheelbarrows
// (tub in tub, each one 18 cm higher). Poses: [rise cm, shifted back, upside down].
// armchairs: two as a pair, the second upside down resting on the armrests (movers' way)
const nestKind18=i=>i.def==='chair'?'chair':i.def==='armchair'?'armchair':(i.def==='barrow'||i.m==='barrow')?'barrow':null;
function stackable18(i){return !!nestKind18(i)&&i.stackOf==null&&!i.stack18&&i.areaM2==null&&i.quantity==null&&i.qty==null&&i.count==null}
function stackPoses18(n,H,kind='chair'){
 if(kind==='barrow')return Array.from({length:n},(_,k)=>[k*18,0,false]);
 if(kind==='armchair')return [[0,0,false],[Math.round(H*64/86),0,true]].slice(0,n);
 if(kind==='box')return Array.from({length:n},(_,k)=>[k*H,0,false]);
 const seat=H*43/90,legs=H*34/90;
 return [[0,0,false],[0,1,true],[H-legs,0,false],[H-legs+seat-(H-seat),1,true]].slice(0,n)
}
export function stackShape18(i,n){
 const kind=boxKind18(i)||nestKind18(i)||'chair',poses=stackPoses18(n,i.H,kind);
 return {n,kind,H:n<2?i.H:Math.max(...poses.map(p=>p[0]+i.H)),W:n<2||kind!=='chair'?i.W:i.W+STACK_BACK}
}
// owner: moving boxes of one size go in columns to the roof
const boxKind18=i=>i.kind==='box'&&/^box[SML]$/.test(i.def)&&!i.fragile?'box':null;
function stackUp18(list,N,boxes=false){
 const out=[],groups=new Map();
 for(const i of list){
  if(boxes&&boxKind18(i)&&i.stackOf==null&&!i.stack18){
   const k='box/'+[i.L,i.W,i.H,i.kg].join('/');
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(i);continue
  }
  if(!stackable18(i)){out.push(i);continue}
  const k=[i.L,i.W,i.H,i.kg].join('/');
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(i)
 }
 for(const g of groups.values())for(let a=0,n=boxKind18(g[0])?Math.max(1,Math.min(Math.floor(160/g[0].H),1+Math.floor((g[0].topKg??0)/Math.max(1,g[0].kg)))):nestKind18(g[0])==='barrow'?4:nestKind18(g[0])==='armchair'?2:N;a<g.length;a+=n){
  const part=g.slice(a,a+n),base=part[0];
  if(part.length<2){out.push(base);continue}
  const top=boxKind18(base)?Math.max(0,(base.topKg??0)-(part.length-1)*base.kg):0;
  out.push({...base,kg:part.reduce((s,i)=>s+i.kg,0),topKg:top,maxTopKg:top,form:null,interlock:false,up:true,allowed:nestKind18(base)==='barrow'?[0]:[0,1],
   stack18:{...stackShape18(base,part.length),ids:part.map(i=>i.id),own:base.kg,members:part.slice(1)}})
 }
 return out
}
// previously expanded stacks come back as fixed items: fold them again
export function foldStacks18(fixed){
 const byBase=new Map();
 for(const i of fixed)if(i.stackOf!=null){if(!byBase.has(i.stackOf))byBase.set(i.stackOf,[]);byBase.get(i.stackOf).push(i)}
 return fixed.filter(i=>i.stackOf==null).map(i=>{
  const m=byBase.get(i.id);
  if(!m?.length)return i.stack18?{...i,stack18:undefined}:i;
  const n=m.length+1;
  return {...i,kg:i.kg+m.reduce((s,x)=>s+x.kg,0),topKg:0,maxTopKg:0,form:null,interlock:false,up:true,allowed:nestKind18(i)==='barrow'?[0]:[0,1],
   stack18:{...stackShape18(i,n),ids:[i.id,...m.map(x=>x.id)],own:i.kg,members:m}}
 })
}
function expand18(list){
 const out=[];
 for(const i of list){
  if(!i.stack18){out.push(i);continue}
  const st=i.stack18,poses=stackPoses18(st.n,i.H,boxKind18(i)||nestKind18(i)||'chair'),alongV=i.o===0||i.o===2||i.o===4;
  out.push({...i,kg:st.own,stack18:{n:st.n,H:st.H,W:st.W,ids:st.ids},flip:false});
  st.members.forEach((m,k)=>{
   const [dw,shift,flip]=poses[k+1],off=shift?STACK_BACK:0;
   out.push({...m,in:i.in,trip:i.trip,o:i.o,u:i.u+(alongV?0:off),v:i.v+(alongV?off:0),w:i.w+dw,flip,
    mirror:false,stackOf:i.id,stack18:undefined,reason:i.reason,reason18:null,loadRank:i.loadRank})
  })
 }
 return out
}
const loose18=i=>i.stackOf==null&&!i.stack18?i:{...i,stackOf:undefined,stack18:undefined,flip:false};
const asked18=k=>{k=k||[];return k.filter(x=>!String(x).startsWith('disassemble18-')).length+(k.some(x=>String(x).startsWith('disassemble18-'))?1:0)};
export function calculate(args){
 const t0c=Date.now(),w0c=now18();try{return calc0(args)}finally{if(globalThis.process?.env?.DBG_CLOCK)console.log('CLOCK real',Date.now()-t0c,'virt',Math.round(now18()-w0c),JSON.stringify([...(COUNT18||[])]))}
}
function calc0(args){
 const fixed=args.fixed||[],bases=new Set(fixed.map(i=>i.id));
 // a chair whose stack base is gone is loaded again on its own
 const orphans=fixed.filter(i=>i.stackOf!=null&&!bases.has(i.stackOf)).map(i=>({...loose18(i),in:true,u:0,v:0,w:0}));
 const r=calculateRaw({...args,fixed:foldStacks18(fixed.filter(i=>!orphans.some(o=>o.id===i.id))),
  // pairs by default; the second worker tries stacks of four
  added:stackUp18((args.added||[]).map(loose18).concat(orphans),args.options?.stackN??(args.options?.shard===1?4:2),args.options?.boxColumns??args.options?.shard===1)});
 return r&&r.ordered?{...r,ordered:expand18(r.ordered)}:r
}
function calculateRaw({fixed=[],added=[],V,options={},pendingIds=[]}){
 hold18(V);
 if(!options.singleTripOnly)deadline19=now18()+(options.deadlineMs??6500);
 const pieces=prep18(added,V);
 const before=fixed.map(i=>normalize18(i,V)).sort(byRank);
 const all=before.concat(pieces);
 const total=sum(all,i=>i.kg),h=V.hold;
 const capacity=h.L*h.W*h.H-(V.arch?(V.arch.u1-V.arch.u0)*(h.W-h.arches)*V.arch.h:0);
 let trials=0;
 function fail(reason,key,detail){
  if(!before.length&&(reason==='overload'||reason==='no-safe-layout')&&!options.singleTripOnly){
   const split=separate18(pieces,V,options,reason,capacity);
   if(split)return {...split,trials:trials+split.trials}
  }
  const ordered=pieces.map(i=>({...i,in:false,reason,reason18:key&&i.id!==key?null:detail}));
  return {ordered,questions:[],reason,trials,metrics18:{kg:total,volumePct:100*sum(all,volume)/capacity}}
 }
 if(!all.every(i=>[i.L,i.W,i.H].every(n=>Number.isFinite(n)&&n>0)&&Number.isFinite(i.kg)&&i.kg>=0))return fail('dimensions');
 if(total>V.payload+EPS||total+V.mass.kerb>V.mass.gvw+EPS)return fail('overload');
 const max=h.L-2*wall+(V.niche?V.niche.depth:0);
 const long=pieces.find(i=>i.kind==='long'&&i.L>max+EPS);
 if(long){
  const length=(lang,x)=>Number((x/100).toFixed(4)).toLocaleString(lang,{maximumFractionDigits:4})+(lang==='ru'?' м':' m');
  const detail=Object.fromEntries(['ru','es','en'].map(l=>[l,length(l,long.L)+' > '+length(l,max)]));
  // v28: the rest is still loaded; what is longer than the van stays outside with its reason
  const tooLong=pieces.filter(i=>i.kind==='long'&&i.L>max+EPS),ids=new Set(tooLong.map(source));
  const rest=added.filter(a=>!ids.has(a.id));
  if(rest.length&&!before.length&&!options.singleTripOnly){
   const r=calculateRaw({fixed,added:rest,V,options,pendingIds});
   if(r?.ordered?.some(i=>i.in!==false)){
    const out=tooLong.map(i=>({...i,in:false,reason:'space19',why19:'length',
     reason18:Object.fromEntries(['ru','es','en'].map(l=>[l,length(l,i.L)+' > '+length(l,max)]))}));
    return {...r,ordered:r.ordered.concat(out)}
   }
  }
  return fail('length',long.id,detail)
 }
 const channels=[...new Set(pieces.filter(i=>i.kind==='long').flatMap(i=>candidates(i,V)
  .map(d=>inset18(V,wall,0,d)+d.dv+2)))];
 const env={V,total,channels,rings:strapPlan([],V,dims).stations,ban:new Set(options.denied||[]),yes:new Set(options.approved||[]),
  maxAsk:Math.min(options.askLimit??3,Math.max(0,3-asked18(options.denied)-asked18(options.approved)))};
 if(pieces.some(i=>i.requiresLift)&&(env.ban.has('lift18')||!env.maxAsk&&!env.yes.has('lift18'))){
  // v29 (owner): no forklift: the robots take the bricks off the pallet and load them
  // by hand, in packs of 8 (20 kg). The list still shows one pallet.
  for(let k=pieces.length-1;k>=0;k--){
   const i=pieces[k];if(!i.requiresLift)continue;
   const n=Math.max(1,Math.round(i.kg/20)),kg=+(i.kg/n).toFixed(2);
   const origin={...(i.origin18||i),in:false,unpacked18:true};
   const parent={id:i.id,name:i.name,def:i.def,kg:i.kg};
   const packs=Array.from({length:n},(_,j)=>fresh({...normalize18({def:'brick',m:'brick',kind:'box',name:i.name,names:i.names,
    L:24,W:23,H:28,kg,topKg:200,allowed:[0,1],id:j===0?i.id:-(Math.abs(i.id)*64+j)},V),parentId:i.id,parent,sourceDef:i.def,origin18:origin}));
   pieces.splice(k,1,...packs)
  }
 }
 const n=all.length;
 if(!pieces.length&&mass18(before,V).ok)return {ordered:[],questions:[],trials};
 // v28: identical cartons or sacks first go to the dense row planners; a full load needs no other search
 let boxFull=null;
 if(!before.length&&pieces.length>=2&&pieces.every(p=>(p.kind==='box'||p.kind==='sack')&&p.kg===pieces[0].kg&&p.L===pieces[0].L&&p.W===pieces[0].W&&p.H===pieces[0].H)){
  const mix=boxes18(pieces,V);if(mix&&mix.count>=pieces.length)boxFull=mix
 }
 if(!boxFull&&n>65&&!before.length&&pieces.every(p=>p.kind==='box'&&p.kg===pieces[0].kg&&p.L===pieces[0].L&&p.W===pieces[0].W&&p.H===pieces[0].H)){
  const b=pieces[0],area=Math.min(b.L*b.W,b.W*b.H,b.L*b.H),layers=Math.floor(topLimit(b)/(b.kg||1))+1;
  if(Math.ceil(n/layers)*area>(h.L-6)*(h.W-6))return fail('no-safe-layout')
 }
 const rows=boxFull?null:(n>=24||options.singleTripOnly)&&!before.length?rowPlan18(pieces,V)||mixedRows18(pieces,V):null;
 if(!boxFull&&!rows&&n>65&&pieces.length===n&&pieces.every(p=>p.kind===pieces[0].kind&&
   ['sack','block','box'].includes(p.kind)&&p.kg===pieces[0].kg&&p.L===pieces[0].L&&
   p.W===pieces[0].W&&p.H===pieces[0].H))return fail('no-safe-layout');
 // The browser worker has a separate hard deadline. Deterministic
 // candidate budgets keep acceptance independent of device throughput.
 const budget=Math.min(options.maxTrials||2000,n>95?2:n>65?4:n>50?10:n>30?40:n>20?120:n>10?220:n>5?260:120);
 // v20 first: the mover-style packer. The v18 search remains the fallback.
 // v28: three sofas as movers stack them, the rest packed around. Done first with
 // its own time, so a slow phone gets the same plan as a fast computer.
 let sofaPlan=null;
 if(!before.length&&!boxFull){
  const sb=sofaBlock18(pieces,env,V);
  if(sb){
   const ids=new Set(sb.prior.map(i=>i.id)),left=bendable18(pieces.filter(i=>!ids.has(i.id)));
   // stops as soon as everything fits; a slow phone gets the same time as a fast one
   const ms=2500;
   // the same full search in every worker: the plan does not depend on the number of cores
   const e=left.length?pack20(left,sb.prior,env,{until:now18()+ms,shard:0,shards:1}).best:null;
   const all=sb.prior.concat(e?.ordered?.filter(i=>i.in!==false)||[]);
   const m=mass18(all,V),count=new Set(all.map(source)).size;
   const qs=new Map(sb.questions.map(q=>[q.key,q]));for(const q of e?.questions||[])qs.set(q.key,q);
   if(globalThis.process?.env?.DBG)console.log('sofaBlock',count,'of',pieces.length,'m',m.ok,'q',[...qs.keys()].join());
   if(m.ok&&qs.size<=env.maxAsk){
    const ties=strapPlan(all,V,dims);
    sofaPlan={ordered:all.map((i,k)=>({...i,loadRank:k+1,tie18:ties.info(i.id).numbers})),count,m,questions:[...qs.values()],unbound:[],valid:true}
   }
  }
 }
 // v28.2: many identical cartons plus a few other things: the cartons in dense
 // rows first, the other things around them (and any carton that did not fit)
 if(!before.length&&!boxFull&&!late19()){
  const groups=new Map();
  for(const p of pieces)if(p.kind==='box'||p.kind==='sack'){const k=[p.L,p.W,p.H,p.kg].join();groups.set(k,(groups.get(k)||[]).concat(p))}
  const group=[...groups.values()].sort((a,b)=>b.length-a.length)[0];
  if(group&&group.length>=12&&group.length<pieces.length){
   const mix=boxes18(group,V);
   if(mix?.ordered?.length){
    const prior=mix.ordered.filter(i=>i.in!==false).map((i,k)=>({...i,loadRank:k+1}));
    const ids=new Set(prior.map(source)),left=bendable18(pieces.filter(i=>!ids.has(i.id)));
    const e=left.length?pack20(left,prior,env,{until:now18()+Math.min(1500,Math.max(500,(deadline19-now18())*.3)),shard:0,shards:1}).best:null;
    const all=prior.concat(e?.ordered?.filter(i=>i.in!==false).map((i,k)=>({...i,loadRank:prior.length+k+1}))||[]);
    const m=mass18(all,V),count=new Set(all.map(source)).size;
    if(globalThis.process?.env?.DBG)console.log('boxBlock',count,'of',pieces.length,'m',m.ok);
    if(m.ok&&(e?.questions?.length||0)<=env.maxAsk&&(!sofaPlan||count>sofaPlan.count)){
     const ties=strapPlan(all,V,dims);
     sofaPlan={ordered:all.map(i=>({...i,tie18:ties.info(i.id).numbers})),count,m,questions:e?.questions||[],unbound:[],valid:true}
    }
   }
  }
 }
 // v29: one sofa first along a side wall, then the long and flat things (mattress,
 // panels of furniture taken apart) standing at the walls, then the rest. A sofa placed
 // late finds no free floor strip 210 cm long, and goes to a second trip for nothing.
 let bulkyPlan=null;const bulky0=now18();
 if(!before.length&&!boxFull&&!late19()&&(options.shard||0)===0){
  const vs=variations(pieces,env);
  for(const list of (vs.length>1?[vs.at(-1)]:[vs[0]||pieces])){
   const sofas=list.filter(i=>i.def==='sofa');
   if(sofas.length!==1||new Set(list.map(source)).size<6)continue;
   const s1=pack20([sofas[0]],[],env,{until:now18()+400,shard:0,shards:1}).best;
   const placed=s1?.ordered?.filter(i=>i.in!==false)||[];
   if(!placed.length)continue;
   let rest=list.filter(i=>i.id!==sofas[0].id);
   const flat=rest.filter(i=>i.kind==='panel'||Math.max(i.L,i.W,i.H)>=150);
   const qs=new Map((s1.questions||[]).map(q=>[q.key,q]));
   if(flat.length){
    const pe=pack20(flat,placed,env,{until:now18()+1500,shard:0,shards:1}).best;
    const pin=pe?.ordered?.filter(i=>i.in!==false)||[];
    for(const q of pe?.questions||[])qs.set(q.key,q);
    placed.push(...pin);const ids=new Set(pin.map(i=>i.id));rest=rest.filter(i=>!ids.has(i.id))
   }
   const e=rest.length?pack20(rest,placed,env,{until:now18()+3000,shard:0,shards:1}).best:null;
   for(const q of e?.questions||[])qs.set(q.key,q);
   const all=placed.concat(e?.ordered?.filter(i=>i.in!==false)||[]);
   const m=mass18(all,V),got=new Set(all.map(source));
   const miss=list.filter(i=>!got.has(source(i)));
   if(globalThis.process?.env?.DBG)console.log('bulky',got.size,'of',new Set(list.map(source)).size,'missing',miss.map(i=>i.name).join());
   if(m.ok&&qs.size<=env.maxAsk){
    const ties=strapPlan(all,V,dims);
    bulkyPlan={ordered:all.map((i,k)=>({...i,loadRank:k+1,tie18:ties.info(i.id).numbers})),count:got.size,m,questions:[...qs.values()],unbound:[],valid:true,miss}
   }
  }
 }
 // its own time, so the usual search keeps all of its time (same plan on any phone)
 deadline19+=now18()-bulky0;
 let v20=null;
 if(boxFull)v20=boxFull;
 else if(sofaPlan&&sofaPlan.count>=pieces.length)v20=sofaPlan;
 else if(options.engine!=='v18'&&!before.length){
  const share=options.singleTripOnly?1500:Math.max(800,(deadline19-now18())*(options.share20??(options.shard?.95:.85)));
  // Assembled first; if not everything fits, the same with the furniture taken
  // apart (the customer is asked first). With several workers, the second one
  // tries the taken-apart version from the start.
  const vars=variations(pieces,env),shard=options.shard||0,shards=options.shards||1;
  const apart=vars.length>1?vars.at(-1):null;
  const t0=now18(),go=(list,ms)=>pack20(list,before,env,{until:now18()+ms,shard,shards}).best;
  const better20=(a,b)=>a&&(!b||a.count>b.count||a.count===b.count&&(a.questions?.length||0)<(b.questions?.length||0));
  if(apart&&shard===1)v20=go(apart,share);
  // third worker: only one piece taken apart (the first that can be)
  else if(vars.length>2&&shard===2)v20=go(vars[1],share);
  else{
   v20=go(vars[0],apart&&shards<2?share*.5:share);
   if(apart&&shards<2&&(!v20||v20.count<pieces.length)){const ms=Math.max(300,share-(now18()-t0)),w=go(apart,ms);if(better20(w,v20))v20=w}
  }
  trials+=1
 }
 // owner: boxes row by row from the cab, each row a mix of columns to the roof
 if(!before.length&&(!v20||v20.count<pieces.length)){
  const mix=boxes18(pieces,V);
  if(mix&&(!v20||mix.count>v20.count))v20=mix;
  // furniture first at the cab, then the boxes in rows behind it, then
  // whatever boxes are left into the gaps
  const isBox=i=>(i.kind==='box'||i.kind==='sack')&&!i.fragile&&!i.stack18;
  const boxes=pieces.filter(isBox),rest=pieces.filter(i=>!isBox(i));
  if(boxes.length>=8&&rest.length&&!late19()){
   // the furniture as compact as possible at the cab (shortest load)
   let f=null,ft=Infinity;const stop=now18()+Math.min(2500,Math.max(600,(deadline19-now18())*.3));
   const tailOf=r=>Math.max(...r.ordered.filter(i=>i.in!==false).map(i=>i.u+dims(i).du));
   outerF:for(const st of [11,12,0,1,2,3,4,5,6,7,8,9,10])for(const o of [0,3,1,2]){
    if(now18()>stop)break outerF;
    const r=runOnce20(rest,[],env,st,o,true);
    if(globalThis.process?.env?.DBG>1)console.log('F',st,o,r?.count,!!r?.ordered,r?.valid,r&&r.ordered&&tailOf(r));
    if(!r?.ordered?.length)continue;
    const t=tailOf(r);if(!f||r.count>f.count||r.count===f.count&&t<ft){ft=t;f=r}
   }
   if(f&&f.ordered?.length){
    let front=f.ordered.filter(i=>i.in!==false);
    let tail=Math.max(...front.map(i=>i.u+dims(i).du))+1;
    // boxes into the gaps beside the furniture first (they cannot be reached later)
    {const inF=new Set(front.map(i=>i.id)),bx=boxes.filter(i=>!inF.has(i.id));
     const g=runOnce20(bx,front,{...env,wallEnd:tail},11,0,true);
     const add=g?.ordered?.filter(i=>i.in!==false)||[];
     if(globalThis.process?.env?.DBG){const q=runOnce20(bx,front,env,11,0,true),q2=runOnce20(bx,front,env,0,0,true),q3=runOnce20(bx,[],env,11,0,true);console.log('gaps',add.length,'bx',bx.length,'nowall',q.count,'s0',q2.count,'empty',q3.count,'tail',tail)}
     if(add.length){front=front.concat(add);tail=Math.max(tail,...add.map(i=>i.u+dims(i).du+1))}}
    const inFront=new Set(front.map(i=>i.id));
    const rows=boxes18(boxes.filter(i=>!inFront.has(i.id)),V,tail,front);
    const got=rows?rows.ordered:[];
    const ids=new Set(got.concat(front).map(i=>i.id)),left=boxes.concat(rest).filter(i=>!ids.has(i.id)&&!ids.has(source(i)));
    let extra=[];
    if(left.length&&!late19()){
     const e=pack20(left,front.concat(got),env,{until:now18()+Math.min(2000,Math.max(400,(deadline19-now18())*.3)),shard:options.shard||0,shards:options.shards||1}).best;
     if(e?.ordered)extra=e.ordered.filter(i=>i.in!==false);
     if(globalThis.process?.env?.DBG){const q=runOnce20(left,front.concat(got),env,0,0,true);console.log('one',q.count,q.valid,q.missed?.length,Object.keys(q).join())}
     if(globalThis.process?.env?.DBG)console.log('extra run',left.length,e?.count,!!e?.ordered,e?.valid,late19())
    }
    const all=front.concat(got,extra);
    const m=mass18(all,V);
    const count=new Set(all.map(source)).size;
    if(globalThis.process?.env?.DBG)console.log('hybrid front',front.length,'tail',tail,'rows',got.length,'extra',extra.length,'count',count,'v20',v20?.count,'m',m.ok);
    if(m.ok&&(!v20||count>v20.count))v20={...f,ordered:all.map((i,k)=>({...i,loadRank:k+1})),count,m,unbound:[],valid:true}
   }
  }
 }
 // v28: three sofas as movers stack them (computed first, see sofaPlan)
 if(sofaPlan&&(!v20||sofaPlan.count>v20.count))v20=sofaPlan;
 if(bulkyPlan){
  const small=x=>x.kg<=25&&Math.max(x.L,x.W,x.H)<=130;
  const out=r=>{const got=new Set(r.ordered.filter(i=>i.in!==false).map(source));return pieces.filter(i=>!got.has(source(i)))};
  const trifle=r=>{const o=out(r);return o.every(small)&&o.reduce((n,i)=>n+i.kg,0)<=50};
  if(!v20||bulkyPlan.count>v20.count||trifle(bulkyPlan)&&!trifle(v20))v20=bulkyPlan
 }
 // v28: a mattress a little taller than the hold may stand folded at the top
 if(!before.length&&v20&&v20.count<pieces.length&&pieces.some(i=>i.bend18)&&!late19()){
  const e=pack20(bendable18(pieces),before,env,{until:now18()+Math.min(2000,Math.max(500,(deadline19-now18())*.3)),shard:options.shard||0,shards:options.shards||1}).best;
  if(e&&e.count>v20.count)v20=e
 }
 // extra workers (shard>0) leave the old search to the first one
 // boxes only: the row and shelf planners already give the fullest load; no slow old search
 const done20=v20&&(v20.count>=pieces.length||options.only20||options.shard>0||pieces.every(i=>i.kind==='box'||i.kind==='sack')||late19());
 const attempt=done20?{best:v20,trials:0}:rows?{best:rows,trials:1}:search(pieces,before,env,budget);
 let best=attempt.best;trials+=attempt.trials;
 // Ask only when needed: if the plan needs a question, try once without it.
 if(best&&best.questions?.length&&!rows&&!late19()){
  const ban=new Set([...env.ban,...best.questions.map(q=>q.key)]);
  const plain=search(pieces,before,{...env,ban},Math.min(budget,90));trials+=plain.trials;
  if(plain.best&&!plain.best.questions.length)best=plain.best
 }
 // A second pass that lets early heavy pieces sit off-centre (balanced later).
 if(!best&&!rows&&!late19()){const again=search(pieces,before,{...env,slack:.5},budget);best=again.best;trials+=again.trials}
 let extras={};
 if(!best&&before.length&&!before.some(i=>i.strap)){
  // Preserve the longest feasible prefix. A pending tail has not been
  // placed yet and must not be animated as a physical removal.
  const pending=new Set(pendingIds);
  const at=before.findIndex(i=>pending.has(i.id));
  for(const cut of new Set([at>=0?at:Math.max(0,before.length-2),0])){
   const tail=before.slice(cut),moved=tail.filter(i=>!pending.has(i.id)).reverse();
   const next=search(tail.map(fresh).concat(pieces),before.slice(0,cut),env,Math.max(5,Math.ceil(budget*.45)));
   trials+=next.trials;
   if(next.best){
    best=next.best;extras={pending:tail.filter(i=>pending.has(i.id)).map(i=>i.id),moved,extra:{min:Math.max(1,moved.length),max:Math.max(2,moved.length*2)}};
    break
   }
  }
 }
 // owner: if the new things do not fit around the load, the crew takes it all out
 // and loads everything again in a better order (the mover-style packer, whole load)
 if(!best&&before.length&&pieces.length&&options.engine!=='v18'&&!before.some(i=>i.strap)){
  const again=before.map(fresh).concat(pieces);
  const ms=Math.max(1500,(deadline19-now18())*.9);
  const w=pack20(again,[],env,{until:now18()+ms,shard:options.shard||0,shards:options.shards||1}).best;
  if(w&&w.count>=again.length){
   best=w;const moved=before.slice().reverse();
   extras={pending:[],moved,extra:{min:Math.max(1,moved.length),max:Math.max(2,moved.length*2)}}
  }
 }
 if(!best){
  if(!pieces.length&&before.length)return {unsafe:true};
  let part=!options.singleTripOnly&&!options.noPartial&&partial19(pieces,before,env,budget);
  // Keep whichever partial plan carries more of the customer's things.
  if(v20&&!options.singleTripOnly&&!options.noPartial){
   const n=p=>p?new Set(p.best.ordered.map(source)).size:-1;
   const ids=new Set(v20.ordered.map(source));
   const mine={best:v20,dropped:pieces.filter(i=>!ids.has(i.id))};
   if(n(mine)>n(part))part=mine
  }
  if(!part)return fail('no-safe-layout');
  best=part.best;extras.dropped19=part.dropped
 }else if(done20&&v20.count<pieces.length){
  const ids=new Set(v20.ordered.map(source));extras.dropped19=pieces.filter(i=>!ids.has(i.id))
 }
 // v28.2: squeeze in what was left out, into any free place of the finished load
 // (floor at the doors, on top of boxes or furniture within their topKg), the
 // load itself stays as it is; smallest and lightest first
 if(extras.dropped19?.length&&!options.noSqueeze){
  const inside=best.ordered.filter(i=>i.in!==false);
  const left=extras.dropped19.slice().sort((a,b)=>volume(a)-volume(b)||a.kg-b.kg);
  const until=now18()+Math.min(1500,Math.max(400,(deadline19-now18())*.5)+300);
  let placed=inside,qs=new Map((best.questions||[]).map(q=>[q.key,q]));
  // all together first, then one by one
  for(const group of [left,...left.map(i=>[i])]){
   const todo=group.filter(i=>!placed.some(p=>source(p)===i.id));
   if(!todo.length||now18()>until)continue;
   const e=pack20(todo,placed,{...env,maxAsk:Math.max(0,env.maxAsk-qs.size)},{until:Math.min(until,now18()+(group===left?500:250)),shard:0,shards:1,maxRuns:group===left?60:20}).best;
   const add=(e?.ordered||[]).filter(i=>i.in!==false);
   if(!add.length)continue;
   const next=placed.concat(add.map((i,k)=>({...i,loadRank:placed.length+k+1})));
   const mm=mass18(next,V),nq=new Map(qs);for(const q of e.questions||[])nq.set(q.key,q);
   if(!mm.ok||nq.size>env.maxAsk)continue;
   placed=next;qs=nq
  }
  if(placed.length>inside.length){
   const ids=new Set(placed.map(source));
   best={...best,ordered:placed,questions:[...qs.values()],m:mass18(placed,V)};
   extras.dropped19=extras.dropped19.filter(i=>!ids.has(i.id));
   if(globalThis.process?.env?.DBG)console.log('squeeze +',placed.length-inside.length)
  }
 }
 const {questions,m,unbound}=best;
 // v28: what can never go in this van (in any pose, through any door) says so
 const never=i=>!candidates(i,V).length&&{why19:'size',reason18:{ru:i.L+'×'+i.W+'×'+i.H+' см — больше кузова',es:i.L+'×'+i.W+'×'+i.H+' cm — más grande que la caja',en:i.L+'×'+i.W+'×'+i.H+' cm — larger than the cargo area'}};
 const ordered=best.ordered.concat((extras.dropped19||[]).map(i=>({...i,in:false,reason:'space19',...never(i)})));
 delete extras.dropped19;
 for(const a of ordered)if(a.kind==='panel'){
  const partNames={headboard:['Изголовье','Cabecero','Headboard'],footboard:['Изножье','Piecero','Footboard'],
   'left-rail':['Левая боковина','Larguero izquierdo','Left rail'],'right-rail':['Правая боковина','Larguero derecho','Right rail'],
   base:['Основание кровати','Base de cama','Bed base'],tabletop:['Столешница','Tablero de mesa','Tabletop'],
   legs:['Ножки стола','Patas de mesa','Table legs'],sides:['Боковины шкафа','Laterales del armario','Cabinet sides'],
   doors:['Двери шкафа','Puertas del armario','Cabinet doors'],shelves:['Полки','Estantes','Shelves'],
   back:['Задняя стенка','Panel trasero','Back panel']}[a.part];
  if(partNames){
   const [ru,es,en]=partNames;a.names={ru,es,en};
   a.name=a.names[options.language]||partNames.find((v,k)=>a.origin18?.names?.[['ru','es','en'][k]]===a.origin18?.name)||ru
  }
 }
 return {ordered,questions,trials,...extras,metrics18:{...m,unsecured:unbound,
  volumePct:100*(sum(before.filter(i=>!ordered.some(p=>p.id===i.id)),volume)+sum(ordered.filter(i=>i.in!==false),volume))/capacity}}
}
export function removal({fixed,V,id,options}){
 const sorted=fixed.slice().sort(byRank),cut=sorted.findIndex(i=>i.id===id);
 if(cut<0)return {unsafe:true};
 const prefix=sorted.slice(0,cut),tail=sorted.slice(cut),added=tail.slice(1).map(fresh);
 if(!added.length&&mass18(prefix,V).ok)return {out:tail.reverse(),ordered:[],questions:[]};
 const plan=calculate({fixed:prefix,added,V,options});
 const out=tail.reverse().concat(plan.moved||[]);
 return {...plan,out}
}
