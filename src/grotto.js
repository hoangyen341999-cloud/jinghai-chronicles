import * as T from 'three'
import {Batch,disposeTree} from './craft.js'
import {palace,palaceChests} from './palace.js'
export {palaceChests}
import {songStones} from './bay-song.js'
import {dateKey,random,clamp,TAU} from './atlas.js'
const {cos,sin,hypot,atan2,exp,pow,abs}=Math
// The buoy is at local (0,0). The far end of the sand channel opens into the court.
export {bay} from './regions.js'
const bronze=0xc68248,patina=0x3e9086,glaze=0xffce73
function bell(b){
 const rings=[[0,.84],[.055,.87],[.11,.85],[.17,.73],[.42,.645],[.76,.618],[1.22,.535],[1.43,.45],[1.53,.26],[1.58,.04]]
 for(let i=1;i<rings.length;i++){
  let [y,r]=rings[i-1],[top,R]=rings[i]
  b.pole(0,y,0,top-y,r,[glaze,glaze,bronze,patina,bronze,patina,bronze,bronze,glaze][i],R,36)
 }
 for(let y of [.16,.38,.48,.995,1.17,1.26])b.pole(0,y,0,.033,.78-y*.182,glaze,.78-y*.182,40)
 for(let j=0;j<14;j++){
  const u=TAU*j/14,x=cos(u),z=sin(u)
  b.rod([.671*x,.4,.671*z],[.57*x,1.26,.57*z],.016,.018,glaze,6)
  for(let i=0;i<3;i++){const r=.655-i*.025;b.ball(r*x,.565+i*.165,r*z,.053,.06,.053,glaze,7,5)}
 }
 b.pivot(0,0,0)
 const arc=Array.from({length:19},(_,i)=>[.205*cos(i*TAU/18),1.72+.224*sin(i*TAU/18),0])
 b.path(arc,.076,glaze,9);b.pole(0,-.23,0,.33,.042,bronze)
 b.ball(0,-.28,0,.113,.14,.113,glaze)
}
function sand(x,z){
 return .127*sin(x*1.1+z*.32)+.087*sin(z*.9+x*.39)+.037*cos(x*2.1+z*1.67)+.013*pow(Math.max(0,hypot(x,z-clamp(z,-30,0))-7),2)
}
// Project a moving pattern of refracted light onto the rocks and ruins.
const caustic=`
uniform float flow;
varying vec3 wp;
float ripples(vec2 coord){
 vec2 q=coord*.9+vec2(.28*flow,-.21*flow);
 vec2 g=floor(q),p=fract(q);
 float a=3.,b=4.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 v=vec2(float(i),float(j));
  vec2 r=vec2(dot(g+v,vec2(231.5,74.3)),dot(g+v,vec2(21.7,179.1)));
  vec2 d=v-p+.5+.4*sin(flow*1.3+6.283*fract(sin(r)*1743.81));
  float x=dot(d,d);
  b=min(b,max(a,x));a=min(a,x);
 }
 return exp(-13.*(b-a));
}`
export function grotto(halo,sfx,isOpen=()=>false){
 const scene=new T.Scene(),rnd=random(8809),clock={value:0}
 scene.background=new T.Color(0x07526a);scene.fog=new T.FogExp2(0x096683,.077)
 const hemi=new T.HemisphereLight(0xb6fdff,0x426473,1.78),sun=new T.DirectionalLight(0xfff4c6,2.3)
 sun.position.set(8,14,-5);scene.add(sun,hemi)
 const base=new Batch(),flora=new Batch(),objects=[],blocking=[]
 function light(x,y,z,r,k,pow){
  const gl=new T.Sprite(new T.SpriteMaterial({color:k,map:halo,opacity:pow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  gl.position.set(x,y,z);gl.scale.setScalar(r);scene.add(gl)
 }
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.flow=clock
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=caustic+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 L=wp.xz-vec2(.45,-.23)*wp.y;
    L+=.138*sin(L.yx*2.1+flow*.8);
    float cloud=.5+.24*sin(wp.x*.6+wp.z*.3+flow)+.26*cos(wp.z*.6+flow*.76);
    float light=ripples(L)*cloud;
    float speck=fract(sin(dot(floor(wp.xz*79.),vec2(24.18,16.16)))*439.43);
    diffuseColor.rgb*=vec3(.43,.66,.76)*(.71+.31*cloud+.16*speck)+vec3(.42,.95,1.1)*light;
    if(wp.z < -11.){
     vec2 guard=vec2(wp.x-(wp.x<0.?-2.8:3.25),wp.z+17.42);
     float shade=1.-.61*exp(-1.19*dot(guard,guard));
     shade*=1.-.39*exp(-1.53*abs(abs(wp.x)-1.55));
     shade*=1.-.57*exp(-1.58*abs(wp.z+26.7))*step(abs(wp.x),2.79);
     diffuseColor.rgb*=shade;
    }
    totalEmissiveRadiance+=vec3(.013,.041,.044)*light;`)
 }
 const nr=76
 for(let i=-nr/2;i<nr/2;i++)for(let j=-nr/2-60;j<nr/2;j++){
  const at=(u,v)=>[(i+u)*.5,sand((i+u)*.5,(j+v)*.5),(j+v)*.5]
  base.tile(at(0,0),at(0,1),at(1,1),at(1,0),0x9db9ab)
 }
 const silt=0x48656c,rock=0x3a5759
 // Broken pillars frame the intact central bell.
 for(let i=0;i<13;i++){
  let a=i*TAU/13
  let [x,z,h]=[[-2.61,-2.91,4.6],[2.61,-2.91,4.6],[-3.86,3.1,3.65],[4.1,2.51,2.63]][i]||[cos(a)*10,sin(a)*10,1+rnd()*5]
  if(z < -7 && abs(x)<5)continue
  base.pivot(x,-.27,z,.19*sin(a))
  for(let [height,w,k] of [[.6,1.26,silt],[.83,1.02,patina],[1,.86,silt]])base.cub(0,height-.15,0,w,.27,w,k)
  base.pole(0,.98,0,h-.7,.344,silt,.31,12)
  for(let y of [1.12,1.25,h-.12,h])base.pole(0,y,0,.084,.38,y===1.12?bronze:patina,.38,12)
  base.cub(0,h+.27,0,1.18,.32,1.03,rock)
  base.cub(0,h+.49,0,1.47,.22,1.26,silt)
  blocking.push([x,z,h+.47,.69])
 }
 base.pivot()
 for(let j=0;j<3;j++)base.cub(0,4.89+j*.227,-2.91,7.2+j*.21,.21,1.13+j*.21,[patina,bronze,rock][j])
 for(let s of [-1,1]){
  base.rod([2.56*s,3.49,-2.9],[1.04*s,4.91,-2.9],.18,.12,patina)
  base.cub(s*3.46,5.47,-2.91,.39,.23,1.55,bronze)
  for(let x=0;x<6;x++)base.pole(s*(.83+x*.33),5.19,-2.95,.4,.074,patina)
 }
 base.pole(0,3.12,-2.91,1.8,.032,bronze)
 const chime=new Batch();bell(chime)
 const gong=chime.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.27,side:T.DoubleSide,emissive:0xa8550c,emissiveIntensity:.44}),false,false)
 gong.position.set(0,1.54,-2.91);scene.add(gong)
 const lamp=new T.PointLight(0xffaf3d,13,5.6)
 lamp.position.set(.53,2.82,-1.39);scene.add(lamp);light(0,2.28,-2.68,5.77,0xffad3c,.47)
 for(let j=0;j<4;j++)base.pole(0,-.31+j*.204,-2.9,.24,2.26-.21*j,j===2?patina:silt,2.22-.21*j,18)
 blocking.push([0,-2.91,3.47,1.12])
 for(let i=0;i<198;i++){
  const a=rnd()*TAU,d=i<56?16+rnd()*3:3+rnd()*14,x=sin(a)*d,z=cos(a)*d
  if(abs(x)<2.88&&z>-4||abs(x)<4&&z>5&&z<11||z<=-4&&abs(x)<(d>16?14:7))continue
  const h=d>16?1.5+rnd()*6:.23+rnd()*1.44
  base.ball(x,sand(x,z)-.32,z,h*.8,h,h*.92,[0x435c69,0x405050,0x445c64,0x4d6d6d][i%4],8,5)
  if(h>.84)blocking.push([x,z,h+sand(x,z)-.14,h*.86])
 }
 function fan(x,y,z,k,size){
  let c=rnd()*TAU
  function branch(x,y,z,a,len,w,depth){
   const X=x+sin(a)*len*cos(c),Y=y+cos(a)*len,Z=z+sin(a)*len*sin(c)
   base.rod([x,y,z],[X,Y,Z],w,w*.7,k,5,false)
   if(depth>0)for(let turn of [-1,1])branch(X,Y,Z,a+turn*(.25+rnd()*.6),len*(.58+rnd()*.34),w*.67,depth-1)
   else base.ball(X,Y,Z,w*1.27,w*2,w*1.27,0xffdb99,4,3)
  }
  branch(x,y,z,0,.39*size,.074*size,4)
 }
 for(let i=0;i<272;i++){
  const a=rnd()*TAU,d=2.8+12.6*rnd(),x=sin(a)*d,z=cos(a)*d,y=sand(x,z)-.09
  if(abs(x)<1.91&&z>=-4&&z<10.4||z< -4&&abs(x)<4)continue
  if(i%4===0)fan(x,y,z,[0xff7758,0xff495e,0xff9d72,0xd172ad,0xffbf50][i%5],.53+1.1*rnd())
  else for(let j=0;j<5;j++){
   let k=[0x256c51,0x349868,0x49bfa2,0x1e816d,0x74a642][j],h=.49+rnd()*1.52,w=.067+.107*rnd(),u=rnd()*TAU
   const pt=(v,s)=>[x+cos(u)*v*h*.45+s*w*(1-v)+.1*sin(8*v+u),y+v*h,z+sin(u)*v*h*.45]
   for(let n=0;n<6;n++)flora.tile(pt(n/6,-1),pt(n/6,1),pt((n+1)/6,1),pt((n+1)/6,-1),k,[0,n/6,1,(n+1)/6],.5+n*.166)
  }
 }
 const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 leaf.onBeforeCompile=s=>{s.uniforms.clock=clock;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.29*uv.y*uv.y*sin(clock*1.07+position.z*.86+uv.y*2.);')}
 scene.add(base.mesh(m,false,false),flora.mesh(leaf,false,false))
 const top=new T.Mesh(new T.PlaneGeometry(104,114),new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{flow:clock},
  vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:caustic+`
  void main(){
   vec3 dir=normalize(wp-cameraPosition);
   float ca=ripples(wp.xz*.45+.1*sin(wp.zx+flow));
   float s=max(0.,dot(dir,normalize(vec3(.44,1.,-.43))))+.025*ca;
   vec3 c=mix(vec3(.0015,.032,.082),vec3(.038,.541,.68),dir.y*(.55+.38*ca));
   c+=vec3(.53,.77,.75)*(pow(s,17.)*.81+pow(s,70.));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}))
 top.rotation.x=-Math.PI/2;top.position.set(0,11,-15);scene.add(top)


 // A single transparent draw for slanting curtains of light.
 const veil=new Batch()
 for(let i=0;i<52;i++){
  let x=rnd()*32-16,z=rnd()*52-43,w=.18+rnd()*1.07
  veil.tile([x-w,-.3,z],[x+w,-.3,z],[x+5+w*.47,11,z-2.55],[x+5-w*.47,11,z-2.55],0xfffafa)
 }
 scene.add(veil.mesh(new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,uniforms:{flow:clock},
  vertexShader:`varying vec2 v;varying vec3 P;void main(){v=uv;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 P;uniform float flow;
   void main(){float d=length(cameraPosition-P);
    float w=1.-abs(2.*v.x-1.);
    float f=.65+.32*sin(v.x*4.+flow*.78+P.z);
    gl_FragColor=vec4(.29,.94,1.,w*w*f*pow(v.y,.63)*.64*smoothstep(.8,3.,d)*(1.-smoothstep(6.,22.,d)));}`
 }),false,false))
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:7602},(_,i)=>i%3===1?rnd()*11:i%3===2?62*rnd()-46:31*(rnd()-.5)),3))
 const bubbles=new T.Points(dust,new T.PointsMaterial({map:halo,color:0x9bfffa,blending:T.AdditiveBlending,opacity:.71,size:.097,depthWrite:false,transparent:true}))
 bubbles.material.onBeforeCompile=s=>{s.uniforms.flow=clock;s.vertexShader='uniform float flow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y=mod(position.y+flow*(.14+.17*cos(position.x)),11.);transformed.x+=.17*sin(position.z+flow+position.y);')}
 scene.add(bubbles)
 const fish=new Batch()
 for(let i=0;i<21;i++){
  let x=(rnd()-.5)*4.5,y=(rnd()-.5)*2.6,z=(rnd()-.5)*3.1,l=.11+.136*rnd()
  let k=[0xff9b3c,0xffecba,0xffcd74,0xff7239][i%4]
  fish.ball(x,y,z,l,l*.47,l*.21,k,10,7)
  fish.ball(x+.43*l,y,z,.082*l,.39*l,.218*l,0x27455e,8,4)
  for(let s of [-1,1]){
   fish.ball(x+.72*l,y+.096*l,z+s*l*.143,l*.077,l*.077,l*.055,0x15263a,6,4)
   fish.tile([x-l*.73,y,z],[x-l*1.41,y+s*l*.57,z],[x-l*1.27,y,z],[x-l*.82,y-.03*s,z],k)
  }
 }
 const school=fish.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x743308,emissiveIntensity:.36}),false,false)
 for(let i=0;i<4;i++){let shoal=school.clone();objects.push(shoal);scene.add(shoal)}
 const ray=new Batch()
 for(let s of [-1,1]){
  const tip=(a,v)=>[.83*Math.cos(a*Math.PI)+.43*v,Math.sin(a*Math.PI)*.07,s*(.12+Math.sin(a*Math.PI)*.55+v*1.85*Math.sin(a*Math.PI)**2)]
  for(let j=0;j<14;j++)for(let k=0;k<7;k++)ray.tile(tip(j/14,k/7),tip(j/14,(k+1)/7),tip((j+1)/14,(k+1)/7),tip((j+1)/14,k/7),k===6?0x9eece0:0x215368)
  ray.rod([.48,0,s*.2],[1.08,.1,s*.34],.157,.042,0x94cddd)
  ray.ball(.68,.082,s*.36,.05,.066,.049,glaze)
 }
 ray.ball(0,0,0,1.06,.213,.51,0x16435d,22,9)
 ray.rod([-.7,0,0],[-2.61,.12,.25],.069,.009,0x23556b)
 const manta=ray.mesh(undefined,false,false);scene.add(manta)
 manta.material.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=pow(abs(position.z),1.58)*.32*sin(2.1*t-1.1*abs(position.z));')}
 const stones=songStones(scene,halo,sfx)
 const court=palace(scene,blocking,halo,light,isOpen)
 const blue=new T.Color(0x096683),deep=new T.Color(0x063652)
 const eye=new T.Vector3(),vel=new T.Vector3(),marker=['bay',0,2.32,-2.9,'海底铜钟']
 function reset(){court.reset();stones.reset(dateKey());eye.set(.42,3.47,8.31);vel.set(0,0,0)}
 function visit(p,id){
  stones.cancel();vel.set(0,0,0)
  const box=palaceChests.find(q=>q.id===id)
  if(box){
   eye.set(box.x,box.y+.63,box.z+2.2)
   p.view=0;p.pitch=-.25
  }else if(id==='bell'){
   eye.set(.42,3.47,8.31);p.view=.03;p.pitch=-.118
  }else{
   court.reset();eye.set(0,2.76,-11.95);p.view=0;p.pitch=-.011
  }
 }
 const course=new T.Vector3()
 function swim(dt,p,keys,joy,swift=false,phase=false,turning=false){
  const manual=(keys.swim||keys.KeyW?1:0)-(keys.KeyS?1:0)+joy[1]
  const u=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy[0]
  const v=(keys.Space||keys.glide?1:0)-(keys.KeyX||keys.down?1:0)
  if(u||v||manual||turning)stones.cancel()
  // Keep even a boosted sprint below the thinnest palace wall's half depth.
  const steps=Math.max(1,Math.ceil(dt*50)),step=dt/steps
  const factor=1-exp(-6.8*step),speed=(keys.ShiftLeft||keys.ShiftRight?6.26:3.66)*(swift?1.33:1)
  for(let i=0;i<steps;i++){
   const n=stones.follow(eye,p)?.81:manual,a=p.view,c=cos(a),s=sin(a),h=cos(p.pitch)*n
   vel.lerp(course.set(u*c-h*s,v+sin(p.pitch)*n,-u*s-h*c).clampLength(0,1).multiplyScalar(speed),factor)
   const oldY=eye.y
   eye.addScaledVector(vel,step)
   if(!phase)constrainSolids(oldY)
   const axis=clamp(eye.z,-30,0),d=hypot(eye.x,eye.z-axis)
   if(d>14.5){eye.x*=14.5/d;eye.z=axis+(eye.z-axis)*14.5/d}
   eye.y=clamp(eye.y,Math.max(sand(eye.x,eye.z)+.54,.76),10.47)
  }
 }
 function constrainSolids(oldY){
  for(const [x,z,y,r] of blocking){
   if(eye.y>=y+.2)continue
   const dx=eye.x-x,dz=eye.z-z,dist2=dx*dx+dz*dz,limit=r+.24
   if(dist2>=limit*limit)continue
   if(oldY>=y+.2){eye.y=y+.2;continue}
   // Phasing can end exactly on a pillar's axis, where there is no normal.
   if(!dist2){eye.x=x+limit;continue}
   const scale=limit/Math.sqrt(dist2)
   eye.x=x+dx*scale;eye.z=z+dz*scale
  }
  court.constrain(eye)
  const edge=abs(eye.z+2.91)
  if(edge<1.06&&abs(eye.x)<4.34&&eye.y>4.36&&eye.y<5.96){
   if(edge<.83)eye.y=eye.y>5.21?5.96:4.36
   else eye.z=-2.91+(eye.z>-2.91?1.07:-1.07)
  }
 }
 return {eye,vel,get marker(){return eye.z< -11.5?null:marker},reset,swim,visit,get trail(){return stones.mark(eye)},chime(p){return stones.answer(eye,p)},stop(){stones.cancel();vel.set(0,0,0)},dispose(){court.dispose();disposeTree(scene)},
  render(renderer,cam,p,t,still,bank){
   const f=still?2.78:t
   const depth=clamp((-eye.z-2)/13,0,1)
   scene.fog.density=.077-depth*.038
   scene.fog.color.copy(blue).lerp(deep,depth)
   scene.background.copy(scene.fog.color)
   court.step(f,eye,t)
   stones.step(t,eye,still)
   clock.value=f;lamp.intensity=12.6+1.9*sin(f*1.3);gong.rotation.z=.025*sin(f*1.3)
   objects.forEach((group,i)=>{
    const a=f*(.22+i*.012)+i*2.06
    group.position.set(6.5*sin(a),1.86+i*1.43+.48*cos(2.12*a),5.66*cos(a)-.23)
    group.rotation.set(.03,a+.13*sin(a*3),.087*sin(a*6),'YXZ')
   })
   const a=f*.187+.17
   manta.position.set(5.64*sin(a),6.18+.42*sin(2*a),-.15+4.66*cos(a))
   manta.rotation.set(.07*sin(a),a,.139*cos(a),'YXZ')
   cam.position.copy(eye);cam.position.y+=still?0:.026*sin(t*1.6)
   cam.rotation.set(p.pitch+(bank?.pitch||0),p.view,bank?.roll||0,'YXZ');cam.updateMatrixWorld()
   renderer.render(scene,cam)
  }}
}

