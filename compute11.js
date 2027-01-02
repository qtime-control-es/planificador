// Fresh isolated search state per transaction. No access to microphones,
// booking, persistent storage or the scene in this worker.
const live=new Set();
function run(data){
 return new Promise((resolve,reject)=>{
  const thread=new Worker(new URL('./worker11.js?v=33',import.meta.url),{type:'module'});
  const end=()=>{clearTimeout(timer);thread.terminate();live.delete(stop)};
  const stop=()=>{end();reject(new Error('Stopped'))};live.add(stop);
  const timer=setTimeout(()=>{end();reject(new Error('Search timeout'))},Math.max(15000,(data.options?.deadlineMs||0)+8000));
  thread.onmessage=e=>{end();if(e.data.ok)resolve(e.data.result);else reject(new Error(e.data.message))};
  thread.onerror=()=>{end();reject(new Error('Unable to start worker'))};
  thread.postMessage(data)
 })
}
// More of the customer's things loaded wins; then fewer questions; then one trip.
export function rank11(r){
 if(!r||!Array.isArray(r.ordered))return [-1,0,0];
 const inside=new Set(r.ordered.filter(i=>i.in!==false).map(i=>i.parentId??i.id)).size;
 const trips=new Set(r.ordered.filter(i=>i.in!==false).map(i=>i.trip||1)).size;
 return [inside,-(r.questions?.length||0),-trips]
}
export function better11(a,b){
 const x=rank11(a),y=rank11(b);
 for(let k=0;k<x.length;k++)if(x[k]!==y[k])return x[k]>y[k];
 return false
}
// The packing search is split across a few workers (each explores its own
// part); the first one also runs the old search as the fallback.
async function shardsRun(data){
 const cores=globalThis.navigator?.hardwareConcurrency||2;
 // at least 2: the second worker tries the furniture taken apart (Safari may report few cores)
 const shards=data.remove?1:Math.max(2,Math.min(3,cores-1));
 if(shards===1)return run(data);
 const all=await Promise.allSettled(Array.from({length:shards},(_,shard)=>
  run({...data,options:{...data.options,shard,shards}})));
 let best=null,error=null;
 for(const r of all){
  if(r.status!=='fulfilled'){error=error||r.reason;continue}
  if(!best||better11(r.value,best))best=r.value
 }
 if(!best)throw error||new Error('Search failed');
 return best
}
const perfect=r=>r&&Array.isArray(r.ordered)&&r.ordered.length&&r.ordered.every(i=>i.in!==false&&(i.trip||1)===1)&&!r.questions?.length;
// v28: quick search first (about 1.5 s); if everything fits, done. Otherwise the
// extended search runs; hooks.progress gets {pct, stage, canHurry}, and
// hurry11() stops it and keeps the best plan found so far.
let hurryNow=null;
export function hurry11(){hurryNow?.()}
export async function compute(data,hooks={}){
 if(data.remove||data.options?.deadlineMs!=null||!hooks.progress)return shardsRun(data);
 const t0=Date.now(),QUICK=1200,DEEP=data.options?.deepMs??6500,total=QUICK+DEEP+1500;
 let stage='quick',canHurry=false;
 const beat=()=>hooks.progress({stage,canHurry,pct:Math.min(99,Math.round(100*(Date.now()-t0)/total))});
 const timer=setInterval(beat,200);beat();
 try{
  let quick=null;
  try{quick=await shardsRun({...data,options:{...data.options,deadlineMs:QUICK}})}catch(e){}
  if(perfect(quick))return quick;
  stage='deep';canHurry=!!quick;beat();
  const hurried=new Promise(res=>{hurryNow=()=>res('hurry')});
  const deep=shardsRun({...data,options:{...data.options,deadlineMs:DEEP}}).catch(e=>{if(quick)return quick;throw e});
  const r=await Promise.race([deep,hurried]);
  if(r==='hurry'){for(const stop of [...live])stop();return quick}
  return quick&&better11(quick,r)?quick:r
 }finally{clearInterval(timer);hurryNow=null;hooks.progress({stage:'done',pct:100,canHurry:false})}
}
