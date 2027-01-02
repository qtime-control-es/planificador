// Catalogue adapter. Keep the pack on the load list and recover the
// customer's original unit, including edits, whenever the pencil is used.
import {BUILD19,GROUP19} from './buildcatalog19.js?v=42';
import {materialUnits18} from './materials18.js?v=42';
import {properties} from './rules11.js?v=42';
export const stock19=new Map(BUILD19.map(d=>[d.id,d]));
export const normalized19=s=>String(s||'').toLowerCase().normalize('NFD')
 .replace(/\p{M}/gu,'').replace(/ё/g,'е').replace(/²/g,'2').replace(/(\d),(\d)/g,'$1.$2')
 .replace(/[^\p{L}\d.]+/gu,' ').trim();
// v29: everyday synonyms and word endings ("софа" finds the sofa, "кирпичи" the bricks, "neveras" the fridge)
const SYN19={софа:'диван',тахта:'диван',кушетка:'диван',канапе:'диван',холодос:'холодильник',телек:'телевизор',тв:'телевизор',
 стиралка:'стиральн',посудомойка:'посудомоеч',кот:'кошка',котик:'кошка',пес:'собака',пёс:'собака',couch:'sofa',settee:'sofa',
 tv:'tele',telly:'tele',refrigerator:'fridge',washer:'washing',kitty:'cat',puppy:'dog',nevera:'nevera',frigorifico:'nevera',
 tele:'tele',televisor:'tele',lavadora:'lavadora',sillon:'sillon',cama:'cama'};
const forms19=w=>{
 const out=[w];if(SYN19[w])out.push(normalized19(SYN19[w]));
 if(/[а-я]/.test(w)){const st=w.replace(/(ами|ями|ов|ев|ей|ам|ям|ах|ях|ой|ый|ий|ая|яя|ое|ее|ые|ие|а|я|ы|и|у|ю|е|о|ь)$/,'');if(st.length>=3)out.push(st)}
 else if(w.length>3)out.push(w.replace(/es$/,''),w.replace(/s$/,''));
 return out
};
export function search19(d,query){
 const q=normalized19(query);
 if(!q)return true;
 const words=[...Object.values(d.n||{}),...d.v||[],...Object.values(GROUP19[d.group]||{}),d.L,d.W,d.H,d.kg];
 const text=normalized19(words.join(' '));
 return text.includes(q)||q.split(' ').filter(Boolean).every(s=>forms19(s).some(f=>f&&text.includes(f)))
}
// Sheets and long stock travel as one strapped pack (a mover tapes planks and pipes together).
const combined=d=>(d.kind==='sheet'&&d.id!=='insulation'||d.group==='long'||d.section&&d.kind==='long')&&!d.fragile;
export function unit19(it){
 const saved=it.unit19;
 return saved||{...stock19.get(it.def),id:it.def,m:it.m,name:it.name,n:it.names,L:it.L,W:it.W,H:it.H,kg:it.kg,fragile:it.fragile,up:it.up}
}
export const units19=it=>it.pack19||1;
export const total19=list=>list.reduce((n,it)=>n+units19(it),0);
export function pack19(d,n){
 const base=stock19.get(d.id);
 if(!base||n<=1||!combined(base)||d.fragile)return d;
 const {id,L,W,H,kg,fragile}=d;
 const unit={id,m:base.m,n:base.n,L,W,H,kg,fragile:!!fragile,up:base.up};
 // These are sold as strapped packs. Sheets lie face to face. Multiple
 // profile packs are bundled together with the existing v18 envelope.
 const [pack]=materialUnits18({...base,...unit,def:id,quantity:n,bundleSize:n});
 const names=Object.fromEntries(Object.entries(base.n).map(([lang,s])=>[lang,s+' × '+n]));
 return {...unit,W:pack.W,H:pack.H,kg:pack.kg,m:['drywall','drywallWet'].includes(id)?id+'Stack':base.m,
  n:names,unit19:unit,pack19:n}
}
export function order19(rows){
 const out=[];
 for(const {d,n} of rows){
  if(!n)continue;
  const pack=pack19(d,n);
  if(pack.pack19)out.push(pack);
  else for(let i=0;i<n;i++)out.push(d)
 }
 return out
}
// Reapply the catalogue metadata after an edit, a removal, or a saved link.
// Top loads for materials are supplied by v18 from the actual unit size/mass.
// The big catalogue says 0 kg on top for nearly everything. Movers do stack:
// bundles on bundles, boxes on a chest or a washer. Same scale as our own items
// (chest 40, fridge/washer 30, chair and small things 0).
function top715(kind,d){
 if(kind==='long')return Math.max(5*d.kg,100);
 if(kind==='liquid')return 20;
 if(kind==='furniture'&&d.kg>=10)return Math.min(40,Math.max(10,Math.round(.8*d.kg)));
 if(kind==='ordinary'&&d.kg>=10&&d.H<=120)return Math.min(30,Math.round(.6*d.kg));
 return 0
}
export function cargo19(d,id,lang){
 const base=stock19.get(d.id);
 const {kind,allowed,up,requiresLift,floorOnly,needsStrap}=base;
 const names=d.n||base.n;
 if(base.section){
  // things from the big catalogue: rules from the item card (turns, load on top)
  const it={id,def:base.id,m:d.m||base.m,name:names[lang],names,kind:base.kind,
   allowed:base.allowed,up:base.up,requiresLift:!!(base.requiresLift||d.kg>=130),floorOnly:base.floorOnly,needsStrap:base.needsStrap,
   topKg:d.fragile||base.fragile?0:base.topKg||top715(base.kind,d),L:d.L,W:d.W,H:d.H,kg:d.kg,fragile:!!(d.fragile??base.fragile),pack19:d.pack19,unit19:d.unit19,o:0,u:0,v:0,w:0,in:false,trip:1};
  return {...it,...properties(it),kind:it.kind,requiresLift:it.requiresLift}
 }
 return {id,def:base.id,m:d.m||base.m,name:names[lang],names,kind,allowed,up,requiresLift,floorOnly,needsStrap,
  L:d.L,W:d.W,H:d.H,kg:d.kg,fragile:!!d.fragile,pack19:d.pack19,unit19:d.unit19,
  o:0,u:0,v:0,w:0,in:false,trip:1}
}
export function save19(it,serialize){
 if(!it.pack19)return serialize(it);
 const d=unit19(it);
 return [d.id,0,d.L,d.W,d.H,d.kg,!!d.fragile,it.pack19]
}
export function restore19(st,make,start){
 let total=0;
 return (d,id)=>{
  const raw=st.geometry===18&&stock19.has(d.id)?st.i[id-start][7]:null;
  const n=Number.isSafeInteger(raw)&&raw>1&&raw<=200?raw:1;
  total+=n;
  if(total>200)throw new RangeError('Catalogue quantity exceeds plan capacity');
  return make(pack19(d,n),id)
 }
}
export function amount19(d,quantity,mode){
 if(mode==='area'){
  const base=stock19.get(d.id);
  if(!base?.m2PerBox||!Number.isFinite(quantity)||quantity>200*base.m2PerBox+.00001)return 201;
  return materialUnits18({...base,def:d.id,areaM2:quantity}).length
 }
 return mode==='pieces'?Math.ceil(quantity/10):quantity
}

