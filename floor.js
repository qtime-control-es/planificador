// Orthographic plan in cm. Upright coordinates are the same as in scene.js.
// Each texture has six orthographic Blender renders of the corresponding glTF.
const cache=new Map(), states=new WeakMap();
export function waitForSprites(models){
 return Promise.allSettled([...new Set(models)].map(m=>cache.get(m||'box')?.image.decode?.()))
}
const faces=[[1,3],[3,-2],[1,-2],[-1,-2],[-3,-2],[1,-3]];
const basis=[[1,2,3],[-3,2,1],[1,-3,2],[2,3,1],[2,1,-3],[3,1,2]];
const dot=(a,b)=>a===b?1:a===-b?-1:0;
function sprite(model,state) {
 let e=cache.get(model);
 if(!e){
  const image=new Image();
  e={image,waiting:new Set()};cache.set(model,e);
  image.onload=()=>{e.ready=true;for(const f of e.waiting)f();e.waiting.clear()};
  image.onerror=()=>{e.failed=true;e.waiting.clear()};
  image.src=new URL('sprites/'+encodeURIComponent(model)+'.webp',import.meta.url).href;
 }
 if(e.ready)return e.image;
 if(!e.failed)e.waiting.add(state.refresh);
}
function paintImage(ctx,img,o,rear,x,y,w,h) {
 const [a,b,c]=basis[o]||basis[0], [r,d]=rear?[c,-b]:[a,c];
 const face=faces.findIndex(([u,v])=>dot(r,u)*dot(d,v)-dot(r,v)*dot(d,u)===1);
 const [u,v]=faces[face];
 ctx.save();ctx.translate(x+w/2,y+h/2);ctx.scale(w,h);
 ctx.transform(dot(r,u),dot(d,u),dot(r,v),dot(d,v),0,0);
 ctx.drawImage(img,(face%3)*320+4,Math.floor(face/3)*320+4,312,312,-.5,-.5,1,1);
 ctx.restore();
}
function attach(canvas){
 const state={hits:[],refresh(){if(!state.pending){state.pending=true;requestAnimationFrame(()=>{state.pending=false;if(!canvas.hidden)drawFloor(canvas,state.options)})}}};
 const find=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-state.x)/state.scale,y=(e.clientY-r.top-state.y)/state.scale;
  for(let i=state.hits.length-1;i>=0;i--){const b=state.hits[i];if(x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h)return b}
 };
 let start,dragged=false;
 canvas.addEventListener('pointerdown',e=>{
  dragged=false;
  if(state.pan && e.isPrimary && !e.button){
   start={x:e.clientX,y:e.clientY,dx:state.dx,dy:state.dy,id:e.pointerId};
   canvas.setPointerCapture?.(e.pointerId);
  }
 });
 canvas.addEventListener('pointermove',e=>{
  if(!start||start.id!==e.pointerId)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(!dragged&&Math.hypot(dx,dy)<5)return;
  dragged=true;state.dx=dx+start.dx;state.dy=dy+start.dy;state.refresh();
 });
 const finish=e=>{if(start?.id===e.pointerId)start=null};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finish);
 canvas.addEventListener('click',e=>{if(dragged)return;const b=find(e);if(b)state.options.pick?.(b.id)});
 canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){const b=find(e);canvas.style.cursor=dragged&&start?'grabbing':b?'pointer':state.pan?'grab':'default';canvas.title=b?.name||''}});
 states.set(canvas,state);return state;
}
// Only count an aligned, continuous column. A high item next to a
// carton or bridging two unrelated objects is not another layer.
export function cartonColumns(items,dims){
 const columns=new Map(),levels=new Map();
 for(const i of items.filter(it=>it.in&&it.m==='box').sort((a,b)=>a.w-b.w)){
  const d=dims(i);
  const key=[i.trip,i.u,i.v,d.du,d.dv].map(x=>Math.round(100*x)).join('/');
  const below=columns.get(key),n=below&&Math.abs(below.top-i.w)<.015?below.n+1:1;
  columns.set(key,{top:i.w+d.dw,n});levels.set(i.id,n)
 }
 return levels
}
export function drawFloor(canvas,options) {
 const {V,items,trip,dims,selId,mode,positions,zoom=1,lang='es',stepIds}=options;
 const state=states.get(canvas)||attach(canvas);
 state.options=options;
 const {width:W,height:H}=canvas.getBoundingClientRect();if(W<10||H<10)return;
 const ratio=Math.min(3,window.devicePixelRatio||1),mobile=W<480||H<280;
 const rw=Math.round(W*ratio),rh=Math.round(H*ratio);
 if(canvas.width!==rw)canvas.width=rw;
 if(canvas.height!==rh)canvas.height=rh;
 const g=canvas.getContext('2d');if(!g)return;
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,W,H);
 const rear=mode==='rear',h=V.hold,A=V.arch,wide=rear?h.W:h.L,tall=rear?h.H:h.W;
 const margin=mobile?27:39,base=Math.min((W-margin-10)/(wide+(rear?50:35)),(H-margin-10)/(tall+(rear?53:36)));
 const sc=Math.max(.05,base*(+zoom||1));
 if(mode!==state.mode || zoom<=1){state.dx=0;state.dy=0;state.mode=mode}
 const limit=(offset,len)=>Math.max(-len,Math.min(len,offset));
 state.dx=limit(state.dx,Math.max(0,((wide+32)*sc-W+margin+10)/2));
 state.dy=limit(state.dy,Math.max(0,((tall+(rear?50:32))*sc-H+margin+10)/2));
 state.pan=zoom>1;
 const X=(W+margin)/2-wide*sc/2+state.dx,Y=(H+margin)/2-(tall+(rear?16:0))*sc/2+state.dy;
 Object.assign(state,{x:X,y:Y,scale:sc,hits:[]});
 const px=1/sc;
 g.save();g.translate(X,Y);g.scale(sc,sc);g.lineCap='round';g.lineJoin='round';
 function gradient(x,y,w,t,...colors){const l=g.createLinearGradient(x,y,x+w,y+t);colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l}
 function rect(x,y,w,t,r,c,stroke,weight=.85){
  g.beginPath();
  if(r&&g.roundRect)g.roundRect(x,y,w,t,Math.min(w/2,t/2,r));else g.rect(x,y,w,t);
  if(c){g.fillStyle=c;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke()}
 }
 function line(x,y,x1,y1,c,weight=1){g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.strokeStyle=c;g.lineWidth=weight;g.stroke()}
 function shadow(alpha,blur,y){g.shadowColor='rgba(24,38,50,'+alpha+')';g.shadowBlur=blur*ratio*sc;g.shadowOffsetY=y*ratio*sc}
 const frame=gradient(0,-12,0,tall+24,'#fafcfd','#b0bbc2','#f4f7f9','#fff','#b6c1c8');
 const metal=gradient(0,0,wide,0,'#a7b1b9','#f5f9fc','#d9dfe4','#f7f9fa','#a3aeb7');
 const seal='#414b54',dark='#202832';
 const red=gradient(0,0,0,tall,'#cc3041','#8e0a21','#d33d46');
 // Body, inner seals and sill
 if(rear){
  for(const x of [0,wide-23])rect(x,10,23,tall+21,5,gradient(x,0,23,0,'#19222a','#45505a','#19222a'));
 }
 g.save();shadow(.21,10,5);
 rect(-12,-12,wide+24,tall+24,rear?19:11,frame,'#89969f',.8);
 g.restore();
 if(rear){
  rect(-14,tall+4,wide+28,11,4,gradient(0,tall+4,0,11,'#72818c','#262f39','#44505c'),dark);
  rect(wide/2-16,-11,32,3.5,1.75,red);
  for(const x of [-11,wide+4]){
   rect(x,tall-74,7,62,3,dark);
   rect(x+.6,tall-73,5.8,60,2,red);
   rect(x+1,tall-37,5,9,.6,'#ece4d6');
   for(const y of [27,tall-22])rect(x-1,y,9,5,1,metal,seal,.6);
  }
 }else{
  rect(-15,8,8,tall-16,3,gradient(-15,0,8,0,seal,dark,'#67717a'));
  rect(-9,0,7,tall,2,seal);
  for(let y of [-10,tall+5]){
   rect(1,y,wide-3,4,2,metal,'#bec9d0',.65);
   for(const x of [14,113,wide-122,wide-16])rect(x,y-.5,6,5,1,'#626f79');
   rect(-10,y-1.1,11,6,2,red,'#8f2031',.8);
  }
  rect(wide+3,8,6,tall-16,3,seal);
  for(let y=14;y<tall-15;y+=9)rect(wide+4,y,4,5,1.5,'#83919b');
  // Sliding door track on the passenger side.
  if(V.doorSide){const a=wide-V.doorSide.u1;
   rect(a,tall+4,wide-a-3,6,2,seal);
   rect(a+3,tall+5,wide-a-10,3,1,metal);
   rect(a+16,tall+6,20,2,1,dark)
  }
 }
 rect(-3,-3,wide+6,tall+6,rear?12:4,dark,seal);
 rect(0,0,wide,tall,rear?10:2,gradient(0,0,0,tall,'#c0c9d0','#e9eef1','#d5dde2','#c1cbd2'));
 g.save();g.clip();
 // Subtle metric grid and corrugated bulkhead.
 if(rear){
  for(const x of [7,wide/2+3]){
   rect(x,10,wide/2-10,tall-24,9,metal,'#9ba9b4',1);
   rect(x+3,13,wide/2-16,tall-30,7,'#c7d0d7','#f9fcfe',.7);
   for(let u=x+10;u<x+wide/2-18;u+=12)rect(u,20,5,tall-45,2.5,gradient(u,0,5,0,'#a8b5bf','#d8dfe5','#edf2f6'));
  }
  rect(0,tall-3,wide,3,0,dark)
 }else{
  for(let x=wide-25;x>0;x-=25)line(x,0,x,tall,'rgba(82,100,110,.14)',.8*px);
  for(let y=25;y<tall;y+=25)line(0,y,wide,y,'rgba(82,100,110,.14)',.8*px);
  for(const u of V.rings||[])for(const y of [4,tall-4])rect(wide-u-2.1,y-2.1,4.2,4.2,2.1,'#75838d','#f4f8fa',.6);
 }
 for(const y of [0,tall]){
  g.save();g.translate(0,y);if(y)g.scale(1,-1);
  rect(0,0,wide,11,0,gradient(0,0,0,11,'rgba(26,38,45,.20)','rgba(26,38,45,0)'));g.restore();
 }
 for(const x of [0,wide]){
  g.save();g.translate(x,0);if(x)g.scale(-1,1);
  rect(0,0,9,tall,0,gradient(0,0,9,0,'rgba(26,38,45,.24)','rgba(26,38,45,0)'));g.restore();
 }
 const archW=(h.W-h.arches)/2;
 function arch(x,y,w,t){
  g.save();shadow(.16,3,1);rect(x,y,w,t,6,gradient(x,y,w*.1,t,'#98a6b0','#edf2f5','#c4cfd6','#98a5af'),'#788692',.75);g.restore();
  rect(x+2.5,y+2.5,w-5,t-5,4,null,'#e3eaee',.8);
  if(!rear)for(const k of [-1,0,1])line(x+w/2+k*7,y+4,x+w/2+k*7,y+t-4,'#a7b4bd',1.5);
 }
 if(A&&!rear)for(const y of [-2,tall-archW])arch(wide-A.u1,y,A.u1-A.u0,archW+2);
 function rearArches(){if(A)for(const x of [-2,wide-archW])arch(x,tall-A.h,archW+2,A.h+2)}
 const overrides=new Map((positions||[]).map(p=>[p.id,p]));
 const cargo=items.filter(i=>i.in&&i.trip===trip&&(!stepIds||stepIds.includes(i.id))).map(i=>({...i,...overrides.get(i.id),...dims(i)})).sort((a,b)=>rear?a.u-b.u:a.w-b.w);
 const counts=rear?null:cartonColumns(cargo,i=>i);
 let inserted=false;
 for(const it of cargo){
  if(rear&&A&&!inserted&&it.u>=A.u1){rearArches();inserted=true}
  const {u,v,w:height,du,dv,dw,id}=it;
  const x=rear?v:wide-u-du,y=rear?tall-height-dw:v,w=rear?dv:du,t=rear?dw:dv;
  state.hits.push({x,y,w,h:t,id,name:it.name});
  const tex=sprite(it.m||'box',state);
  g.save();shadow(.35,4,0);
  if(tex)paintImage(g,tex,it.o,rear,x,y,w,t);
  else rect(x+.3,y+.3,w-.6,t-.6,2,gradient(x,y,0,t,'#e7c99d','#cba26c'),'#907047',.6);
  g.restore();
  if(it.strap&&!options.runs){
   const sw=Math.min(4.8,w*.14,t*.14);
   if(rear)rect(x,y+t*.62,w,sw,.6,'#fa9432','#a14e17',.4);
   else for(const f of w>90?[.23,.77]:[.5])rect(x+w*f-sw/2,y,sw,t,.6,'#fa9432','#a14e17',.4)
  }
  const layers=counts?.get(id)||1;
  if(layers>1&&Math.min(w,t)*sc>=15){
   const font=Math.min(13*px,Math.min(w,t)*.40);
   g.save();g.translate(x+w/2,y+t/2);
   rect(-font,-font*.73,font*2,font*1.46,font*.55,'#143752','#ffffff',.8*px);
   g.font='bold '+font+'px -apple-system, Arial, sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
   g.fillText('×'+layers,0,.055*font);g.restore()
  }
 }
 if(rear&&!inserted)rearArches();
 // The non-WebGL top view uses the same anchor pairs as the 3D scene.
 if(!rear&&options.runs?.length){
  const label=({ru:'Ремень',es:'Correa',en:'Strap'})[lang]||'Correa';
  for(const [index,{anchor,u}] of options.runs.entries()){
   const x=wide-u,edge=wide-anchor.u;
   const pts=[[edge,anchor.left],[x,Math.max(12,anchor.left+3)],[x,Math.min(tall-12,anchor.right-3)],[edge,anchor.right]];
   for(const [color,width] of [['#804e0b',5],['#ffcc08',3]]){
    g.strokeStyle=color;g.lineWidth=width*px;g.beginPath();
    for(const [i,[a,b]] of pts.entries())if(!i)g.moveTo(a,b);else g.lineTo(a,b);
    g.stroke()
   }
   for(const y of [anchor.left,anchor.right]){
    g.beginPath();g.arc(edge,y,4*px,0,Math.PI*2);
    g.fillStyle='#fff';g.fill();g.strokeStyle='#df1335';g.lineWidth=2*px;g.stroke()
   }
   g.save();g.translate(x,tall/2);g.rotate(-Math.PI/2);
   g.font='bold '+(11*px)+'px system-ui,sans-serif';
   g.textAlign='center';g.textBaseline='middle';
   const text=(mobile&&tall*sc<103?'':label+' ')+(index+1);
   const w=g.measureText(text).width+11*px;
   rect(-w/2,-8*px,w,16*px,7*px,'#172432');
   g.fillStyle='#ffda30';g.fillText(text,0,0);g.restore()
  }
 }
 const selected=state.hits.find(i=>i.id===selId);
 if(selected){
  const {x,y,w,h:t}=selected;
  // Keep the active outline visible when seen through another item.
  const covered=state.hits.slice(state.hits.indexOf(selected)+1).some(i=>i.x<x+w&&i.x+i.w>x&&i.y<y+t&&i.y+i.h>y);
  g.save();if(covered)g.setLineDash([5*px,4*px]);
  const off=Math.min(px,w/4,t/4);
  rect(x+off,y+off,w-2*off,t-2*off,Math.min(4*px,w/5,t/5),'rgba(228,18,54,.08)','#e41236',2*px);
  g.restore()
 }
 g.restore();
 g.restore();
 // Dimension annotations stay crisp as the vehicle zooms.
 function measure(sx,sy,span,value,vertical){
  const text=Number(value.toFixed(1)).toLocaleString(({ru:'ru',es:'es',en:'en'})[lang]||'es')+(lang==='ru'?' см':' cm');
  g.save();g.translate(sx,sy);if(vertical)g.rotate(-Math.PI/2);
  g.font='600 '+(mobile?12:14)+'px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  g.textAlign='center';g.textBaseline='middle';const half=g.measureText(text).width/2+7,mid=span/2;
  if(span>2*half+12)for(const x of [0,span]){
   const k=x? -1:1;
   line(x,-5,x,6,'#899aa6');line(x,0,mid-k*half,0,'#899aa6');
   line(x,0,x+k*4,-2,'#617684');line(x,0,x+k*4,2,'#617684');
  }
  g.fillStyle='#445966';g.fillText(text,mid,.5);g.restore();
 }
 const gap=12*sc+(mobile?13:19);
 measure(X,Y-gap,wide*sc,wide,false);
 measure(X-gap-(rear?0:2*sc),Y+tall*sc,tall*sc,tall,true);
}
