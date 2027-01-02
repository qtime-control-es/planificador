// Worker-only material properties. Never mutate the catalogue, even when
// makeItem supplied shared forms / allowed arrays. Lengths in cm, mass in kg.
import {properties,sofaVolume} from './rules11.js?v=35';
const wall=3; // same as limits18.wall

const boxLimits = {boxS:30,boxM:45,boxL:50}; // owner: movers stack moving boxes to the roof
const furniture = new Set(['sofa','armchair','chair','dresser','wardrobe','table','bed']);
const kinds = new Set(['long','sheet','sack','block','pallet','liquid','filler','panel','furniture','box','ordinary']);
const flat = [0,1];
const materialNames = [
 ['pallet', /^(?:евро)?(?:пал+ет\p{L}*|поддон\p{L}*)$|^(?:euro)?pal(?:l?ets?|es?)$/u],
 ['liquid', /^(?:канистр\p{L}*|ведр\p{L}*|краск\p{L}*|bidon(?:es)?|garrafas?|cubos?|pinturas?|buckets?|paint|jerrycans?|canisters?)$/u],
 ['sheet', /^(?:гипсокартон\p{L}*|гкл|осб|осп|фанер\p{L}*|дсп|двп|мдф|лист\p{L}*|osb|mdf|pladur|yesocarton|contrachapad[oa]s?|tableros?|laminas?|planchas?|drywall|plasterboard|sheetrock|plywood|sheets?)$/u],
 ['long', /^(?:профил\p{L}*|труб\p{L}*|доск\p{L}*|брус(?:ья|а|ки|ок)?|реик\p{L}*|perfil(?:es)?|tablon(?:es)?|tablas?|liston(?:es)?|tubos?|tuberias?|vigas?|profiles?|pipes?|planks?|beams?|boards?|battens?|timber|lumber)$/u],
 ['block', /^(?:кирпич\p{L}*|блок\p{L}*|плитк\p{L}*|кафел\p{L}*|керамогранит\p{L}*|ladrillos?|bloques?|baldosas?|azulejos?|losetas?|bricks?|blocks?|tiles?)$/u],
 ['sack', /^(?:цемент\p{L}*|песок|песк\p{L}*|смес\p{L}*|гипс\p{L}*|штукатурк\p{L}*|cemento|mortero|arena|yeso|cement|sand|plaster|concrete)$/u],
 ['filler', /^(?:сумк\p{L}*|подуш\p{L}*|одеял\p{L}*|одежд\p{L}*|плед\p{L}*|bolsas?|almohadas?|cojines?|mantas?|edredones?|ropa|bags?|pillows?|cushions?|blankets?|duvets?|clothes|clothing)$/u],
 ['sack', /^(?:мешок|мешк\p{L}*|sacos?|sacks?)$/u],
 ['box', /^(?:коробк\p{L}*|cajas?|box(?:es)?)$/u]
];
function classify(i){
 const declared=i.materialType??i.kind;
 if(kinds.has(declared))return declared;
 if(Object.hasOwn(boxLimits,i.def))return 'box';
 if(furniture.has(i.def)||i.disassembly?.parts)return 'furniture';
 if(i.def==='pallet')return 'pallet';
 if(i.def==='mattress'||i.def==='rug')return 'ordinary';
 if(i.compressible||['bag','clothes','blanket','duvet','pillow','cushion'].includes(i.def))return 'filler';
 if(i.def && i.def!=='own')return 'ordinary';
 const words=String(i.name||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/\p{L}+/gu)||[];
 // Match whole words. More specific contents outrank generic packaging:
 // 'box of tiles', 'мешок с одеждой', 'bolsa de cemento'.
 if(/placas? de yeso/.test(words.join(' ')))return 'sheet';
 return materialNames.find(([,pattern])=>words.some(w=>pattern.test(w)))?.[0]||'ordinary'
}
const product=p=>p.L*p.W*p.H;
const validSize=p=>p&&[p.L,p.W,p.H].every(n=>Number.isFinite(n)&&n>0);
const validMass=n=>Number.isFinite(n)&&n>=0;
const atLeastOne=n=>Number.isSafeInteger(n)&&n>=1;

