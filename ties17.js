import * as THREE from 'three';
import {strapPlan} from './strapplan17.js?v=27';
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const names={ru:'Ремень',en:'Strap',es:'Correa'};
const overlays=new WeakMap();

// Group annotations above the WebGL canvas. No hit targets over the goods.
// Keep pixel positions independent of the renderer's device pixel ratio.
export function mountTieLabels(host,labels){
 if(!host?.appendChild||!globalThis.document?.createElement)return;
 let overlay=overlays.get(host);
 const count=labels?.entries?.length||0;
 if(!count){
  if(overlay){overlay.remove();overlays.delete(host)}
  return
 }
 if(!overlay){
  overlay=document.createElement('div');
  overlay.className='qtime-tie-labels';
  overlay.style.cssText='position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;user-select:none';
  host.appendChild(overlay);overlays.set(host,overlay)
 }
 const at=(node,p)=>{
  node.style.left=(100*p.x/labels.width)+'%';
  node.style.top=(100*p.y/labels.height)+'%'
 };
 let index=0;
 const node=css=>{
  let el=overlay.children[index++];
  if(!el){el=document.createElement('span');overlay.appendChild(el)}
  el.style.cssText='position:absolute;display:block;transform:translate(-50%,-50%);'+css;
  return el
 };
 for(const entry of labels.entries){
  for(const end of entry.ends){
   const dot=node('width:11px;height:11px;border-radius:50%;background:white;border:3px solid #e01837;box-sizing:border-box;box-shadow:0 1px 3px #0004;');
   dot.textContent='';at(dot,end)
  }
  if(entry.text){
   const pill=node('background:#172432;color:#ffda30;white-space:nowrap;font:700 12px/20px system-ui,sans-serif;padding:0 8px;border-radius:10px;box-shadow:0 1px 4px #0004;');
   if(pill.textContent!==entry.text)pill.textContent=entry.text;
   at(pill,entry)
  }
 }
 while(overlay.children.length>index)overlay.lastChild.remove()
}

// Upper convex envelope of all load surfaces across a band. A taut strip
// bridges recesses instead of following each object's separate box.
function envelope(section,rows,V,toWorld){
 const {u,anchor:r}=section,{W,H}=V.hold;
 const points=[];
 for(const p of rows){
  if(u+3.5<p.u||u-3.5>p.u+p.du)continue;
  const h=Math.min(p.w+p.dw+1.25,H-.2);
  points.push([Math.max(.1,p.v-.75),h],[Math.min(W-.1,p.v+p.dv+.75),h])
 }
 if(V.arch&&u+3>=V.arch.u0&&u-3<=V.arch.u1){
  const inset=(W-V.hold.arches)/2+1;
  points.push([inset,V.arch.h+1],[W-inset,V.arch.h+1])
 }
 points.sort(([v1,h1],[v2,h2])=>v1-v2||h2-h1);
 const start=[Math.min(r.left,points[0][0]),r.w+2];
 const end=[Math.max(r.right,points.at(-1)[0]),r.w+2];
 const hull=[start];
 let last=-Infinity;
 for(const p of [...points,end]){
  if(p!==end&&p[0]===last)continue;
  last=p[0];
  while(hull.length>1){
   const a=hull.at(-2),b=hull.at(-1);
   if((b[0]-a[0])*(p[1]-a[1])<(b[1]-a[1])*(p[0]-a[0]))break;
   hull.pop()
  }
  hull.push(p)
 }
 const run=[toWorld(r.u,r.left,r.w+1.5)];
 if(start[0]<r.left)run.push(toWorld(r.u,start[0],r.w+.3));
 for(const [v,w] of hull.slice(1,-1))run.push(toWorld(u,v,w));
 if(end[0]>r.right)run.push(toWorld(r.u,end[0],r.w+.3));
 run.push(toWorld(r.u,r.right,r.w+1.5));
 // Project the red markers at the two bends visible from above. Floor
 // anchors can be under the load and must not be drawn through it.
 const bridge=hull.slice(1,-1);
 let ends=[run[0],run.at(-1)],best=-Infinity;
 for(let i=1;i<bridge.length;i++){
  const [v0,h0]=bridge[i-1],[v1,h1]=bridge[i];
  const score=v1-v0-Math.abs(h1-h0)*.25;
  if(score>best){best=score;ends=[toWorld(u,v0,h0),toWorld(u,v1,h1)]}
 }
 return {run,ends}
}

