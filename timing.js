import {oneWorker} from './loading.js?v=36';

// Planning allowances in seconds, for packed items staged beside one van.
// This is a rough estimate, independent of the playback clock and speed.
// For a run of cartons, fetching and stacking overlap. Team lifts occupy both workers.
function task(item) {
 const {L,W,H,kg}=item,def=item.def??item.id;
 if(![L,W,H,kg].every(n=>Number.isFinite(n)&&n>0)||item.in===false)return null;
 const span=Math.max(L,W,H);
 const solo=oneWorker({def,kg},{du:L,dv:W,dw:H});
 if(!solo){
  // Long furniture needs manoeuvring room even if it weighs little.
  if(kg>100||span>210)return {both:true,seconds:[300,480]};
  if(kg>50||span>160||def==='washer'||def==='fridge')return {both:true,seconds:[180,300]};
  return {both:true,seconds:[90,165]}
 }
 const seconds=kg>25||span>90?[75,115]:kg>15||span>60?[55,85]:kg<=10&&span<=45?[35,50]:[45,65];
 return {both:false,seconds}
}

function loadTime(tasks) {
 const crew=[[0,0],[0,0]];
 // Allow for opening the van, securing the load and closing up per trip.
 const team=[180,240];
 for(const {both,seconds} of tasks.sort((a,b)=>b.seconds[0]-a.seconds[0])){
  for(let k=0;k<2;k++){
   if(both)team[k]+=seconds[k];
   else crew[crew[0][k]<=crew[1][k]?0:1][k]+=seconds[k]
  }
 }
 return team.map((s,k)=>s+Math.max(crew[0][k],crew[1][k]))
}

export function rehandling(items){
 let min=0,max=0;
 for(const {rehandle:r} of items)if(Number.isSafeInteger(r?.min)&&Number.isSafeInteger(r.max)&&r.min>0&&r.max>=r.min){
  min+=r.min;max+=r.max
 }
 return {min,max}
}

export function loadingMinutes(items,trips=1) {
 if(!items.length)return null;
 const groups=new Map();
 for(const it of items){
  const job=task(it);
  if(!job)return null;
  const tr=trips===1?1:it.trip||1;
  if(!groups.has(tr))groups.set(tr,[]);
  groups.get(tr).push(job)
 }
 let low=0,high=0;
 for(const tasks of groups.values()){
  const [a,b]=loadTime(tasks);
  low+=a;high+=b
 }
 // Round outwards, using wider intervals for longer loads.
 const min=low<600?Math.floor(low/60):Math.floor(low/300)*5;
 const max=high<900?Math.ceil(high/60):Math.ceil(high/300)*5;
 const extra=rehandling(items);
 return {min:min+extra.min,max:max+extra.max}
}

export function loadingLabel(minutes,w,short=false){
 if(!minutes)return '';
 return w(short?'loadingShort':'loadingTeam')+' ≈ '+minutes.min+'–'+minutes.max+'\u00a0'+w('minutes')
}
