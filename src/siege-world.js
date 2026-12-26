import * as T from 'three'
import {bridgeLight} from './story-lamp.js'
import {wardSky} from './front-world.js'
import {fronts,boundary,exposed} from './front-rules.js'
import {mentorStage} from './mentor-world.js'
import {clamp,TAU,random} from './atlas.js'
import {havens,age,shelters,radius} from './siege-rules.js'
const {sin,cos,min,max,hypot}=Math
const add={depthWrite:false,transparent:true,blending:T.AdditiveBlending}
function darkGate(scene){
 const group=new T.Group()
 group.position.set(0,59,-115)
 scene.add(group)
 const disc=new T.Mesh(new T.PlaneGeometry(74,74),new T.ShaderMaterial({
  uniforms:{u:{value:0},opening:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v; uniform float u,opening;
    void main(){
     float a=atan(v.y,v.x),r=length(v);
     float j=sin(15.*a+u)*sin(7.*a-u*.8)*.023+sin(33.*a+u*.88)*.014;
     float d=r-.466+j;
     float glow=exp(-abs(d)*15.);
     float rays=pow(abs(sin(21.*a+4.*log(r+.1)+u*.42)),12.)*pow(abs(cos(a*5.-u*.28)),4.);
     vec3 c=mix(vec3(.028,.009,.06),vec3(.22,.045,.32),smoothstep(-.36,.02,d));
     c+=mix(vec3(1.,.25,.029),vec3(1.,.095,.17),opening)*glow*(.67+rays);
     c+=vec3(1.,.76,.26)*exp(-abs(d)*119.)+vec3(.92,.27,1.)*rays*exp(-abs(d)*5.);
     float alpha=max(1.-smoothstep(.43,.61,r),glow+rays*exp(-abs(d)*5.));
     gl_FragColor=vec4(c,alpha*(1.-smoothstep(.66,.975,r)));
     #include <colorspace_fragment>
    }`
 }))
 group.add(disc)
 const rings=[]
 for(let j=0;j<2;j++){
  const g=new T.BufferGeometry(),a=[]
  for(let k=0;k<124;k++){
   const t=k*TAU/124,r=19+j*1.8,l=r+(k%4===0?1.12:.35)
   a.push(r*cos(t),r*sin(t),0,l*cos(t),l*sin(t),0)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3))
  const m=new T.LineSegments(g,new T.LineBasicMaterial({...add,color:0xffd499,fog:false,opacity:.61}))
  group.add(m);rings.push(m)
 }
 return (t,w,cam)=>{
  group.visible=w.outcome!=='won'
  group.quaternion.copy(cam.quaternion)
  const a=clamp(w.elapsed/1440)
  group.scale.setScalar(.47+.51*a+.6*clamp(age(w)/38))
  disc.material.uniforms.u.value=t;disc.material.uniforms.opening.value=a
  rings[0].rotation.z=.081*t;rings[1].rotation.z=-.043*t
 }
}
// GPU depth reconstruction lets the void follow actual world coordinates, including
// objects batched across several islands, while keeping two independent refuges.
function erosion(renderer,state){
 const stage=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let rt
 const scars=fronts.map(q=>new T.Vector4(q.x,q.z,boundary(q),0))
 const uni={scars:{value:scars},image:{value:null},depth:{value:null},inv:{value:new T.Matrix4()},line:{value:new T.Vector3()},t:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform vec4 scars[10];uniform sampler2D image,depth;uniform mat4 inv;uniform vec3 line;uniform float t;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
  vec3 sky=texture2D(image,v).rgb;
  float z=texture2D(depth,v).r;
  vec4 w=inv*vec4(v*2.-1.,z*2.-1.,1.);
  vec3 p=w.xyz/w.w;
  vec2 x=p.xz;
  {
   float injury=0.,lost=-5.;
   for(int i=0;i<10;i++){
    vec4 s=scars[i];
    float m=length(x-s.xy)/s.z;
    if(s.w>1.&&m<1.2)lost=max(lost,s.w-1.-m);
    if(m<1.&&s.w>.004)injury=max(injury,clamp((min(1.,s.w)-m+.2*noise(x*.67)+.1*noise(x*.21))*2.,0.,1.));
   }
   if(injury>0.&&p.y<65.){
    float n=noise(x*.71+p.y*.23)+noise(x*2.)*.35;
    vec3 dirt=vec3(.065,.008,.073)*(.38+n)+vec3(.8,.013,.097)*exp(-abs(n-.71)*63.);
    sky=mix(sky,dirt,injury*.89);
   }
   if(lost>-.2&&p.y<66.){
    float depth=lost+.12*(noise(x*.32)-.5)+.06*(noise(x*1.47)-.5);
    float band=exp(-abs(depth)*57.);
    vec2 point=v*vec2(242.,153.);
    float star=step(.95,hash(floor(point)))*(1.-smoothstep(.03,.27,length(fract(point)-.5)));
    vec3 dark=vec3(.008,.002,.026)+vec3(.104,.008,.19)*pow(noise(v*12.),2.)+star*vec3(.9,.5,.44);
    sky=mix(sky,dark,smoothstep(-.01,.01,depth))+band*vec3(1.,.1,.02);
   }
  }
  if(t<0.){
   gl_FragColor=vec4(sky,1.);
   #include <colorspace_fragment>
   return;
  }
  float keep=max(line.x-length(x),max(line.y-length(x-vec2(-92.,-63.)),line.z-length(x-vec2(34.,83.))));
  float surface=noise(x*.37+p.y*.087+t*.31)*1.8+noise(x*1.6)*.75;
  float d=keep+surface-1.17;
  float a=clamp(t*.24,0.,1.);
  vec2 drift=v*vec2(4.,6.)-vec2(.041*t,.1*t);
  float cloud=noise(drift)+.57*noise(drift*2.4+vec2(.16*t,0))+.32*noise(drift*5.7);
  vec3 abyss=vec3(.003,.002,.016)+vec3(.058,.007,.086)*pow(cloud,2.)+vec3(.25,.013,.031)*pow(max(0.,cloud-.95),3.);
  vec2 star=v*vec2(260.,160.)+vec2(.41*t,-t);
  float dust=step(.975,hash(floor(star)))*(1.-smoothstep(0.,.32,length(fract(star)-.5)));
  abyss+=dust*vec3(.87,.49,.29);
  float edge=exp(-.57*abs(d));
  float shade=clamp(t/100.,0.,1.);
  vec3 original=sky*vec3(1.,.92-.18*shade,.89+.08*shade);
  vec3 col=mix(abyss,original,smoothstep(-.27,.41,d));
  col+=vec3(1.,.23,.018)*edge*(.53+1.58*exp(-abs(d)*4.));
  col+=vec3(.82,.48,1.)*edge*smoothstep(.65,.92,noise(x*2.9+t*.4));
  gl_FragColor=vec4(mix(sky,col,a),1.);
  #include <colorspace_fragment>
 }`}))
 stage.add(quad)
 const size=new T.Vector2()
 function render(scene,cam,w){
  const a=age(w)
  let stain=false
  if(w.outcome==='active'&&state.modes.fronts){
   state.modes.fronts.sites.forEach((q,i)=>{scars[i].w=q.taint+(exposed(fronts[i])?q.ruin||0:0);if(q.taint>.004)stain=true})
  }
  if(a<0&&!stain){
   if(rt){rt.dispose();rt=null}
   renderer.render(scene,cam);return
  }
  renderer.getDrawingBufferSize(size)
  const scale=min(1,Math.sqrt(2000000/(size.x*size.y)))
  const width=Math.floor(size.x*scale),height=Math.floor(size.y*scale)
  if(!rt||rt.width!==width||rt.height!==height){
   rt?.dispose()
   rt=new T.WebGLRenderTarget(width,height,{depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)})
   uni.image.value=rt.texture;uni.depth.value=rt.depthTexture
  }
  const r=shelters(w)
  uni.line.value.set(radius(a),r.sword||-7,r.forge||-7);uni.t.value=a
  uni.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null)
  renderer.render(stage,quadCam)
 }
 return {render,dispose(){rt?.dispose();quad.geometry.dispose();quad.material.dispose()}}
}
function ashes(scene){
 const rnd=random(930),n=2048
 const pos=new Float32Array(n*3),g=new T.BufferGeometry(),col=new Float32Array(n*3)
 const seeds=Array.from({length:n},(_,j)=>{
  col.set(j%4?[1,.61,.16]:[.86,.73,1],j*3)
  return [TAU*rnd(),rnd(),rnd(),rnd()]
 })
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3))
 const fire=new T.Points(g,new T.PointsMaterial({...add,size:.44,vertexColors:true,fog:false}))
 scene.add(fire);fire.frustumCulled=false
 return (w,t)=>{
  const a=age(w);fire.visible=a>=0
  if(!fire.visible)return
  const r=shelters(w)
  const key=a<64?'':a<84?(w.last==='sword'?'forge':'sword'):w.last
  const loc=havens[key],d=loc?r[key]:radius(a)
  for(let i=0;i<n;i++){
   const [angle,f,b,c]=seeds[i],y=(f+.128*t)%1,rad=d+y*12*b-1.23
   pos[i*3]=(loc?.x||0)+rad*sin(angle)+sin(y*9+angle)*b
   pos[i*3+1]=(loc?loc.name==='照雪剑阁'?29:11:1)+y*y*32+c*7
   pos[i*3+2]=(loc?.z||0)+rad*cos(angle)
  }
  g.attributes.position.needsUpdate=true
 }
}
export function defenders(scene,renderer,state,block){
 const battle=new T.Group()
 scene.add(battle)
 let portal,sparks,voidFX,frontFX,lamp
 const academy=mentorStage(scene,state,block),villagers=academy.villagers
 function before(cam,p,t,dt,view){
  const w=state.modes.siege
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches
  const lit=w?w.outcome==='won':!!state.found['yunqi/lamp']
  if(lit&&!lamp)lamp=bridgeLight(scene,state)
  lamp?.(lit,still?0:t)
  battle.visible=!!w
  if(!w){academy.draw(cam,p,t,dt,view,still);return}
  if(!portal){
   portal=darkGate(battle);sparks=ashes(battle);voidFX=erosion(renderer,state);frontFX=wardSky(battle,state)
  }
  const ageNow=age(w)
  // mentorStage frames both ordinary visits and four-seal encounters.
  if(view?.focus){
   const u=still?0:sin(t*.17)
   if(view.focus==='rift'){
    cam.position.set(-33+3*u,45,-61);cam.lookAt(0,55,-115)
   }else if(view.focus==='whales'){
    cam.position.set(5*u,33,44);cam.lookAt(0,36,-61)
   }else{
    const q=fronts.find(q=>q.id===view.focus)
    const angle=.36+.31*u,r=(q.radius||21)*(cam.aspect<1?2.14:1.55)
    cam.position.set(q.x+r*sin(angle),q.y+r*.64,q.z+r*cos(angle))
    cam.lookAt(q.x,q.y+5,q.z)
   }
  }else if(view?.panorama){
   const u=clamp(ageNow/64)
   const wide=cam.aspect>1
   const target=ageNow>=64&&w.last?havens[w.last==='sword'?'forge':'sword']:null
   const x=target?.x??-19,z=target?.z??2
   const heading=target?.35+ageNow*.04:wide?-.69+.13*sin(u*5):.57+.045*sin(u*4)
   const height=target?(wide?69:101):(wide?183:256)-u*(wide?44:10)
   const distance=height*(target?.96:.68)
   cam.position.set(x+sin(heading)*distance,height,z+cos(heading)*distance)
   cam.lookAt(x,target?(x<0?22:11):14,z)
  }
  frontFX(cam,w,still?0:t,view)
  portal(still?0:t,w,cam);sparks(w,still?0:t)
  academy.draw(cam,p,t,dt,view,still)
 }
 return {before,render(scene,cam,w){if(w&&voidFX)voidFX.render(scene,cam,w);else renderer.render(scene,cam)},dispose(){academy.clear();voidFX?.dispose()},villagers,academy}
}
