import {createTies} from './ties17.js?v=43';
import {streetLoad} from './streetload11.js?v=43';
// 3D-сцена планировщика: машина на улице, двери, отсек, вещи.
import {street} from './street.js?v=43';
import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {OrbitControls} from './lib/OrbitControls.js';
import {MeshoptDecoder} from './lib/meshopt_decoder.module.js';
import {robots} from './robots.js?v=43';

import {fixRearDoors} from './doorfix.js?v=43';
import {nextCycle,oneWorker} from './loading.js?v=43';
import {niche18} from './limits18.js?v=43';
import {attachPet,pet,seatM} from './qitems/cabin.js?v=43';
export function start(view,api0){
// a stack of chairs is drawn chair by chair: the base chair keeps its own size
const api={...api0,dims:it=>it?.stack18?api0.dims({...it,stack18:undefined}):api0.dims(it)};
const c=document.getElementById('c'),host=document.getElementById('view'),load=document.getElementById('load');
const phone=matchMedia('(pointer:coarse)').matches||innerWidth<800;
let r;try{r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){api.fail('noGL');return}
// A WebGL drawing-buffer resize clears the canvas. Only resize when the
// viewport really changes, in the frame that will immediately draw it.
let sizeDirty=true,width=0,height=0,density=0;
let orbited=-Infinity,dragging=false,manualShot=false,wasMoving=false;
r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.outputColorSpace=THREE.SRGBColorSpace;r.localClippingEnabled=true;
const s=new THREE.Scene();
const pm=new THREE.PMREMGenerator(r);
const lot=street(s,phone);
const hemi=new THREE.HemisphereLight(0xdcefff,0xffdfbf,.91);s.add(hemi);
const sun=new THREE.DirectionalLight(0xffeed7,2.04);sun.position.set(-4,9,5);
sun.castShadow=true;const sm=phone?1024:2048;sun.shadow.mapSize.set(sm,sm);
Object.assign(sun.shadow.camera,{left:-7,right:7,top:5.8,bottom:-5.8,near:.1,far:32});
sun.shadow.bias=-.00022;sun.shadow.normalBias=.008;sun.shadow.radius=3;s.add(sun);s.add(sun.target);
const fill=new THREE.DirectionalLight(0xc6e2ff,.39);fill.position.set(0,4,-5);s.add(fill);
// Broad occlusion under the chassis plus a narrow footprint at each sole.
// The latter follows the actual foot joints, including inside the van.
function softShadow(width,depth,body=false){
 const o=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:body?
   'varying vec2 v;void main(){vec2 p=abs(v*2.-1.);float a=1.-smoothstep(.09,.99,dot(p*p,p*p));gl_FragColor=vec4(.035,.048,.072,a*.53);}':
   'varying vec2 v;void main(){float a=1.-smoothstep(.01,.49,length(v-.5));gl_FragColor=vec4(.024,.038,.067,a*.55);}'
 }));
 o.rotation.x=-Math.PI/2;o.position.y=.005;s.add(o);return o
}
const contact=softShadow(8.15,3.66,true),soles=[];
function groundCrew(){
 for(const {worker,foot,shadow} of soles){
  shadow.visible=worker.visible;
  if(!shadow.visible)continue;
  foot.getWorldPosition(shadow.position);
  const p=shadow.position,deck=V.scene.y0;
  const h=p.x>V.scene.x0-V.hold.L/100&&p.x<V.scene.x0&&Math.abs(p.z)<W2()?deck:0;
  shadow.visible=p.y<h+.25&&p.y>h+.08;
  p.y=h+.012;
  shadow.rotation.z=worker.rotation.y
 }
}
// Use the parking panorama twice, behind the van and in reflections.
// Bake only once, after the main transfer, without another texture request.
function lighting(){
 const sky=new THREE.Scene(),surfaces=[];
 function panel(rgb,w,h,d,x,y,z){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
   new THREE.MeshBasicMaterial({color:new THREE.Color(...rgb)}));
  mesh.position.set(x,y,z);surfaces.push(mesh);sky.add(mesh)
 }
 sky.background=new THREE.Color(.38,.59,.98);
 panel([.115,.103,.094],225,.4,225,0,-2,0);
 panel([1.39,1.63,1.87],158,.5,158,0,43,0);
 if(lot.horizon.image?.width){
  const reflected=lot.pano.clone();
  reflected.renderOrder=2;reflected.position.y-=1.4;sky.add(reflected)
 }
 panel([1.18,1.24,1.33],72,2.3,.5,0,14,-32);
 panel([1.27,1.34,1.42],72,3.2,.5,0,14,32);
 panel([1.5,1.6,1.75],.5,4,80,-40,12,0);
 s.environment=pm.fromScene(sky,.01,.2,150).texture;
 pm.dispose();
 for(const mesh of surfaces){mesh.geometry.dispose();mesh.material.dispose()}
}
const cam=new THREE.PerspectiveCamera(27,1,.1,400);
// Pointer events may arrive many times per display frame. OrbitControls
// accumulates the angular and pinch deltas before calling update(). Consume
// them together, once at paint time, so damping is independent of input rate.
class CameraControls extends OrbitControls {
 update(dt){
  if(!this.coalesce)return super.update(dt);
  orbited=performance.now()
 }
 frame(dt){
  this.dampingFactor=1-Math.exp(-21*Math.min(.05,dt));
  return super.update(dt)
 }
 stopInertia(){
  this._sphericalDelta.set(0,0,0);this._scale=1
 }
}
const ctl=new CameraControls(cam,c);
ctl.coalesce=true;ctl.rotateSpeed=phone ? .59 : .72;ctl.enableDamping=true;ctl.minDistance=2.5;ctl.maxDistance=40;ctl.maxPolarAngle=Math.PI*.49;ctl.enablePan=false;
// камера: машина крупно в кадре (расстояние по ширине экрана)
let camTw=null,drv=null,angle='model',reviewing=false,solidRoof=false,gone=null;
const OUT_DIR=new THREE.Vector3(-9.5,1.88,10.4).normalize();
function fitDist(w,h){const vf=cam.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*cam.aspect);return Math.max(h/2/Math.tan(vf/2),w/2/Math.tan(hf/2))*1.06}
function camOut(){
 ctl.stopInertia();
 const portrait=cam.aspect<.95;
 ctl.target.set(portrait?-1.56:-.96,portrait?.95:1.03,portrait?.22:.51);
 const dir=portrait?new THREE.Vector3(-1,.264,.56).normalize():OUT_DIR;
 cam.position.copy(ctl.target).addScaledVector(dir,fitDist(portrait?5.71:7.2,4.45));ctl.frame(1/60)
}
view.zoom=f=>{if(drv)return;ctl.stopInertia();manualShot=true;shot=null;camTw=null;camMoved=true;const v=cam.position.clone().sub(ctl.target);cam.position.copy(ctl.target).addScaledVector(v,Math.max(2.7,Math.min(39,v.length()/f))/v.length());ctl.frame(1/60)};
view.reset=()=>chooseAngle(angle);
view.angle=k=>chooseAngle(k);
view.currentAngle=()=>angle;
let camMoved=false;
function size(){
 if(!sizeDirty)return;
 const w=host.clientWidth,h=host.clientHeight;
 if(!w||!h)return;
 // Ignore same-width Safari toolbar resizes during a drag. Commit the
 // final height on release, but allow genuine orientation changes at once.
 if(dragging&&width===w&&height!==h)return;
 sizeDirty=false;
 const q=Math.min(devicePixelRatio||1,2,Math.sqrt((phone?1450000:3300000)/(w*h)));
 if(width===w&&height===h&&density===q)return;
 width=w;height=h;density=q;
 r.setDrawingBufferSize(w,h,q);
 cam.aspect=w/h;cam.fov=THREE.MathUtils.clamp(29/cam.aspect,29,52);cam.updateProjectionMatrix();
 if(!camMoved&&!camTw&&!drv)camOut();
 else if(!dragging&&!drv&&shot?.framed)shotCamera(true)
}
size();
ctl.addEventListener('start',()=>{
 dragging=true;orbited=performance.now();manualShot=true;
 camMoved=true;camTw=null;shot=null
});
ctl.addEventListener('end',()=>{dragging=false;orbited=performance.now()});
function resize(){sizeDirty=true}
addEventListener('resize',resize);new ResizeObserver(resize).observe(host);
const ld=new GLTFLoader();ld.setMeshoptDecoder(MeshoptDecoder);
robots.init(s,ld,null);
robots.ready().then(()=>{
 for(const i of [1,2]){
  const worker=s.getObjectByName('QTimeWorker'+i);
  for(const side of ['L','R']){
   const foot=worker?.getObjectByName('foot'+side);
   if(foot)soles.push({worker,foot,shadow:softShadow(.43,.59)})
  }
 }
 groundCrew();r.shadowMap.needsUpdate=true
});

