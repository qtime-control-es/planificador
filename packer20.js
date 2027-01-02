// Укладчик v20 «как грузчик». Ряды от перегородки к дверям: каждую вещь
// ставим как можно ближе к перегородке, вплотную к бортам и соседям,
// тяжёлое вниз, высокое к бортам, лёгкое сверху (гравитация: вещь
// опускается на то, что под ней). Все проверки — те же, что у solver18:
// размеры, опора, проход, вопросы, оси, ремни (validate18).
// Единицы: см, кг. Время ограничено дедлайном; поиск детерминирован.
import {dims} from './space11.js?v=46';
import {now18,tick18} from './clock18.js?v=46';
import {topLimit,supportShape} from './rules11.js?v=46';
import {profile,seatProfile} from './shape11.js?v=46';
import {furnitureVoids} from './forms11.js?v=46';
import {body18,gap18,pad18,inset18,mass18,reserve18,reserveF18,consent18,limits18,EPS,wall} from './limits18.js?v=46';
import {route18} from './access18.js?v=46';
import {strapPlan} from './strapplan17.js?v=46';
import {niche18} from './limits18.js?v=46';
import {fill18} from './filler18.js?v=46';
import {candidates,offer,confirm,validate18} from './solver18.js?v=46';

const volume=i=>i.volumeCm3??i.L*i.W*i.H;
const source=i=>i.parentId??i.id;
const round=n=>Math.round(n*1e4)/1e4;
const overlap=(a,l,b,m)=>Math.max(0,Math.min(a+l,b+m)-Math.max(a,b));

// Класс вещи для порядка погрузки, как у грузчика.
function stage(i){
 const d=Math.max(i.L,i.W,i.H);
 if(i.kind==='pallet')return 0;
 if(['fridge','washer','wardrobe'].includes(i.def))return 1;
 // sheets lie flat on the floor: the first layer, long pieces go beside or on top
 if(i.kind==='sheet')return .5;
 if(i.kind==='long')return 1;
 if(i.kind==='sack'||i.kind==='block'||i.kind==='liquid')return 2;
 if(['sofa','bed','table','dresser','mattress'].includes(i.def)||i.kind==='panel')return 2;
 if(i.kind==='filler')return 9;
 if(i.def==='rug')return 7;
 if(i.fragile||i.def==='tv'||i.def==='microwave')return 6;
 if(i.kind==='box'||['suitcase'].includes(i.def))return 5;
 // nothing may stand on a chair: it goes up on the boxes and seats, after them
 if(i.kind==='furniture'&&(i.topKg===0||i.def==='chair')&&i.kg<=20)return 5.5;
 if(d>=150)return 3;
 return 4
}
const ORDERS=[
 (a,b)=>stage(a)-stage(b)||volume(b)-volume(a),
 (a,b)=>volume(b)-volume(a),
 (a,b)=>stage(a)-stage(b)||b.kg-a.kg||volume(b)-volume(a),
 (a,b)=>Math.max(b.L,b.W,b.H)-Math.max(a.L,a.W,a.H)||volume(b)-volume(a),
 (a,b)=>stage(a)-stage(b)||b.L*b.W-a.L*a.W,
 (a,b)=>b.kg-a.kg||volume(b)-volume(a),
 // flat long things (bed, mattress) first, on edge along a wall, as movers do
 (a,b)=>flatFirst(b)-flatFirst(a)||volume(b)-volume(a),
 // owner: planks, boards and a ladder go last, laid flat on top of the load
 (a,b)=>lastLong(a)-lastLong(b)||volume(b)-volume(a),
 // owner: long boards and a ladder flat on the floor first, sacks and the rest on top
 (a,b)=>lastLong(b)-lastLong(a)||(b.kind==='sack')-(a.kind==='sack')||volume(b)-volume(a)
];
function lastLong(i){return i.kind==='long'&&Math.max(i.L,i.W,i.H)>=200?1:0}
function flatFirst(i){const m=[i.L,i.W,i.H].sort((x,y)=>x-y);return m[2]>=150&&m[0]<=50&&m[1]>=100?m[1]*m[2]+m[0]:0}
// Веса оценки места: [хвост, высота·вес, касание, высокое у борта, баланс, площадь пола]
// First rows: found by tuning on the reference sets (tests/etalon.mjs).
const STYLES=[
 [1.48,2.87,0.97,2.65,0.62,0.83,4.75,3.57],[1.55,1.07,0.54,2.95,0.37,1.36,2.28,0.54],[1.47,1.25,1.42,2.56,1.09,1.44,0.46,3.75],
 [1,1,1,1,1,1],[1,.3,1.6,1,1,1.5],[1,1,.5,2,1,.6],[.6,1,1.2,1,1.5,2],[1.4,1.6,.8,1,.7,0],[1,2.5,1,.5,1,.3],
 [1,.5,1,1.5,1,3],[.8,.8,2,1,1,1],
 // owner: wall by wall from the cab, floor to roof, as movers build a load
 [8,.15,1.5,0,1,0,0,0],[5,.05,2.5,0,1,.1,1,0]
];

