// Shared dimensions and obstacle tests for the worker. No DOM or WebGL.
import {supportCheck,patchSupport} from './rules11.js?v=36';
export const perms=[[0,1,2],[2,1,0],[0,2,1],[1,2,0],[1,0,2],[2,0,1]];
export function dims(i,o=i.o){
 // a stack of chairs (stack18) takes its own height and depth
 const b=i.stack18?[i.L,i.stack18.H,i.stack18.W]:[i.L,i.H,i.W],p=perms[o];
 // a mattress folded at the top (bend18): its height is the room under the roof
 if(i.bend18&&(o===4||o===5))return {du:b[p[0]],dw:Math.min(b[p[1]],i.bend18),dv:b[p[2]]};
 return {du:b[p[0]],dw:b[p[1]],dv:b[p[2]]}
}
const eps=.00001;
const overlap=(a,d,b,e)=>a+d>b+eps&&b+e>a+eps;
export function space(V,items,MAXT=6){
 const {L,W,H,arches}=V.hold;
 const aw=(W-arches)*.5,arch=V.arch;
 function free(u,v,w,d,it,bs=[]){
  if(![u,v,w,d.du,d.dv,d.dw].every(Number.isFinite)||u< -eps||v< -eps||w< -eps||
    u+d.du>L+eps||v+d.dv>W+eps||w+d.dw>H+eps)return false;
  let gap=V.rearPost&&u+d.du>L-V.rearPost.depth+eps?V.rearPost.inset:0;
  if(arch&&w<arch.h-eps&&overlap(u,d.du,arch.u0,arch.u1-arch.u0))gap=Math.max(gap,aw);
  for(const [z,p] of V.taper||[])if(w+d.dw>z+eps)gap=Math.max(p,gap);
  if(v<gap-eps||v+d.dv>W-gap+eps)return false;
  for(const b of bs)if(overlap(u,d.du,b.u,b.du)&&overlap(v,d.dv,b.v,b.dv)&&overlap(w,d.dw,b.w,b.dw))return false;
  return true
 }
 function supported(it,u,v,w,d,bs=[]){
  if(w<eps)return true;
  const o=d.o??perms.findIndex((p,k)=>{const x=dims(it,k);return x.du===d.du&&x.dv===d.dv&&x.dw===d.dw});
  const placed=bs.filter(b=>b.it||b.def).map(b=>({...b.it||b,u:b.u,v:b.v,w:b.w,
   o:b.o??b.it?.o??0,in:true,trip:1}));
  if(placed.length)return supportCheck({...it,u,v,w,o,in:true,trip:1},placed,dims);
  // Legacy insertion candidates use only a set of solid contact patches.
  // The full load and its routes are independently checked before use.
  return patchSupport(it,u,v,w,d,bs)
 }
 return {V,items,dims,free,supported,MAXT}
}
