import * as T from 'three'
import {random,TAU} from './atlas.js'
const {PI,sin,cos,max,min}=Math
const ink=0x6df0ff,gold=0xffda78,fire=0xff835c
const vertex=`varying vec2 p; varying vec2 floorPos;
void main(){
 p=position.xz;
 vec4 world=modelMatrix*vec4(position,1.);
 floorPos=world.xz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment=`varying vec2 p; varying vec2 floorPos;
uniform vec3 tint;
uniform float angle, spread, phase, radius, intensity, clock;
uniform int mode;
float line(float d, float width){
 return 1.-smoothstep(width,width+max(fwidth(d),.007),abs(d));
}
void main(){
 if(length(floorPos)>6.17) discard;
 float r=length(p),d=r-radius, s=max(r,.001);
 float a=atan(p.x,p.y+.00001);
 float strength=0., highlight=0.;
 if(mode==0){
  float a2=abs(a);
  strength=.36*line(d,.013)+.5*line(d-.053,.014)*step(0.,cos(a*2.));
  strength+=.21*exp(-abs(d)*14.);
  highlight=line(d,.018)*(.57+.43*sin(a*3.+clock*4.));
  if(angle>0.) {
   float arrow=abs(d-.23+abs(p.x)*.81);
   if(p.y>0.&&abs(p.x)<.171)highlight+=line(arrow,.028);
   if(d<0.)strength+=.068;
  }
 }else if(mode==5){
  float k=line(d,.016)+exp(-abs(d)*11.)*.57;
  strength=k+line(d+.32,.009)*.59;
  strength+=line(d+.19,.008)*smoothstep(.3,.6,sin(a*16.+clock*5.));
  highlight=k*.72;
 }else{
  float progress=radius*phase;
  if(mode==1){
   d=max(abs(p.x)-spread,max(p.y-radius,-p.y));
   r=p.y;
  }else if(mode==2){
   d=max(d,(abs(a)-angle)*s);
  }
  if(d>.25)discard;
  float edge=line(d,.025);
  float interior=1.-smoothstep(-.02,.0,d);
  float pulse=exp(-abs(r-progress)*9.)*interior;
  strength=.185*interior+.18*interior*step(r,progress)+.58*edge+.26*exp(-abs(d)*9.)+.49*pulse;
  highlight=.41*edge+.48*pulse+.42*line(progress-r,.021)*interior;
  if(mode==1){
   float arrow=abs(fract((r+.52*abs(p.x)-clock*.41)*.77)-.5);
   strength+=line(arrow,.021)*interior*.44*(1.-smoothstep(.41,.54,abs(p.x)));
  }
  if(mode==3||mode==4){
   highlight+=line(d+.136,.008)*.66;
   strength+=line(d+.246,.019)*smoothstep(.3,.72,sin(a*22.-clock*2.));
   if(mode==4)highlight+=line(r-.49-.3*cos(6.*a),.012);
  }
 }
 float opacity=clamp(strength+highlight,0.,1.)*intensity;
 if(opacity<.01)discard;
 gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,highlight)),opacity);
 #include <colorspace_fragment>
}`
function fieldMark(scene,size,level){
 const plane=new T.PlaneGeometry(size,size).rotateX(-PI/2)
 const uniforms={tint:{value:new T.Color()},angle:{value:0},spread:{value:0},phase:{value:0},radius:{value:0},
  intensity:{value:0},clock:{value:0},mode:{value:0}}
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,uniforms})
 const obj=new T.Mesh(plane,mat);scene.add(obj);obj.renderOrder=level
 return (a,t,radius,color,intensity=1,mode=0,phase=0,arrow=0)=>{
  if(!a){obj.visible=false;return}
  obj.visible=true
  obj.position.set(a.x,.015+level*.002,a.z)
  obj.rotation.y=a.yaw||0
  uniforms.clock.value=t
  uniforms.tint.value.set(color)
  uniforms.angle.value=a.arc||arrow
  uniforms.spread.value=a.width||0
  uniforms.radius.value=radius
  uniforms.mode.value=mode
  uniforms.intensity.value=intensity
  uniforms.phase.value=phase
 }
}
function spray(scene,glow){
 const rnd=random(4391),n=36,dummy=new T.Object3D()
 const star=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:glow}))
 const group=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:gold,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),n)
 group.frustumCulled=false
 star.renderOrder=group.renderOrder=6
 scene.add(star,group)
 const rays=Array.from({length:n},()=>[rnd()*TAU,rnd()-.37,rnd(),rnd()])
 let event=null,age=0
 return {
  start(item){event=item;age=0},
  draw(dt,reduced){
   age+=dt
   const big=event?.kind==='moonHit',span=big?.8:.427
   if(!event||age>=span){star.visible=group.visible=false;return}
   star.visible=true;group.visible=!reduced
   const {x,z,kind}=event
   const color=kind==='hurt'?fire:['guard','evade','bind'].includes(kind)?ink:gold
   const v=age/span,b=1-(1-v)**2,scale=big?1.91:1
   const y=kind==='evade'?.32:.92
   star.material.color.set(color)
   star.material.opacity=(1-v)**3*(reduced?.53:1)
   star.scale.setScalar((1.63+b*1.69)*scale)
   star.position.set(x,y+.08,z+.24)
   if(reduced)return
   group.material.color.set(color)
   group.material.opacity=1-v*v
   for(let i=0;i<n;i++){
    const [a,h,r,q]=rays[i]
    const length=b*(.29+r*1.21)*scale,s=(.014+.007*r)*(1-v)
    dummy.position.set(x+cos(a)*length,y+h*length*1.8+v*.26-v*v*.68,z+sin(a)*length)
    dummy.rotation.set(0,-a,atan(h*1.8)-v*.35,'YXZ')
    dummy.scale.set(s*(1+q*7),s,s);dummy.updateMatrix()
    group.setMatrixAt(i,dummy.matrix)
   }
   group.instanceMatrix.needsUpdate=true
  }
 }
}
const atan=Math.atan

// Shadow-pool ripples, travelling swords and radial cuts are drawn in world
// space, sharing the same center and heading as the actual crossing blades.
function arc(scene){
 const geo=new T.BufferGeometry(),uv=[],idx=[],n=52
 const vertex=new T.Float32BufferAttribute(new Float32Array((n+1)*6),3)
 for(let i=0;i<=n;i++){
  uv.push(i/n,0,i/n,1)
  const j=i*2
  if(i)idx.push(j,j-2,j-1,j,j-1,j+1)
 }
 geo.setAttribute('position',vertex);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const uniforms={tone:{value:new T.Color()},fade:{value:0}}
 const obj=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec3 tone;uniform float fade;
   void main(){
    float outer=smoothstep(.1,.99,v.y);
    float tip=sin(3.14159*v.x);
    gl_FragColor=vec4(mix(tone,vec3(1.),pow(outer,6.)),outer*sqrt(max(tip,0.))*fade);
    #include <colorspace_fragment>
   }`}))
 obj.frustumCulled=false;obj.renderOrder=5
 scene.add(obj)
 return (a,enabled)=>{
  const action=a?.pose,q=a?a.t/a.duration:0
  const player=action==='cut',moon=action==='moon',swipe=action==='strike'&&a.foot&&a.foot.kind!=='line'
  const t=moon?(q-.24)/.74:player?(q-.14)/.78:q
  if(!enabled||(!player&&!moon&&!swipe)||!(t>0&&t<1)){obj.visible=false;return}
  obj.visible=true
  const color=moon?ink:player?gold:fire
  uniforms.tone.value.set(color)
  uniforms.fade.value=sin(PI*t)**.57
  const s=player&&a.cut===1?-1:1
  const sweep=moon||swipe&&a.foot.crush?6.28:2.92
  const center=moon||player?a:a.foot
  const radius=moon?1+4.5*t:swipe?a.foot.range:2.08+sin(t*PI)*.27
  for(let i=0;i<=n;i++){
   const f=i/n
   const th=(center.yaw||0)+s*(f-.5+t*.71-.32)*sweep
   const y=moon?.96+sin(2*th+t*PI)*.25:swipe?.76:.91+s*(f-.5)*.79
   const w=(moon?1.31:.68)*max(0,sin(PI*f))
   for(let j=0;j<2;j++){
    const r=radius-(j?0:w)
    vertex.setXYZ(i*2+j,center.x+sin(th)*r,y+(j?0:.07),center.z+cos(th)*r)
   }
  }
  vertex.needsUpdate=true
 }
}
export function fieldEffects(scene,glow){
 const foot=fieldMark(scene,2,3),opponent=fieldMark(scene,5,2),zone=fieldMark(scene,12.6,1),ring=fieldMark(scene,16,4)
 const sparks=[spray(scene,glow),spray(scene,glow)]
 const slash=arc(scene),reply=arc(scene)
 let last=-1,ripple=null,age=0
 const flash=new T.PointLight(ink,0,4.35,1.8);scene.add(flash)
 const sparksAt=Array.from({length:3},()=>{
  const motes=new T.Group()
  const star=new T.Mesh(new T.OctahedronGeometry(.041),new T.MeshBasicMaterial({color:0xfff6cb}))
  star.scale.y=1.57
  const shine=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:gold}))
  shine.scale.setScalar(.37);motes.add(shine,star);scene.add(motes)
  return motes
 })
 const bursts=['impact','moonHit','hurt','parry','guard','evade','bind']
 return (g,t,dt,reduced)=>{
  const live=g?.mode==='field',p=live?g.p:null,e=live?g.e:null
  if(!live){ripple=null;flash.intensity=0}
  for(let i=0;i<sparksAt.length;i++){
   const light=sparksAt[i]
   light.visible=live&&i<g.motes
   if(light.visible){
    const a=t*1.9+TAU*i/3
    light.position.set(p.x+sin(a)*.67,.82+.19*cos(2*a+t),p.z+cos(a)*.67)
    light.rotation.y=a
   }
  }
  foot(p,t,.528,p?.pose==='guard'?ink:gold,.86,0,0,1)
  opponent(e,t,g?.coach&&g.lesson===0?2.23:.468,ink,.66,0,0,g?.coach&&g.lesson===0?1:0)
  const f=e?.foot
  if(f&&e.pose==='wind'){
   zone(f,t,f.range,f.crush?0xff9b27:0xff453d,.98,f.width?1:f.arc?2:f.kind==='wave'?3:4,e.t/e.duration)
  }else zone(null)
  slash(p,!reduced);reply(e,!reduced)
  age+=dt
  flash.intensity*=Math.exp(-dt*10)
  if(live)for(const event of g.events){
   if(bursts.includes(event.kind)){
    sparks[++last%2].start(event)
    if(!reduced){
     flash.position.set(event.x,1,event.z)
     flash.intensity=event.kind==='moonHit'?8:3.8
     flash.color.set(event.kind==='hurt'?fire:event.kind==='impact'?gold:ink)
    }
   }
   if(['moonHit','dash','parry'].includes(event.kind)){
    ripple=event.kind==='moonHit'?{...event,x:p.x,z:p.z}:event;age=0
   }
  }
  if(ripple&&!reduced&&age<.54){
   const k=age/.54
   ring(ripple,t,.46+(ripple.kind==='moonHit'?6.2:1.56)*(1-(1-k)**2),ink,1-k,5)
  }else ring(null)
  for(const s of sparks)s.draw(dt,reduced)
 }
}