const WALL0=STYLES.length-2;
function contact(c,d,u,v,w){
 const {V}=c,{L,W,H}=V.hold;let s=0;
 const side=inset18(V,u,w,d);
 if(Math.abs(u-wall)<.6)s+=d.dv*d.dw;
 if(Math.abs(v-side)<.6||Math.abs(v+d.dv-(W-side))<.6)s+=d.du*d.dw;
 if(w<EPS)s+=d.du*d.dv*.5;
 if(Math.abs(w+d.dw-(H-wall))<.6)s+=d.du*d.dv*.3;
 for(const b of c.bodies){
  const ou=overlap(u,d.du,b.u,b.du),ov=overlap(v,d.dv,b.v,b.dv),ow=overlap(w,d.dw,b.w,b.dw);
  if(ou>0&&ov>0&&(Math.abs(b.w+b.dw-w)<4||Math.abs(w+d.dw-b.w)<4))s+=ou*ov*.5;
  else if(ou>0&&ow>0&&(Math.abs(b.v+b.dv-v)<4.5||Math.abs(v+d.dv-b.v)<4.5))s+=ou*ow;
  else if(ov>0&&ow>0&&(Math.abs(b.u+b.du-u)<4.5||Math.abs(u+d.du-b.u)<4.5))s+=ov*ow
 }
 return s
}
// Высота, на которую вещь опустится в этом месте.
function rest(c,i,d,u,v){
 tick18(.6,'rest');
 let w=0,pad=0;
 for(const b of c.bodies){
  if(overlap(u,d.du,b.u,b.du)<=EPS||overlap(v,d.dv,b.v,b.dv)<=EPS)continue;
  for(const f of b.faces){
   if(overlap(u,d.du,f.u,f.du)<=EPS||overlap(v,d.dv,f.v,f.dv)<=EPS)continue;
   const top=f.w+f.dw;
   if(top>w-EPS){const p=pad18(i,b.i);if(top+p>w+pad){w=top;pad=p}}
  }
 }
 // quick support estimate: share of the footprint resting on load-bearing faces at this level
 let area=0,bad=false;const per=new Map();
 let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
 if(w>EPS)for(const b of c.bodies){
  if(overlap(u,d.du,b.u,b.du)<=EPS||overlap(v,d.dv,b.v,b.dv)<=EPS)continue;
  for(const f of b.faces){
   const top=f.w+f.dw;
   if(top<w-3-EPS||top>w+EPS)continue;
   const a=overlap(u,d.du,f.u,f.du)*overlap(v,d.dv,f.v,f.dv);
   if(a<=EPS)continue;
   if(topLimit(b.i)<=0||b.i.fragile)bad=true;
   area+=a;per.set(b.i,(per.get(b.i)||0)+a);
   u0=Math.min(u0,Math.max(u,f.u));u1=Math.max(u1,Math.min(u+d.du,f.u+f.du));
   v0=Math.min(v0,Math.max(v,f.v));v1=Math.max(v1,Math.min(v+d.dv,f.v+f.dv))
  }
 }
 if(w>EPS&&!bad&&area>EPS){
  // each support must carry its share; the centre must lie over the supports
  for(const [b,a] of per){const load=i.kg*a/area,flat=(b.kind==='long'||b.kind==='sheet')&&b.o===0;if(!flat&&b.kg+EPS<load||topLimit(b)+EPS<load||!press(c,b.id,load,false))bad=true}
  const cu=u+d.du/2,cv=v+d.dv/2;
  if(cu<u0-EPS||cu>u1+EPS||cv<v0-EPS||cv>v1+EPS)bad=true
 }
 return {w:w+pad,pad,support:w>EPS?(bad?0:area/(d.du*d.dv)):1}
}
// The same partial load comes up again and again (look-ahead, runs that share
// an order). The best places for the next piece depend only on that load, so
// remember them per exact load.
function place(c,item,style,K=1){
 if(!c.memo)return placeRaw(c,item,style,K);
 const key=style.join(',')+'|'+K+'|'+(c.fullRoute?1:0)+(c.strapCheck?1:0)+(c.balanceCheck?1:0)+'|'+(c.voidOf??'')+'|'+item.id+'|'+c.sig;
 let r=c.memo.get(key);
 if(r===undefined){r=placeRaw(c,item,style,K);if(c.memo.size>40000)c.memo.clear();c.memo.set(key,r)}
 const copy=x=>x&&{...x,it:{...x.it}};
 return K===1?copy(r):r.map(copy)
}
function placeRaw(c,item,style,K=1){
 tick18(85,'placeRaw');
 const {V}=c,{L,W,H}=V.hold;
 const [kT,kH,kC,kS,kB,kF,kL=0,kE=0]=style;
 const poses=candidates(item,V);
 c.frames=c.prior.some(f=>f.form?.openBottom);
 const us=new Set([wall]),vs=new Set();
 for(const b of c.bodies){
  const g=gap18(item,b.i);
  us.add(round(b.u+b.du+g));us.add(round(b.u));
  vs.add(round(b.v+b.dv+g));vs.add(round(b.v));
  vs.add(round(b.v+b.dv));
 }
 if(V.arch)us.add(V.arch.u1+wall);
 for(const [,sb] of V.bulk||[])us.add(wall+sb);
 const remain=c.total-c.m.kg-item.kg;
 const heavy=item.kg>=40||item.kind==='sack'||item.kind==='block';
 const target=(V.scene.x0-V.scene.xr)*100;
 const P=[];
 for(const d of poses){
  const {i,o,du,dv,dw}=d;
  const tall=dw>=100;
  const vlist=new Set(vs);
  // stand off the wall so a piece stacked later clears the tapered roof
  for(const [,delta] of V.taper||[]){vlist.add(wall+delta);vlist.add(round(W-wall-delta-dv))}
  for(const b of c.bodies)vlist.add(round(b.v-dv-gap18(i,b.i)));
  // v28: also flush with the rear face of a neighbour (a long thing on top of a block)
  const usP=new Set(us);if(du>=100)for(const b of c.bodies)if(b.u+b.du-du>=wall-EPS)usP.add(round(b.u+b.du-du));
  for(const u of c.voidOf!=null?[]:usP){
   if(u+du>L-wall+EPS)continue;
   // only neighbours in this slab of the van give useful side positions
   const near=new Set();
   for(const v of vlist)near.add(v);
   if(c.bodies.length>8){
    near.clear();
    for(const [,delta] of V.taper||[]){near.add(wall+delta);near.add(round(W-wall-delta-dv))}
    for(const b of c.bodies){
     if(b.u>u+du+EPS||b.u+b.du<u-EPS)continue;
     const g=gap18(i,b.i);
     near.add(round(b.v+b.dv+g));near.add(round(b.v));near.add(round(b.v-dv-g))
    }
   }
   const tryV=v0=>{
    tick18(.28,'tryV');
    const sides=[];
    if(v0==='L'||v0==='R'||v0==='C'){
     // the wall inset depends on height: settle once, then re-inset
     for(let k=0;k<2;k++){
      const m=inset18(V,u,sides.length?sides[0].w:0,d);
      const v=v0==='L'?m:v0==='R'?W-m-dv:(W-dv)/2;
      const r=rest(c,i,d,u,v);
      sides[0]={v,w:r.w,pad:r.pad,support:r.support}
     }
    }else{const r=rest(c,i,d,u,v0);sides[0]={v:v0,w:r.w,pad:r.pad,support:r.support}}
    for(const {v,w,pad,support} of sides){
     if(support<(i.flexibleFlat?.5:.7)-EPS)continue;
     if(w+dw>H-wall+EPS||v<wall-EPS||v+dv>W-wall+EPS)continue;
     if(w>EPS&&(i.floorOnly))continue;
     const x=u+du/2,mid=v+dv/2;
     const moment=c.m.moment+i.kg*(mid*2/W-1);
     const allow=Math.max(120,.3*(c.m.kg+i.kg))+.8*remain;
     const side=Math.min(v-inset18(V,u,w,d),W-inset18(V,u,w,d)-v-dv);
     let s=kT*(u+du)*1.0
      +kH*(w+dw/2)*(.15+Math.min(i.kg,80)/40)
      +kS*(tall?Math.max(0,side)*.8:0)
      +kB*Math.max(0,Math.abs(moment)-allow)*4
      // floor is the scarce resource: big pieces stand on edge (on the floor only)
      +(w<EPS?kF*du*dv/100*(i.kind==='box'||i.kind==='sack'||i.kind==='block'?.2:1):0)
      // light things go on top of the load, not on the floor
      -(i.kg<=20&&!i.floorOnly?kL*Math.min(w,120)/10:0)
      // keep the middle of the floor free: floor pieces hug a side
      +(w<EPS?kE*Math.max(0,side)/10:0);
     // owner: plasterboard stands on edge against the side and is strapped to it
     // other styles: lengths lie flat, a platform for the rest
     if(i.kind==='long'&&o===0&&c.style%2===1)s-=300;
     if(i.kind==='sheet'&&o>=2&&c.style%2===0){s-=600;
      // all the sheets in one pack at one wall: the other side stays free
      const pack=c.prior.find(b=>b.kind==='sheet'&&b.o>=2);
      if(pack&&(pack.v<W/2)!==(mid<W/2))s+=400}
     // a bed and a mattress on edge stand together at one wall, face to face
     if((i.def==='bed'||i.def==='mattress')&&o>=2&&w<EPS){
      const pair=c.prior.find(b=>(b.def==='bed'||b.def==='mattress')&&b.o>=2&&b.w<EPS);
      if(pair)s+=(pair.v<W/2)!==(mid<W/2)?400:-200}
     // Front axle: heavy dense loads go over the rear axle, not at the bulkhead.
     const F=c.m.F+i.kg*(1-((V.scene.xf-V.scene.x0)+x/100)/(V.scene.xf-V.scene.xr));
     const over=F+reserveF18(V)-V.axle.maxF;
     if(over>0)s+=over*40;
     if(heavy&&c.total>650)s+=Math.abs(x-target)*.35;
     if(i.fragile&&w<EPS&&!i.wallOnly)s+=25;
     if(!limits18({...i,o,u,v,w},d,V))continue;
     P.push({s,i,o,d,u,v,w,pad,kc:kC/Math.max(400,Math.sqrt(du*dv*dw)*25)});
     // v28: a sofa on its back may also lie face down: then its top is flat and carries another sofa
     if(o>=2&&seatProfile(i))P.push({s:s-(w<EPS?5:-5),i,o,d,u,v,w,pad,kc:kC/Math.max(400,Math.sqrt(du*dv*dw)*25),other:{mirror:true}})
    }
   };
   tryV('L');tryV('R');
   if(i.wallOnly&&!c.bodies.length){}
   for(const v of near)if(v>=wall-EPS&&v+dv<=W-wall+EPS)tryV(v);
   if(c.style%2===1||i.kg>100)tryV('C')
  }
  // Mover tricks kept from v18: a sofa upside down on a sofa (seat to seat),
  // small things inside furniture voids and on seats.
  const special=(u,v,w,bonus,pad=0,other=null)=>{
   if(u<wall-(V.niche&&i.kind==='long'?V.niche.depth:0)-EPS||v<wall-EPS||u+du>L-wall+EPS||v+dv>W-wall+EPS||w+dw>H-wall+EPS)return;
   P.push({s:kT*(u+du)+bonus,i,o,d,u,v,w,pad,other})
  };
  // Longer than the van: hang it under the roof, front end in the niche over the cab.
  if(V.niche&&i.kind==='long'&&du>L-2*wall+EPS){
   const n=V.niche,v0=(W-n.w)/2,w=H-wall-dw;
   for(const v of [v0,(W-dv)/2,v0+n.w-dv])special(wall-n.depth,v,w,-500)
  }
  for(const b of c.bodies){
   if(c.voidOf!=null&&b.i.id!==c.voidOf)continue;
   const g=gap18(i,b.i),pad=pad18(i,b.i);
   if(o===0&&seatProfile(i)&&seatProfile(b.i)&&b.i.o===0&&!b.i.flip&&topLimit(b.i)>0)
    special(b.u,b.v,b.w+profile(b.i).arm+pad,-400,pad,{flip:true,nestedOn:b.i.id,mirror:!b.i.mirror});
   if(i.kg<=20&&!i.fragile&&!i.floorOnly&&!i.lowFlat){
    // a table lying on its side still has the space between its legs
    if(b.i.form&&(b.i.o<4||b.i.form.openBottom))for(const p of furnitureVoids(b.i)){
     if(du+2*g>p.du+EPS||dv+2*g>p.dv+EPS||dw+g>p.dw+EPS)continue;
     special(p.u+g,p.v+g,p.w,-300);special(p.u+p.du-g-du,p.v+g,p.w,-280)
    }
    if(seatProfile(b.i)&&b.i.o===0&&!b.i.flip){
     const {seat,back,width}=profile(b.i);
     special(b.u+width+g,b.v+back+g,b.w+seat,-250);
     special(b.u+b.du-width-du-g,b.v+back+g,b.w+seat,-240)
    }
   }
  }
 }
 P.sort((a,b)=>a.s-b.s);
 // exact contact (touching walls and neighbours) only for the best rough candidates
 const top=P.slice(0,220);
 for(const p of top)if(p.kc)p.s-=p.kc*contact(c,p.d,p.u,p.v,p.w);
 top.sort((a,b)=>a.s-b.s);
 P.splice(0,top.length,...top);
 let n=0,fails=0;const found=[],seen=new Map();
 for(const p of P){
  if(++n>400)break;
  // alternatives for look-ahead must really differ
  if(found.some(f=>f.it.o===p.o&&Math.abs(f.it.u-p.u)<12&&Math.abs(f.it.v-p.v)<12&&Math.abs(f.it.w-p.w)<10))continue;
  const it={...p.i,o:p.o,u:round(p.u),v:round(p.v),w:round(p.w),bedding18:p.pad,...p.other};
  if(it.lean18)it.lean18*=it.v<(W-p.d.dv)/2?-1:1;
  // carrying it in is the usual reason a place fails: test that first (cheap),
  // unless the place is under an open frame (its contents go in before it)
  const reach=()=>{const k=p.o+'|'+it.u+'|'+it.v+'|'+it.w;let x=seen.get(k);
   if(x===undefined){x=!!reach20(c,{...it,in:true,trip:it.trip||1},c.prior,{fast:true});seen.set(k,x)}return x};
  if(c.route&&!c.frames&&!reach())continue;
  if(c.route&&c.frames&&!reach()&&
   !c.prior.some(f=>f.form?.openBottom&&overlap(it.u,p.d.du,f.u,dims(f).du)>EPS&&overlap(it.v,p.d.dv,f.v,dims(f).dv)>EPS))continue;
  const r=offer(c,it,p.d,[],p.s);
  if(!r)continue;
  // contents of an open frame are loaded before the frame itself (order18)
  const obstacle=r.it.underFrame?c.prior.filter(x=>x.id!==r.it.underFrame):c.prior;
  if(c.route){const ok=reach20(c,r.it,obstacle,{fast:!c.fullRoute});if(!ok){fails++;continue}}
  if(c.balanceCheck){
   const d2=dims(r.it),mo=c.m.moment+r.it.kg*((r.it.v+d2.dv/2)*2/W-1),kg=c.m.kg+r.it.kg;
   if(Math.abs(mo)>Math.max(120,.3*kg)+EPS&&Math.abs(mo)>Math.abs(c.m.moment)-EPS)continue
  }
  if(c.strapCheck&&mustTie(r.it,c.V)&&strapPlan(c.prior.concat(r.it),V,dims).unsecured.includes(r.it.id))continue;
  found.push(r);
  if(found.length>=K)break
 }
 return K===1?found[0]||null:found
}

