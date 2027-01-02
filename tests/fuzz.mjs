// Случайные наборы (мебель + стройка) до ~40 % объёма и 900 кг:
// всё должно влезть в один рейс. Печатает наборы, где что-то не влезло.
// node tests/fuzz.mjs [кол-во] [seed]
import fs from 'fs';
import {Worker} from 'worker_threads';
import {V,build} from './etalon.mjs';
import {stock19} from '../catalogunits19.js';
import {better11} from '../compute11.js';
const all=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/cap_all.json',import.meta.url)))[0]);
const homeKeys=[...new Set(all.added.map(t=>t.def))];
const buildKeys=[...stock19.keys()].filter(k=>!/bulk|pallet|Pallet/.test(k));
const N=+process.argv[2]||30;let seed=+process.argv[3]||7;
const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const pick=a=>a[Math.floor(rnd()*a.length)];
const code=`import {parentPort,workerData} from 'worker_threads';
import {calculate} from '${new URL('../solver18.js',import.meta.url).pathname}';
parentPort.postMessage(calculate(workerData));`;
const cap=V.hold.L*V.hold.W*V.hold.H;
let bad=0;
for(let k=0;k<N;k++){
 let set,vol,kg;
 for(;;){
  set={};const kinds=2+Math.floor(rnd()*6);
  for(let j=0;j<kinds;j++){const mix=rnd()<.5;const key=pick(mix?homeKeys:buildKeys);set[key]=(set[key]||0)+1+Math.floor(rnd()*(mix?2:4))}
  const a=build(set).added;vol=a.reduce((s,i)=>s+i.L*i.W*i.H,0)/cap;kg=a.reduce((s,i)=>s+i.kg,0);
  if(vol<=.4&&kg<=900&&a.every(i=>Math.max(i.L,i.W,i.H)<=420))break
 }
 const added=build(set).added;
 const rs=await Promise.all([0,1,2].map(shard=>new Promise(res=>{const w=new Worker(code,{eval:true,type:'module',workerData:{added,V,options:{...(process.env.PLANNER_TIME?{deadlineMs:6500*+process.env.PLANNER_TIME}:{}),language:'ru',shard,shards:3,askLimit:3,approved:[],denied:[]}}});w.on('message',res);w.on('error',e=>res({err:String(e),ordered:[]}))})));
 let best=null;for(const r of rs)if(r.ordered&&(!best||better11(r,best)))best=r;
 const out=(best?.ordered||[]).filter(i=>i.in===false).map(i=>i.name);
 const trips=new Set((best?.ordered||[]).filter(i=>i.in!==false).map(i=>i.trip||1)).size;
 const ok=!out.length&&trips<=1;if(!ok)bad++;
 console.log(ok?'OK ':'BAD',(vol*100).toFixed(0)+'%',Math.round(kg)+'kg',JSON.stringify(set),ok?'':'| out: '+out.join(', ')+(trips>1?' | trips '+trips:''));
}
console.log('bad',bad,'of',N);