// ===== отсек: размеры из vehicles.js =====
let V=api.V();
const W2=()=>V.hold.W/200;
const toWorld=(u,v,w)=>new THREE.Vector3(V.scene.x0-u/100,V.scene.y0+w/100,-W2()+v/100);
const ties=createTies({scene:s,api,toWorld,cam,host});
let glassOn=false;
view.ties=(on,lang)=>ties.show(on,lang);
view.tieInfo=id=>ties.info(id);

// ===== машина =====
let van=null,shadersReady=false;const DR=[],wheels=[];
// v29: cab doors open for the robots getting in (null: they follow the other doors)
let cabT=null;
function findWheels(gl){
 wheels.length=0;
 for(const axle of ['pered','zad'])for(const hand of ['lev','prav']){
  const mesh=gl.getObjectByName('koleso_'+axle+'_'+hand+'_a');if(!mesh)continue;
  wheels.push({mesh,q:mesh.quaternion.clone(),front:axle==='pered',radius:mesh.userData.radius||.348})
 }
}
function spinWheels(distance,angle){
 const yAxis=new THREE.Vector3(0,1,0),zAxis=new THREE.Vector3(0,0,1);
 for(const w of wheels){
  w.mesh.quaternion.setFromAxisAngle(yAxis,w.front?angle:0)
   .multiply(new THREE.Quaternion().setFromAxisAngle(zAxis,-distance/w.radius)).multiply(w.q)
 }
}let dT=view.doorsOpen?1:0,dGoal=dT;const ease=(t,a,b)=>{const x=Math.min(Math.max((t-a)/(b-a),0),1);return x*x*(3-2*x)};
function doors(gl){const D=V.doors;if(!D)return;const v=(x,y,z)=>gl.localToWorld(new THREE.Vector3(x,y,z));
 function pivot(names,p){const o0=gl.getObjectByName(names[0]);if(!o0)return null;const par=o0.parent,pv=new THREE.Object3D();par.add(pv);pv.position.copy(par.worldToLocal(v(...p)));pv.updateMatrixWorld(true);
  for(const n of names){const o=gl.getObjectByName(n);if(o)pv.attach(o)}const up=par.worldToLocal(v(p[0],p[1]+.1,p[2])).sub(pv.position).normalize();return {pv,par,up,base:pv.position.clone(),q0:pv.quaternion.clone()}}
 for(const h of D.hinge||[]){const d=pivot(h.parts,h.p);const cabDoor=h.parts.some(n=>n.startsWith('dver_kabiny'));if(d)DR.push(t=>{const k=cabDoor&&cabT!=null?ease(cabT,0,1):ease(t,h.t[0],h.t[1]);d.pv.quaternion.copy(d.q0).premultiply(new THREE.Quaternion().setFromAxisAngle(d.up,h.ang*k))})}
 const S=D.slide;if(S){const sd=pivot(S.parts,S.p);if(sd){const L=(x,z)=>sd.par.worldToLocal(v(x,S.p[1],z));const dOut=L(...S.out).sub(sd.base),dSl=L(...S.to).sub(L(...S.out));
  DR.push(t=>{sd.pv.position.copy(sd.base).addScaledVector(dOut,ease(t,S.t[0],S.t[1])).addScaledVector(dSl,ease(t,S.t[2],S.t[3]))})}}}
let slowT=setTimeout(()=>{const e=document.getElementById('loadtxt');if(e)e.textContent=api.t('slow')},12000);
// QTime Garage OE-08. The source file uses van-length units and assembled
// geometry. The load floor, body openings and wheel origins are aligned offline.
function mountVan(gl){
 fixRearDoors(gl);
 gl.scale.setScalar(V.length);gl.position.x=V.offset||0;
 gl.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material;
  o.receiveShadow=true;o.castShadow=!m.transparent;
  if(m.name==='paint'||m.name==='in_s_paint'||m.name==='biw_paint'){
   m.color.setRGB(.76,.79,.815);m.roughness=m.name==='biw_paint'?.33:.24;m.metalness=.16;m.envMapIntensity=.72
  }
  if(m.transparent){
   m.depthWrite=false;
   if(/^(glass|in_glass|opt_glass|opt_lens|clear|steklo|lens)$/.test(m.name)){
    o.renderOrder=2;m.envMapIntensity=1.08
   }
  }
 });
 s.add(gl);van=gl;gl.updateMatrixWorld(true);findWheels(gl);doors(gl);
 // contact shadows under the real tyres of this van
 lot.tyres.children.forEach((o,k)=>{const w=wheels[k];if(w){const p=w.mesh.getWorldPosition(new THREE.Vector3());o.position.set(p.x,.007,p.z)}});view.qPet?.(api.V().petId);
 dT=dGoal=view.doorsOpen?1:0;
 for(const f of DR)f(dT);
 if(glassOn||showRoof){findRoof();applyGlass(true)}
 r.shadowMap.needsUpdate=true;
}
function loadVan(){
 const failed=e=>{clearTimeout(slowT);console.error(e);api.fail('err3d')};
 const progress=e=>{if(e.total){
  const p=Math.min(98,Math.round(98*e.loaded/e.total));
  load.querySelector('#bar i').style.width=p+'%';load.querySelector('#pct').textContent=p+'%'
 }};
 const finish=async g=>{
  try{
   lighting();mountVan(g.scene);
   if(!c.hidden&&r.compileAsync){try{await r.compileAsync(s,cam)}catch{}}
   // Let the app reserve all pending meshes before revealing this frame.
   // A user can commit a selection while the van model is still loading.
   shadersReady=true;clearTimeout(slowT);load.hidden=true;api.onReady();
   if(!c.hidden){size();r.render(s,cam)}
  }catch(e){failed(e)}
 };
 const plain=()=>ld.load(V.model,finish,progress,failed);
 // The private route delivers binary GLBs. Unpack the gzip transfer copy
 // in supporting browsers. Both paths decode the identical vehicle.
 if(!V.modelGzip||!globalThis.isSecureContext||typeof DecompressionStream!=='function'||!Blob.prototype.stream){plain();return}
 new THREE.FileLoader().setResponseType('arraybuffer').load(V.modelGzip,async bytes=>{
  let g;
  try{
   const header=new Uint8Array(bytes,0,2);
   if(header[0]===31&&header[1]===139){
    const unpack=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=await new Response(unpack).arrayBuffer()
   }
   g=await ld.parseAsync(bytes,'')
  }catch{plain();return}
  finish(g)
 },progress,plain)
}
loadVan();
// ===== вещи =====
// A missing model must not switch the whole view to the flat plan: a pack uses
// its single-piece model (stretched to the pack), anything else a plain box.
const MODELS={};const getModel=n=>MODELS[n]||(MODELS[n]=new Promise(res=>ld.load('m/'+n+'.glb',g=>res(g.scene),undefined,()=>{
 const alt=/Stack$/.test(n)?n.replace(/Stack$/,''):n!=='box'?'box':null;
 alt?getModel(alt).then(res):res(null)})));
let qCompanion=null,qSerial=0;
view.qPet=async id=>{
 const ticket=++qSerial;
 if(qCompanion){qCompanion.removeFromParent();qCompanion=null;r.shadowMap.needsUpdate=true}
 if(!van||!pet(id))return;
 const model=await getModel(id);
 if(ticket!==qSerial||!van)return;
 if(!model)return;
 qCompanion=attachPet(THREE,van,model,V.length,V.seat);
 r.shadowMap.needsUpdate=true
};
if(van)view.qPet(api.V().petId);
const G=new Map();// id -> {grp, key, target}
const selBox=new THREE.Box3Helper(new THREE.Box3(),0xed1436);selBox.material.depthTest=false;selBox.material.transparent=true;selBox.material.opacity=.92;selBox.renderOrder=7;selBox.visible=false;s.add(selBox);
function basisFor(P){// P=[base axis along u(X), along w(Y), along v(Z)]; base: 0=L(X),1=H(Y),2=W(Z)
 const cols=[null,null,null];P.forEach((b,ax)=>{const e=new THREE.Vector3();e.setComponent(ax,1);cols[b]=e});
 const m=new THREE.Matrix4().makeBasis(cols[0],cols[1],cols[2]);if(m.determinant()<0){cols[2].negate();m.makeBasis(cols[0],cols[1],cols[2])}return new THREE.Quaternion().setFromRotationMatrix(m)}