function state(fixed,env,styleIdx){
 const prior=fixed.slice();
 return {...env,mode:styleIdx,style:styleIdx,prior,bodies:prior.map(body18),ask:new Map(),fixed:new Set(fixed.map(i=>i.id)),
  m:mass18(prior,env.V),sig:'',route:true,fullRoute:false,missed:[],carried:new Map(),under:new Map(),limit:new Map(prior.map(i=>[i.id,topLimit(i)]))}
}
const clone=c=>({...c,prior:c.prior.slice(),bodies:c.bodies.slice(),ask:new Map(c.ask),missed:c.missed.slice(),carried:new Map(c.carried),under:new Map(c.under),limit:new Map(c.limit)});
// Stack loads add up down the column (rules11 supportCheck). Keep a running
// tally so that hopeless places are skipped before the exact check.
function shares(c,it){
 if(it.w<=EPS)return [];
 const s=supportShape(it,c.prior,dims);
 return s.area>EPS?[...s.shares].map(([b,a])=>[b.id,a/s.area]):[]
}
function press(c,id,kg,apply,seen=new Set()){
 // v29: a stale support record must never loop forever (Trafic, bricks in packs)
 if(seen.has(id))return true;seen.add(id);
 const lim=c.limit.get(id);
 const now=(c.carried.get(id)||0)+kg;
 if(!apply&&lim!=null&&now>lim+1e-6)return false;
 if(apply)c.carried.set(id,now);
 for(const [b,f] of c.under.get(id)||[])if(!press(c,b,kg*f,apply,new Set(seen))&&!apply)return false;
 return true
}
function append(c,it,req){
 confirm(c,it,req||consent18(it,c.prior));
 const sh=shares(c,it);
 c.bodies.push(body18(it));c.prior.push(it);c.m=mass18(c.prior,c.V);
 c.sig+=it.id+','+it.o+','+it.u+','+it.v+','+it.w+(it.flip?'f':'')+(it.mirror?'m':'')+(it.nestedOn??'')+';';
 c.limit.set(it.id,topLimit(it));c.under.set(it.id,sh);
 for(const [b,f] of sh)press(c,b,it.kg*f,true)
}
// Wall by wall: each thing is pushed in from the rear along the floor or the
// top of the load; nothing already loaded may stand behind it in its way.
function slide20(it,prior,V){
 const d=dims(it),end=it.u+d.du;
 for(const b of prior){
  if(b.in===false||(b.trip||1)!==(it.trip||1)||b.id===it.id)continue;
  const e=dims(b);
  if(b.u+e.du<=end-EPS+.001&&b.u+e.du<=end)continue;
  if(b.u+e.du<=end+EPS)continue;
  if(overlap(it.v,d.dv,b.v,e.dv)>EPS&&overlap(it.w,d.dw,b.w,e.dw)>EPS)return false
 }
 return true
}
function reach20(c,it,prior,opt){return c.slide&&slide20(it,prior,c.V)||!!route18(it,prior,c.V,opt)}
function step(c,item,style){
 if(item.kind==='filler'){
  const ps=fill18(item,c.prior,c.V,(it,earlier)=>offer(c,it,dims(it),earlier,0));
  if(!ps)return false;
  for(const p of ps)append(c,p);return true
 }
 const r=place(c,item,style);
 if(!r)return false;
 append(c,r.it,r.req);return true
}
const big=i=>volume(i)>=250000||Math.max(i.L,i.W,i.H)>=150;
// Look-ahead value: loaded volume (litres) plus 40 l per piece. Big pieces
// matter most: they are why a van is rented; a few boxes fit in a car.
const gain=c=>{const load=c.prior.filter(i=>!c.fixed.has(i.id));
 return new Set(load.map(source)).size*40+load.reduce((s,i)=>s+volume(i),0)/1000-(c.m.ok?0:1e6)};
