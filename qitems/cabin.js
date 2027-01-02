// Separate from the cargo list. This is only a visual preset for the QTime Master L3H2.
import {cabin} from './catalog.js?v=38';
// Passenger seat in the van model's own frame, metres (vehicles.js seat overrides)
export const seatM = Object.freeze({x:1.235,y:.94,z:.477});
export function pet(id){return cabin.find(i=>i.id===id)}
export function withCab(base,id){
 const d=pet(id);
 if(!d)return base;
 const seat=base.seat||(base.id==='master'?seatM:null);
 if(!seat)throw Error('No matching cabin preset.');
 const a=base.axle,s=base.scene,x=seat.x+(base.offset||0);
 const rear=d.kg*(s.xf-x)/(s.xf-s.xr),front=d.kg-rear;
 return {...base,petId:d.id,payload:base.payload-d.kg,
   mass:{...base.mass,kerb:base.mass.kerb+d.kg},
   axle:{...a,emptyF:a.emptyF+front,emptyR:a.emptyR+rear}}
}
// Parent is the scaled van in the v19 scene. The result remains attached on departure.
// The GLB is centred in the floor plane and has its front on local -X.
export function attachPet(THREE,van,model,length=6.198,seat=seatM){
 const g=new THREE.Group();g.name='QTime_Companion';g.add(model.clone(true));
 g.position.set(seat.x/length,seat.y/length,seat.z/length);
 g.scale.setScalar(1/length);g.rotation.y=Math.PI;
 van.add(g);return g
}