const PERMS=[[0,1,2],[2,1,0],[0,2,1],[1,2,0],[1,0,2],[2,0,1]];
// Align the back cushion of the stock 210 × 90 × 85 mesh with its physical profile.
function shapeSeat(model,it){
 if(it.def!=='sofa'||!it.backDepth)return;
 const target=Math.min(.6,Math.max(.2,it.backDepth/it.W));
 model.traverse(node=>{
  if(!node.isMesh||!node.geometry?.attributes.position)return;
  const g=node.geometry=node.geometry.clone(),p=g.attributes.position;
  g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const X=max.x-min.x,Y=max.y-min.y,Z=max.z-min.z;
  if(!(X>0&&Y>0&&Z>0))return;
  const source=37/90;
  for(let n=0;n<p.count;n++){
   const x=(p.getX(n)-min.x)/X,y=(p.getY(n)-min.y)/Y;
   const z=Math.abs((p.getZ(n)-min.z)/Z-.5)*210;
   const change=Math.min(1,Math.max(0,(95-z)/2.7))*Math.min(1,Math.max(0,(y*85-17)/14));
   const shaped=x<source?x*target/source:target+(x-source)*(1-target)/(1-source);
   p.setX(n,min.x+X*(x+change*(shaped-x)))
  }
  p.needsUpdate=true;
  g.deleteAttribute('normal');g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 })
}

function makeInner(it){
 const g=new THREE.Group();
 // No placeholder box, tinted overlay or per-object bounding wireframe.
 g.userData.ready=getModel(it.m).then(sc=>{
  if(!g.parent)return false;
  if(!sc){api.onItemError?.();return false}
  const wrapper=new THREE.Group(),m=sc.clone(true);
  shapeSeat(m,it);
  if(!['bed','mattress','rug'].includes(it.m))m.rotation.y=-Math.PI/2;
  wrapper.add(m);wrapper.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(wrapper,true),sz=b.getSize(new THREE.Vector3());
  m.position.sub(b.getCenter(new THREE.Vector3()));
  wrapper.scale.set((it.bend18&&it.o>=4?Math.min(it.L,it.bend18):it.L)/100/sz.x,it.H/100/sz.y,it.W/100/sz.z);
  wrapper.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
  if(it.def==='bed'&&(it.o===0||it.o===2))wrapper.rotateY(Math.PI);
  if((it.def==='wardrobe'||it.def==='dresser')&&it.o===2)wrapper.rotateY(Math.PI);
  // a chair upside down in a stack
  if((it.def==='chair'||it.def==='armchair')&&it.flip)wrapper.rotateX(Math.PI);
  if(it.def==='sofa'){
   const reverse=!!it.mirror!==[1,2,4].includes(it.o);
   if(reverse)wrapper.rotateY(Math.PI);
   if(it.flip)wrapper.rotateZ(Math.PI)
  }
  g.add(wrapper);r.shadowMap.needsUpdate=true;g.userData.loaded=true;return true
 });
 return g
}
function targetOf(it,idx){const d=api.dims(it);if(it.in){const p=toWorld(it.u+d.du/2,it.v+d.dv/2,it.w+d.dw/2);return p}
 // не влезло — стоит на земле за машиной
 return new THREE.Vector3(V.scene.x0-V.hold.L/100-2.1-(idx%3)*1.6,d.dw/200,-1.7+Math.floor(idx/3)*1.8)}