export function normalize18(item,V){
 const kind=classify(item),sourceDef=item.sourceDef??item.def??'own';
 const own=sourceDef==='own';
 const def=own&&kind!=='ordinary'&&kind!=='furniture'?'material-'+kind:item.def??sourceDef;
 const x={m:'box',o:0,u:0,v:0,w:0,in:false,trip:1,...item,def,sourceDef,kind};
 const i={...properties(x),...x};
 const kg=i.kg;
 const rules={
  long:{allowed:[0,2],topKg:Math.max(5*kg,100)},
  sheet:{allowed:[0,2],lowFlat:true,topKg:300},
  sack:{allowed:flat,maxLayers:6,topKg:5*kg},
  block:{allowed:flat,maxStackCm:80,topKg:Math.max(0,Math.floor(80/i.H)-1)*kg},
  pallet:{allowed:flat,floorOnly:true,requiresLift:true,topKg:0},
  liquid:{allowed:flat,topKg:20}, // owner: a closed bucket goes anywhere upright, a light thing on its lid
  filler:{allowed:[0,1,2,3,4,5],compressible:true,topKg:0},
  panel:{allowed:[0,1,2],lowFlat:true,topKg:i.parent?.kg??kg},
  box:{topKg:boxLimits[def]??15}
 }[kind];
 if(rules){
  // makeItem('own',...) always supplies topKg:0, the generic unknown
  // object rating. maxTopKg can explicitly lower a material rating to 0.
  const cap=own&&item.def==='own'&&item.topKg===0?Infinity:item.topKg??Infinity;
  const allowed=rules.allowed?.filter(o=>!i.allowed||i.allowed.includes(o))||i.allowed;
  Object.assign(i,rules,{allowed,topKg:Math.min(rules.topKg,cap,item.maxTopKg??Infinity)});
 }
 if(i.fragile)i.topKg=0;
 // v28 (owner: what bends, bends): a mattress a little taller than the hold
 // stands on its end with the top folded over under the roof
 if(i.def==='mattress'&&V?.hold&&(!i.allowed||i.allowed.includes(2))){
  const room=V.hold.H-wall-1;
  // the folded poses (4, 5) are offered only when the plain search leaves something out (bendable18 in solver18)
  if(i.L>room&&i.L-room<=25&&i.H<=30)i.bend18=room;else delete i.bend18
  // a plan saved with the mattress folded keeps that pose
  if(i.bend18&&(i.o===4||i.o===5))i.allowed=[...new Set([...(i.allowed||[0,1,2,3]),4,5])]
 }
 i.needsStrap=true;
 i.volumeCm3=kind==='filler'&&i.volumeCm3>0?i.volumeCm3:sofaVolume(i);
 return i
}

// A measured envelope can override the conservative grid estimate. Pieces
// in a banded pack have no inter-item gaps, unlike independently loaded ones.
function bundleEnvelope(piece,kind,n){
 const {L,W,H,bundle}=piece;
 if(bundle){
  if(!validSize(bundle)||bundle.L<L||bundle.W<W||bundle.H<H||product(bundle)+1e-6<product(piece)*n)
   throw new RangeError('bundle must enclose all pieces');
  return {L:bundle.L,W:bundle.W,H:bundle.H}
 }
 if(kind==='sheet')return {L,W,H:H*n};
 // Rectangular rows of profiles. Rounded-up last row stays inside the
 // envelope, including the unusable corner for an incomplete row.
 const columns=Math.min(n,Math.max(1,Math.round(Math.sqrt(n*H/W))));
 return {L,W:W*columns,H:H*Math.ceil(n/columns)}
}

