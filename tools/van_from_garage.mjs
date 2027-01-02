// Site van from the garage Master: body, cab, cargo area, wheels and the five doors
// (two cab doors, two rear doors, sliding door) as separate moving groups.
import {NodeIO,getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {compactPrimitive,simplifyPrimitive,prune,dedup,join,weld,simplify,flatten,textureCompress,quantize,dequantize,reorder,meshopt,clearNodeTransform} from '@gltf-transform/functions';
import {mat4,mat3,vec3} from 'gl-matrix';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [src,out,ERR='0.0004']=process.argv.slice(2);
const doc=await io.read(src);await doc.transform(dequantize());const R=doc.getRoot();const top=R.listScenes()[0].listChildren()[0];
const KEEPCAT=new Set(['Корпус и уплотнения','Корпус','Оптика','Световод и драйвер','Лампы и патроны','Защита двигателя и КПП']);
const DOORS={dver_kabiny_lev:['nakladka_kabina_lev'],dver_kabiny_prav:['nakladka_kabina_prav'],dver_sdvizhnaya_prav:['nakladka_sdvizhnaya_prav'],dver_zad_lev:['nakladka_zad_dveri_lev'],dver_zad_prav:['nakladka_zad_dveri_prav']};
const WHEELS={};for(const a of ['pered','zad'])for(const h of ['lev','prav'])WHEELS['koleso_'+a+'_'+h+'_a']={tyre:'shina_'+a+'_'+h,rotor:'disk_torm_'+a+'_'+h};
const matsOf=n=>{const s=new Set();n.traverse(c=>{const m=c.getMesh();if(m)for(const p of m.listPrimitives())s.add(p.getMaterial()?.getName()||'')});return [...s]};
// suspension, axles, pipes under the floor and inboard of the wheels: not seen from any camera angle we use
const chassisHidden=n=>{const ms=matsOf(n);if(!ms.length||!ms.every(m=>/^ch_/.test(m)))return false;if(/^(shina|disk_kolesa|disk_torm|kolpak|bolt_kolesa|ventil|kolpachok)/.test(n.getName()))return false;
 const b=getBounds(n);return b.max[1]<0.085&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<0.118};
const kids=top.listChildren(),byName=new Map(kids.map(n=>[n.getName(),n]));
const drop=n=>{const e=n.getExtras()||{},nm=n.getName();
 if(e.category&&!KEEPCAT.has(e.category))return true;
 if(/zapas/.test(nm))return true;
 if(chassisHidden(n))return true;
 let p=e.parent,k=0;while(p&&k++<8){const q=byName.get(p);if(!q)break;const qe=q.getExtras()||{};if(qe.category&&!KEEPCAT.has(qe.category))return true;p=qe.parent}
 let bad=false;n.traverse(c=>{const m=c.getMesh();if(m)for(const pr of m.listPrimitives()){const mn=pr.getMaterial()?.getName()||'';if(/^(eng|tr|ex)_/.test(mn))bad=true}});return bad};
const root=(nm)=>{let n=byName.get(nm),k=0;while(n&&k++<10){const p=(n.getExtras()||{}).parent;if(!p||!byName.has(p)||p==='kuzov')return n.getName();if(DOORS[p]||Object.values(WHEELS).some(w=>w.tyre===p))return p;n=byName.get(p)}return nm};
const groupOf=n=>{const nm=n.getName();
 for(const [d,w] of Object.entries(DOORS))if(nm===d||w.includes(nm))return d;
 const r=root(nm);if(DOORS[r])return r;
 for(const [k,w] of Object.entries(WHEELS))if(nm===w.tyre||nm===w.rotor||r===w.tyre)return k;
 const b=getBounds(n);
 const inMat=(()=>{let all=true;n.traverse(c=>{const m=c.getMesh();if(m)for(const p of m.listPrimitives())if(!/^in_/.test(p.getMaterial()?.getName()||''))all=false});return all})();
 if(b.min[1]>0.333&&b.max[0]<0.262)return 'roof';
 if(inMat&&b.min[1]>0.305&&b.min[0]>0.13)return 'cabin_roof';
 return 'fixed'};
const G={};let dropped=0;
for(const n of kids){if(drop(n)){dropped++;n.dispose();continue}const g=groupOf(n);(G[g]=G[g]||[]).push(n)}
console.log('dropped',dropped,Object.entries(G).map(([k,v])=>k+':'+v.length).join(' '));
// bake every transform into the geometry and hang the mesh nodes directly under their group
// every node its own mesh and its own vertex data (instances share accessors)
const seenAcc=new Set();
for(const n of R.listNodes()){let m=n.getMesh();if(!m)continue;if(m.listParents().filter(x=>x.propertyType==='Node').length>1){m=m.clone();n.setMesh(m)}
 for(const p of m.listPrimitives()){for(const sem of p.listSemantics()){const a=p.getAttribute(sem);if(seenAcc.has(a)){const b=a.clone();p.setAttribute(sem,b);seenAcc.add(b)}else seenAcc.add(a)}
  const i=p.getIndices();if(i){if(seenAcc.has(i)){const b=i.clone();p.setIndices(b);seenAcc.add(b)}else seenAcc.add(i)}}}
const gNodes={};
const bakeMesh=(m,W)=>{const N=mat3.normalFromMat4(mat3.create(),W);const v=vec3.create();
 for(const p of m.getMesh().listPrimitives()){const P=p.getAttribute('POSITION'),Nn=p.getAttribute('NORMAL');
  const a=new Float32Array(P.getCount()*3);for(let i=0;i<P.getCount();i++){P.getElement(i,v);vec3.transformMat4(v,v,W);a.set(v,i*3)}P.setArray(a);
  if(Nn){const b=new Float32Array(Nn.getCount()*3);for(let i=0;i<Nn.getCount();i++){Nn.getElement(i,v);vec3.transformMat3(v,v,N);vec3.normalize(v,v);b.set(v,i*3)}Nn.setArray(b)}
  if(mat4.determinant(W)<0&&p.getIndices()){const I=p.getIndices(),ia=I.getArray().slice();for(let i=0;i<ia.length;i+=3){const t=ia[i+1];ia[i+1]=ia[i+2];ia[i+2]=t}I.setArray(ia)}}
 m.setMatrix(mat4.create())};
const bake=n=>{const out=[];n.traverse(c=>{if(c.getMesh())out.push([c,mat4.clone(c.getWorldMatrix())])});for(const [c,W] of out)bakeMesh(c,W);return out.map(x=>x[0])};
for(const [g,list] of Object.entries(G)){const gn=doc.createNode(g);top.addChild(gn);gNodes[g]=gn;
 for(const n of list){for(const m of bake(n)){if(m.getMesh().listParents().filter(x=>x.propertyType==='Node').length>1)m.setMesh(m.getMesh().clone());gn.addChild(m)}}}
for(const n of top.listChildren())if(!Object.values(gNodes).includes(n))n.dispose();
if(process.env.STAGE==='1'){await io.write(out,doc);process.exit(0)}
// cut the kuzov triangles above the cargo roof line into the roof group
// every body mesh: triangles of the cargo roof panel go to 'roof' (see-through mode)
{const roofN=gNodes.roof;const v=[0,0,0];
 for(const n of gNodes.fixed.listChildren()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives()){const pos=p.getAttribute('POSITION'),idx=p.getIndices();if(!idx)continue;const a=idx.getArray();const keep=[],up=[];
  for(let i=0;i<a.length;i+=3){let y=0,x=0;for(let j=0;j<3;j++){pos.getElement(a[i+j],v);y+=v[1]/3;x+=v[0]/3}(y>0.334&&x<0.259&&x>-0.476?up:keep).push(a[i],a[i+1],a[i+2])}
  if(!up.length)continue;
  const p2=p.clone();p2.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(up)).setBuffer(idx.getBuffer()));
  if(keep.length)idx.setArray(new Uint32Array(keep));else p.dispose();
  roofN.addChild(doc.createNode(n.getName()+'_roof').setMesh(doc.createMesh().addPrimitive(p2)))}}}