function keyOf(it){return [it.L,it.W,it.H,it.m,...(['bed','wardrobe','dresser','sofa','chair','armchair'].includes(it.def)?[it.o,it.flip,it.mirror]:[])].join()}
let stepF=null;
// Use a spherical camera move. A straight interpolation from the opposite
// side could otherwise cut through the van after an orbit gesture.
function camTo(tt,dir,dist,duration=1.06){
 if(dragging)return;
 ctl.stopInertia();
 const tf=ctl.target.clone(),start=new THREE.Spherical().setFromVector3(cam.position.clone().sub(tf));
 const end=new THREE.Spherical().setFromVector3(dir.clone().normalize().multiplyScalar(dist));
 end.theta=start.theta+Math.atan2(Math.sin(end.theta-start.theta),Math.cos(end.theta-start.theta));
 camTw={tf,tt,start,end,duration,k:0};camMoved=true
}
view.focusLoad=()=>{if(!reviewing)view.review()};
let ingress=0,shot=null,active=null,queue=[],queueFailed=false,totalJobs=0;
// The celebration has its own clock, independent of the loaded object's
// timeline. A user-controlled orbit or zoom drops the automatic framing.
function crewCamera(state){
 if(!shot?.crew||glassOn||drv)return;
 const t=state.t*state.duration;
 const blend=ease(t,0,state.meet+.1);
 const focus=new THREE.Vector3(-3.41,1.2,0);
 const end=new THREE.Vector3(-1,.39,.10).normalize().multiplyScalar(fitDist(5.65,4.73)).add(focus);

 cam.position.lerpVectors(shot.start,end,blend);ctl.target.lerpVectors(shot.aim,focus,blend)
}
function showGesture(){
 const state=robots.gestureState();
 if(!state)return;
 if(state.success)shotCamera();else crewCamera(state);api.onGesture?.(state)
}
view.refuse=()=>{
 if(drv||c.hidden||!van||active||!robots.refuse)return;
 if(robots.refuse(()=>{shot=null;api.onGesture?.(null)})){
  if(!glassOn&&!dragging)shot={crew:true,start:cam.position.clone(),aim:ctl.target.clone()};
  showGesture()
 }
};
view.pointMaster=()=>{
 if(!van||drv||c.hidden||active||glassOn||stepF||robots.moving()||[...G.values()].some(e=>e.pending))return false;
 const origin=cam.position.clone(),target=ctl.target.clone();
 if(!robots.pointMaster(cancelled=>{
  if(shot?.point){
   shot=null;
   if(!cancelled)camTo(target,origin.clone().sub(target),origin.distanceTo(target))
  }
 }))return false;
 shot={point:true};
 camTo(new THREE.Vector3(-.86,1,.63),OUT_DIR,fitDist(7.4,4.38));
 return true
};
// One outside view for the whole run. Fit the open doors and the working
// area in perspective, without tying the camera to a moving worker.
let showRoof=false;
function startShot(){
 if(!showRoof){
  reviewing=false;showRoof=true;selBox.visible=false;
  applyGlass(true);ties.show(false)
 }
 if(!manualShot&&!dragging&&!shot?.framed){
  angle='model';api.onAngle?.(angle);
  ctl.stopInertia();camTw=null;shot={framed:true};
  shotCamera()
 }
}
function endShot(){
 if(shot?.framed)shot=null;
 if(showRoof){showRoof=false;applyGlass(glassOn)}
}
const hasLoad=()=>api.items().some(i=>i.in&&i.trip===api.trip());
function chooseAngle(k,smooth=true){
 if(drv||!['model','top','rear'].includes(k))return;
 angle=k;api.onAngle?.(k);manualShot=true;
 if(!showRoof&&!reviewing&&k==='model'){
  glassOn=false;applyGlass(false);shot=camTw=null;camMoved=false;camOut();return
 }
 glassOn=reviewing||k==='top';
 applyGlass(showRoof||glassOn);
 ctl.stopInertia();camTw=null;shot={framed:true};camMoved=true;shotCamera(smooth)
}
let inReview=false;
view.review=()=>{
 if(drv||active||queue.length||inReview)return;
 reviewing=hasLoad();
 if(!view.doorsOpen)view.setDoors(true);
 if(!reviewing)ties.show(false);
 chooseAngle('model');
 inReview=true;
 try{api.onReview?.()}finally{inReview=false}
};
function shotCamera(smooth=false){
 if(!shot?.framed||drv||shot.aspect===cam.aspect)return;
 shot.aspect=cam.aspect;
 const portrait=cam.aspect<.95,top=angle==='top',back=angle==='rear';
 const eye=top?new THREE.Vector3(-.001,1,0):back?new THREE.Vector3(-1,.205,0):
  showRoof?new THREE.Vector3(-1,portrait?1.48:1.54,portrait?.28:1.22):
  new THREE.Vector3(-1,portrait?1.73:1.65,portrait?.145:.9);
 eye.normalize();
 const right=new THREE.Vector3().crossVectors(cam.up,eye).normalize();
 const up=new THREE.Vector3().crossVectors(eye,right);
 const rear=V.scene.x0-V.hold.L/100,roof=V.scene.y0+V.hold.H/100;
 const points=[];
 function point(x,y,z){
  const p=new THREE.Vector3(x,y,z);
  points.push([p.dot(right),p.dot(up),p.dot(eye)])
 }
 function edge(x,y,z){point(x,y,-z);point(x,y,z)}
 edge(V.scene.x0,roof,1);edge(rear,roof,1);
 edge(rear,roof-.16,showRoof?1.84:1.68);edge(rear,.32,showRoof?1.84:1.68);
 if(showRoof&&!back){
  // Bound both ends of a large lift, the pavement staging lane and the
  // upper edge of the open doors, even on narrow portrait viewports.
  edge(rear-1.35,0,.94);edge(rear-2.55,.1,.75);
  point(-7.65,.08,-.88);point(-7.60,.12,1.76);point(-5,.08,2.35);
  point(-7.98,1.57,-1.08);point(-7.98,1.57,1.82)
 }else if(!back){
  edge(portrait?.84:2.18,roof-.05,.95);
  edge(-4.09,0,1.27)
 }
 const vf=Math.tan(cam.fov*Math.PI/360),hf=vf*cam.aspect;
 function limits(axis,neg,pos){
  const lo=Math.max(...points.map(p=>p[axis]+p[2]*pos));
  const hi=Math.min(...points.map(p=>p[axis]-p[2]*neg));
  return {near:(lo-hi)/(neg+pos),centre:d=>(lo+hi+(neg-pos)*d)/2}
 }
 const width=back?.84:showRoof?.94:top?.94:1.02;
 const margin=portrait?Math.min(.29,132/height):.19;
 const x=limits(0,hf*width,hf*width);
 const y=limits(1,vf*(back?.78:showRoof?1-margin:top?.61:.805),vf*(1-margin));
 const depth=Math.max(x.near,y.near);
 const pos=eye.clone().multiplyScalar(depth).addScaledVector(right,x.centre(depth)).addScaledVector(up,y.centre(depth));
 const dist=depth-(showRoof?1.82:eye.dot(new THREE.Vector3(-1.3,1.35,.02)));
 const aim=pos.clone().addScaledVector(eye,-dist);
 if(smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches)camTo(aim,eye,dist,showRoof?.65:1.15);
 else {camTw=null;cam.position.copy(pos);ctl.target.copy(aim)}
}
// The catalogue cabinet is one rigid mesh. Temporarily cut away its
// door face for shelf access without touching shared GLB materials.
let closeCabinet=()=>{};
function exposeShelf(it){
 closeCabinet();
 if(!it.closedInside||!it.inside)return;
 const cab=api.items().find(i=>i.id===it.inside),grp=G.get(it.inside)?.inner;
 if(!cab||!grp)return;
 const d=api.dims(cab),edge=toWorld(cab.u+d.du,cab.v+d.dv,cab.w+d.dw);
 const local=cab.o===1?new THREE.Vector3(1,0,0):cab.o===0?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,-1,0);
 const plane=new THREE.Plane(local,-local.dot(edge)-Math.min(.067,cab.W/800));
 const restore=[];
 grp.traverse(o=>{
  if(!o.isMesh)return;
  const old=o.material,mats=[old].flat().map(m=>{
   const copy=m.clone();copy.clippingPlanes=[plane];copy.clipShadows=true;return copy
  });
  o.material=Array.isArray(old)?mats:mats[0];
  restore.push(()=>{o.material=old;for(const m of mats)m.dispose()})
 });
 closeCabinet=()=>{for(const reset of restore)reset();r.shadowMap.needsUpdate=true;closeCabinet=()=>{}};
 r.shadowMap.needsUpdate=true
}
function stopCarry(keep=false){
 endShot();
 closeCabinet();
 r.shadowMap.needsUpdate=true;
 if(!keep){
  queue=[];queueFailed=false;
  for(const [id,e] of G)if(e.leaving){
   if(api.items().some(i=>i.id===id)){e.held=false;e.leaving=false;continue}
   s.remove(e.grp);G.delete(id)
  }
 }
 if(shot?.crew||shot?.point)camTw=null;
 stacks=null;
 ingress++;robots.cancel(null,keep);shot=null;active=null;if(!keep)api.onCarry?.(null);
 for(const e of G.values())if(e.target){e.pending=queue.some(x=>x.it.id===e.grp.userData.id);e.outbound=e.held=false;e.grp.position.copy(e.target);e.grp.quaternion.copy(basisFor(PERMS[e.o]));e.grp.visible=e.shown&&!e.pending}
}
function nextLoad(){
 while(queue.length){
  const pair=queue[0],it=pair.it;
  if(pair.stageBefore){
   const moved=pair.stageBefore;delete pair.stageBefore;
   if(!stage(moved))view.stageDraft?.(moved.map(m=>queue.find(q=>q.it.id===m.id)?.it||m));
   continue
  }
  if(pair.reverse){
   queue.shift();return bring(pair.reverse)
  }
  if(!api.items().includes(it)||it.trip!==api.trip()||!it.in){queue.shift();continue}
  // Pushed under the roof into the niche over the cab: the robots cannot lift
  // it that high, so it simply appears in its place.
  // chairs stacked on a chair come in with it (the stack is carried as one)
  if(niche18(it,api.dims(it),V)||it.stackOf!=null){
   queue.shift();const e=G.get(it.id);
   if(e){e.pending=false;e.held=false;if(e.target)e.grp.position.copy(e.target);e.grp.quaternion.copy(basisFor(PERMS[it.o]));e.grp.visible=true}
   continue
  }
  // Before a staged insertion, plan the last promised hand-off against
  // the original positions, including boxes we will take out later.
  const stack=stacks?.get(it.id);
  if(stack){
   queue.splice(0,stack.pieces.length);
   return bring(stack)
  }
  const upcoming=queue.findIndex(q=>q.stageBefore);
  const prior=upcoming<0?null:queue[upcoming].stageBefore;
  const skip=prior&&new Set(queue.slice(upcoming).map(q=>q.it.id));
  const run=nextCycle(prior?queue.slice(0,upcoming):queue,
   prior?api.items().filter(x=>!skip.has(x.id)).concat(prior):api.items(),V,api.dims,toWorld,robots.canPair);
  queue.shift();
  if(!run){
   // The plan checked that it goes in; only the walk could not be drawn
   // (too tight for a robot). It takes its place and the show goes on:
   // the crew never leaves a thing on the ground.
   view.takeDraft?.(it,{});
   const e=G.get(it.id);
   if(e){e.pending=false;e.held=false;if(e.target)e.grp.position.copy(e.target);e.grp.quaternion.copy(basisFor(PERMS[it.o]));e.grp.visible=true}
   continue
  }
  if(pair.park){
   Object.assign(run.route,{park:pair.park,returningParcel:true,finalQuaternion:basisFor(PERMS[it.o])});
   G.get(it.id).held=false
  }
  if(pair.staging){
   Object.assign(run.route,{staging:pair.staging,returningParcel:true,finalQuaternion:basisFor(PERMS[it.o])});
   G.get(it.id).held=false
  }
  if(run.second)queue=queue.filter(q=>q.it!==run.second.it);
  return bring(run)
 }
 return false
}
// A long show may take two or three cartons at a time. Use only vertical
// columns already present in the plan. Check the complete sequence before
// taking a shortcut: a taller stack could obstruct a later load.
let stacks=null;
function stackRuns(){
 if(queue.length<=42||queue.some(q=>q.reverse||q.staging||q.park||q.stageBefore))return;
 const columns=[],open=new Map(),at=(it,z)=>[it.u,it.v,z.toFixed(3)].join('/');
 for(const pair of queue){
  const {it}=pair,d=api.dims(it);
  if(it.m!=='box'||it.fragile||it.inside||it.strap||it.form||!oneWorker(it,d)){
   columns.push([pair]);open.clear();continue
  }
  let col=open.get(at(it,it.w));
  if(col){
   const base=col[0].it,b=api.dims(base);
   if(base.def!==it.def||b.du!==d.du||b.dv!==d.dv||b.dw!==d.dw||
      col.length>=3||(col.length+1)*d.dw>150||
      col.some((p,k)=>p.it.topKg<it.kg+col.slice(k+1).reduce((w,v)=>w+v.it.kg,0)))col=null
  }
  if(!col){col=[];columns.push(col)}
  col.push(pair);open.set(at(it,it.w+d.dw),col)
 }

 const pending=new Set(queue.map(q=>q.it.id));
 const placed=api.items().filter(i=>i.in&&i.trip===api.trip()&&!pending.has(i.id));
 const runs=new Map();
 for(const col of columns){
  const {it,ent}=col[0],d=api.dims(it);
  const pieces=col.map(q=>q.it);
  // Only a temporary animation envelope. Each original item keeps its
  // own id, mesh, orientation, position, mass and supporting surface.
  const envelope=pieces.length===1?{...it}:{...it,L:d.du,W:d.dv,H:d.dw*pieces.length,o:0,
   kg:pieces.reduce((kg,p)=>kg+p.kg,0)};
  const test=nextCycle([{it:envelope,ent:{...ent,o:envelope.o}}],placed,V,api.dims,toWorld,robots.canPair);
  if(!test||test.route.blocked)return;
  if(test.route.relay&&columns.length>42)test.route.relay=false;
  if(pieces.length>1){
   if(test.route.door!=='rear'||test.route.yaws||test.route.angles)return;
   test.route.relay=false;
   test.route.stack=pieces.map((i,k)=>({obj:G.get(i.id).grp,dy:(k-(pieces.length-1)/2)*d.dw/100}))
  }
  runs.set(it.id,{...test,it,pieces});
  placed.push(...pieces)
 }
 queue=columns.flat();stacks=runs;
 // If 2 s per visit exceeds the available time, let the next pickup
 // appear on the pavement during the preceding set-down. Only one
 // load moves through the opening, even with overlapping screen time.
 if(runs.size*2>secondsLeft){
  const interval=(secondsLeft-2)/(runs.size-1);
  let previous=null;
  for(const run of runs.values()){
   run.route.slot=previous?interval:2;
   if(previous)previous.route.preview=run;
   previous=run
  }
 }
 view.stageDraft?.([])
}
// Reserve time for opening, the final salute and the cargo overview. The nominal
// 90/n includes those shared actions. Short edits use just their own time.
let secondsLeft=0;
function startReel(edit=false){
 const time=84-2.2*(1-dT);
 secondsLeft=edit?Math.min(time,queue.length*5.5):time;
 if(!edit)stackRuns();
 if(!stacks)view.queueDraft?.(queue.filter(q=>!q.it||!niche18(q.it,api.dims(q.it),V)&&q.it.stackOf==null),i=>basisFor(PERMS[i.o]));
 return nextLoad()
}
function playTime(run){
 if(run.route.slot){
  secondsLeft-=run.route.slot;
  return run.route.slot
 }
 // Recompute the remaining shares when the customer edits the list.
 let light=0,large=0;
 const count=(it,route)=>{if(route?route.solo:oneWorker(it,api.dims(it)))light++;else large++};
 count(run.it,run.route);
 if(run.second)count(run.second.it,run.second.route);
 const small=light,team=large;
 for(let k=0;k<queue.length;){
  const it=queue[k].it,stack=stacks?.get(it.id);
  count(it,stack?.route);k+=stack?.pieces.length||1
 }
 const minimum=Math.min(2,secondsLeft/(light+large));
 const share=Math.max(minimum,secondsLeft/(light+large*1.55));
 const seconds=small*share+(team?(secondsLeft-share*light)*team/large:0);
 secondsLeft-=seconds;
 return seconds
}
function carryState(){
 const state=robots.state();
 if(!state||!active)return;
 view.nextDraft?.(state);
 const aboard=state.unload||state.reverse?state.t<(state.boxStart??.19):state.t>=(state.boxStop??.80);
 const loadedIds=[];
 for(const [id,e] of G){
  const here=active.pieceIds.includes(id);
  if(here?aboard:e.outbound||e.shown&&!e.pending&&!e.held)loadedIds.push(id)
 }
 api.onCarry?.({...state,...active,waiting:queue.length,loadedIds})
}
function bring(run){
 const {it,route,dim,empty,second}=run;
 const pieces=run.pieces||[it,second?.it].filter(Boolean);
 const entries=pieces.map(i=>G.get(i.id));
 const ver=ingress;
 if(route.nextParcel)route.nextParcelObj=G.get(queue[0]?.it.id)?.grp;
 if(second)route.partner={obj:entries[1].grp,route:second.route,dim:second.dim};
 const start=()=>{
  if(ver!==ingress||drv||!view.doorsOpen)return;
  if(dT<.999){setTimeout(start,60);return}
  if(!route.unload&&!route.reverse&&!route.returningParcel){
   const street=!route.stack&&view.takeDraft?.(it,route);
   if(street){
    route.draft=street;route.finalQuaternion=basisFor(PERMS[it.o]);
    if(!street.isVector3){route.nextParcel=false;route.nextParcelObj=null}
   }
   if(street&&route.relay&&street.isVector3){
    route.staging=street;route.street=true;
    if(!route.relayEnd)route.nextStreet=view.peekDraft?.(queue[0]?.it);
    route.streetSize={length:it.L/100,width:it.W/100,height:it.H/100};
    route.nextParcel=false;route.nextParcelObj=null
   }
  }
  for(const e of entries){e.pending=false;e.grp.visible=true}
  const side=route.door==='side',mixed=!!second&&second.route.door!==route.door;
  const deep=[run,second].some(x=>x&&x.route.door==='rear'&&x.route.path.at(-1).x>-.7);
  const duration=route.def==='washer'?15.8:route.solo?(deep?10.6:side&&!mixed?7.35:9.25):side?9.2:empty?12.5:10.35;
  route.playSeconds=playTime(run);
  if(route.preview){
   const {route:next,pieces:list,dim:size}=route.preview;
   const ahead=next.path[1].clone(),rear=next.door==='rear';
   // Match the physical pickup points of the solo and team carriers.
   if(rear)ahead.x=V.scene.x0-V.hold.L/100-(next.solo?2.24:2.06)-size.du/200;
   else ahead.z=V.hold.W/200+(next.solo?1.83:1.985)+size.dv/200;
   ahead.y=size.dw/200;
   route.onProgress=t=>{
    if(!stacks)return;
    const show=(1-t)*route.playSeconds<=2-next.slot;
    for(const [k,i] of list.entries()){
     const obj=G.get(i.id)?.grp;
     if(!obj)continue;
     obj.visible=show;
     if(show){obj.position.copy(ahead);obj.position.y+=next.stack?.[k].dy||0}
    }
   }
  }
  startShot();
  camMoved=true;active={id:it.id,pieceIds:pieces.map(i=>i.id),totalJobs,putBack:!!route.returningParcel,secondId:second?.it.id,name:it.name,other:second?.it.name};
  exposeShelf(it);
  if(pieces.length>1&&!second){
   active.bundle=pieces.length;active.name=it.name+' × '+pieces.length
  }
  robots.carry(route.stack?new THREE.Group():entries[0].grp,route,dim,empty,duration,skipped=>{
   if(ver!==ingress)return;
   closeCabinet();
   if(route.unload){
    const e=entries[0];
    e.outbound=false;e.held=true;e.pending=true;e.grp.visible=true
   }else if(route.reverse){
    const e=entries[0];
    e.outbound=false;e.held=true;e.pending=true;e.grp.visible=true;
    e.grp.position.copy(route.staging);
    e.grp.quaternion.copy(basisFor(PERMS[it.o])).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.PI/2))
   }
   active=null;
   if(nextLoad()||ver!==ingress)return;
   stacks=null;view.stageDraft?.([]);
   if(!queueFailed)api.onLoaded?.();
   if(!skipped&&!queueFailed&&(api.canCelebrate?.()??true)&&!c.hidden&&!stepF&&view.doorsOpen&&robots.celebrate(cancelled=>{
    endShot();api.onGesture?.(null);
    if(!cancelled&&!drv)view.review()
   })){
    showGesture();return
   }
   endShot();api.onCarry?.(null);
   if(!queueFailed)view.review()
  });
  shotCamera();
  carryState()
 };
 for(const e of entries){e.pending=true;if(!route.slot&&!robots.busy(e.grp)&&!route.unload&&!route.reverse&&!route.returningParcel)e.grp.visible=false}
 Promise.all([robots.ready(),...entries.map(e=>e.inner.userData.ready)]).then(ready=>{
   if(ver!==ingress)return;
   if(ready.every(Boolean))start();
   else{queue=[];stacks=null;queueFailed=true;endShot();api.onItemError?.()}
 });
 return route.door
}
// Keep the old mesh visible at its old coordinates until it is lifted.
// Use a real patch of pavement to put the cartons aside and return them
// last-in, first-out. A single mesh survives all three moves.
function stage(moved){
 const affected=new Set(queue.map(x=>x.it.id));
 const rest=api.items().filter(it=>it.in&&it.trip===api.trip()&&!affected.has(it.id));
 const reverse=[];
 let column=0,level=0,last='',x=-5.14;
 for(const [i,old] of moved.entries()){
  const d=api.dims(old),key=[d.du,d.dv,d.dw].join();
  if(i&&(key!==last||level===Math.min(3,Math.floor(120/d.dw)))){
   column++;level=0
  }
  last=key;
  const row=Math.floor(column/4);
  const spot=new THREE.Vector3(x-(column%4)*.73,(level+.5)*d.dw/100,-1.32+row*.78);
  level++;
  reverse.push({old,spot,dim:d})
 }
 const depth=Math.floor(column/4)*.78;
 for(const {spot} of reverse)spot.z-=depth;
 const operations=[];
 for(let i=0;i<reverse.length;i++){
  const {old,spot}=reverse[i],group=G.get(old.id);
  const visible=rest.concat(moved.slice(i));
  const task=nextCycle([{it:old,ent:{door:'rear'},staging:spot}],visible,V,api.dims,toWorld,robots.canPair);
  if(!task?.route.relay||!group||!queue.some(p=>p.it.id===old.id))return false;
  Object.assign(task.route,{reverse:true,staging:spot,relayStart:i===0,relayEnd:i===moved.length-1});
  operations.push({it:old,reverse:task,spot,group})
 }
 // checked all first: only now change anything
 for(const {it:old,spot,group} of operations){
  queue.find(p=>p.it.id===old.id).staging=spot;
  group.outbound=true;group.held=true;group.grp.visible=true;
  group.grp.position.copy(targetOf(old,0));group.grp.quaternion.copy(basisFor(PERMS[old.o]))
 }
 queue.unshift(...operations.map(({it,reverse})=>({it,reverse})));return true
}
function begin(pairs,moved=[],append=false){
 if(drv||c.hidden||!van||!pairs.length)return false;
 if(append&&(active||queue.length)){
  stacks=null;sync(null);
  if(moved.length){
   pairs[0].stageBefore=moved;
   totalJobs+=moved.length
  }
  for(const item of pairs){
   const e=G.get(item.it.id);
   if(!e||!item.ent||item.it.trip!==api.trip())continue;
   e.pending=true;if(!e.held&&!robots.busy(e.grp))e.grp.visible=false;queue.push(item);totalJobs++
  }
  if(active)active.totalJobs=totalJobs;
  secondsLeft=Math.max(secondsLeft,Math.min(84,2*queue.length));
  view.queueDraft?.(queue.filter(q=>!q.it||!niche18(q.it,api.dims(q.it),V)&&q.it.stackOf==null),i=>basisFor(PERMS[i.o]));
  return true
 }
 manualShot=dragging;stopCarry();sync(null);
 if(!view.doorsOpen)view.setDoors(true);
 queue=pairs.filter(({it,ent})=>it.in&&ent&&G.has(it.id)&&it.trip===api.trip());
 for(const {it} of queue){
  const e=G.get(it.id);e.pending=true;e.grp.visible=false
 }
 // owner: a big re-pack (or a thing two must carry): everything is set out by
 // the van at once, then the crew loads it all again in the new order
 if(moved.length&&!stage(moved))view.stageDraft?.(moved.map(m=>queue.find(q=>q.it.id===m.id)?.it||m));
 totalJobs=queue.length;
 return startReel(append||moved.length>0)
}
view.add=(it,animate,ent)=>{
 if(!animate){stopCarry();sync(null);return}
 if(!it.in||!ent){sync(null);return false}
 if(!c.hidden&&van&&(active||[...G.values()].some(e=>e.pending))){
  sync(null);
  if(active||[...G.values()].some(e=>e.pending)){
   const e=G.get(it.id);e.pending=true;e.grp.visible=false;
   stacks=null;queue.push({it,ent});totalJobs++;
   secondsLeft=Math.max(secondsLeft,Math.min(84,2*queue.length));
   if(active)active.totalJobs=totalJobs;
   return
  }
 }
 return begin([{it,ent}])
};
view.waitingTail=()=>active&&queue.length>1&&!queue.some(p=>p.reverse||p.staging||p.stageBefore)?
 queue.slice(1).map(p=>p.it):[];
