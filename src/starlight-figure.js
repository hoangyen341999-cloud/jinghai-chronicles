import * as T from 'three'
import {createHero} from './traveler.js'
import {disposeTree} from './craft.js'
import {random,smooth,mix,TAU} from './atlas.js'

// The same erosion field is evaluated on the clothing, skin, ground and dust.
// Limb times use the hierarchy, so a hanging sleeve can outlast the belt.
const field=`
uniform float uTime,uHip,uHead;
uniform vec3 uEmber,uIce;
float scar(vec3 p){
 return .42*sin(p.x*19.+p.y*15.+p.z*13.)+.26*sin(p.y*32.+p.z*41.-p.x*37.)
       +.21*sin(p.x*89.+p.z*112.-p.y*95.)+.11*sin(p.y*181.+p.x*221.);
}
float releaseAt(vec3 p,float part){
 float ripple=scar(p);
 if(part>1.5)return 4.51-1.98*length(p.xz)+.47*ripple;
 float lower=clamp(p.y/uHip,0.,1.);
 float upper=clamp((p.y-uHip)/(uHead-uHip),0.,1.);
 float time=5.43+2.01*lower+2.94*upper;
 if(part>.5){
  float arm=clamp((p.y-.58*uHip)/(uHead-.58*uHip),0.,1.);
  time=max(time,7.68+2.1*arm);
 }
 if(p.y>uHead-.09)time=9.96+1.89*clamp((p.y-uHead+.09)/.39,0.,1.);
 return time+.19*ripple+.041*sin(79.*p.z);
}
`
const attrs=`attribute float section; varying vec3 vPlace; varying float vPart;`
function wave(material,uniforms){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=attrs+'\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vPlace=(modelMatrix*vec4(transformed,1.)).xyz; vPart=section;
   #include <project_vertex>
  `)
  shader.fragmentShader=field+'\nvarying vec3 vPlace; varying float vPart;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float d=releaseAt(vPlace,vPart)-uTime;
   if(d<0.) discard;
   float glow=exp(-d*6.);
   float split=sin(vPlace.x*35.+vPlace.y*17.+uTime*2.);
   outgoingLight+=mix(uIce,uEmber,.5+.5*split)*(.58*glow+2.8*exp(-d*33.));
   #include <opaque_fragment>
  `)
 }
}
function platform(uniforms){
 const geo=new T.CylinderGeometry(2.1,1.79,.32,91,1),pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),a=Math.atan2(z,x)
  const w=1+.035*Math.sin(7*a)+.055*Math.sin(13*a+.3)+.036*Math.cos(32*a)
  pos.setXYZ(i,x*w,pos.getY(i)-.163+(pos.getY(i)<0?.114*Math.sin(a*9):0),z*w)
 }
 const mat=new T.ShaderMaterial({uniforms,
 vertexShader:`varying vec3 p;void main(){
  p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:field+`
 varying vec3 p;
 float ring(float r,float at,float w){return 1.-smoothstep(w,w+max(.003,fwidth(r)),abs(r-at));}
 void main(){
  float d=releaseAt(p,2.)-uTime;
  if(d<0.)discard;
  float r=length(p.xz),a=atan(p.x,p.z);
  float stone=.45+.3*scar(p*.57)+.1*scar(p*3.)+.1*scar(p*9.);
  float joint=abs(sin(8.*a+r*.5+scar(p)*.03));
  float side=smoothstep(-.045,-.004,p.y);
  vec3 surface=mix(vec3(.008,.012,.028),uIce*.155,stone)*(.4+.6*side);
  surface+=uIce*exp(-abs(p.x)*4.)*(.22+.1*scar(p*8.))*smoothstep(.08,.55,p.z);
  float bands=ring(r,.43,.001)+.64*ring(r,.47,.001)+.74*ring(r,.86,.002)+ring(r,.92,.004)+ring(r,1.39,.005)+.5*ring(r,1.425,.004);
  float ticks=step(.935,cos(64.*a))*step(.9,r)*step(r,.95+.041*step(.95,cos(8.*a)));
  float lotus=ring(r,.635+.196*cos(8.*a),.002)+.53*ring(r,.662+.144*cos(8.*a),.002);
  float gold=(bands+ticks+lotus)*side;
  vec3 color=surface+uEmber*gold*(.48+.49*stone)+uEmber*exp(-joint*54.)*.24*step(.95,r);
  color*=.36+.64*smoothstep(.08,.41,r);
  color+=uEmber*(.19*exp(-d*1.55)+1.03*exp(-d*8.)+3.6*exp(-d*35.));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`})
 return new T.Mesh(geo,mat)
}

// Scatter directly from the transformed triangles of the custom hero, with
// density proportional to triangle area rather than face mesh resolution.
function scatter(hero,uniforms,lite){
 const rng=random(71013),point=[],seed=[]
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),ac=a.clone()
 hero.group.updateMatrixWorld(true)
 const arm=new Set()
 for(const limb of hero.limbs)limb.arm.traverse(o=>arm.add(o))
 hero.group.traverseVisible(mesh=>{
  if(!mesh.isMesh)return
  const section=arm.has(mesh)?1:0
  const geo=mesh.geometry,pos=geo.attributes.position,index=geo.index,m=mesh.matrixWorld
  geo.setAttribute('section',new T.BufferAttribute(new Float32Array(pos.count).fill(section),1))
  for(const mat of [mesh.material].flat())wave(mat,uniforms)
  const n=index?index.count:pos.count
  function read(v,i){return v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(m)}
  for(let i=0;i<n;i+=3){
   read(a,i);read(b,i+1).sub(a);read(c,i+2).sub(a)
   const count=Math.floor(ac.crossVectors(b,c).length()*(lite?1630:2900)+rng())
   for(let k=0;k<count;k++){
    const u=Math.sqrt(rng()),s=rng()*u,t=u-s
    point.push(a.x+s*b.x+t*c.x,a.y+s*b.y+t*c.y,a.z+s*b.z+t*c.z)
    seed.push(rng(),rng(),rng(),section)
   }
  }
 })
 for(let i=0;i<(lite?10300:19200);i++){
  const a=TAU*rng(),r=2.05*Math.sqrt(rng())
  point.push(Math.sin(a)*r,-.005,Math.cos(a)*r)
  seed.push(rng(),rng(),rng(),2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(point,3))
 geo.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
 const mat=new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:field+`
 attribute vec4 seed;
 uniform float uScale,uMotion;
 varying vec3 tint; varying float power;
 void main(){
  float age=uTime-releaseAt(position,seed.w);
  bool rock=seed.w>1.5;
  float life=rock?.42+1.32*seed.z:.95+seed.z*1.53;
  float t=age/life;
  if(t<0.||t>=1.){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
  float a=6.283*seed.x;
  vec3 p=position;
  float span=.03+.82*seed.y*seed.y;
  vec3 drift=vec3(sin(a+age*.6),.15+.63*seed.z,cos(a+age*.9))*span;
  if(rock)drift+=vec3(p.x*.64,.48-seed.y*2.22,p.z*.64);
  else {
   float falling=step(.41,fract(seed.y*12.));
   drift.x+=.28*sin(age*2.9+position.y*4.)+.21*sign(position.x);
   drift.y+=.29+.16*sin(age*5.+a)-falling*(.83+seed.y*.42);
   drift.z*=.58;
   if(seed.z>.73) {
    float turn=age*2.7+sign(position.x)*1.57+.31*sin(a*9.);
    drift.xz=mix(drift.xz,vec2(sin(turn),cos(turn))*(.22+seed.x*.26),.86);
    drift.y=.4*sin(age*1.98+seed.x)-.11;
   }
  }
  p+=drift*age*uMotion;
  vec4 pt=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*pt;
  float size=(3.5+8.*pow(seed.x,5.))*(1.-.71*t);
  gl_PointSize=clamp(size*uScale*(rock?4.9:3.97)/(-pt.z),1.,24.);
  tint=mix(uEmber,uIce,step(.63,seed.y));
  power=(.9+.4*sin(19.*age+44.*seed.y))*(1.-t*t)*smoothstep(0.,.022,age);
 }`,
 fragmentShader:`varying vec3 tint; varying float power;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  if(r>1.)discard;
  vec3 color=tint*(.64+1.5*exp(-r*4.));
  gl_FragColor=vec4(color,(.52*exp(-r*r*5.)+.47*(1.-smoothstep(.04,.27,r)))*power);
  #include <colorspace_fragment>
 }`})
 const sparks=new T.Points(geo,mat)
 sparks.frustumCulled=false
 return sparks
}

export function finalPortrait(canvas,state,still){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,20)
 const lite=state.quality==='lite'
 const figure=createHero(state.color,state),q=figure.proportions,hip=.898*q.legs,head=q.headY
 const sword=state.modes?.siege?.last==='sword'
 const uniforms={uTime:{value:0},uHip:{value:hip},uHead:{value:head},uMotion:{value:still?.22:1},
  uEmber:{value:new T.Color(sword?0xffcc78:0xff9e48)},uIce:{value:new T.Color(sword?0x77eaff:0x9fb6ff)},uScale:{value:1}}
 function pose(t){
  figure.step(still?0:t*.61,0,0,.016,0,false,{item:'none',expression:t>8.5?'eyes':'calm'})
  figure.head.rotation.y*=.25
  figure.head.rotation.x=-.1+.19*smooth((t-5)/4)
  for(const {arm,elbow,wrist,d} of figure.limbs){
   arm.rotation.z=d*(.4+.05*smooth((t-3)/5));arm.rotation.x=.13
   elbow.rotation.x=.81
   wrist.rotation.y=-.51*d
  }
 }
 pose(6)
 const rock=platform(uniforms),embers=scatter(figure,uniforms,lite)
 scene.add(rock,figure.group,embers,new T.HemisphereLight(0xd6ecff,0x8b6dae,1.13))
 function lamp(tint,x,y,z,strength){
  const light=new T.DirectionalLight(tint,strength);light.position.set(x,y,z);scene.add(light)
 }
 lamp(0xffe0bc,-3,4,-3,2.2);lamp(0x85c3ff,2,2,-1,.77);lamp(0x82ddff,2,1,2,4.3)
 const glow=new T.PointLight(0xff9852,0,2.6)
 scene.add(glow)
 const gl=new T.WebGLRenderer({canvas,antialias:!lite,alpha:true})
 gl.setClearColor(0,0)
 const pin=new T.Vector3()
 function draw(t,w,h){
  if(canvas.width!==w||canvas.height!==h){gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  uniforms.uTime.value=t;uniforms.uScale.value=h/820
  pose(t)
  glow.position.set(0,.06+Math.max(0,t-5.2)*.264,-.63)
  glow.intensity=.18+.41*Math.exp(-Math.abs(4-t))+.21*smooth((t-5)/3)
  rock.visible=t<5.12
  figure.group.visible=t<12.11
  const enter=smooth(t/5),close=smooth((t-5.15)/5.93),angle=still?.17:.48-.33*enter-.18*close
  // Keep outstretched fingers in frame through the palm release on phones.
  const lens=5.85-1.28*enter-3.06*close
  const spread=(.17*q.breadth+.307*q.trunk)*2.41
  const width=mix(spread,.41,smooth((t-8.24)/2.36))
  const zoom=Math.max(lens*Math.max(.98,q.stature),width/(.536*cam.aspect)+.26)
  const cy=mix(.84*q.stature,head+.114,close),pitch=still?.105:.31-.216*enter-.094*close
  cam.position.set(Math.sin(angle)*zoom,cy+pitch*zoom,-Math.cos(angle)*zoom)
  cam.lookAt(0,cy,0)
  gl.render(scene,cam)
  const project=v=>{v.project(cam);return [.5+v.x*.5,.5-v.y*.5]}
  const brow=project(pin.set(0,head+.078,-.145))
  const hands=figure.limbs.map(({wrist})=>project(wrist.getWorldPosition(pin)))
  return {brow,hands,heart:project(pin.set(0,.45*hip+.55*head,-.19))}
 }
 return {draw,dispose(){disposeTree(scene);gl.dispose();gl.forceContextLoss()}}
}