function ribbon(run,material,V){
 const xyz=[],rgb=[];
 const width=Math.min(.035,...run.map(p=>Math.max(0,Math.min(V.scene.x0-p.x,p.x-(V.scene.x0-V.hold.L/100)))))/.035;
 // A dark woven selvedge, gold borders and a bright yellow central weave.
 const strips=[[-.035,-.031,0x935400],[-.031,-.024,0xffb500],[-.024,.024,0xffdd17],[.024,.031,0xffb500],[.031,.035,0x935400]];
 for(let i=1;i<run.length;i++){
  const a=run[i-1],b=run[i];
  const shade=.78+.22*Math.abs(a.z-b.z)/(a.distanceTo(b)||1);
  for(const [l,r,color] of strips){
   const col=new THREE.Color(color).multiplyScalar(shade);
   for(const [p,x] of [[a,l],[a,r],[b,l],[a,r],[b,r],[b,l]]){
    xyz.push(p.x+x*width,p.y,p.z);rgb.push(col.r,col.g,col.b)
   }
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 return new THREE.Mesh(g,material)
}

export function createTies({scene,api,toWorld,cam,host}){
 const group=new THREE.Group();group.name='QTimeTies';group.visible=false;scene.add(group);
 const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,toneMapped:false});
 const steel=new THREE.MeshStandardMaterial({color:0xbfc5cd,metalness:.75,roughness:.32});
 const accent=new THREE.MeshBasicMaterial({color:0xeb193c,toneMapped:false});
 const ring=new THREE.TorusGeometry(.022,.0045,6,18);
 const plate=new THREE.CylinderGeometry(.028,.028,.006,16);
 let key='',lang='es',crossings=[],lookup=null,projection='';
 function clear(){
  for(const m of group.children)if(m.material===material)m.geometry.dispose();
  group.clear();crossings=[];lookup=null
 }
 function bolt(a,v,used){
  const point=toWorld(a.u,v,a.w);
  const base=new THREE.Mesh(plate,steel),loop=new THREE.Mesh(ring,used?accent:steel);
  base.position.copy(point);loop.position.copy(point);
  if(a.w>0){
   // The model's rear trim is recessed from the nominal eye by ~11 cm.
   // Extend the mounting boss back to the panel, keeping the eye fixed.
   const dir=Math.sign(point.z);
   base.rotation.x=Math.PI/2;
   base.scale.set(.75,.114/.006,.75);
   base.position.z+=dir*.057;
   loop.position.z-=dir*.015
  }
  else{base.position.y+=.003;loop.rotation.x=used?Math.PI/4:Math.PI/2;loop.position.y+=used ? .018 : .011}
  group.add(base,loop)
 }
 function show(on,language){
  const items=on?api.items().filter(i=>i.in&&i.trip===api.trip()):[];
  if(!items.length){
   group.visible=false;
   if(key){key='';clear()}
   projection='';group.userData.labels=null;mountTieLabels(host,null);return
  }
  if(lang!==language){lang=language||'es';projection=''}
  group.visible=true;
  const V=api.V(),next=V.id+'|'+JSON.stringify(items.map(i=>[i.id,i.def,i.L,i.W,i.H,i.u,i.v,i.w,i.o,i.flip,i.mirror,i.seatHeight,i.armHeight,i.backDepth,i.armWidth]));
  if(next!==key){
   clear();key=next;projection='';
   const {stations,rows,runs,info}=strapPlan(items,V,api.dims);
   lookup=info;
   for(const [i,sec] of runs.entries()){
    const {run,ends}=envelope(sec,rows,V,toWorld);
    const mesh=ribbon(run,material,V);mesh.name='QTimeStrap'+(i+1);group.add(mesh);
    crossings.push(ends)
   }
   for(const a of stations){
    const used=runs.some(r=>r.anchor===a);
    for(const v of [a.left,a.right])bolt(a,v,used)
   }
  }
  frame(false)
 }
 function info(id){
  return lookup?.(id)||{count:0,numbers:[],nearest:null}
 }
 function frame(hidden=false){
  if(!group.visible)return;
  if(hidden){
   if(projection){projection='';group.userData.labels=null;mountTieLabels(host,null)}
   return
  }
  const width=host.clientWidth,height=host.clientHeight;
  if(!width||!height)return;
  cam.updateMatrixWorld();
  const next=[width,height,...cam.matrixWorld.elements,...cam.projectionMatrix.elements].join();
  if(next===projection)return;
  projection=next;
  const entries=[];
  const project=p=>{
   const v=p.clone().project(cam);
   return {x:width*(1+v.x)/2,y:height*(1-v.y)/2,z:v.z}
  };
  const inside=p=>p.z>-1&&p.z<1&&p.x>30&&p.x<width-30&&p.y>54&&p.y<height-65;
  crossings.forEach((ends,index)=>{
   const [a,b]=ends.map(project);
   const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2};
   if(!inside(center))return;
   const x=clip(center.x,77,width-77);
   let y=clip(center.y-18,75,height-83);
   for(const p of entries)if(Math.abs(p.x-x)<82&&Math.abs(p.y-y)<24)y=p.y+24;
   if(y>height-70)return;
   const text=(names[lang]||names.es)+' '+(index+1);
   entries.push({text,x,y,ends:[a,b].filter(inside).map(({x,y})=>({x,y}))})
  });
  group.userData.labels={width,height,entries};
  mountTieLabels(host,group.userData.labels)
 }
 function paint(ctx){
  const data=group.userData.labels;if(!data)return;
  ctx.save();ctx.scale(ctx.canvas.width/data.width,ctx.canvas.height/data.height);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 12px system-ui,sans-serif';
  for(const {x,y,text,ends} of data.entries){
   for(const end of ends){
    ctx.beginPath();ctx.arc(end.x,end.y,4,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#e01837';ctx.stroke()
   }
   const w=ctx.measureText(text).width+16;
   ctx.fillStyle='#172432';ctx.beginPath();
   if(ctx.roundRect)ctx.roundRect(x-w/2,y-10,w,20,10);else ctx.rect(x-w/2,y-10,w,20);
   ctx.fill();ctx.fillStyle='#ffda30';ctx.fillText(text,x,y)
  }
  ctx.restore()
 }
 return {group,show,info,frame,paint}
}