// One record, or an array of records. L,W,H and kg are always PER UNIT.
// For sheets H is thickness. For long stock L is length. For packaged
// tile the unit is one complete box; buy a whole last box even if partial.
// An explicit bundleSize groups sheets/profiles only, never bricks or sacks.
export function materialUnits18(input,V,{startId=1}={}){
 const items=[];
 for(const record of Array.isArray(input)?input:[input]){
  if(!validSize(record))throw new RangeError('L, W and H must be positive cm');
  const {quantity,qty,count,bundleSize=1,areaM2,m2PerBox,kgPerM2,bundle,...spec}=record;
  let units=quantity??qty??count??1,kg=spec.kg;
  if(areaM2!=null){
   if(!Number.isFinite(areaM2)||areaM2<0||!Number.isFinite(m2PerBox)||m2PerBox<=0)
    throw new RangeError('tile area and coverage per box required');
   const q=areaM2/m2PerBox;
   units=q>0?Math.max(1,Math.ceil(q-Number.EPSILON*q)):0;
   kg??=kgPerM2*m2PerBox;
   spec.kind??='block'
  }
  if(!validMass(kg)||!Number.isSafeInteger(units)||units<0||!atLeastOne(bundleSize))
   throw new RangeError('invalid mass, quantity or bundleSize');
  const kind=classify(spec);
  if((bundleSize>1||bundle)&&!['sheet','long'].includes(kind))
   throw new RangeError('only sheets or long stock can be bundled');
  for(let j=0;j<units;j+=bundleSize){
   const pieces=Math.min(units-j,bundleSize);
   const size=bundleSize>1||bundle?bundleEnvelope(record,kind,pieces):{};
   const pack={def:'own',m:'box',name:kind,...spec,...size,id:startId+items.length,
    kind,pieces,kg:kg*pieces,unitKg:kg,contentsCm3:product(record)*pieces};
   if(areaM2!=null)pack.coveredM2=m2PerBox*pieces;
   items.push(normalize18(pack,V))
  }
 }
 return items
}

// Only worker estimates, not manufacturer dimensions. A measured parts
// list replaces the complete estimate. Keep a rigid bed base and wardrobe
// back intact, not arbitrarily chopped to fit a vehicle. The default bed
// and table use the proportions of the corresponding v17 catalogue forms.
function estimateParts({def,L,W,H}){
 const part=(part,L,W,H)=>({part,name:part,L,W,H});
 switch(def){
  case 'bed':{
   const rail=H*23/45;
   return [part('headboard',W,H,L*15/200),part('footboard',W,rail,4),
    part('left-rail',L,rail,4),part('right-rail',L,rail,4),part('base',L,W,6)]
  }
  case 'table':{
   const top=H*13/75,sx=L*15/160,sy=W*15/90;
   return [part('tabletop',L,W,top),part('legs',H-top,4*Math.max(sx,sy),Math.min(sx,sy))]
  }
  case 'wardrobe':
   // 2 sides / 2 doors / 6 transverse boards at 2.5 cm, one 2 cm back.
   return [part('sides',H,W,5),part('doors',H,L/2,5),part('shelves',L,W,15),part('back',H,L,2)]
  default:return null
 }
}

// Largest remainders with deterministic tie-breaking preserve integer kg
// across the whole set. A fractional source mass keeps its residual.
function assignMass(parts,kg){
 const total=parts.reduce((n,p)=>n+product(p),0);
 const reserve=kg>=parts.length?1:0;
 const rows=parts.map((p,k)=>{
  const share=(kg-reserve*parts.length)*product(p)/total;
  p.kg=reserve+Math.floor(share);
  return {p,k,f:share-Math.floor(share)}
 }).sort((a,b)=>b.f-a.f||a.k-b.k);
 let rest=kg-parts.reduce((n,p)=>n+p.kg,0);
 for(const {p} of rows){
  if(rest<=0)break;
  const extra=Math.min(1,rest);
  p.kg+=extra;
  rest-=extra
 }
}

export function disassembly18(item){
 if(item.canDisassemble===false||item.disassembly===false||item.disassembly?.canDisassemble===false||
  item.kind==='panel'||!validSize(item)||!validMass(item.kg))return null;
 const supplied=item.disassembly?.parts;
 const raw=supplied??estimateParts(item);
 if(!Array.isArray(raw)||raw.length<2||raw.length>64||!raw.every(validSize))return null;
 const parts=raw.map((p,k)=>({...p,part:p.part??String(k+1),name:p.name??p.part??String(k+1)}));
 if(parts.some(p=>p.kg!=null)){
  if(!parts.every(p=>validMass(p.kg))||Math.abs(parts.reduce((n,p)=>n+p.kg,0)-item.kg)>1e-6)return null
 }else assignMass(parts,item.kg);
 return {canDisassemble:true,estimated:supplied==null,parts}
}

export function dismantle18(item,V){
 const spec=disassembly18(item);
 if(!spec)return [];
 const {id,name,def,kg}=item;
 const parent={id,name,def,kg,estimated:spec.estimated};
 return spec.parts.map((p,k)=>normalize18({...p,
  id:k===0?id:-(Math.abs(id)*64+k),parentId:id,parent,
  sourceDef:def,def:'material-panel',m:'box',kind:'panel',fragile:!!(item.fragile||p.fragile)
 },V))
}