view.replaceTail=(tail,moved)=>{
 stacks=null;
 for(const it of moved){
  const e=G.get(it.id);e.target=null;e.held=true
 }
 const ids=new Set(tail.map(i=>i.id));
 queue=queue.filter(p=>!ids.has(p.it.id));
 totalJobs-=tail.length;
 for(const id of ids){
  const e=G.get(id);
  if(e){e.target=null;e.o=undefined}
 }
};
// Reserve the same meshes until their reverse lifts finish. They keep
// their old orientation outside until their own return trip starts.
view.prepareExit=(out,back)=>{
 if(!out?.length||drv||c.hidden||!van)return null;
 let present=api.items().filter(i=>i.in&&i.trip===api.trip());
 const operations=[],byId=new Map(back.map(p=>[p.it.id,p]));
 let parcels=0,bulky=0;
 for(const old of out){
  const run=nextCycle([{it:old,ent:{door:old.port||'rear'}}],present,V,api.dims,toWorld);
  if(!run||!G.has(old.id))return null;
  const {route,dim}=run,again=byId.get(old.id);
  route.unload=true;
  if(route.relay){
   route.staging=new THREE.Vector3(-5.14-(parcels%4)*.79,dim.dw/200,-1.35-Math.floor(parcels/4)*.83);
   if(again)again.staging=route.staging;
   parcels++
  }else{
   route.park=++bulky;
  }
  operations.push({it:old,reverse:run});
  present=present.filter(i=>i.id!==old.id)
 }
 const street=bulky+1;
 for(const {it,reverse} of operations){
  const r=reverse.route;
  if(!r.park)continue;
  const again=byId.get(it.id);
  r.park=again?bulky--:street;
  if(again)again.park=r.park
 }
 manualShot=dragging;stopCarry();sync(null);
 for(const old of out){
  const e=G.get(old.id);e.held=true;e.pending=true;e.target=null;e.o=undefined;
  e.outbound=true;e.leaving=!byId.has(old.id);e.grp.visible=true
 }
 if(!view.doorsOpen)view.setDoors(true);
 return ()=>{
  // New additions cannot appear at their targets while the old pieces
  // are still being carried out. Retain only the outbound meshes.
  for(const {it} of back){
   const e=G.get(it.id);
   if(e&&!e.held){e.pending=true;e.grp.visible=false}
  }
  queue=operations.concat(back);
  totalJobs=queue.length;
  startReel(true)
 }
};
view.addBatch=begin;
view.showEntry=(it,ent)=>begin([{it,ent}]);
view.finishCarry=()=>{
 view.stageDraft?.([]);
 if(robots.gestureState()?.success){robots.skip();return}
 stopCarry();view.review()
};
view.pauseLoad=on=>robots.pause(on);
view.speedLoad=n=>robots.speed(n);
view.skipLoad=()=>{robots.skip();r.shadowMap.needsUpdate=true};
view.seekLoad=f=>{robots.seek(f);if(robots.any()){shotCamera();carryState()}else showGesture()};
view.steps=(ids,hi)=>{stopCarry();stepF=ids?{ids:new Set(ids),hi}:null;sync(null)};
view.remove=it=>{stopCarry();const e=G.get(it.id);if(e){robots.cancel(e.grp);s.remove(e.grp);G.delete(it.id)}};
view.rebuild=it=>{const e=G.get(it.id);if(e)e.key=''};
function sync(anim){r.shadowMap.needsUpdate=true;const loaded=api.items(),extra=api.outside?.()||[],items=loaded.concat(extra),cur=api.trip();let outIdx=0;
 for(const it of items){let e=G.get(it.id);
  if(e?.leaving){stopCarry();e=G.get(it.id)}
  if(!e){const grp=new THREE.Group();grp.userData.id=it.id;s.add(grp);e={grp,key:'',inner:null};G.set(it.id,e)}
  if(e.key!==keyOf(it)&&!e.held){if(e.inner){stopCarry();e.grp.remove(e.inner)}e.inner=makeInner(it);e.grp.add(e.inner);e.key=keyOf(it)}
  const q=basisFor(PERMS[it.o]);if(e.o!==undefined&&e.o!==it.o)stopCarry();e.o=it.o;if(!drv&&!robots.busy(e.grp)&&!e.held)e.grp.quaternion.copy(q);
  const tg=targetOf(it,it.in?0:outIdx++);
  const isOut=!it.in&&extra.includes(it);
  const shown=stepF?stepF.ids.has(it.id):isOut?!robots.any():it.in&&it.trip===cur;
  if(isOut&&!e.red){e.red=new THREE.Box3Helper(new THREE.Box3(),0xed1436);e.red.material.depthTest=false;e.red.material.transparent=true;e.red.renderOrder=7;e.red.raycast=()=>{};s.add(e.red)}
  if(e.red){e.red.visible=isOut&&shown;if(isOut){const d=api.dims(it);e.red.box.setFromCenterAndSize(tg,new THREE.Vector3(d.du/100+.04,d.dw/100+.04,d.dv/100+.04))}}
  if(!isOut&&e.red){s.remove(e.red);e.red=null}
  if(e.target&&(e.target.distanceToSquared(tg)>1e-8||e.shown!==shown))stopCarry();
  e.target=tg;e.shown=shown;if(!robots.busy(e.grp))e.grp.visible=!!e.held||shown&&!e.pending;
  if(!robots.busy(e.grp)&&!drv&&!e.held)e.grp.position.copy(tg)
 }
 // removed from whatever holds it (the scene, or the driving van after a departure)
 for(const [id,e] of G)if(!e.leaving&&!items.some(i=>i.id===id)){e.grp.parent?.remove(e.grp);if(e.red)e.red.parent?.remove(e.red);G.delete(id)}
 const hid=stepF?stepF.hi:api.sel();const it=items.find(i=>i.id===hid);selBox.visible=false;
 if(it&&G.get(it.id)?.grp.visible&&!G.get(it.id).pending&&!robots.busy(G.get(it.id).grp)){
  selBox.userData.it=it;selBox.visible=true
 }
 if(!hasLoad()&&reviewing&&!showRoof&&![...G.values()].some(e=>e.leaving)){reviewing=false;ties.show(false);chooseAngle('model')}
}
view.sync=()=>{if(!drv)sync(null)};
view.rings=()=>{};
view.setDoors=open=>{if(drv||!open)return;view.doorsOpen=true;dGoal=1;api.onDoors?.(true)};
// «Стекло»: крыша остаётся на месте, но становится прозрачной, с тонким контуром
let roof=null;const glassMat=new THREE.MeshStandardMaterial({color:0xa8dcff,transparent:true,opacity:.07,roughness:.1,metalness:0,depthWrite:false,envMapIntensity:.35,side:THREE.DoubleSide});
function findRoof(){
 roof=[];if(!van)return;
 van.traverse(o=>{
  if(o.isMesh&&(o.parent.name==='roof'||o.parent.name==='cabin_roof'))
   roof.push({o,m:o.material,cs:o.castShadow,order:o.renderOrder})
 })
}
const itemLight=new THREE.PointLight(0xfff9ea,1.7,9,1.2);itemLight.position.set(-1.2,2.3,0);s.add(itemLight);
function applyGlass(on){on=!solidRoof; // owner: see-through while parked, solid once the van leaves
r.shadowMap.needsUpdate=true;if(!roof)findRoof();itemLight.intensity=on?3:1.7;for(const r of roof){r.o.material=on?glassMat:r.m;r.o.castShadow=on?false:r.cs;r.o.renderOrder=on?4:r.order}}
view.glass=on=>{glassOn=!!on||reviewing;applyGlass(showRoof||glassOn)};
view.isGlass=()=>glassOn||showRoof;
view.setVehicle=nv=>{V=nv;sync(null)};
// выбор вещи пальцем/мышью
const rc=new THREE.Raycaster(),pt=new THREE.Vector2();let down=null,tap=null;
function cancelTap(){if(tap)clearTimeout(tap.timer);tap=null}
c.addEventListener('pointerdown',e=>{
 down=!down&&e.isPrimary!==false?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
 if(!down)cancelTap()
});
const moved=e=>!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6;
c.addEventListener('pointermove',e=>{if(down&&moved(e)){down=null;cancelTap()}});
c.addEventListener('pointercancel',()=>{down=null;dragging=false;cancelTap()});
c.addEventListener('pointerup',e=>{
 const pick=!drv&&!moved(e);down=null;
 if(!pick)return;
 const x=e.clientX,y=e.clientY;
 if(tap&&Math.hypot(x-tap.x,y-tap.y)<30){
  cancelTap();setTimeout(()=>view.reset(),0);return
 }
 cancelTap();
 const b=c.getBoundingClientRect();
 pt.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);
 rc.setFromCamera(pt,cam);
 // Query cargo geometry only, never the glass roof, rig or strap labels.
 const hits=rc.intersectObjects([...G.values()].filter(x=>x.grp.visible&&x.shown&&!x.held&&!x.pending&&!robots.busy(x.grp)).map(x=>x.grp),true);
 const hit=hits[0];let o=hit?.object;
 while(o&&o.userData.id==null)o=o.parent;
 const id=o?.userData.id;
 tap={x,y,timer:setTimeout(()=>{
  tap=null;
  if(id!=null&&!drv&&G.get(id)?.grp.visible&&!G.get(id).pending)api.pick(id)
 },246)}
});
// ===== «Поехали»: трогается, поворачивает налево, тормозит, возвращается =====
const rig=new THREE.Group();s.add(rig);
const PH=[2.8,5.6,7.4,8.0,10.0];
function pose(t){let x=0,z=0,h=0,v=0,distance=0;const dt=.02;const vmax=2*5/PH[0];
 for(let k=0;k<Math.min(t,PH[3]);k+=dt){const step=Math.min(dt,t-k);v=Math.max(0,k<PH[0]?vmax*k/PH[0]:k<PH[1]?vmax:k<PH[2]?vmax*(1-(k-PH[1])/(PH[2]-PH[1])):0);
  if(k>=PH[0]&&k<PH[1])h+=.6/(PH[1]-PH[0])*step;x+=v*Math.cos(h)*step;z-=v*Math.sin(h)*step;distance+=v*step}
 const steering=.248*ease(t,2.42,3.22)*(1-ease(t,5.31,5.98));
 return {x,z,h,pitch:0,roll:0,distance,steering}}