// Placement used the quick aisle test. Now carry every piece in, in placement
// order, with the full route (the one the robots animate). Pieces that cannot
// be carried in, and anything resting on them, are taken out and placed again
// with the full test.
import {supportItems} from './rules11.js?v=46';
function repair(c,fixed,style){
 const placed=c.prior.slice(fixed.length);
 const bad=new Set(),done=fixed.slice();
 for(const it of placed){
  const obstacle=it.underFrame?done.filter(x=>x.id!==it.underFrame):done;
  if(bad.size&&supportItems(it,done.concat(placed.filter(x=>bad.has(x.id))),dims).some(b=>bad.has(b.id))){bad.add(it.id);continue}
  if(!reach20(c,it,obstacle))bad.add(it.id);else done.push(it)
 }
 if(!bad.size)return;
 const again=placed.filter(x=>bad.has(x.id)).map(x=>({...x,u:0,v:0,w:0,o:0,inside:null,underFrame:null,nestedOn:null,flip:false,mirror:false,bedding18:0,consents:[]}));
 const keep=done.slice(fixed.length);
 c.prior=fixed.slice();c.bodies=c.prior.map(body18);c.m=mass18(c.prior,c.V);c.ask=new Map();c.sig='';
 c.carried=new Map();c.under=new Map();c.limit=new Map(c.prior.map(i=>[i.id,topLimit(i)]));
 for(const it of keep)append(c,it);
 c.fullRoute=true;
 for(const it of again)if(!step(c,it,style))c.missed.push(it);
 c.fullRoute=false
}
// Same rule as validate18: these pieces must each have their own strap.
function mustTie(x,V){const d=dims(x);
 if(niche18(x,d,V))return false;
 return x.kg>25||d.dw>120||x.fragile||x.def==='tv'||['liquid','pallet','sheet','long'].includes(x.kind)}
