import * as T from 'three';

// Ground and markings are in metres. The distant town sits on a cylinder
// behind the road, so the van can leave its bay without moving the backdrop.
export function street(scene,phone){
 const world=new T.Group();world.name='Parking';scene.add(world);
 scene.background=new T.Color(0x62a9e6);
 const horizon=new T.TextureLoader().load('m/coast.webp');
 horizon.colorSpace=T.SRGBColorSpace;
 const pano=new T.Mesh(new T.CylinderGeometry(50,50,45,192,1,true),new T.ShaderMaterial({
  uniforms:{coast:{value:horizon}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 p;
   void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;uniform sampler2D coast;
   void main(){
    float a=.52+(atan(p.z,p.x)+.76)/3.14159265;
    float u=fract(a)*.964+.018;
    float v=clamp(1.-(411.-(p.y+22.47)*13.83)/724.,0.,.999);
    vec3 c=texture2D(coast,vec2(u,v),.55).rgb;
    if(u<.045)c=mix(texture2D(coast,vec2(u+.964,v),.55).rgb,c,smoothstep(.018,.045,u));
    c=mix(c,vec3(.122,.389,.79),smoothstep(.83,1.,v));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }));
 pano.position.y=22.47;pano.renderOrder=-100;world.add(pano);
 // Deterministic gravel, mottled bitumen and weathering at three scales.
 let state=3261;function rnd(){state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296}
 const n=512,buf=new Uint8Array(n*n*4);
 for(let i=0;i<buf.length;i+=4){
  let v=126+48*(rnd()+rnd()-1)+(rnd()>.958?rnd()*74:0),warm=6*rnd();
  buf[i]=v+warm;buf[i+1]=v;buf[i+2]=v-3;buf[i+3]=255
 }
 const tex=new T.DataTexture(buf,n,n,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=phone?2:4;tex.needsUpdate=true;
 const asphalt=new T.MeshStandardMaterial({color:0xb1aba5,roughness:.91,metalness:0,map:tex});
 asphalt.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 point=(vMapUv-.5)*114.;
   vec3 rock=texture2D(map,point*.58).rgb;
   float drift=texture2D(map,point*.028).r;
   float speck=texture2D(map,point*.0037).r;
   float m=abs(mod(point.y+1.60,3.20)-1.60);
   float bay=1.-smoothstep(.047,.05+min(.12,fwidth(m)),abs(m-1.56));
   bay*=1.-smoothstep(3.34,3.37,abs(point.x));
   float end=(1.-smoothstep(.042,.05+min(.1,fwidth(point.x)),abs(abs(point.x)-3.3))) * smoothstep(1.08,1.11,m);
   float paint=clamp(max(bay,end)*(1.-smoothstep(14.,15.,abs(point.y)))+
    step(abs(abs(point.x)-10.4),.048)*step(abs(point.y),12.)*step(mod(point.y,3.),1.54),0.,1.);
   vec3 grit=(rock-.5)*1.29+vec3(.495+.62*(drift-.5)+.32*(speck-.5));
   diffuseColor.rgb*=max(grit,vec3(.11));
   diffuseColor.rgb+=paint*(.43+.25*(rock.r-.5))*smoothstep(.34,.49,drift+rock.r*.02);
   diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.345,.323,.31),smoothstep(9.,46.,length(point))*.65);
  `)
 };
 const ground=new T.Mesh(new T.PlaneGeometry(114,114),asphalt);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;world.add(ground);
 // Contact darkening, including the two workers and the four tyres.
 const foot=new T.PlaneGeometry(1,1);
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){float a=1.-smoothstep(.02,.5,length(v-.5));gl_FragColor=vec4(.04,.05,.08,a*.56);}'});
 const shadow=(l,d)=>{const o=new T.Mesh(foot,shade);o.rotation.x=-Math.PI/2;o.scale.set(l,d,1);return o};
 const tyres=new T.Group();world.add(tyres);
 for(const x of [-2.08,2.235])for(const z of [-.862,.862]){
  const o=shadow(.73,.48);o.position.set(x,.007,z);tyres.add(o)
 }
 const spots=[shadow(.83,.57),shadow(.83,.57)];
 for(const o of spots){o.visible=false;world.add(o)}
 let workers;
 return {tyres,pano,horizon,update(){
  if(!workers&&scene.getObjectByName('QTimeWorker2'))workers=[1,2].map(i=>scene.getObjectByName('QTimeWorker'+i));
  if(workers)workers.forEach((w,i)=>{const o=spots[i];o.visible=!!w?.visible&&w.position.y<.29;if(o.visible)o.position.set(w.position.x,.009,w.position.z)})
 }}
}