view.drive=(states,loose,done)=>{
 stopCarry();ctl.stopInertia();camTw=null;robots.visible(false);ctl.enabled=false;
 const items=api.items();const list=states[0].map(x=>items.find(i=>i.id===x.id)).filter(Boolean);
 const P=list.map((it,k)=>states.map(st=>{const d=api.dims(it);return toWorld(st[k].u+d.du/2,st[k].v+d.dv/2,st[k].w+d.dw/2)}));
 for(let k=0;k<list.length;k++){const e=G.get(list[k].id);if(e)e.grp.position.copy(P[k][0])}
 selBox.visible=false;dGoal=0;view.doorsOpen=false;api.onDoors?.(false);
 applyGlass(true);
 const lead=Math.max(1.15,dT*2.3+.2);
 drv={lead,t:-lead,list,P,loose,done,att:null,cam0:cam.position.clone(),tg0:ctl.target.clone(),q0:list.map(it=>basisFor(PERMS[it.o]))}};
const smd=x=>{x=Math.min(Math.max(x,0),1);return x*x*(3-2*x)};
function driveStep(dt){const D=drv;D.t+=dt;
 const zoomIn=smd((D.t+D.lead)/D.lead)*(1-smd((D.t-PH[3])/(PH[4]-PH[3])));

 const follow=(x,z,angle)=>{
  const target=new THREE.Vector3(-.38,1,0);
  const pos=new THREE.Vector3(-.41,1,.55).normalize().multiplyScalar(fitDist(8.2,5.85)).add(target);
  const turn=new THREE.Vector3(0,1,0),shift=new THREE.Vector3(x,0,z);
  cam.position.lerpVectors(D.cam0,pos.applyAxisAngle(turn,angle*.67),zoomIn).add(shift);
  ctl.target.lerpVectors(D.tg0,target.applyAxisAngle(turn,angle),zoomIn).add(shift)
 };
 if(D.t<0){follow(0,0,0);return}
 if(!D.att){D.att=[van,ties.group,itemLight,contact,lot.tyres,...D.list.map(it=>G.get(it.id)&&G.get(it.id).grp)].filter(Boolean);for(const o of D.att)rig.attach(o)}
 // Fade between the stopped van and its original bay. The vehicle never
 // slides backwards across the parking lot while the camera resets.
 const t=D.t,returning=t>=9;
 const p=returning?pose(0):pose(t);
 spinWheels(p.distance,p.steering);
 c.style.opacity=String(1-ease(t,8.48,8.98)+ease(t,9.01,9.93));
 rig.position.set(p.x,0,p.z);rig.rotation.set(p.roll,p.h,p.pitch,'YXZ');
 // вещи: незакреплённые сдвигаются по проверенным прямым отрезкам
 const ph=t<PH[0]?1:t<PH[1]?2:3,k0=ph===1?0:PH[ph-2],k=t>=PH[2]?1:smd((t-k0)/(PH[ph-1]-k0));
 D.list.forEach((it,i)=>{const e=G.get(it.id);if(!e)return;const a=t>=PH[2]?D.P[i][3]:D.P[i][ph-1].clone().lerp(D.P[i][ph],k);e.grp.position.copy(a);
  e.grp.quaternion.copy(D.q0[i])});
 api.phase?.(t<PH[0]?'start':t<PH[1]?'turn':t<PH[2]?'brake':'finish');
 const rp=new THREE.Vector3(p.x,0,p.z);sun.position.set(-4,9,5).add(rp);sun.target.position.copy(rp);follow(p.x,p.z,p.h);
 if(t>=PH[4]){rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true);for(const o of D.att)s.attach(o);cam.position.copy(D.cam0);ctl.target.copy(D.tg0);applyGlass(glassOn);const done=D.done;drv=null;ctl.enabled=true;robots.visible(true);view.setDoors(true);sync(null);done()}}
