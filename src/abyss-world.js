import * as T from 'three'
import {disposeTree} from './craft.js'
import {clamp,TAU,smooth,mix} from './atlas.js'
import {createHero} from './traveler.js'
import {blade,afterimage,paint} from './sword-garden.js'
import {keepers} from './abyss-vault.js'
import {shower} from './abyss-shower.js'
import {guardian} from './abyss-guardian.js'
import {cavern} from './abyss-cave.js'
const {max,min,PI,sin,cos,atan2}=Math
const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}
function sigils(scene,clock,aura){
 const u={
  shape:{value:0},count:{value:0},fields:{value:Array.from({length:3},()=>new T.Vector4())},
  wind:{value:0},blast:{value:0},t:clock
 }
 const shader=new T.ShaderMaterial({...add,uniforms:u,
  vertexShader:`varying vec2 v;void main(){v=position.xy*vec2(1.,-1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 v;uniform vec4 fields[3];uniform int count,shape;
   uniform float wind,blast,t;
   void main(){
    if(length(v*vec2(1.,1.34))>6.65)discard;
    if(shape==3){
     vec4 q=fields[0];
     float d=length(v-q.xy);
     float edge=exp(-18.*abs(d-q.z));
     float pulse=.52+.14*cos(10.*d-t*5.);
     if(d<q.z)gl_FragColor=vec4(.025,.98,.82,.25+edge+pulse*.35);
     else gl_FragColor=vec4(.86,.088,.19,.25+edge+.31*blast);
     return;
    }
    float a=0.;
    for(int i=0;i<3;i++){
     if(i>=count)break;
     vec4 q=fields[i];
     vec2 p=v-q.xy;
     float d=shape==1?abs(dot(p,vec2(cos(q.w),-sin(q.w)))):length(p);
     float r=q.z;
     if(shape==2){
      if(blast>0.)a=max(a,1.48*exp(-3.1*abs(d-r)));
      else a=max(a,exp(-3.2*abs(d-(r>5.?r:.7+2.*wind)))*.89);
     }else if(d<r+.071){
      float fill=.23+.21*wind+.08*sin(13.*t);
      float edge=1.-smoothstep(.02,.064,abs(d-r));
      float slide=.41*(1.-smoothstep(.02,.08,abs(d-r*wind)));
      float stripes=.14*smoothstep(.86,1.,cos((v.x-v.y)*13.8));
      a=max(a,edge+fill+slide+stripes+blast);
     }
    }
    gl_FragColor=vec4(mix(vec3(1.,.076,.012),vec3(1.,.86,.35),smoothstep(.71,1.62,a)),a);
    #include <colorspace_fragment>
   }`})
 const mark=new T.Mesh(new T.PlaneGeometry(13.5,10.1),shader)
 mark.rotation.x=-PI/2;mark.position.y=.034;scene.add(mark)
 const fire=new T.ShaderMaterial({...add,uniforms:u,vertexShader:`varying vec2 v;void main(){
   v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float t,blast;
   void main(){
    float a=.54+.31*sin(62.83*v.x+v.y*7.+t*7.)+.18*sin(194.78*v.x-v.y*11.);
    float height=(1.-smoothstep(.1,a+.38,v.y));
    gl_FragColor=vec4(1.,.21+a*.5,.08,height*blast*(.42+.58*a));
   }`})
 const pillars=Array.from({length:3},()=>{
  const m=new T.Mesh(new T.CylinderGeometry(.83,1,1,64,1,true).translate(0,.5,0),fire)
  const wall=new T.Mesh(new T.PlaneGeometry(14,1).translate(0,.5,0),fire)
  const meteor=new T.Mesh(new T.IcosahedronGeometry(.49),new T.MeshBasicMaterial({color:0xffd376}))
  aura(meteor,0,0,0,4.9,0xff5f0e,1.68)
  scene.add(m,meteor,wall)
  return {m,meteor,wall}
 })
 return g=>{
  const h=g.hazard
  mark.visible=!!h
  const charge=h?clamp(h.age/h.wind):0
  u.wind.value=charge
  u.blast.value=h?.fired?(h.shapes[0].type==='ring'?1:clamp(1-(h.age-h.wind)/h.span)):0
  u.count.value=h?.shapes.length||0
  for(let i=0;i<3;i++){
   const {m,meteor,wall}=pillars[i]
   const q=h?.shapes[i]
   m.visible=meteor.visible=wall.visible=false
   if(!q)continue
   u.shape.value=q.type==='line'?1:q.type==='ring'?2:q.type==='haven'?3:0
   u.fields.value[i].set(q.x,q.z,q.r,q.a||0)
   if(q.type==='haven')continue
   if(h.fired){
    if(q.type==='line'){
     wall.visible=true
     wall.position.set(q.x,0,q.z)
     wall.rotation.y=q.a+PI/2
     wall.scale.y=u.blast.value*3.2
    }else{
     m.visible=true;m.position.set(q.x,0,q.z)
     m.scale.set(q.r,q.type==='ring'?.81:4.4*u.blast.value,q.r)
    }
   }else if(q.type==='circle'){
    meteor.visible=true
    meteor.position.set(q.x,9.6*(1-charge*charge)+.3,q.z)
   }
  }
 }
}
function fighter(scene,state,glow,aura,reduced){
 const unit=createHero(state.color,state)
 const {group,limbs,torso}=unit,arm=limbs[1]
 scene.add(group)
 const {base,tassel,sparkle}=blade(arm.wrist,true,glow),trail=afterimage(scene,true)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.42,1.87),new T.MeshBasicMaterial({map:glow,color:0x0a0311,transparent:true,depthWrite:false,opacity:.92}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 const sigil=new T.Mesh(new T.RingGeometry(.61,.648,48),new T.MeshBasicMaterial({...add,color:0x9ff4ff}))
 sigil.rotation.x=-PI/2;scene.add(sigil)
 const shield=new T.Mesh(new T.SphereGeometry(1.21,24,16),new T.ShaderMaterial({...add,
  vertexShader:`varying float rim;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))),2.);
   gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying float rim;void main(){gl_FragColor=vec4(.34,.94,1.,rim*.71);}`}))
 scene.add(shield)
 const bright=aura(scene,0,1,0,2.1,0x3cdfff,.68)
 const light=new T.PointLight(0x81dfff,3.9,4.6);scene.add(light)
 const up=new T.Vector3(0,1,0),v=new T.Vector3(),inv=new T.Quaternion()
 const blades=Array.from({length:10},()=>{
  const b=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...add,color:0x9bffff}))
  scene.add(b)
  return b
 })
 const hit=aura(scene,0,3,-6,4,0x8defff,0)
 let aim=0,x=0,z=0,last=0,slot=-2
 const stone=new T.Group()
 const core=new T.Mesh(new T.OctahedronGeometry(.091),new T.MeshPhongMaterial({color:0xffeedb,flatShading:true}))
 core.scale.y=1.65;stone.add(core)
 for(const j of [-1,1]){
  const hoop=new T.Mesh(new T.TorusGeometry(.177,.008,6,30),new T.MeshBasicMaterial({color:0xf9ce87}))
  hoop.rotation.y=j*.77;stone.add(hoop)
 }
 const gleam=aura(stone,0,0,0,.83,0xffffff,.97)
 group.add(stone)
 return (g,t,dt,menu)=>{
  const equipped=state.modes?.abyss?.slot??-1
  if(equipped!==slot){
   slot=equipped
   const c=keepers[slot]?.tone||'#94ecff'
   stone.visible=!!keepers[slot]
   for(const m of [bright.material,gleam.material,sigil.material,hit.material,light,...blades.map(b=>b.material)])m.color.set(c)
   core.material.emissive.set(c)
  }
  if(stone.visible){
   stone.position.set(-.58,1.41+(reduced?0:sin(t*3)*.086),.32)
   stone.rotation.y=reduced?0:t*1.84
  }
  const q=g.cut?1-g.cut/(g.combo===3?.52:.36):1,swing=sin(q*PI),sign=g.combo===2?-1:1
  const leap=g.dash?sin(PI*g.dash/.37):0
  const auraQ=sin(PI*g.power/.81)
  const yaw=menu?-.28:atan2(g.x,7+g.z)
  unit.step(t,g.stride,0,dt,0,false,{item:'none',reduced,expression:'calm'})
  group.position.set(g.x,leap*.37+auraQ*.61,g.z)
  group.rotation.y=yaw
  torso.rotation.y+=swing*sign*.89+g.power*.41
  torso.rotation.x-=leap*.53
  arm.arm.rotation.set(.26+.87*swing+g.power*1.43,.12,.41+swing*.59)
  arm.elbow.rotation.x=.51-.25*swing
  const horizontal=-.86+sign*2.1*swing-yaw
  v.set(cos(horizontal),.46+g.power+.32*sin(q*TAU),sin(horizontal)).normalize()
  arm.wrist.getWorldQuaternion(inv).invert()
  base.quaternion.setFromUnitVectors(up,v)
  tassel.quaternion.copy(base.quaternion).invert()
  base.quaternion.premultiply(inv)
  sparkle.scale.setScalar(.46+.68*swing)
  trail(base,.14+swing*.83)
  shadow.position.set(g.x,.045,g.z)
  sigil.position.set(g.x,.06,g.z);sigil.visible=!menu
  shield.visible=g.dash>0||g.guard>0&&!g.injury
  shield.position.set(g.x,1+leap*.27,g.z)
  bright.position.set(g.x,.21,g.z)
  bright.material.opacity=menu?.23:.36+leap*.43+auraQ*.81
  light.position.set(g.x+.76,1.86,g.z+.91)
  light.intensity=4.4+swing*4.3+leap*6
  if(g.serial!==last){last=g.serial;x=g.x;z=g.z;aim=yaw}
  for(let i=0;i<blades.length;i++){
   const b=blades[i],a=i*TAU/blades.length+t*3.76
   const rain=g.power>0
   b.visible=rain||!!g.cut&&i<(g.combo===3?5:3)
   if(!b.visible)continue
   const side=(i-(g.combo===3?2:1))*.41
   const p=rain?smooth((1-g.power/.81-.009*i)/.77):clamp((q-.08)/.71)
   b.position.set(mix(rain?g.x:x,0,p)+(rain?cos(a)*1.8:side)*sin(PI*p),
    1+p*2.74+(rain?2+sin(a)*1.36:.52*sign*side)*sin(PI*p),mix(rain?g.z:z,-6.5,p))
   b.scale.set(rain?.11:.068,rain?1.84:1.3,.06)
   b.rotation.set(-1.25,rain?yaw:aim,.09*side,'YXZ')
   b.material.opacity=sin(PI*p)*1.3
  }
  hit.material.opacity=(g.cut?max(0,1-5*Math.abs(q-.78)):0)+auraQ
  hit.position.set(0,3.65,-6.3)
 }
}

