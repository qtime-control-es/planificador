import {orientations as permitted,permission,topLimit} from './rules11.js?v=44';
import {VEHICLES} from './vehicles.js?v=44';
// One-trip Trafic recommendation. All lengths are cm and masses are kg.
// q-time.es index.html (daily base rates incl. VAT) and cargo.js (L2H1).
export const RATES = Object.freeze({trafic: 70, master: 90});

// Renault Trafic III L2H1 panel van, 125/145 hp, not the crew van.
// https://autocatalogarchive.com/wp-content/uploads/2019/04/Renault-Trafic-2017-ES-.pdf#page=32
// https://autocatalogarchive.com/wp-content/uploads/2019/04/Renault-Trafic-2018-UK.pdf#page=30
// The ES sheet gives 129.5 cm for rear entry. Use the lesser of that and
// the UK 132 cm. The narrow upper width is 136.8 cm (139.1 at floor level).
// The arch silhouette and side track used by floor.js are schematic. Reuse
// the proportions in q-time.es/cargo.js, never the silhouette for clearance.
const hold = Object.freeze({L:293.7, W:166.2, H:138.7, arches:126.8});
export const TRAFIC = Object.freeze({
 id:'trafic', name:'Renault Trafic L2H1', hold, volumeM3:6,
 arch:Object.freeze({u0:hold.L*(485-158-88)/430, u1:hold.L*(485-158)/430, h:hold.W*48/248, schematic:true}),
 doorRear:Object.freeze({w:136.8, h:129.5, baseWidth:139.1}),
 doorSide:Object.freeze({w:90.7, h:128.4, u0:0, u1:103, side:'right', schematic:true}),
 payload:1280, mass:Object.freeze({gvw:3040, kerb:1760}),
 axle:Object.freeze({emptyF:1133, emptyR:627, maxF:1585, maxR:1650, wheelbase:349.8, rearOverhang:96.8}),
 booking:'https://q-time.es/#inquiry'
});

// No VIN, exact lining or occupant weights are required to run the planner.
// Use a conservative screen, not a vehicle-specific load certification.
// Rated occupants (EU 1230/2012), 3 front seats, Renault kerb tolerance 5%.
const CREW=3*75, KERB_FACTOR=1.05;
// v29: the same weight limit as the Trafic planner itself, so the hint never disagrees with it
const MAX_CARGO=Math.min(VEHICLES.trafic.payload,VEHICLES.trafic.mass.gvw-VEHICLES.trafic.mass.kerb);
const EPS=1e-7, WALL=2, GAP=.5, LIFT=1; // planning clearances, not OEM dimensions
const REAR=hold.L-WALL;
const HEIGHT=Math.min(hold.H,TRAFIC.doorRear.h)-WALL-LIFT;
// Reserve the space either side of the arches over the *whole* journey.
// This guarantees a straight rear loading path regardless of arch shape.
const LEFT=(hold.W-Math.min(hold.arches,TRAFIC.doorRear.w))/2+WALL;
const RIGHT=hold.W-LEFT;
const WIDTH=RIGHT-LEFT;
const VOLUME=TRAFIC.volumeM3*1e6;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
// Length at 40 cm above the floor is 293.7 cm. At 1 m it is only 265.
// Above 1 m conservatively reserve another full setback for the bulkhead.
const front=height=>WALL+(height+LIFT<=40?0:height+LIFT<=100?1:2)*(hold.L-265);
const UPRIGHT=new Set(['fridge','washer','tv','microwave']);
const CARTON=new Set(['boxS','boxM','boxL']);

// Same six orientation codes as the main planner. Changes to this alternative
// layout never mutate the selected rotation, trip, or tie-downs on the Master.
function orientations(item,kind){
 const {L,W,H}=item;
 const variants=[[L,W,H],[W,L,H],[L,H,W],[H,L,W],[H,W,L],[W,H,L]];
 const result=[];
 for(let o=0;o<(item.up||UPRIGHT.has(kind)?2:6);o++){
  if(!permitted({...item,def:kind}).includes(o)||permission({...item,def:kind,o}).some(q=>!item.consents?.includes(q.key)))continue;
  const [du,dv,dw]=variants[o];
  if(dv>WIDTH+EPS||dw>HEIGHT+EPS||front(dw)+du>REAR+EPS)continue;
  if(result.some(d=>d.du===du&&d.dv===dv&&d.dw===dw))continue;
  result.push({du,dv,dw,o});
 }
 return result;
}