// ===== снимок: текущий вид + логотип QTime + www.q-time.es =====
// ===== departure: the crew gets in, doors close, the van drives off to the horizon =====
function depPose(t){ // same start as the test drive, then on down the road
 let x=0,z=0,h=0,v=0,distance=0;const dt=.02,vmax=7,T=Math.max(0,t);
 for(let k=0;k<T;k+=dt){const step=Math.min(dt,T-k);v=Math.min(vmax,vmax*k/3.2);
  if(k>=2.2&&k<4.6)h+=.62/2.4*step;x+=v*Math.cos(h)*step;z-=v*Math.sin(h)*step;distance+=v*step}
 const steering=.248*ease(T,1.9,2.6)*(1-ease(T,4.2,4.9));
 return {x,z,h,distance,steering}}
view.depart=done=>{
 if(drv||gone)return false;
 stopCarry();ctl.stopInertia();camTw=null;selBox.visible=false;ctl.enabled=false;
 const items=api.items().filter(i=>i.in&&i.trip===api.trip());
 gone={t:-8,done,att:null,list:items,cam0:cam.position.clone(),tg0:ctl.target.clone(),boarded:false};
 // v29: the driver walks round to the left cab door, the other robot to the right one;
 // each door opens, the robot climbs in and sits, the door closes, then the van leaves
 const zr=V.hold.W/200+.42,seat=V.seat||seatM,sx=seat.x+(V.offset||0);
 cabT=ease(dT,.1,.5);gone.cab0=cabT;
 robots.board([[sx,-zr],[sx,zr]],6.5,()=>{if(gone)gone.boarded=true},{x0:V.scene.x0-V.hold.L/100-.35,x1:V.scene.x0+1.5,z:V.hold.W/200+.12},{seatZ:Math.max(.3,seat.z),y:.42});
 dGoal=0;view.doorsOpen=false;api.onDoors?.(false);ties.show(false);
 return true
};
function departStep(dt){
 const D=gone;D.t+=dt;
 // cab doors: open when the robots reach them, close once they sit
 const c=D.t<-3.4?(D.cab0||0)*(1-ease(D.t,-8,-7.2)):Math.min(ease(D.t,-3.4,-2.7),1-ease(D.t,-1.3,-.5));
 if(c!==cabT){cabT=c;for(const f of DR)f(dT)}
 if(D.t<0)return;
 if(!D.att){
  solidRoof=true;applyGlass(false);robots.visible(false);
  D.att=[van,ties.group,itemLight,contact,lot.tyres,...D.list.map(it=>G.get(it.id)?.grp)].filter(Boolean);
  for(const o of D.att)rig.attach(o)
 }
 const t=D.t,p=depPose(t);
 spinWheels(p.distance,p.steering);
 rig.position.set(p.x,0,p.z);rig.rotation.set(0,p.h,0,'YXZ');
 const rp=new THREE.Vector3(p.x,0,p.z);sun.position.set(-4,9,5).add(rp);sun.target.position.copy(rp);
 // the camera stays on the lot and turns to watch the van go
 const look=D.tg0.clone().lerp(rp.clone().add(new THREE.Vector3(0,.8,0)),ease(t,0,4));
 ctl.target.copy(look);cam.position.copy(D.cam0).add(new THREE.Vector3(0,ease(t,0,6)*1.2,0));cam.lookAt(look);
 if(p.distance>46||t>16){for(const o of D.att)o.visible=false;D.end=true;const f=D.done;D.done=null;f?.()}
}
view.isGone=()=>!!gone;
view.comeBack=()=>{
 if(!gone)return;
 const D=gone;gone=null;solidRoof=false;cabT=null;for(const f of DR)f(dT);
 if(D.att){rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true);
  // things removed from the list while the van was away do not come back with it
  const alive=new Set([...G.values()].map(e=>e.grp));
  for(const o of D.att){if(o.userData?.id!=null&&!alive.has(o)){o.parent?.remove(o);continue}o.visible=true;s.attach(o)}}
 cam.position.copy(D.cam0);ctl.target.copy(D.tg0);ctl.enabled=true;applyGlass(true);
 sun.position.set(-4,9,5);sun.target.position.set(0,0,0);spinWheels(0,0);
 robots.visible(true);view.setDoors(true);sync(null)
};
view.endDrive=()=>{if(drv){if(!drv.att){drv.t=0;driveStep(0)}drv.t=PH[4];driveStep(0)}};
let logo=null;
view.snapshot=async()=>{if(!logo)logo=await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src='m/qtime.png'});
 const sv=selBox.visible;selBox.visible=false;ties.frame(!!drv);r.render(s,cam);
 const W=r.domElement.width,H=r.domElement.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#eef2f5';g.fillRect(0,0,W,H);g.drawImage(r.domElement,0,0);ties.paint?.(g);selBox.visible=sv;
 const m=Math.round(Math.min(W,H)*.035);if(logo){const lw=Math.min(W*.26,H*.5),lh=lw*logo.height/logo.width;g.drawImage(logo,m,H-m-lh,lw,lh)}
 const fs=Math.round(Math.max(14,Math.min(W,H)*.045));g.font=`700 ${fs}px system-ui,sans-serif`;g.textAlign='right';g.textBaseline='bottom';g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=fs*.4;g.fillStyle='#fff';g.fillText('www.q-time.es',W-m,H-m);
 return await new Promise(res=>cv.toBlob(res,'image/jpeg',.9))};
