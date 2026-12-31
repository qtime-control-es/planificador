import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three';

// In the OE-08 export each rear leaf includes a detached 4 mm gap filler.
// It is part of the painted mesh, but rotates *over* the lining at 180°.
// Check both components before touching either, leaving other vans alone.
function leaf(van,side,sign,count){
 const mesh=van.getObjectByName('dver_zad_'+side+'_part_19');
 const g=mesh?.geometry,p=g?.attributes.position,i=g?.index;
 if(!p||!i||i.count!==count||mesh.material.name!=='paint')return null;
 const end=i.count-44*3;
 for(let n=end;n<i.count;n++){
  const k=i.getX(n),x=p.getX(k),y=p.getY(k),z=sign*p.getZ(k);
  if((x!==-29430&&x!==-29390)||y<15300||y>24400||z<6290||z>9080)return null
 }
 return {mesh,end}
}

export function fixRearDoors(van){
 const body=van.getObjectByName('fixed');
 if(!body||body.getObjectByName('rearJambs'))return;
 const left=leaf(van,'lev',-1,25584),right=leaf(van,'prav',1,25146);
 if(!left||!right)return;

 // Return the missing shoulder of each pillar to the fixed body. Follow
 // the upper door taper, with a recessed inner lip instead of a flat cover.
 // Units match the quantised body positions (tenths of a millimetre).
 const profile=[
  [16700,7910,8450,-29590],[17600,7890,8870,-29520],
  [18100,7860,8880,-29490],
  [18800,7760,8890,-29460],[19000,7730,8820,-29410],
  [20000,7630,8670,-29360],[21400,7480,8390,-29330],
  [22900,7270,8210,-29320],[23800,7100,7890,-29310],
  [24100,6930,7880,-29300],[24300,6460,7820,-29280],
  [24400,6090,7940,-29260]
 ];
 const pos=[],indices=[];
 for(const sign of [-1,1]){
  const first=pos.length/3;
  for(const [y,inner,outer,x] of profile){
   for(const [a,b] of [[x+350,inner],[x+65,inner],[x+15,inner+30],
    [x,inner+92],[x,outer-105],[x+42,outer-35],[x+150,outer],[x+350,outer]]){
    pos.push(a,y,b*sign)
   }
  }
  const last=first+8*(profile.length-1);
  for(let i=1;i<7;i++){
   const a=sign===1?i:i+1,b=sign===1?i+1:i;
   indices.push(first,first+b,first+a,last,last+a,last+b)
  }
  for(let n=1;n<profile.length;n++){
   for(let i=0;i<8;i++){
    const a=first+8*(n-1)+i,b=first+8*(n-1)+(i+1)%8;
    if(sign===1)indices.push(a,b,a+8,b,b+8,a+8);
    else indices.push(a,a+8,b,b,a+8,b+8)
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const jambs=new Mesh(g,left.mesh.material);
 jambs.name='rearJambs';jambs.scale.copy(left.mesh.scale);
 jambs.castShadow=jambs.receiveShadow=true;
 for(const {mesh,end} of [left,right])mesh.geometry.setDrawRange(0,end);
 body.add(jambs)
}