// Front and rear upper bounds are computed separately. The floor ends
// before the bumper, so we bound the rear axle's distance from the floor
// edge by [0, rear overhang]. Assume each item's mass is centred. The crew
// reserve is charged in full in *each* bound, but only once against GVW.
function balance(placed,kg){
 const {emptyF,emptyR,maxF,maxR,wheelbase:wb,rearOverhang}=TRAFIC.axle;
 let back=0,left=Infinity,right=-Infinity,foreMoment=0,sideMoment=0;
 for(const b of placed){
  back=Math.max(back,b.u+b.du);
  left=Math.min(left,b.v);right=Math.max(right,b.v+b.dv);
  foreMoment+=b.item.kg*(hold.L-b.u-b.du/2);
  sideMoment+=b.item.kg*(b.v+b.dv/2);
 }
 const f=emptyF*KERB_FACTOR+CREW+foreMoment/wb;
 const r=emptyR*KERB_FACTOR+CREW+kg+(kg*rearOverhang-foreMoment)/wb;
 // A common translation preserves support and every previously tested path.
 const min=Math.max(0,(f-maxF)*wb/kg), max=Math.min(REAR-back,(maxR-r)*wb/kg);
 if(min>max+EPS)return null;
 const along=clamp(hold.L*.5-back*.5,min,max);
 const across=clamp(hold.W/2-sideMoment/kg,LEFT-left,RIGHT-right);
 return placed.map(({item,o,u,v,w})=>({...item,o,u:u+along,v:v+across,w,in:true,trip:1}));
}

function pack(order,strategy,budget){
 const placed=[],edges=new Set([LEFT]);
 let end=0;
 for(const {item,kind,variants} of order){
  let best=null,bestScore=Infinity;
  const carton=CARTON.has(kind);
  for(const d of variants){
   const {du,dv,dw,o}=d;
   // Rear insertion: on every overlapping transverse lane, start strictly
   // behind all the previously loaded objects. No lateral moves or tilting.
   for(const v of edges){
    if(v+dv>RIGHT+EPS)continue;
    let u=front(dw);
    for(const b of placed){
     if(--budget.checks<0)return null;
     if(v+dv+GAP<=b.v+EPS||v>=b.v+b.dv+GAP-EPS)continue;
     u=Math.max(u,b.u+b.du+GAP);
     if(u+du>REAR+EPS)break;
    }
    if(u+du>REAR+EPS)continue;
    const score=strategy===0 ? Math.max(end,u+du)*3+u+v*.35+(o>1?90:0)
      : strategy===1 ? u*3+v+dv*.35+(o>1?8:0)
      : u*3+v+(du>WIDTH?dv:du*.5)+(o>1&&du<=WIDTH?12:0);
    if(score<bestScore){bestScore=score;best={item,kind,...d,u,v,w:0}}
   }
   // Only matching catalog cartons may form a stack. No heavier box above
   // a lighter one, no bridging, no reliance on unverified furniture strength.
   if(!carton||item.kg>35)continue;
   for(const support of placed){
    if(!topLimit(support.item)||support.item.fragile||topLimit(support.item)<item.kg*(support.level||1)||(support.level||1)>=3||support.kind!==kind||support.du!==du||support.dv!==dv||item.kg>support.item.kg)continue;
    const {u,v}=support,w=support.w+support.dw;
    if(w+dw>HEIGHT+EPS||u<front(w+dw)-EPS)continue;
    const score=strategy===0?Math.max(end,u+du)*3+u+v*.35+w: u*3+v+dv*.35+w*.15;
    if(score>=bestScore)continue;
    let blocked=false;
    for(const b of placed){
     if(--budget.checks<0)return null;
     if(b.w+b.dw<=w+EPS||b.u+b.du+GAP<=u+EPS||b.v+b.dv+GAP<=v+EPS||b.v>=v+dv+GAP-EPS)continue;
     blocked=true;break
    }
    if(!blocked){bestScore=score;best={item,kind,...d,u,v,w,level:(support.level||1)+1}}
   }
  }
  if(!best)return null;
  placed.push(best);
  end=Math.max(end,best.u+best.du);
  edges.add(best.v+best.dv+GAP);
 }
 return placed;
}

// A negative answer means a suitable layout could not be verified. It does
// not prove the load impossible, e.g. via the side door or flexible packing.
export function estimate(items){
 let kg=0,volume=0;
 const fail=reason=>({fits:false,reason,percent:100*volume/VOLUME,kg,placements:[]});
 if(!Array.isArray(items)||items.length>200)return fail('invalid');
 if(!items.length)return fail('empty');
 if(items.some(i=>i.flip||i.inside))return fail('layout');
 const order=[];
 for(const item of items){
  if(!item||![item.L,item.W,item.H,item.kg].every(n=>Number.isFinite(n)&&n>0))return fail('invalid');
  const kind=item.def??item.id,vol=item.L*item.W*item.H;
  if(!Number.isFinite(vol+volume+kg+item.kg))return fail('invalid');
  kg+=item.kg;volume+=vol;
  order.push({item,kind,vol,longest:Math.max(item.L,item.H,item.W),variants:orientations(item,kind)});
 }
 if(kg>MAX_CARGO+EPS)return fail('weight');
 if(volume>VOLUME)return fail('volume');
 if(order.some(x=>!x.variants.length))return fail('dimensions');
 const budget={checks:360000};
 let reason='layout';
 for(let strategy=0;strategy<3&&budget.checks>0;strategy++){
  order.sort(strategy===0?(a,b)=>b.vol-a.vol||b.item.kg-a.item.kg:
   (a,b)=>b.longest-a.longest||b.vol-a.vol||b.item.kg-a.item.kg);
  const packed=pack(order,strategy,budget);
  if(!packed)continue;
  const placements=balance(packed,kg);
  if(placements)return {fits:true,reason:null,percent:100*volume/VOLUME,kg,placements};
  reason='axle';
 }
 return fail(reason);
}