// Pieces the straps cannot reach (and anything resting on them) are taken
// out and placed again where a strap holds them.
function tieRepair(c,fixed,style){
 return; // owner: no straps
 const placed=c.prior.slice(fixed.length);
 const loose=new Set(strapPlan(c.prior,c.V,dims).unsecured.filter(id=>{const x=placed.find(i=>i.id===id);return x&&mustTie(x,c.V)}));
 if(!loose.size)return;
 const done=fixed.slice(),bad=new Set(loose);
 for(const it of placed){
  if(bad.has(it.id))continue;
  if(supportItems(it,done.concat(placed.filter(x=>bad.has(x.id))),dims).some(b=>bad.has(b.id))){bad.add(it.id);continue}
  done.push(it)
 }
 const again=placed.filter(x=>bad.has(x.id)).map(x=>({...x,u:0,v:0,w:0,o:0,inside:null,underFrame:null,nestedOn:null,flip:false,mirror:false,bedding18:0,consents:[]}));
 const keep=done.slice(fixed.length);
 c.prior=fixed.slice();c.bodies=c.prior.map(body18);c.m=mass18(c.prior,c.V);c.ask=new Map();c.sig='';
 c.carried=new Map();c.under=new Map();c.limit=new Map(c.prior.map(i=>[i.id,topLimit(i)]));
 for(const it of keep)append(c,it);
 c.fullRoute=true;c.strapCheck=false;
 for(const it of again)if(!step(c,it,style))c.missed.push(it);
 c.fullRoute=false;c.strapCheck=false
}
// Too much weight on one side: take pieces off the heavy side (top ones
// first, never a piece that carries another) and place them again with the
// balance watched.
function balanceRepair(c,fixed,style){
 if(c.m.ok||!c.m.axes)return;
 const placed=c.prior.slice(fixed.length);
 const sign=Math.sign(c.m.moment),W=c.V.hold.W;
 const carries=new Set();for(const [,sh] of c.under)for(const [b] of sh)carries.add(b);
 const side=placed.filter(i=>!carries.has(i.id)&&Math.sign((i.v+dims(i).dv/2)*2/W-1)===sign)
  .sort((a,b)=>b.w-a.w||a.kg-b.kg);
 const out=new Set();let mo=c.m.moment,kg=c.m.kg;
 for(const i of side){
  if(Math.abs(mo)<=Math.max(120,.3*kg))break;
  out.add(i.id);mo-=i.kg*((i.v+dims(i).dv/2)*2/W-1);kg-=i.kg
 }
 if(!out.size)return;
 const keep=placed.filter(i=>!out.has(i.id));
 const again=placed.filter(i=>out.has(i.id)).map(x=>({...x,u:0,v:0,w:0,o:0,inside:null,underFrame:null,nestedOn:null,flip:false,mirror:false,bedding18:0,consents:[]}));
 c.prior=fixed.slice();c.bodies=c.prior.map(body18);c.m=mass18(c.prior,c.V);c.ask=new Map();c.sig='';
 c.carried=new Map();c.under=new Map();c.limit=new Map(c.prior.map(i=>[i.id,topLimit(i)]));
 for(const it of keep)append(c,it);
 c.fullRoute=true;c.strapCheck=false;c.balanceCheck=true;
 for(const it of again.sort((a,b)=>b.kg-a.kg))if(!step(c,it,style))c.missed.push(it);
 c.fullRoute=false;c.strapCheck=false;c.balanceCheck=false
}
// A mover fills a table (between its legs) or a cabinet right after setting
// it down: once more furniture stands around it, that space is out of reach.
function fillVoids(c,order,k,style,done){
 const frame=c.prior.at(-1);
 if(!frame?.form||!furnitureVoids(frame).length)return;
 c.voidOf=frame.id;
 for(let j=k+1;j<order.length;j++){
  const it=order[j];
  if(c.until&&now18()>c.until)break;
  if(done.has(it.id)||it.kg>20||it.fragile||it.kind==='filler'||big(it))continue;
  if(step(c,it,style))done.add(it.id)
 }
 c.voidOf=null
}
function run(order,fixed,env,styleIdx,skip,pilot=null,until=0){
 const c=state(fixed,env,styleIdx);c.until=until;c.slide=styleIdx%STYLES.length>=WALL0;
 const style=STYLES[styleIdx%STYLES.length];
 let looked=0;const done=new Set();
 // owner: wall by wall, as movers do. Take the place nearest the cab and put
 // there whichever remaining thing fits it best, up to the roof, then move back.
 if(styleIdx%STYLES.length>=WALL0){
  const left=order.filter(i=>i.kind!=='filler'),dead=new Set();
  const sig=i=>[i.def,i.L,i.W,i.H,i.kg,!!i.fragile,i.parentId??''].join('|');
  while(left.length){
   if(c.until&&now18()>c.until)break;
   const reps=new Map();
   for(const it of left){const k=sig(it);if(!dead.has(k)&&!reps.has(k))reps.set(k,it)}
   let pick=null,key=Infinity;
   const minSide=Math.min(...left.map(i=>Math.min(i.L,i.W,i.H)));
   for(const [k,it] of reps){
    const rs=place(c,it,style,4);
    if(!rs.length){dead.add(k);continue}
    for(const r of rs){
     const d=dims(r.it),{u,v,w}=r.it;
     // snug: share of its sides touching walls and neighbours
     const snug=contact(c,d,u,v,w)/(d.du*d.dv*.8+d.dv*d.dw+2*d.du*d.dw);
     const flat=w>EPS?supportShape(r.it,c.prior,dims).area/(d.du*d.dv):1;
     // dead gaps: space left beside or above it that nothing left can fill
     let gl=v-inset18(c.V,u,w,d),gr=c.V.hold.W-inset18(c.V,u,w,d)-v-d.dv;
     for(const b of c.bodies){
      if(overlap(u,d.du,b.u,b.du)<=EPS||overlap(w,d.dw,b.w,b.dw)<=EPS)continue;
      if(b.v+b.dv<=v+EPS)gl=Math.min(gl,v-b.v-b.dv);
      if(b.v>=v+d.dv-EPS)gr=Math.min(gr,b.v-v-d.dv)
     }
     const gt=c.V.hold.H-wall-w-d.dw;
     const waste=(gl>EPS&&gl<minSide?gl:0)+(gr>EPS&&gr<minSide?gr:0)+(gt>EPS&&gt<minSide?gt*.5:0);
     const x=u+d.du+w*.03-volume(it)/20000-snug*25+(1-flat)*40+waste*1.5;
     if(x<key&&!(c.wallEnd&&u+d.du>c.wallEnd+EPS)){key=x;pick={it,r}}
    }
   }
   if(!pick)break;
   append(c,pick.r.it,pick.r.req);left.splice(left.indexOf(pick.it),1);done.add(pick.it.id)
  }
  for(const it of order)if(!done.has(it.id)&&it.kind==='filler'&&step(c,it,style))done.add(it.id)
 }
 if(c.wallEnd){for(const it of order)if(!done.has(it.id)){c.missed.push(it);done.add(it.id)}}
 for(let k=0;k<order.length;k++){
  const item=order[k];
  if(done.has(item.id))continue;
  if(c.until&&now18()>c.until){c.missed.push(...order.slice(k));break}
  if(pilot&&looked<pilot.depth&&big(item)&&item.kind!=='filler'&&now18()<pilot.until){
   looked++;
   const options=place(c,item,style,looked===1?pilot.K*2:pilot.K);
   let pick=null,score=-Infinity;
   for(const r of options){
    // the look-ahead estimate uses the quick aisle test; the chosen plan is fully checked
    const t=clone(c);t.fullRoute=false;append(t,r.it,r.req);
    for(const rest of order.slice(k+1)){if(done.has(rest.id))continue;if(now18()>pilot.until)break;if(!step(t,rest,style)&&!skip)break}
    const g=gain(t);
    if(g>score){score=g;pick=r}
   }
   if(pick){append(c,pick.it,pick.req);fillVoids(c,order,k,style,done);continue}
  }else if(step(c,item,style)){fillVoids(c,order,k,style,done);continue}
  c.missed.push(item);
  if(!skip)break
 }
 // what did not fit in its turn gets one more try at the end: the pieces
 // loaded since may have made a platform for it (armchair on a box stack)
 if(skip&&c.missed.length&&!(c.until&&now18()>c.until)){
  const again=c.missed;c.missed=[];
  for(const it of again)if(!step(c,it,style))c.missed.push(it)
 }
 if(globalThis.process?.env?.DBG)console.log('before repair',c.prior.length-fixed.length,c.missed.length);
 repair(c,fixed,style);
 if(globalThis.process?.env?.DBG)console.log('after repair',c.prior.length-fixed.length);
 tieRepair(c,fixed,style);
 if(globalThis.process?.env?.DBG)console.log('after tie',c.prior.length-fixed.length);
 balanceRepair(c,fixed,style);
 if(globalThis.process?.env?.DBG)console.log('after bal',c.prior.length-fixed.length);
 // A piece taken apart is loaded only with all its parts: drop the parts of
 // an incomplete one (and whatever rests on them) and report it as not loaded.
 {
  const size=new Map();for(const i of order)size.set(source(i),(size.get(source(i))||0)+1);
  const have=new Map();for(const i of c.prior.slice(fixed.length))have.set(source(i),(have.get(source(i))||0)+1);
  const broken=new Set([...have].filter(([k,n])=>n<size.get(k)).map(([k])=>k));
  if(broken.size){
   const keep=fixed.slice(),gone=[];
   for(const it of c.prior.slice(fixed.length)){
    if(broken.has(source(it))||supportItems(it,keep.concat(gone),dims).some(b=>gone.includes(b))){gone.push(it);continue}
    keep.push(it)
   }
   const ids=new Set(c.missed.map(i=>i.id));
   c.missed.push(...gone.filter(i=>!ids.has(i.id)).map(x=>({...x,u:0,v:0,w:0,o:0})));
   c.prior=fixed.slice();c.bodies=c.prior.map(body18);c.m=mass18(c.prior,c.V);c.ask=new Map();c.sig='';
   c.carried=new Map();c.under=new Map();c.limit=new Map(c.prior.map(i=>[i.id,topLimit(i)]));
   for(const it of keep.slice(fixed.length))append(c,it)
  }
 }
 const load=c.prior.slice(fixed.length),missed=c.missed;
 const count=new Set(load.map(source)).size;
 const vol=load.reduce((s,i)=>s+volume(i),0);
 if(!load.length)return {count:0,vol:0,load,missed};
 const merit=count*1e6;
 if(!c.m.ok)return {count,vol,load,missed,valid:false};
 const v=validate18(load,fixed,c,merit);
 return {...v,count,vol,missed}
}

