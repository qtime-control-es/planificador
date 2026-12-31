// A short rigid extension keeps the hands connected to a load when it
// slides over an occupied floor. One pair of telescoping shafts per
// handler, in world coordinates. Reuse meshes and materials for all jobs.
import * as T from 'three';
const Y=new T.Vector3(0,1,0);
export function assist(scene,name){
 const steel=new T.MeshStandardMaterial({color:0xa6b2ba,metalness:.67,roughness:.29});
 const handle=new T.MeshStandardMaterial({color:0x2d3c49,metalness:.32,roughness:.63});
 const rubber=new T.MeshStandardMaterial({color:0xcf283b,roughness:.56});
 const geometry=new T.CylinderGeometry(1,1,1,10);
 function section(mat){
  const mesh=new T.Mesh(geometry,mat);mesh.visible=false;scene.add(mesh);return mesh
 }
 const poles=Array.from({length:2},()=>[section(steel),section(handle),section(rubber)]);
 for(let i=0;i<2;i++)poles[i][2].name=name+(i?"PadR":"PadL");
 const a=new T.Vector3(),b=new T.Vector3();
 function clear(){for(const pole of poles)for(const m of pole)m.visible=false}
 function connect(w,pads,hold,threshold=.94){
  if(hold<threshold)return;
  for(const [i,pad] of pads.entries()){
   const hand=w.root.getObjectByName(i?'handR':'handL');
   a.set(0,-.1495,0);hand.localToWorld(a);
   b.subVectors(pad.point,a);
   const len=b.length();
   if(len<.015)continue;
   b.normalize();
   const rod=(mesh,r,h,s)=>{
    mesh.visible=true;mesh.position.copy(a).addScaledVector(b,s+h*.5);
    mesh.scale.set(r,h,r);mesh.quaternion.setFromUnitVectors(Y,b)
   };
   const l=len*Math.min(1,hold*1.45),sleeve=Math.min(.29,l*.36),end=Math.min(.032,l*.25);
   rod(poles[i][0],.014,l,0);
   rod(poles[i][1],.022,sleeve,0);
   rod(poles[i][2],.032,end,l-end)
  }
 }
 return {clear,connect}
}
