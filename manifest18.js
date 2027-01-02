// Boundary between the customer's original list and the solver's physical
// pieces. A dismantled bed still has one editable set of dimensions.
export function originals18(pieces){
 const groups=new Map();
 for(const i of pieces){
  const id=i.parentId??i.id;
  if(groups.has(id))continue;
  const a=i.origin18;
  groups.set(id,a?{...a,id,in:i.in,trip:i.trip}:i)
 }
 return [...groups.values()].sort((a,b)=>a.id-b.id)
}
export function question18(q,all){
 if(!q.title)return all;
 return all.map(i=>{
  if(i.id!==q.id)return i;
  const source=i.origin18||i;
  return {...source,askOrientations:{[source.o]:q.title}}
 })
}
export function shown18(all,lang,z){
 if(!z&&all.some(i=>i.parentId!=null)){
  const grouped=originals18(all);
  all=grouped.map(i=>{
   const parts=all.filter(p=>(p.parentId??p.id)===i.id);
   const apart18=parts.some(p=>p.kind==='panel');
   if(!parts[0]?.origin18)return apart18?{...i,apart18}:i;
   return {...i,apart18,reportCm3:parts.reduce((s,p)=>s+p.volumeCm3,0),reason:parts[0].reason,reason18:parts[0].reason18}
  })
 }
 if(!all.some(i=>!i.in))return all;
 const detail=all.find(i=>i.reason18)?.reason18;
 const blocked=all.find(i=>!i.in),reason=blocked.reason;
 const msg=detail?.[lang]||
   (reason==='lift'?{ru:'Поддон без погрузчика или рохли',es:'Palé sin transpaleta ni carretilla',en:'Pallet without a forklift or pallet truck'}:
   null)?.[lang]; // owner: always name the thing that does not fit
 return msg?all.map(i=>i===blocked?{...i,name:msg}:i):all
}
export function grouped18(pieces,id){
 return pieces.find(i=>i.id===id)?.parentId??id
}
export function input18(i){
 return [i.def,i.names?0:i.name,i.L,i.W,i.H,i.kg,!!i.fragile]
}
// v28 (audit): identical rows travel once with a count (st.c); 180 cartons
// make a short link. Older links without st.c still open.
export function group18(rows){
 const i=[],c=[],at=new Map();
 for(const r of rows){const k=JSON.stringify(r);if(at.has(k))c[at.get(k)]++;else{at.set(k,i.length);i.push(r);c.push(1)}}
 return c.some(n=>n>1)?{i,c}:{i}
}
export function ungroup18(st){
 if(!Array.isArray(st.c))return st;
 if(st.c.length!==st.i.length||!st.c.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=200))return {...st,i:[]};
 const i=[];st.i.forEach((r,k)=>{for(let n=0;n<st.c[k]&&i.length<=200;n++)i.push(r)});
 const {c,...rest}=st;return {...rest,i}
}
export function read18(st,catalog,makeItem,start){
 if(!Array.isArray(st.i)||!st.i.length||st.i.length>200)return null;
 const selection=[];
 for(const r of st.i){
  if(!Array.isArray(r)||r.length<6||!r.slice(2,6).every(Number.isFinite))return null;
  const [id,name,L,W,H,kg]=r;
  if(Math.min(L,W,H)<(id==="b_zinc"?0.01:1)||Math.max(L,W,H)>999||kg<0||kg>5000)return null;
  const def=catalog.find(d=>d.id===id)||(id==='own'?{id,m:'box',name:String(name||'?').slice(0,40)}:null);
  if(!def)return null;
  const fragile=st.geometry===18?r[6]:r[16];
  selection.push(makeItem({...def,L,W,H,kg,fragile:!!def.fragile||!!fragile},start+selection.length))
 }
 return selection
}