// Лучший план за отведённое время: сначала «всё влезло», потом больше вещей, потом объём.
export function setStyles20(list){STYLES.length=0;STYLES.push(...list)}
export function runOnce20(pieces,fixed,env,styleIdx,ordIdx,skip=true){return run(pieces.slice().sort((a,b)=>ORDERS[ordIdx](a,b)||a.id-b.id),fixed,env,styleIdx,skip)}
export function pack20(pieces,fixed,env,{until=now18()+2500,maxRuns=400,shard=0,shards=1}={}){
 // several workers share the search: each takes its own part of phases 2–4
 const mine=k=>k%shards===shard;
 let best=null,runs=0;
 env={...env,memo:new Map()};
 const better=r=>r.valid&&(!best||r.count>best.count||r.count===best.count&&(r.vol>best.vol+1||Math.abs(r.vol-best.vol)<=1&&r.merit>best.merit));
 const total=pieces.length;
 const tryRun=(order,style,skip)=>{
  if(runs>=maxRuns||now18()>until)return false;
  runs++;
  const r=run(order,fixed,env,style,skip,null,until+400);
  if(better(r))best=r;
  return best&&best.count>=total
 };
 const sorted=ord=>pieces.slice().sort((a,b)=>ord(a,b)||a.id-b.id);
 // 0) wall by wall from the cab (each worker one variant)
 for(const st of [WALL0,WALL0+1])if(st%shards===shard%Math.min(2,shards)||shards<2){if(tryRun(sorted(ORDERS[shard===2?3:0]),st,true))break}
 // 1) strict runs (stop at the first piece that does not fit): cheap, often enough
 outer:for(const s of [0,1,2,3])for(const ord of ORDERS)if(tryRun(sorted(ord),s,false))break outer;
 // 2) look-ahead: for the big pieces try a few places each and keep the one that lets the rest in
 const pilots=[[0,0],[0,2],[1,0],[2,5],[3,0],[0,5],[1,2],[2,0],[4,1],[5,3],[6,4],[1,5]];
 if(!best||best.count<total)for(const [k,[s,o]] of pilots.entries()){
  if(!mine(k)||k>=6*shards)continue;
  if(runs>=maxRuns||now18()>until)break;
  runs++;
  const r=run(sorted(ORDERS[o]),fixed,env,s,true,{depth:6,K:5,until},until+400);
  if(better(r))best=r;
  if(best&&best.count>=total)break
 }
 // 3) skip mode: load what fits, leave the rest (partial loading)
 let k3=0;
 if(!best||best.count<total)outer2:for(const s of STYLES.keys())for(const ord of ORDERS)if(mine(k3++)&&tryRun(sorted(ord),s,true))break outer2;
 // 3b) re-pack, as movers do: whatever was left out goes in earlier, the rest
 // keeps the order that worked; repeat with what is still left out
 const byId=new Map(pieces.map(p=>[p.id,p]));
 const src=i=>byId.get(i.id)??byId.get(i.parentId)??byId.get(i.stackOf);
 for(let round=0;round<8&&best&&best.count<total&&now18()<until&&runs<maxRuns;round++){
  const inside=[...new Set(best.ordered.filter(i=>i.in!==false).map(src).filter(Boolean))];
  const seen=new Set(inside);const out=pieces.filter(p=>!seen.has(p));
  if(!out.length)break;
  const lead=out.slice().sort((a,b)=>Math.max(b.L,b.W,b.H)-Math.max(a.L,a.W,a.H)||volume(b)-volume(a));
  const orders=[lead.concat(inside),inside.slice(0,Math.ceil(inside.length/3)).concat(lead,inside.slice(Math.ceil(inside.length/3)))];
  let improved=false;
  for(const order of orders)for(const st of [round%STYLES.length,(round+3)%STYLES.length]){
   const before=best;tryRun(order,st,true);if(best!==before)improved=true;
   if(best.count>=total)break
  }
  if(!improved&&round>2)break
 }
 // 4) deterministic perturbations of the best order
 let x=(0x9e3779b9+shard*0x85ebca6b)>>>0;const rnd=n=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return Math.floor(x*n/4294967296)};
 for(let k=0;k<1000&&(!best||best.count<total)&&now18()<until&&runs<maxRuns;k++){
  const base=pieces.slice().sort((a,b)=>ORDERS[k%ORDERS.length](a,b)||a.id-b.id);
  for(let j=0;j<1+rnd(3);j++){const a=rnd(base.length),b=rnd(base.length);[base[a],base[b]]=[base[b],base[a]]}
  tryRun(base,rnd(STYLES.length),true)
 }
 return {best,runs}
}
