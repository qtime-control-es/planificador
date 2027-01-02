// Simulates the multi-worker compute in node: runs each shard in a worker thread.
import {Worker} from 'worker_threads';
import {SETS,V,build} from './etalon.mjs';
import {better11,rank11} from '../compute11.js';
const code=`import {parentPort,workerData} from 'worker_threads';
import {calculate} from '${new URL('../solver18.js',import.meta.url).pathname}';
parentPort.postMessage(calculate(workerData));`;
const names=process.argv[2]?process.argv[2].split('|'):SETS.map(s=>s[0]);const shards=+process.argv[3]||3;
for(const name of names){const [,c,exp]=SETS.find(s=>s[0]===name);const added=build(c).added;const t=Date.now();
 const rs=await Promise.all(Array.from({length:shards},(_,shard)=>new Promise(res=>{const w=new Worker(code,{eval:true,type:'module',workerData:{added,V,options:{...(process.env.PLANNER_TIME?{deadlineMs:6500*+process.env.PLANNER_TIME}:{}),language:'ru',shard,shards,askLimit:3,approved:(process.env.APPROVE||'').split(',').filter(Boolean),denied:[]}}});w.on('message',res);w.on('error',e=>res({err:String(e)}))})));
 let best=null;for(const r of rs)if(!best||better11(r,best))best=r;
 const ins=best.ordered.filter(i=>i.in!==false),tr=new Set(ins.map(i=>i.trip||1)).size;
 // v29: a few small light things left outside ride in the cab: they count as loaded (one trip)
 const cab=tr===1&&rank11(best)[0]===1?new Set(best.ordered.filter(i=>i.in===false).map(i=>i.parentId??i.id)).size:0;
 const t1=new Set(ins.filter(i=>(i.trip||1)===1).map(i=>i.parentId??i.id)).size+cab;
 console.log(tr+' '+name.padEnd(40),'exp',exp,'now',t1,'out',best.ordered.filter(i=>i.in===false).length,'shards',rs.map(r=>rank11(r)[1]).join('/'),'best',rank11(best).join(','),Date.now()-t,'ms');}
