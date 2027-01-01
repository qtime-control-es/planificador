// Fresh isolated search state per transaction. No access to microphones,
// booking, persistent storage or the scene in this worker.
function run(data){
 return new Promise((resolve,reject)=>{
  const thread=new Worker(new URL('./worker11.js?v=23',import.meta.url),{type:'module'});
  const end=()=>{clearTimeout(timer);thread.terminate()};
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
export async function compute(data){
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
