import * as T from 'three'
import {Batch,disposeTree} from './craft.js'
import {blade,afterimage,paint} from './sword-garden.js'
import {random,clamp,mix,smooth,TAU} from './atlas.js'
import {createHero} from './traveler.js'
import {landscape} from './rampart-land.js'
import {demon} from './rampart-fiend.js'
import {hearthX} from './rampart-rules.js'
import {newOmens,depart} from './rampart-storm.js'
const {sin,cos,PI,max,min,hypot,atan2,exp,abs,pow}=Math
const add={transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}
const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,-1)
function marks(scene,clock,aura,reduced){
 const omens=newOmens(scene,aura,reduced)
 const shader=new T.ShaderMaterial({...add,uniforms:{time:clock,wind:{value:0},blast:{value:0},n:{value:0},style:{value:0},forms:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]}},
  vertexShader:`varying vec2 p;void main(){
   p=position.xy*vec2(1.,-1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 p;
  uniform float time,wind,blast;uniform int style,n;
  uniform vec4 forms[3];
  void main(){
   float amount=0.;
   for(int i=0;i<3;i++){
    if(i>=n)break;
    vec4 h=forms[i];
    vec2 d=p-h.xy;
    float r=(style==0||style==3)?length(d):abs(dot(d,vec2(cos(h.w),sin(h.w))));
    float scale=h.z;
    float m=style==3&&h.w>0.?abs(r-(scale+h.w)*.5)/((scale-h.w)*.5):r/scale;
    float edge=exp(-19.*abs(m-1.));
    float rip=exp(-22.*abs(m-wind));
    float line=smoothstep(.92,.985,sin((p.x+p.y)*13.+time*2.5));
    float inside=step(m,1.);
    float a=inside*(.43+.17*wind+line*.27+blast)+edge*1.36+rip*.49;
    if(style==3&&blast==0.)a+=edge*step(.2,sin(atan(d.y,d.x)*16.+time*2.))*.72;
    if(style==4)a+=step(m,.125)*.55;
    if(style==2&&blast==0.)a+=step(.42,fract(p.x*.71))*step(r,2.)*.15;
    amount=max(amount,a);
   }
   vec3 col=mix(vec3(.87,.006,.018),vec3(1.,.395,.05),smoothstep(.64,1.3,amount));
   if(style==3)col=mix(vec3(.96,.013,.32),vec3(.91,.51,1.),smoothstep(.68,1.54,amount));
   gl_FragColor=vec4(col,amount);
   #include <colorspace_fragment>
  }`})
 const ink=new T.Mesh(new T.PlaneGeometry(32,10.3),shader)
 ink.position.y=.052;ink.rotation.x=-PI/2;scene.add(ink)
 const auraMat=new T.ShaderMaterial({...add,uniforms:shader.uniforms,
  vertexShader:`varying vec2 v;void main(){
   v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 v;uniform float time,blast;
   void main(){
    float flicker=sin(v.x*52.2-time*5.)*.18+sin(v.x*112.-time*7.)*.077;
    float h=1.-smoothstep(.08,.73+flicker,v.y);
    gl_FragColor=vec4(1.,.076+.64*pow(1.-v.y,5.),.061,h*blast);
   }`})
 const danger=Array.from({length:3},()=>{
  const wall=new T.Mesh(new T.PlaneGeometry(49,1).translate(0,.5,0),auraMat)
  const pit=new T.Mesh(new T.CylinderGeometry(.85,1,1,48,1,true).translate(0,.5,0),auraMat)
  const meteor=new T.Mesh(new T.IcosahedronGeometry(.48,1),new T.MeshPhongMaterial({emissive:0xff2d13,color:0xaa3559,flatShading:true}))
  const track=new T.Mesh(new T.CylinderGeometry(0,.71,5.1,8).translate(0,2.55,0),new T.MeshBasicMaterial({...add,color:0xff572f,opacity:.51}))
  track.rotation.z=.47;meteor.add(track)
  aura(meteor,0,0,0,4.7,0xff3400,1.4)
  scene.add(wall,pit,meteor);return {wall,pit,meteor}
 })
 return (g,t)=>{
  const u=shader.uniforms,extra=g.dispersal,h=g.hazard?.parried||extra>.4?null:g.hazard
  ink.visible=!!h
  const wind=h?clamp(h.age/h.wind):0,tide=h?.kind==='tide'
  u.wind.value=wind;u.blast.value=h?.fired?tide?.96:clamp(1-(h.age+extra-h.wind)/h.span):0
  omens(h,wind,u.blast.value,t)
  u.n.value=h?.forms.length||0
  for(let j=0;j<3;j++){
   const {wall,pit,meteor}=danger[j]
   wall.visible=pit.visible=meteor.visible=false
   if(j>=u.n.value)continue
   const q=h.forms[j]
   u.style.value=h.kind==='thunder'?3:h.kind==='wheel'?4:tide?2:q.a==null?0:1
   u.forms.value[j].set(q.x,q.z,q.r,q.a??q.inner??0)
   if(!h.fired&&q.a==null&&h.kind!=='thunder'){
    const y=(1-wind*wind)*14
    meteor.visible=true;meteor.position.set(q.x-y*.5,y+.14,q.z)
   }
   if(h.fired&&q.a!=null){
    wall.visible=true
    wall.position.set(q.x,0,q.z)
    wall.rotation.y=PI/2-q.a
    wall.scale.y=tide?1.97:5.7*u.blast.value
   }else if(h.fired){
    pit.visible=true;pit.position.set(q.x,0,q.z)
    pit.scale.set(q.r,6*u.blast.value,q.r)
   }
  }
 }
}
function beacons(scene,glow,aura){
 const map=paint(384,384,c=>{
  c.translate(192,192)
  c.strokeStyle='#fff3ae';c.fillStyle='#ffdb81'
  for(const r of [159,174,182]){
   c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=r===159?6:2;c.stroke()
  }
  for(let j=0;j<32;j++){
   c.rotate(TAU/32);c.fillRect(-2,125,4,21)
  }
  c.font='bold 154px "Kaiti SC","Songti SC",serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('烽',0,4)
 })
 const p=[-1,1].map(d=>{
  const root=new T.Group();scene.add(root);root.position.set(d*hearthX,.071,0)
  const m=new T.Mesh(new T.PlaneGeometry(3.56,3.56),new T.MeshBasicMaterial({...add,map}));m.rotation.x=-PI/2;root.add(m)
  const pulse=aura(root,0,.17,0,4.6,0xff9824,.6)
  const beam=new T.Mesh(new T.CylinderGeometry(.97,1.6,1.33,36,1,true).translate(0,.65,0),new T.ShaderMaterial({...add,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;void main(){
   gl_FragColor=vec4(1.,.72,.11,pow(1.-v.y,2.)*(.34+.35*pow(.5+.5*cos(v.x*226.195),5.)));}`}))
  root.add(beam)
  return {root,m,pulse,beam}
 })
 return (g,t)=>{
  for(let i=0;i<2;i++){
   const q=p[i]
   q.root.visible=g.clues>=3
   q.beam.visible=q.pulse.visible=g.hearth[i]===0
   q.beam.rotation.y=t*.57
   q.beam.scale.y=1+.16*sin(t*3)+g.dwell[i]*3
   q.pulse.material.opacity=.53+.21*sin(t*3)+g.dwell[i]
   q.m.material.opacity=g.hearth[i]?.18:1
  }
 }
}
function fighter(scene,state,glow,aura,reduced){
 const unit=createHero(state.color,state),{group,limbs,torso}=unit,arm=limbs[1]
 scene.add(group)
 const {base,tassel,sparkle}=blade(arm.wrist,false,glow),trail=afterimage(scene,false)
 const spirit=depart(scene,group,aura,reduced)
 function shade(x,z,w,h,v){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:glow,color:0x100b1b,transparent:true,opacity:v,depthWrite:false}))
  m.rotation.x=-PI/2;m.position.set(x,.026,z);scene.add(m);return m
 }
 const foot=shade(0,0,3.97,1.93,1.19)
 const cast=shade(0,0,2.36,4.65,1.11)
 cast.rotation.z=-.51
 for(const d of [-1,1]){
  for(const x of [3.4,10.55])shade(x*d,-4.82,3.1,1.87,1.54)
 }
 const shield=new T.Mesh(new T.SphereGeometry(1.12,32,16),new T.ShaderMaterial({...add,
  uniforms:{tint:{value:new T.Color(0x7bf9ff)}},
  vertexShader:`varying float rim;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))),2.);
   gl_Position=projectionMatrix*p;
  }`,fragmentShader:`uniform vec3 tint;varying float rim;void main(){gl_FragColor=vec4(tint,rim*.72);}`}))
 const light=new T.PointLight(0xffdea2,2.61,4.4)
 const from=new T.Vector3(),inv=new T.Quaternion(),dir=new T.Vector3()
 scene.add(shield,light)
 let facing=0
 return (g,t,dt,walk,final)=>{
  const u=g.slash?1-g.slash/(g.combo===3?.49:.335):1,swing=sin(u*PI),sign=g.combo===2?-1:1
  const jump=sin(PI*g.dash/.4),power=sin(PI*g.special/.91)
  const target=walk?.12*sin(t):atan2(g.x*.78,21+g.z)
  facing+=atan2(sin(target-facing),cos(target-facing))*(1-exp(-dt*11))
  unit.step(t,g.walk,0,dt,0,false,{item:'none',reduced,expression:'calm'})
  group.position.set(g.x,.018+.63*jump+.42*power+final*.66,g.z)
  group.rotation.y=facing
  torso.rotation.y+=.84*swing*sign+power*.38+final*.27
  torso.rotation.x+=jump*.28-power*.27
  arm.arm.rotation.set(.34+swing*.76+power*1.02+final*1.77,.16,.32+swing*.61)
  arm.elbow.rotation.x=.49-swing*.29
  const a=-.89+swing*2.086*sign-facing
  dir.set(cos(a),.42+swing*.577+power*2.3+final*5.35,sin(a)).normalize()
  arm.wrist.getWorldQuaternion(inv).invert()
  base.quaternion.setFromUnitVectors(up,dir)
  tassel.quaternion.copy(base.quaternion).invert()
  base.quaternion.premultiply(inv)
  sparkle.scale.setScalar(.56+.53*swing+power+final)
  trail(base,g.end==='loss'?0:.22+.82*swing+power)
  foot.position.set(g.x,.022,g.z)
  cast.position.set(g.x-.45,.023,g.z-.76)
  shield.visible=g.perfect>.55||final>0
  if(g.end==='loss'){
   foot.material.opacity=cast.material.opacity=clamp(1-g.dispersal*3)
   spirit(g)
  }
  shield.position.set(g.x,.95+jump*.63+power*.42+final*.66,g.z)
  shield.material.uniforms.tint.value.setHex(g.perfect?0x92dfff:0xffdf8b)
  light.position.set(g.x+.56,1.56,g.z+.33)
  light.intensity=3.25+6*power+swing*2.34+final*9
  return from.set(0,.83,0).applyMatrix4(base.matrixWorld)
 }
}
// Instanced swords trace one arc each, all their tips following the derivative.
function swords(scene,aura){
 const b=new Batch(),gold=0xffc441
 for(let s of [-1,1]){
  const tip=[0,2.47,0],u=[.091*s,2.044,0],v=[s*.103,.12,0],a=[0,.12,.036],z=[0,2.02,.023]
  b.tile(tip,u,z,z,s===1?0xfff1c5:0x62ebff)
  b.tile(z,u,v,a,s===1?0xedc475:0x75dfff)
  b.rod([0,.093,0],[.32*s,.234,0],.081,.022,gold,5)
 }
 b.pole(0,-.47,0,.6,.046,gold,.04,6)
 b.ball(0,-.47,0,.087,.076,.074,0xffffff,6,4)
 const source=b.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}))
 const group=new T.InstancedMesh(source.geometry,source.material,68)
 group.frustumCulled=false
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...add,color:0xffdc86,opacity:.67}),68)
 sparks.frustumCulled=false;scene.add(group,sparks)
 const blades=new T.Object3D(),dir=new T.Vector3(),trail=new T.Object3D()
 const impact=aura(scene,0,0,0,8,0xffefa1,0)
 let last=0,x=0,y=0,z=0
 return (g,t,origin,target,watch)=>{
  const end=g.end==='win',storm=g.special>0
  const n=end?68:storm?26:watch?20:g.broken?36:g.slash?g.combo===3?7:4:0
  const power=storm?1-g.special/.91:0,baseU=1-g.slash/(g.combo===3?.49:.335)
  if(last!==g.pulse){x=origin.x;y=origin.y;z=origin.z;last=g.pulse}
  group.count=sparks.count=n
  for(let i=0;i<n;i++){
   const a=i*TAU/n+t*.47,k=i/(n-1)-.5
   let size=.44,p=0
   if(watch||g.broken&&!end){
    if(watch){
     const sign=i%2?1:-1,j=Math.floor(i/2),u=j/(n/2-1)
     const offset=sin(2.4*t-j*.63)
     blades.position.set(g.x+sign*(1.13+u*5.21),1.37+u*2.12+offset*.23,g.z-1.31-4.58*u+.26*cos(t+j))
     dir.set(sign*(.22+u*.18),1,-.48);size=.27+.11*u+.044*offset
    }else{
     blades.position.set(g.x+4.3*sin(a),3.8+sin(a*4+t)*1.06,g.z+cos(a)*1.46-2.98)
     dir.set(sin(a)*.14,1,-.26);size=.43+.13*sin(t*1.3+a*2)
    }
   }else{
    const u=storm?power:baseU
    const big=end||storm
    p=end?clamp((g.slain-.47-i%8*.031)/1.11):clamp((u-.012*(i%9))/.887)
    const r=big?(end?12.81:6.71):2.8
    const dx=big?sin(a)*r:k*6,dy=big?cos(a)*r*.523+r*.573:1.227+1.2*k
    const sx=big?g.x:x,sy=big?2.81:y,sz=big?g.z:z
    const ease=big?1-p:sin(PI*p)
    blades.position.set(mix(sx,target.x,p)+dx*ease,mix(sy,target.y,p)+dy*ease,mix(sz,target.z,p))
    dir.set(target.x-sx-dx,target.y-sy-dy,target.z-sz)
    size=(big?1.02:.39)*pow(max(.001,1-p),.11)
    if(p>=1)size=0
   }
   dir.normalize()
   blades.scale.setScalar(size);blades.quaternion.setFromUnitVectors(up,dir)
   blades.rotateY(a+t);blades.updateMatrix();group.setMatrixAt(i,blades.matrix)
   trail.position.copy(blades.position).addScaledVector(dir,-size*(watch?1.17:1.49))
   trail.quaternion.copy(blades.quaternion);trail.scale.set(.052,watch?.73:2.74,.052).multiplyScalar(size)
   trail.updateMatrix();sparks.setMatrixAt(i,trail.matrix)
  }
  group.instanceMatrix.needsUpdate=sparks.instanceMatrix.needsUpdate=true
  impact.position.copy(target);impact.position.z+=1.8
  impact.material.opacity=end?2.1*sin(PI*clamp((g.slain-1.25)/.77)):g.flash*7.63
 }
}
function fragments(scene){
 const rng=random(768),n=380,shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(add),n)
 shards.frustumCulled=false;scene.add(shards)
 const p=new T.Object3D()
 const data=Array.from({length:n},(_,i)=>{
  shards.setColorAt(i,new T.Color([0xffffcb,0xa0faff,0xffaf48,0xd168aa][i%4]))
  return [rng()*TAU,5+30*rng(),rng()*10,rng()]
 })
 return (g,t)=>{
  const a=clamp((g.slain-1.42)/2.72)
  shards.visible=a>0&&a<1
  if(!shards.visible)return
  for(let j=0;j<n;j++){
   const [d,r,v,c]=data[j],h=pow(a,.72)*r
   p.position.set(cos(d)*h,6+sin(d)*h*.84-a*a*v,-19+h*c)
   p.rotation.set(c*cos(t),0,d)
   const k=(.069+.096*c)*(1-a)
   p.scale.set(k*(1+7*c),k,k);p.updateMatrix()
   shards.setMatrixAt(j,p.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
}
export function battleView(host,s){
 const renderer=new T.WebGLRenderer({antialias:s.quality!=='lite',powerPreference:'high-performance',alpha:false})
 const canvas=renderer.domElement
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 renderer.outputColorSpace=T.SRGBColorSpace
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.05,470),clock={value:0}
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
 const ground=landscape(scene,clock),foe=demon(scene,aura),hero=fighter(scene,s,glow,aura,reduced)
 const sigils=marks(scene,clock,aura,reduced),sword=swords(scene,aura),fire=beacons(scene,glow,aura),scatter=fragments(scene)
 let w,h,transition=0,progress=0,t=0,closed=false
 host.prepend(canvas)
 function draw(g,dt,mode,view){
  if(closed)return
  if(w!==host.clientWidth||h!==host.clientHeight){
   w=max(1,host.clientWidth);h=max(1,host.clientHeight)
   renderer.setPixelRatio(min(devicePixelRatio||1,s.quality==='lite'?1:1.75,Math.sqrt((s.quality==='lite'?865000:s.quality==='high'?3520000:2160000)/(w*h))))
   renderer.setSize(w,h,false);camera.aspect=w/h
  }
  const compact=clamp((1.23-camera.aspect)*1.44)
  const watch=mode==='watch'
  const menu=mode==='menu'||mode==='help'
  if(mode==='pause'||mode==='need')dt=0
  t+=dt;clock.value=reduced?1:t
  const target=menu?0:1
  transition=reduced?target:mix(transition,target,1-exp(-dt*5.2))
  progress=reduced?+watch:mix(progress,+watch,1-exp(-dt*6.3))
  const q=smooth(transition),a=progress
  const fall=smooth((g.slain-1.46)/1.09)
  const finish=sin(PI*clamp(g.slain/2.7))
  const drift=reduced?0:.25*sin(t*.56)
  const shake=reduced?0:g.wound*.133*sin(111*t)
  camera.fov=mix(53,56,q)+compact*10-6*finish
  const x=g.x*q,near=clamp((view.zoom-3.2)/3.2)
  const along=clamp(g.x+sin(view.yaw)*view.zoom,-14.3,14.3)
  const behind=Math.sqrt(max(0,view.zoom**2-(along-g.x)**2))
  const height=2.08+1.53*near+view.pitch*mix(1.63,3.46,near)
  camera.position.set(mix(mix((1-compact)*1.83+drift,x*(.83+.3*compact),q)+shake,along,a),
   mix(mix(2.36,7.33-.48*compact,q)+shake-finish*1.9,height,a),
   mix(mix(9.46,13.44,q)+compact*(1.47+q*.53*max(0,g.z-1.4))-finish*2,g.z+behind+compact*1.41,a))
  const anchor=mix(-2.79*(1-compact),x*(.51+.19*compact),q)
  camera.lookAt(mix(anchor,g.x,a),mix(mix(3.74-1.42*compact,2.73-.18*compact,q),1.48+1.11*near,a),-7.2+(7.2+g.z)*a)
  if(mode==='loss'&&!reduced){
   const pull=smooth(g.dispersal/1.06)
   camera.position.lerp(new T.Vector3(g.x,2.17,g.z+4.28),pull)
   camera.lookAt(mix(anchor,g.x,pull),mix(2.73-.18*compact,2.02,pull),mix(-7.2,g.z,pull))
  }
  camera.updateProjectionMatrix()
  const stageTime=reduced?clock.value:t
  ground(g,fall)
  const destination=foe(g,stageTime,fall)
  const origin=hero(g,t,dt,watch,finish)
  fire(g,stageTime);sigils(g,t);sword(g,t,origin,destination,menu||watch);scatter(g,t)
  renderer.render(scene,camera)
 }
 return {draw,stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),stop(){
  if(closed)return
  closed=true;disposeTree(scene);renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }}
}