export function caveWorld(host,state){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,184)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const clock={value:0}
 const glow=paint(128,128,c=>{
  const l=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.12,.74],[.4,.28],[1,0]])l.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=l;c.fillRect(0,0,128,128)
 })
 function aura(parent,x,y,z,size,color,opacity){
  const m=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  m.position.set(x,y,z);m.scale.setScalar(size)
  parent.add(m);return m
 }
 const background=cavern(scene,clock,aura),beast=guardian(scene,aura),player=fighter(scene,state,glow,aura,reduced)
 const fx=sigils(scene,clock,aura),shards=shower(scene,glow,reduced)
 let w,h,travel=0,t=0,stopped=false
 const canvas=renderer.domElement
 host.prepend(canvas)
 return {
  draw(g,dt,menu){
   if(stopped)return
   if(w!==host.clientWidth||h!==host.clientHeight){
    w=max(host.clientWidth,1);h=max(host.clientHeight,1)
    renderer.setPixelRatio(min(devicePixelRatio,state.quality==='lite'?1:1.8,Math.sqrt((state.quality==='lite'?950000:state.quality==='high'?3800000:2350000)/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
   }
   travel=reduced?(menu?0:1):clamp(travel+(menu?-1:1)*dt*1.49)
   const q=smooth(travel),n=clamp((1.24-camera.aspect)*1.34),position=g.x*q
   t+=dt;clock.value=t
   const drift=reduced?0:.18*sin(.48*t)
   const shake=reduced?0:g.injury*.117*sin(t*113)
   camera.fov=mix(51,56,q)+n*12
   camera.position.set(mix(1.42*(1-n)+drift,position*(.32+.52*n),q)+shake,mix(2.41,7.52,q)+shake,8.53+4.42*q+n*2.75)
   camera.lookAt(mix(-.96*(1-n),position*(.17+.58*n),q),mix(3.45+n*.19,2.43,q),-2.42)
   camera.updateProjectionMatrix()
   background(g,t);beast(g,t,menu);player(g,t,dt,menu);fx(g)
   shards(g,t)
   renderer.render(scene,camera)
  },
  dispose(){
   if(stopped)return
   stopped=true;disposeTree(scene);renderer.dispose();renderer.forceContextLoss();canvas.remove()
  }
 }
}
