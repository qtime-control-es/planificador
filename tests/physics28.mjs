// v28 (audit): independent physical check of a finished plan, trip by trip, in
// loading order: inside the body and clear of the arches, pillars, roof slope and
// other cargo (check18), supported (stable18 inside check18), reachable through a
// door with everything loaded before it (route18), load on each wheel arch at most
// its rating, payload and axle limits, and front + rear axle = kerb + cargo.
import {check18,body18,mass18,reserveF18,reserveR18,EPS} from '../limits18.js';
import {route18} from '../access18.js';
import {hold18,supportShape,ARCH18,ARCH18R} from '../rules11.js';
import {dims} from '../space11.js';
import {foldStacks18} from '../solver18.js';
export function audit(ordered,V){
 hold18(V);
 const bad=[],trips=[...new Set(ordered.filter(i=>i.in!==false).map(i=>i.trip||1))];
 for(const t of trips){
  // nested stacks (chairs) are checked as one stack, as the planner places them
  const list=foldStacks18(ordered.filter(i=>i.in!==false&&(i.trip||1)===t)).sort((a,b)=>(a.loadRank??0)-(b.loadRank??0));
  const prior=[],bodies=[];
  for(const it of list){
   const x={...it,in:true,trip:t};
   if(!check18(x,prior,V,bodies))bad.push(`рейс ${t}: ${it.name} (#${it.id}) — место/опора/пересечение`);
   else if(!route18(x,prior,V)&&!(x.yaw18&&route18(x,[],V)&&x.yaw18/dims(x).du<=Math.tan(3*Math.PI/180)+EPS))
    bad.push(`рейс ${t}: ${it.name} (#${it.id}) — нет пути через двери`);
   prior.push(x);bodies.push(body18(x))
  }
  // load carried down to the arches (the whole stack above each piece)
  const load=new Map(),arch=new Map([[ARCH18.id,0],[ARCH18R.id,0]]);
  for(const it of prior.slice().sort((a,b)=>b.w-a.w)){
   const total=it.kg+(load.get(it.id)||0);
   if(it.w<EPS)continue;
   const {area,shares}=supportShape(it,prior,dims);
   for(const [b,s] of shares){
    const f=total*s/(area||1);
    if(arch.has(b.id))arch.set(b.id,arch.get(b.id)+f);else load.set(b.id,(load.get(b.id)||0)+f)
   }
  }
  for(const [id,kg] of arch)if(kg>ARCH18.topKg+EPS)bad.push(`рейс ${t}: на ${id===ARCH18.id?'левую':'правую'} арку ${kg.toFixed(0)} кг > ${ARCH18.topKg}`);
  const m=mass18(prior,V);
  if(!m.ok)bad.push(`рейс ${t}: масса или оси вне допуска (${m.kg} кг, перед ${Math.round(m.F+reserveF18(V))}, зад ${Math.round(m.R+reserveR18(V))})`);
  const sum=m.F+reserveF18(V)+m.R+reserveR18(V),gross=V.mass.kerb+m.kg;
  if(Math.abs(sum-gross)>.5)bad.push(`рейс ${t}: сумма осей ${sum.toFixed(1)} ≠ ${gross}`);
 }
 return bad
}
