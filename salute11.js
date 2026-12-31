// Approach the two rear corners without passing through the swing of a door.
const h=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const turn=(a,b,q)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*q;
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
export const rearRest=[[-3.89,1.15,-1.50],[-4.04,-1.08,-1.46]];
export function finishPaths(workers,refused,done){
 const goals=refused?[[-4.51,.49,-1.53],[-5.26,-1.35,-1.46]]:rearRest;
 const paths=workers.map(({root},i)=>{
  const p=[root.position.x,root.position.z,root.rotation.y],q=goals[i],list=[p];
  if(p[0]>-3.43&&p[1]>1.18)list.push([-3.3,2.23]);
  if(p[0]>-4.2&&p[1]>1.18)list.push(i?[-5.27,1.62]:[-4.4,1.78]);
  if(i&&p[1]>.14)list.push([Math.min(-5.2,p[0]-.11),-.34]);
  list.push(q);
  const steps=[0];
  for(let n=1;n<list.length;n++)steps.push(steps[n-1]+Math.max(.001,h(list[n-1],list[n])));
  return {list,steps,len:steps.at(-1)}
 });
 const meet=Math.max(.42,...paths.map(p=>p.len/1.2));
 return {success:!refused,refused,side:false,paths,done,elapsed:0,meet,duration:meet+2.58}
}
export function salute(g,workers){
 for(const [i,w] of workers.entries()){
  const {elapsed:t,meet}=g,{list,steps,len}=g.paths[i],p=list.at(-1),u=t-meet;
  if(t<meet){
   const f=clamp(t/meet),d=len*(.8*f+.2*ease(f));
   let n=1;while(n<list.length-1&&d>steps[n])n++;
   const a=list[n-1],b=list[n],q=clamp((d-steps[n-1])/(steps[n]-steps[n-1]));
   const yaw=turn(turn(list[0][2],angle(a,b),ease(t/.41)),p[2],ease((t-meet+.43)/.43));
   w.pose(a[0]+(b[0]-a[0])*q,0,a[1]+(b[1]-a[1])*q,yaw,d*8,.84*ease(f*8)*ease((1-f)*8)*Math.min(1,len*2));
   continue
  }
  const lift=ease(u/.46)*ease((2.58-u)/.46);
  w.pose(p[0],0,p[1],p[2],0,0);
  if(g.success&&i===1)w.waveOut(lift,u);
  if(i===0){
   if(g.refused)w.refuse(lift);
   else w.approve(lift)
  }
 }
}