let storedEye=null;
const thinking=streetLoad({view,scene:s,makeInner,keyOf,dims:api.dims,robots,
 active:()=>!!(active||drv||stepF||c.hidden),
 shadow:()=>r.shadowMap.needsUpdate=true,
 look:kind=>{
  if(kind==='hold'){storedEye=null;return}
  if(kind==='restore'){
   if(storedEye&&!active&&!drv&&!dragging){
    ctl.target.copy(storedEye.aim);cam.position.copy(storedEye.from);ctl.frame(1/60)
   }
   storedEye=null;return
  }
  if(!storedEye)storedEye={aim:ctl.target.clone(),from:cam.position.clone()};
  camMoved=true;camTw=null;manualShot=false;ctl.stopInertia();
  const pick=kind==='draft';
  ctl.target.set(pick?-4.18:-4.40,pick?.56:.94,pick?-.48:.03);
  const dir=new THREE.Vector3(-1,pick?.72:.34,.99).normalize();
  const dist=fitDist(pick?6.6:5.75,pick?4.2:4.33);
  cam.position.copy(ctl.target).addScaledVector(dir,dist);ctl.frame(1/60)
 }
});
let last=performance.now();
document.addEventListener('visibilitychange',()=>{last=performance.now()});
r.setAnimationLoop(stamp=>{
 const n=Number.isFinite(stamp)?stamp:performance.now();
 if(document.hidden){last=n;return}
 const moving=thinking()||!!drv||!!(gone&&!gone.end)||dT!==dGoal||robots.moving();
 const orbit=dragging||n-orbited<335;
 const activeFrame=orbit||moving||!!camTw;
 const elapsed=n-last;
 // During a gesture, let the display schedule every frame. Save power in
 // the parked view, where only the robots' subtle idle pose changes.
 if(!activeFrame&&(c.hidden||!shadersReady||(!sizeDirty&&!r.shadowMap.needsUpdate))&&elapsed<(stepF?32:64))return;
 const dt=Math.min(Math.max(0,elapsed)/1000,.1);last=n;
 if(!c.hidden&&shadersReady)size();
 // Camera rotation alone doesn't affect the sun. Keep the same map for
 // the entire orbit, including slow frames. Redraw after an animation ends.
 if(moving||wasMoving)r.shadowMap.needsUpdate=true;
 wasMoving=moving;
 // Do not turn 5 frames/s into half speed by using the physics dt cap.
 const elapsedSeconds=Math.max(0,elapsed)/1000;
 if(dT!==dGoal){
  const delta=elapsedSeconds/2.2;
  dT=dGoal>dT?Math.min(dT+delta,1):Math.max(dT-delta,0);for(const f of DR)f(dT)
 }
 if(!thinking())robots.update(showRoof?elapsedSeconds:dt);
 if(robots.any()){
  shotCamera();carryState()
 }else showGesture();
 if(drv)driveStep(dt);if(gone&&!gone.end)departStep(dt);lot.update();groundCrew();
 if(selBox.visible){const it=selBox.userData.it,e=G.get(it.id);if(e){const pulse=stepF?1+.04*Math.sin(n/160):1;const d=api.dims(it);const h=new THREE.Vector3(d.du/200+.01,d.dw/200+.01,d.dv/200+.01);h.multiplyScalar(pulse);selBox.box.set(e.grp.position.clone().sub(h),e.grp.position.clone().add(h))}}
 if(camTw){
  camTw.k=Math.min(camTw.k+dt/camTw.duration,1);
  const e=smd(camTw.k),a=camTw.start,b=camTw.end;
  const along=(x,y)=>x+(y-x)*e;
  ctl.target.lerpVectors(camTw.tf,camTw.tt,e);
  cam.position.setFromSphericalCoords(along(a.radius,b.radius),along(a.phi,b.phi),along(a.theta,b.theta)).add(ctl.target);
  if(camTw.k>=1)camTw=null
 }
 const changed=ctl.frame(dt);
 if(changed&&orbit&&!camTw&&!shot&&!drv)orbited=n;
 if(shadersReady&&!c.hidden){ties.frame(!!drv);r.render(s,cam)}
});
}