// wheel pivots at the tyre centre
for(const k of Object.keys(WHEELS)){const g=gNodes[k];if(!g)continue;const tyre=g.listChildren().find(n=>n.getName()===WHEELS[k].tyre);const b=getBounds(tyre||g);const c=[(b.min[0]+b.max[0])/2,(b.min[1]+b.max[1])/2,(b.min[2]+b.max[2])/2];
 g.setTranslation(c);g.setExtras({radius:0.348});
 for(const n of g.listChildren()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives()){const pos=p.getAttribute('POSITION');const arr=pos.getArray().slice();for(let i=0;i<arr.length;i+=3){arr[i]-=c[0];arr[i+1]-=c[1];arr[i+2]-=c[2]}pos.setArray(arr);}}}
await doc.transform(prune(),dedup(),weld({tolerance:0.00001}));
// merge each group's meshes by material
// meshopt with normals as attributes; Permissive lets it collapse across the flat-shading seams
// of the CAD export, the normal weight keeps hard edges where they matter. Errors in model units (1 = 6.2 m).
const simp=(p,e,perm=true,nw=0.02)=>{const fl=perm?['ErrorAbsolute','Permissive']:['ErrorAbsolute'];const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),I=p.getIndices();if(!I||I.getCount()<60)return;
 const pos=new Float32Array(P.getArray()),idx=new Uint32Array(I.getArray());
 const nrm=N?new Float32Array(N.getArray()):null;
 const [out]=nrm?MeshoptSimplifier.simplifyWithAttributes(idx,pos,3,nrm,3,[nw,nw,nw],null,0,e,fl):MeshoptSimplifier.simplify(idx,pos,3,0,e,fl);
 if(out.length<idx.length){I.setArray(out);compactPrimitive(p)}};
// per part: paint, glass, lights stay fine; interior and chassis coarser
const FINE=+ERR,COARSE=+(process.env.COARSE||0.008);
for(const n of R.listNodes()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives()){const mn=p.getMaterial()?.getName()||'';
  const e=/^opt_/.test(mn)?FINE*.5:/^(paint|biw_paint|in_s_paint|glass|chrome|seal|trim|mirror)$/.test(mn)?FINE*.6:/^(ch_|in_(?!s_)|qf_|cl_|qu_)/.test(mn)&&!/tread|alloy/.test(mn)?COARSE:FINE;
  const hard=e<COARSE;simp(p,e,!hard,hard?+(process.env.NW||0.3):0.02)}}
await doc.transform(prune());
await doc.transform(join({keepNamed:false}));
// name each merged mesh node <group>_part_<k> like the old file
for(const g of Object.values(gNodes)){let k=0;for(const n of g.listChildren()){n.setName(g.getName()+'_part_'+(k++))}}
await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:82}));
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16,quantizeNormal:10,quantizeTexcoord:12}),meshopt({encoder:MeshoptEncoder,level:'high'}));
let tris=0;for(const m of R.listMeshes())for(const p of m.listPrimitives())tris+=p.getIndices().getCount()/3;
await io.write(out,doc);
console.log('tris',tris,'meshes',R.listMeshes().length,'materials',R.listMaterials().length);
