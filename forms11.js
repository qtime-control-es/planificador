import {tick18} from './clock18.js?v=42';
// Local coordinates in cm before scene rotation. Each solid is
// [length offset, depth offset, height offset, length, depth, height].
// size is the reference catalogue size; editing dimensions scales all parts.
// Extra catalogue items can provide form:{size:[L,W,H],parts:[[...],...]}
// or form:"table" etc. Unknown and invalid forms remain solid.
const cabinet=(length,depth,height,xs,ys,clearWidth,clearDepth,clearHeight)=>{
 const back=depth-clearDepth,parts=[[0,0,0,length,back,height]],voids=[];
 let floor=0;
 for(const y of ys){
  parts.push([0,back,floor,length,clearDepth,y-floor]);
  let left=0;
  for(const x of xs){
   parts.push([left,back,y,x-left,clearDepth,clearHeight]);
   voids.push([x,back,y,clearWidth,clearDepth,clearHeight]);
   left=x+clearWidth
  }
  parts.push([left,back,y,length-left,clearDepth,clearHeight]);
  floor=y+clearHeight
 }
 parts.push([0,back,floor,length,clearDepth,height-floor]);
 return {size:[length,depth,height],closed:true,parts,voids}
};
export const forms={
 // Cabinet exteriors are measured, interior dimensions are conservative
 // estimates. An actual free and accessible opening requires owner consent.
 wardrobe:cabinet(100,60,200,[5],[15,108],90,48,83),
 dresser: cabinet(120,45,85,[5,65],[20,41,62],50,36,16),
 table:{size:[160,90,75],openBottom:true,parts:[
  [0,0,62,160,90,13],
  [0,0,0,15,15,62],[145,0,0,15,15,62],
  [0,75,0,15,15,62],[145,75,0,15,15,62]
 ],
 // legs only at the corners: free under the top between each pair of legs
 voids:[[15,0,0,130,90,62],[0,15,0,160,60,62]]},
 chair:{size:[45,50,90],feet:true,parts:[
  [0,0,34,45,50,9],[0,0,43,45,13,47],
  // The model includes low braces between each pair of legs.
  [0,4,0,10,10,20],[35,4,0,10,10,20],
  [0,40,0,10,10,20],[35,40,0,10,10,20],
  [0,0,20,10,50,14],[35,0,20,10,50,14]
 ],voids:[[10,0,0,25,50,34],[0,13,43,45,37,47]]},
 armchair:{size:[88,85,86],seatSupport:49,parts:[
  [0,0,0,88,85,49],[0,0,49,88,35,37],
  [0,35,49,16,50,15],[72,35,49,16,50,15]
 ],voids:[[16,35,49,56,50,37]]},
 bed:{headFirst:true,size:[200,150,45],parts:[
  [0,0,0,200,150,23],[0,0,23,15,150,22]
 ],voids:[[15,0,23,185,150,22]]},
 // Preserve the swept width of the handlebars and pedals. Do not
 // exploit openings within wheels or inside the frame.
 bike:{size:[175,60,105],parts:[
  [0,16,0,175,26,95],
  [0,16,95,45,26,10],[45,0,95,20,60,10],[65,16,95,110,26,10]
 ]}
};
// Same basis as scene.js: local X,Y,Z correspond to length,height,depth.
// When the permutation has negative determinant the local Z column is
// negated; world X runs towards the partition, opposite to planner u.
const order=[[0,1,2],[1,0,2],[0,2,1],[2,0,1],[2,1,0],[1,2,0]];
const checked=new WeakMap();
function valid(f){
 if(!f||typeof f!=='object')return false;
 if(checked.has(f))return checked.get(f);
 const a=f.parts,d=f.size;
 const ok=Array.isArray(d)&&d.length===3&&d.every(x=>Number.isFinite(x)&&x>0)&&
  Array.isArray(a)&&a.length>0&&a.length<=64&&a.every((p,k)=>
   Array.isArray(p)&&p.length===6&&p.every(Number.isFinite)&&
   d.every((n,j)=>p[j]>=0&&p[j+3]>0&&p[j]+p[j+3]<=n+1e-6)&&
   a.slice(0,k).every(q=>d.some((_,j)=>p[j]+p[j+3]<=q[j]+1e-6||q[j]+q[j+3]<=p[j]+1e-6)));
 checked.set(f,ok);
 return ok
}
function formOf(i){
 const f=i.form||forms[i.def];
 return typeof f==='string'?forms[f]:f
}
function transform(i,f,parts){
 tick18(.62,'transform');
 const o=i.o||0,[x,y,z]=order[o],lengths=[i.L,i.W,i.H];
 const scale=lengths.map((v,j)=>v/f.size[j]);
 const neg=[x===0,x===1,x===2];
 if(o===1||o===2||o===4)neg[1]=!neg[1];
 if(o===2&&f.closed||(o===0||o===2)&&(i.def==="bed"||f.headFirst)){neg[0]=!neg[0];neg[1]=!neg[1]}
 return parts.map(p=>{
  const at=j=>(neg[j]?f.size[j]-p[j]-p[j+3]:p[j])*scale[j];
  return {it:i,u:(i.u||0)+at(x),v:(i.v||0)+at(y),w:(i.w||0)+at(z),
   du:p[x+3]*scale[x],dv:p[y+3]*scale[y],dw:p[z+3]*scale[z]}
 })
}
export function furnitureParts(i,dims){
 const f=formOf(i);
 if(!valid(f)||!order[i.o||0])return [{it:i,u:i.u,v:i.v,w:i.w,...dims(i)}];
 return transform(i,f,f.parts)
}
export function furnitureVoids(i){
 const f=formOf(i);
 return valid(f)&&Array.isArray(f.voids)&&order[i.o||0]?transform(i,f,f.voids):[]
}
