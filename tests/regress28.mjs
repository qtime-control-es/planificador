// v28: постоянные контрольные тесты владельца. Запуск: node tests/regress28.mjs
// Считает так же, как сайт: несколько потоков-шардов, лучший результат (compute11).
import {Worker} from 'worker_threads';
import {build} from './etalon.mjs';
import {VEHICLES} from '../vehicles.js';
import {better11} from '../compute11.js';
const code=`import {parentPort,workerData} from 'worker_threads';
import {calculate} from '${new URL('../solver18.js',import.meta.url).href}';
parentPort.postMessage(calculate(workerData));`;
const box=(n,L,W,H,kg)=>{const a=build({boxM:n}).added;return a.map(i=>({...i,L,W,H,kg}))};
export const TESTS=[
 // [название, машина, вещи, проверка результата]  (владелец, ТЗ v28 п. 10)
 ['3 дивана, стиралка, 10 коробок M, матрас, ковёр','master',()=>build({sofa:3,washer:1,boxM:10,mattress:1,rug:1}).added,r=>r.t1===r.n],
 ['100 коробок 40×40×40, 3 кг','master',()=>box(100,40,40,40,3),r=>r.t1===r.n],
 ['74 коробки 60×50×50, 5 кг','master',()=>box(74,60,50,50,5),r=>r.t1>=53],
 ['180 коробок 40×34×34, 3 кг','master',()=>box(180,40,34,34,3),r=>r.t1===r.n],
 ['70 коробок по 20 кг (перегруз)','master',()=>box(70,40,40,40,20),r=>r.t1>=60&&r.kg1<=1200&&r.trips>=2&&!r.out],
 ['Диван + холодильник 175 см в Trafic','trafic',()=>build({sofa:1,fridge:1}).added,r=>r.t1===1&&r.outside.some(i=>i.def==='fridge'&&i.why19==='size')],
 ['Диван + холодильник 175 см в Master','master',()=>build({sofa:1,fridge:1}).added,r=>r.t1===2],
 ['Лестница 3 м + диван + 3 коробки в Trafic','trafic',()=>build({ladder300:1,sofa:1,boxM:3}).added,r=>r.t1===4&&r.outside.length===1&&r.outside[0].why19==='length'],
];
export async function run(name,van,items,shards=3){
 const V=JSON.parse(JSON.stringify(VEHICLES[van]));const added=items.map((i,k)=>({...i,id:k+1}));
 const t=Date.now();
 const rs=await Promise.all(Array.from({length:shards},(_,shard)=>new Promise(res=>{const w=new Worker(code,{eval:true,type:'module',workerData:{added,V,fixed:[],options:{language:'ru',shard,shards,askLimit:3,approved:[],denied:[]}}});w.on('message',res);w.on('error',e=>res({err:String(e)}))})));
 let best=null;for(const r of rs)if(r.ordered&&(!best||better11(r,best)))best=r;
 const ins=best.ordered.filter(i=>i.in!==false);
 const t1=new Set(ins.filter(i=>(i.trip||1)===1).map(i=>i.parentId??i.id)).size;
 const trips=Math.max(0,...ins.map(i=>i.trip||1));
 const H=V.hold,vol1=ins.filter(i=>(i.trip||1)===1).reduce((s,i)=>s+i.L*i.W*i.H,0)/(H.L*H.W*H.H)*100;
 const kg1=ins.filter(i=>(i.trip||1)===1).reduce((s,i)=>s+i.kg,0);
 const outside=best.ordered.filter(i=>i.in===false);
 return {n:added.length,t1,trips,out:outside.length,outside,vol1,kg1,ms:Date.now()-t,reason:best.reason};
}
if(import.meta.url===`file://${process.argv[1]}`){
 const only=process.argv[2];let bad=0;
 for(const [name,van,make,ok] of TESTS){if(only&&!name.includes(only))continue;
  const r=await run(name,van,make());const pass=ok(r);if(!pass)bad++;
  console.log(pass?'OK ':'BAD',name.padEnd(44),van.padEnd(7),'1-й рейс',r.t1+'/'+r.n,'рейсов',r.trips,'у машины',r.out,'объём',r.vol1.toFixed(0)+'%',r.kg1+' кг',r.ms+' мс')}
 console.log(bad?'FAILED '+bad:'ALL OK');process.exitCode=bad?1:0
}
