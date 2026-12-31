// Planning pantomime. Relative times let the scene shorten an edit without
// changing the order of the gestures. Coordinates are world metres.
import * as T from 'three';
const V=(...p)=>new T.Vector3(...p),X=V(1,0,0),PI=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const step=(t,a,b)=>{const q=clamp((t-a)/(b-a));return q*q*(3-2*q)};
const bell=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
const turn=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;
const front=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
function tapeMeasure(scene){
 const tape=new T.Group();tape.name='QTimeMeasure';scene.add(tape);
 const blade=new T.Group();tape.add(blade);
 const yellow=new T.MeshStandardMaterial({color:0xffbf0f,roughness:.57});
 const black=new T.MeshStandardMaterial({color:0x232a32,roughness:.62});
 const red=new T.MeshStandardMaterial({color:0xc60524,roughness:.62});
 function box(parent,mat,x,y,z,a,b,c){
  const m=new T.Mesh(new T.BoxGeometry(a,b,c),mat);
  m.position.set(x,y,z);parent.add(m);return m
 }
 box(blade,yellow,.5,0,0,1,.052,.014);
 for(let i=0;i<20;i++){
  const major=i%5===0;
  box(blade,major?red:black,i/20,.012,0,major?.011:.006,major?.032:.013,.016)
 }
 box(tape,black,0,0,0,.129,.139,.098);
 box(tape,yellow,0,0,0,.096,.102,.106);
 box(tape,red,0,.07,0,.068,.02,.074);
 const hook=box(tape,black,0,-.012,0,.014,.072,.023);
 const span=V();
 function hide(){tape.visible=false}
 function draw(a,b,fade){
  span.subVectors(b,a);
  if(span.length()<.02||fade<.01)return hide();
  tape.visible=true;
  tape.scale.set(1,fade,fade);tape.position.copy(a);
  blade.scale.x=hook.position.x=span.length();
  tape.quaternion.setFromUnitVectors(X,span.normalize())
 }
 hide();return {draw,hide}
}
function scratch(w,weight,t){
 if(!weight)return;
 const pulse=Math.sin(11.2*t);
 const head=w.root.getObjectByName('head');
 head.rotation.z=-.104*weight;
 const point=w.root.localToWorld(V(-.393-.012*pulse,1.477+.049*pulse,.039));
 const dir=V(.31,1,-.11).applyQuaternion(w.root.quaternion);
 w.touch(-1,point,dir,weight,V(-1,-.09,.25))
}
function size(w,amount,width){
 if(!amount)return;
 for(const k of [-1,1]){
  const pt=w.root.localToWorld(V(k*(.26+width*.345),.956,.318));
  const dir=V(.29*k,.28,1).applyQuaternion(w.root.quaternion);
  w.touch(k,pt,dir,amount)
 }
}
function localTip(w,side){
 return w.root.getObjectByName('hand'+side).localToWorld(V(0,-.1495,0))
}
export function survey(scene){
 const tape=tapeMeasure(scene);
 let active=false,phase='',last=[],origins=[],settled=0;
 function stop(){
  const played=active;
  active=false;last=[];phase='';tape.hide();return played
 }
 function frame(workers,opts){
  const {t=0,duration=8,short=false,focus=V(-5.3,.425,-.31),dims={du:210,dv:90,dw:85}}=opts;
  const mode=opts.phase||'think',finishing=mode==='finish',question=mode==='ask';
  if(mode!==phase){
   origins=last;phase=mode;settled=0
  }
  active=true;tape.hide();
  const s=clamp(t/Math.max(duration,.01)),p=finishing||question?1:s;
  const blend=origins.length?step(t,0,finishing?.61:.58):1;
  const recovery=step(p,short?.52:.71,short?.70:.853);
  const measure=short?0:bell(p,.305,.45,.676,.784);
  const extend=short?0:bell(p,.435,.602,.664,.739);
  const show=bell(p,short?.235:.493,short?.36:.61,short?.66:.758,short?.81:.86);
  const examine=short?bell(p,.02,.16,.27,.4):bell(p,.072,.177,.303,.451);
  const van=short?bell(p,.23,.43,.61,.79):bell(p,.167,.336,.45,.549);
  const [a,b]=workers;
  const A=V(-4.373,0,.97),B=V(focus.x,0,.707);
  const shift=step(p,.30,.416)*(1-step(p,.62,.83));
  // The measurer reads the item first and turns the still-extended tape
  // outwards. The observer can see its length before it reels back in.
  const read=bell(p,.455,.607,.685,.798);
  const low=clamp((.83-dims.dw/100)/.61);
  const top=clamp(focus.y+dims.dw/200-.067,.235,1.01);
  B.z-=shift*(.096+.093*low);
  A.z+=show*.12;A.x+=show*.047;
  const wall=V(-2.95,.92,0),viewer=-.76;
  const pointA=front(A,focus),pointB=front(B,focus);
  const glance=turn(pointA,front(A,wall),van);
  const lookA=turn(turn(glance,-.85,bell(p,.009,.105,.274,.34)),-.16,show);
  const lookB=turn(turn(turn(pointB,front(B,wall),van*.47),PI,shift),-.83,read);
  B.z+=read*.181;B.x-=read*.095;
  let angles=[turn(lookA,-1.19,recovery),turn(lookB,-.18,recovery)];
  if(question)angles=[viewer-.21,viewer+.22];
  if(finishing){
   angles=[-.76,-.12];
   // Step out of the pickup lane as the two agree to begin.
   A.z+=.19;B.z+=.535;A.x-=.072
  }
  const dirs=[];
  for(const [i,w] of workers.entries()){
   const P=i?B:A,prev=origins[i];
   const yaw=prev?turn(prev.yaw,angles[i],blend):angles[i];
   if(prev)P.lerp(prev.p,1-blend);
   const scuff=(1-recovery)*Math.sin(p*PI*6);
   const nod=question?.24+.13*Math.sin(t*2.49+i):.45+.24*Math.sin(p*18+i);
   const bend=i?measure*(.29+.43*low)*(1-read):0;
   w.pose(P.x,0,P.z,yaw,p*22,.08*scuff,0,bend,nod,0,.19,null,{compact:true,sink:i?measure*(.13+.76*low)*(1-read):0});
   const head=w.root.getObjectByName('head');
   head.rotation.y=question?.07*Math.sin(1.9*t+i):
      finishing?(i?1:-1)*.42*Math.sin(PI*clamp(t/.70)):
      (i?.52:-.37)*Math.sin(PI*p*3)*(.87-.70*measure);
   head.rotation.x+=i?.17*measure:0;
   dirs.push({p:P,yaw})
  }
  last=dirs;
  if(question){
   a.refuse(.72*blend*(.82+.12*Math.sin(t*2)));
   b.approve(.11*blend);
   return
  }
  if(finishing){
   const hand=bell(t,.059,.297,.467,.689);
   const shoulder=b.root.getObjectByName('upperArmL').getWorldPosition(V());
   shoulder.y+=.094+.073*Math.pow(Math.sin(Math.PI*clamp((t-.28)/.16)),2);
   shoulder.x+=.044+.28*(1-step(t,.208,.292))+.28*step(t,.469,.567);
   a.touch(-1,shoulder,V(-1,-.18,.17),hand,V(-.27,.28,.71));
   b.approve(.44*bell(t,.17,.38,.51,.694));
   return
  }
  scratch(a,examine,t);
  size(a,show,bell(p,.512,.661,.752,.831));
  if(measure>.01){
   const distance=Math.max(.186,Math.min(.844,dims.du/100-.03));
   const span=mix(.192,distance,extend);
   const y=mix(top,.997,read);
   const dir=V(0,-.29,1).applyQuaternion(b.root.quaternion);
   for(const k of [1,-1]){
    const pad=b.root.localToWorld(V(k*span/2,y,mix(.372-.067*low,.335,read)));
    b.touch(k,pad,dir,measure)
   }
   tape.draw(localTip(b,'L'),localTip(b,'R'),step(measure,.3,.81))
  }
  if(s===1&&!short){
   settled+=.013;
   a.root.getObjectByName('head').rotation.y=.12*Math.sin(settled*2.8);
   b.root.getObjectByName('head').rotation.y=.21*Math.sin(settled*1.7)
  }
 }
 return {frame,stop,get active(){return active}}
}
