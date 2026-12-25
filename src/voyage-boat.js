import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,mix,random,TAU} from './atlas.js'
const {sin,cos,abs,PI,min}=Math
const a0=0x4b2e24,bronze=0xad7035,oak=0xb57640,cord=0xe3b978,glint=0xffdb86,ink=0x284448
const lerp=(p,q,u)=>[mix(p[0],q[0],u),mix(p[1],q[1],u),mix(p[2],q[2],u)]
const width=u=>.045+.344*u+.671*sin(PI*u)**.84
const level=u=>.491+.367*(1-u)**6+.144*u**5
function section(u,h,s){
 const v=1-h
 return [s*width(u)*(1-.57*v*v),mix(-.29,level(u),h),mix(-2.14,1.93,u)+(.09-.25*u)*v]
}
function hull(){
 const b=new Batch(),rnd=random(61),N=24
 const timbers=[0x5c4538,0x694a3a,0x825741,0xa46d45,0xb27a4b,0x936443]
 const deck=0xcca06c
 for(const s of [-1,1]){
  for(let i=0;i<N;i++){
   let u=i/N,v=(i+1)/N
   for(let j=0;j<6;j++){
    let p=section(u,j/6,s),q=section(v,j/6,s),r=section(v,(j+1)/6,s),d=section(u,(j+1)/6,s)
    b.tile(p,q,r,d,timbers[j],undefined,.92+.13*rnd())
    if(j>=2){
     b.rod(p,q,.012,.012,a0,5,false)
     if(j===5)b.rod(lerp(p,d,.52),lerp(q,r,.52),.013,.013,bronze,5,false)
     if(i%3===1)b.ball(...lerp(p,d,.25),.018,.018,.018,glint,6,3)
     for(let k=0;k<2;k++){
      const height=.23+rnd()*.6
      const L=lerp(lerp(p,d,height),lerp(q,r,height),rnd()*.3),R=lerp(lerp(p,d,height+.06*rnd()),lerp(q,r,height+.06*rnd()),.4+.58*rnd())
      b.rod(L,R,.003,.001,k?0x774932:0xda9e65,3,false)
     }
    }
   }
   const w=width(u),x=width(v)
   const g=(f,h,o)=>[s*(width(f)-o),h,mix(-2.14,1.93,f)]
   const L=section(u,1,s),R=section(v,1,s)
   b.tile(g(u,.333,.038),g(v,.333,.038),g(v,level(v),.038),g(u,level(u),.038),0x79513b)
   b.rod(L,R,.05,.05,ink,8,false)
   L[1]+=.036;R[1]+=.036
   b.rod(L,R,.033,.033,0xeab568,8,false)
   if(i%4===1){
    b.rod(g(u,.34,.06),g(u,level(u)+.092,.048),.039,.043,a0,8)
    const capX=s*(w-.048)
    b.pole(capX,level(u)+.084,L[2],.031,.047,bronze,.05,8)
    b.pole(capX,level(u)+.115,L[2],.01,.051,glint,.048,8)
    b.pole(capX,level(u)+.125,L[2],.014,.043,ink,.034,8)
    b.rod(g(u,level(u)*.15,-.011),g(u,level(u),-.011),.026,.031,0x613d2e,6)
   }
   // The deck is cut to the skin of the hull, with narrow dark caulking.
   for(let j=0;j<5;j++){
    const plank=(t,r)=>[s*min(width(t)-.016,r*.171),.35,mix(-2.14,1.93,t)]
    b.tile(plank(u,j),plank(u,j+1),plank(v,j+1),plank(v,j),deck,undefined,.96+(j%3)*.031)
    if(j&&j*.171<min(w,x)-.014)b.rod(plank(u,j),plank(v,j),.006,.006,0x8d5e3c,4,false)
   }
  }
 }
 // Transom and two slender gunwale posts.
 for(let end of [0,1]){
  for(let j=0;j<6;j++){
   const p=section(end,j/6,-1),q=section(end,j/6,1)
   b.tile(p,q,section(end,(j+1)/6,1),section(end,(j+1)/6,-1),timbers[j])
   b.rod(p,q,.011,.011,a0,5,false)
  }
  b.rod(section(end,1,-1),section(end,1,1),.041,.041,ink)
  b.rod([-width(end),level(end)+.034,mix(-2.14,1.93,end)],[width(end),level(end)+.034,mix(-2.14,1.93,end)],.024,.024,cord)
  for(const s of [-1,1]){
   const top=section(end,1,s),low=section(end,.05,s)
   top[1]+=.195
   b.rod(low,top,.053,.058,a0,8)
   for(let j=0;j<3;j++)b.pole(top[0],top[1]-j*.047,top[2],.026,.063,j?cord:bronze,.064,10)
  }
 }
 // A carved inlay and stowage benches leave the centre clear for the traveller.
 for(const [z,w] of [[-1.49,.79],[1.34,1.2]]){
  b.cub(0,.42,z,w,.136,.312,a0)
  b.cub(0,.496,z,w+.05,.04,.35,deck)
  for(const s of [-1,1]){
   b.cub(0,.41,z+s*.157,w*.93,.018,.01,bronze)
   b.cub(0,.516,z+.072*s,w*.97,.004,.007,0x714128)
  }
 }
 // Wrapped coil, sheathed camping lantern and a tiller.
 const coil=[.29,.53,1.35]
 for(let i=0;i<3;i++){
  const p=[]
  for(let j=0;j<=20;j++)p.push([coil[0]+.122*cos(j*PI/10),coil[1]+i*.022+.008*cos(j*PI/5),coil[2]+.11*sin(j*PI/10)])
  b.path(p,.014,cord,5)
 }
 b.rod([.11,.7,2.05],[.15,.492,1.55],.025,.022,bronze)
 b.rod([.09,.91,2.18],[-.14,-.17,2.55],.023,.045,a0)
 b.rod([-.034,.262,2.402],[-.145,-.156,2.555],.052,.079,oak,10)
 b.rod([-.027,.287,2.391],[-.039,.221,2.412],.044,.057,bronze,10)
 b.rod([.09,.91,2.18],[0,.31,1.83],.038,.029,oak)
 b.rod([.03,.771,2.112],[.1,.75,1.94],.021,.021,bronze)
 // A lacquered brass storm lamp. The paper is lit separately from the frame.
 const lamp=[-.29,.772,1.34]
 const lampBand=(y,h,r0,r1,k)=>b.pole(lamp[0],y,lamp[2],h,r0,k,r1,16)
 lampBand(.517,.039,.14,.137,a0)
 lampBand(.556,.026,.136,.117,bronze)
 lampBand(.582,.036,.117,.123,ink)
 lampBand(.613,.011,.126,.126,glint)
 lampBand(.919,.021,.12,.12,bronze)
 lampBand(.936,.015,.139,.139,glint)
 lampBand(.951,.045,.137,.065,ink)
 lampBand(.993,.012,.076,.071,bronze)
 for(let j=0;j<8;j++){
  const a=j*PI/4
  const f=(r,y)=>[lamp[0]+r*sin(a),y,lamp[2]+r*cos(a)]
  b.path([f(.118,.621),f(.13,.665),f(.13,.87),f(.116,.928)],.006,j%2?bronze:ink,6)
  b.ball(...f(.133,.77),.011,.014,.011,glint,8,5)
 }
 const handle=[]
 for(let j=0;j<=14;j++)handle.push([lamp[0]+.05*cos(PI*j/14),1.004+.062*sin(PI*j/14),lamp[2]])
 b.path(handle,.008,bronze,6)
 const mesh=b.mesh()
 mesh.name='春潮 · 木骨'
 mesh.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 plankPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplankPos=position;')
  s.fragmentShader='varying vec3 plankPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float fibre=mix(plankPos.y,plankPos.x,1.-smoothstep(.014,.025,abs(plankPos.y-.35)));
   float wave=sin(6.3*plankPos.z+fibre*58.)+sin(11.*plankPos.z-fibre*9.7);
   float vein=sin(216.3*fibre+wave*1.61)*.023+sin(117.4*fibre+wave)*.045;
   float cut=pow(max(0.,sin(149.*fibre+wave*.74)),12.)*.073;
   float dust=fract(sin(dot(floor(plankPos*632.),vec3(13.72,7.31,28.27)))*2578.295);
   diffuseColor.rgb*=1.+vein-cut+(dust-.5)*.057;
   float glow=max(0.,1.-length(plankPos-vec3(-.29,.772,1.34))/.75);
   totalEmissiveRadiance+=vec3(.42,.135,.025)*glow*glow;`)
 }
 return mesh
}
function firelight(parent){
 const b=new Batch()
 const paper=[[-.152,.109],[-.115,.123],[.096,.123],[.152,.109]]
 for(let j=0;j<3;j++){
  const [y,r]=paper[j],[h,q]=paper[j+1]
  b.pole(0,y,0,h-y,r,0xff8137,q,28)
 }
 for(let j=0;j<8;j++)b.pole(0,-.104+j*.028,0,.002,.1245,0xe5481d,.1245,28)
 const paperLight=new T.MeshLambertMaterial({vertexColors:true,emissive:0xff5a15,side:T.DoubleSide})
 const light=b.mesh(paperLight,false,false)
 light.position.set(-.29,.772,1.34)
 parent.add(light)
 return t=>{paperLight.emissiveIntensity=.86+.064*sin(3.62*t)+.032*cos(t*8.61)}
}
// One continuous vermilion lugsail. The three pinned edges follow the spars.
// Fabric thickness and seamwork are painted directly into the warp and weft.
function silk(){
 const W=768,H=W,cv=document.createElement('canvas');cv.width=W;cv.height=H
 const c=cv.getContext('2d'),seed=random(744)
 const g=c.createLinearGradient(0,0,0,H)
 for(const [u,col] of [[0,'#a62316'],[.45,'#f7431c'],[.8,'#df351b'],[1,'#ac251a']])g.addColorStop(u,col)
 c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let j=0;j<2500;j++){
  const u=seed()*W,v=seed()*H
  c.strokeStyle=seed()<.54?'#fbde9833':'#73251933'
  c.beginPath();c.moveTo(u,v);c.lineTo(u+.4,v+seed()*35);c.stroke()
 }
 for(let i=1;i<6;i++){
  let x=i*W/6
  c.fillStyle='#9d271b80';c.fillRect(x,0,2,H)
  c.fillStyle='#ffe2a166';c.fillRect(x+2,0,1,H)
 }
 c.strokeStyle='#f4ad5785';c.lineWidth=6;c.strokeRect(9,8,W-18,H-18)
 c.strokeStyle='#ffd585de';c.lineWidth=2;c.strokeRect(19,23,W-38,H-46)
 c.save();c.translate(380,516);c.scale(1,.49)
 const arc=(r,start=0,end=TAU)=>{c.beginPath();c.arc(0,0,r,start,end);c.stroke()}
 c.lineWidth=5;c.strokeStyle='#ffcb70bc'
 arc(126,.21,2.94);arc(126,3.35,6.07);arc(106,2.43,3.73);arc(106,-.59,.74)
 c.lineWidth=3;c.strokeStyle='#ffda88ce'
 for(let i=0;i<8;i++){
  c.save();c.rotate(i*PI/4)
  c.beginPath();c.moveTo(0,-150);c.lineTo(0,-169);c.stroke()
  if(!(i%2)){c.beginPath();c.arc(0,-142,5,0,TAU);c.stroke()}
  c.restore()
 }
 // North star above two waves.
 c.fillStyle='#ffdf82db'
 c.beginPath()
 for(let j=0;j<16;j++){
  const angle=j*PI/8,r=j%2?15:j%4?49:83
  c.lineTo(cos(angle)*r,sin(angle)*r-18)
 }
 c.fill()
 for(const y of [43,57]){
  c.beginPath();c.moveTo(-75,y);c.bezierCurveTo(-35,y+42,17,y-38,75,y);c.stroke()
 }
 c.restore()
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function rig(parent){
 const b=new Batch(),heel=[-.49,.35,-.695],tip=[-.878,2.96,-.688],tack=lerp(heel,tip,.23),head=lerp(heel,tip,.933),clew=[-1.916,.982,.97]
 b.pole(heel[0],.349,heel[2],.052,.106,ink,.089,10)
 b.pole(heel[0],.399,heel[2],.011,.091,glint,.088,10)
 const bind=(p,q,u,r)=>b.rod(lerp(p,q,u),lerp(p,q,u+.013),r,r,cord,9)
 b.rod(heel,tip,.057,.032,0x72432d,12)
 b.rod(tack,lerp(tack,clew,1.07),.031,.023,oak,8)
 for(let u of [.025,.036,.14,.152,.22,.234,.247,.92,.934,.946,.99])bind(heel,tip,u,.062-u*.018)
 for(let u of [.972,.984,.996])bind(tack,clew,u,.034)
 b.ball(...tip,.055,.06,.055,bronze)
 b.rod([-.921,2.908,-.934],[-.797,2.84,-.513],.018,.017,oak)
 const rope=(p,q,slack=.021)=>{
  const pts=[]
  for(let j=0;j<=13;j++){
   const u=j/13,a=lerp(p,q,u)
   a[1]-=slack*4*u*(1-u)
   pts.push(a)
  }
  b.path(pts,.008,a0,5)
 }
 rope([-.054,.982,-2.14],tip)
 rope(lerp(heel,tip,.818),[-.55,.622,-1.07])
 rope(lerp(tack,clew,.94),[-.628,.596,1.42])
 rope(lerp(heel,tip,.72),[-.852,.558,.78],.076)
 const poles=b.mesh()
 const n=20,m=26
 const geo=new T.PlaneGeometry(1,1,n,m),pos=geo.attributes.position
 const material=new T.MeshLambertMaterial({map:silk(),emissive:0x581507,side:T.DoubleSide})
 const cloth=new T.Mesh(geo,material)
 cloth.castShadow=true;cloth.frustumCulled=false
 const flags=[]
 for(let k=0;k<2;k++){
  const penn=new T.PlaneGeometry(1,1,32,2)
  const o=new T.Mesh(penn,new T.MeshLambertMaterial({color:k?0xf3b64d:0xda2912,emissive:0x321409,side:T.DoubleSide}))
  o.frustumCulled=false;flags.push(o)
 }
 parent.add(poles,cloth,...flags)
 // Fade the rigging only when it lies between an orbiting camera and the crew.
 const eye=new T.Vector3(),view=new T.Vector3(),rotation=new T.Quaternion(),drape=[poles,cloth,...flags]
 for(const o of drape){
  o.material.transparent=true;o.material.forceSinglePass=true
 }
 function step(t,speed,cam,closeup){
  if(cam){
   eye.copy(cam.position)
   parent.worldToLocal(eye)
   const near=clamp(-eye.x/.55)
   const d=Math.max(.001,Math.hypot(eye.x,eye.z))
   const dir=Math.atan2(eye.z,-eye.x)
   const behind=eye.y<1.4+d*1.4
   let opacity=1-.86*near*clamp((1.12-abs(dir+.164))/.32)*(behind?1:0)
   if(closeup){
    // The cat's orbit is off-centre. Measure the viewing azimuth in boat space
    // so the fore stay and boom clear both portraits, even on a narrow screen.
    parent.getWorldQuaternion(rotation)
    cam.getWorldDirection(view).negate().applyQuaternion(rotation.invert())
    const azimuth=Math.atan2(view.z,-view.x)
    const u=clamp((abs(azimuth+.362)-1.49)/.32)
    opacity=u*u*(3-2*u)
   }
   for(const o of drape){
    o.visible=opacity>.005
    o.material.opacity=opacity
    o.material.depthWrite=opacity>.92
   }
  }
  for(let i=0;i<pos.count;i++){
   let u=(i%(n+1))/n,v=Math.floor(i/(n+1))/m
   const f=u*v
   const amp=sin(PI*u)*sin(PI*v)
   const ripple=f*sin(PI*v)*(.09*sin(18*v-2.52*t+3*u)+.024*sin(27*v+2.7*t))
   const wind=amp*(.345+speed*.16+.065*sin(t*2-v*3-u))
   const curve=.286*sin(PI*v)*u
   const offset=ripple+wind
   pos.setXYZ(i,mix(head[0],tack[0],v)+(clew[0]-tack[0])*f-offset-curve,mix(head[1],tack[1],v)+(clew[1]-tack[1])*f+curve+.034*ripple,head[2]+(clew[2]-head[2])*f-offset*.79+curve)
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
  for(let k=0;k<2;k++){
   const f=flags[k].geometry,p=f.attributes.position
   for(let i=0;i<p.count;i++){
    const u=(i%33)/32,v=Math.floor(i/33)-1
    const len=(k?.98:1.34)*u
    const wave=u*.123*sin(11*u-5*t+k*.47)
    p.setXYZ(i,tip[0]-len*.83,tip[1]-.08-.07*k-.18*u+.061*v*(k?.36:1)*(1-.66*u)+wave,tip[2]+len*.72+.117*u*sin(t*4-4*u)+wave*.32)
   }
   p.needsUpdate=true;f.computeVertexNormals()
  }
 }
 step(0,0)
 return step
}

function wake(parent){
 // A flat contact patch follows the hull horizontally, ignoring the boat's roll
 // and pitch. Broken wave crests peel away from the bow at higher speed.
 const water=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{tick:{value:0},drive:{value:0}},
  vertexShader:`varying vec2 foamPos;
   void main(){
    foamPos=position.xz;
    vec4 world=modelMatrix*vec4(position,1.);
    world.y=.014;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`varying vec2 foamPos;
   uniform float drive;
   uniform float tick;
   void main(){
    vec2 p=foamPos;
    float x=abs(p.x),z=p.y;
    float hullT=clamp((z+2.08)/3.915,0.,1.);
    float w=(.045+.344*hullT+.671*pow(max(0.,sin(3.14159*hullT)),.84))*.798;
    float crest=smoothstep(-2.17,-1.85,z);
    float tail=1.-smoothstep(1.85,2.16,z);
    float phase=z*7.3+sin(5.5*p.x+tick*.55)*.7-tick*3.7;
    float contactRate=sin(phase)*.02+sin(phase*2.1)*.019;
    float contact=1.-smoothstep(.008,.083,abs(x-w-contactRate));
    float lip=(.23+.25*drive)*crest*tail*contact;
    float u=clamp((z+2.02)/7.82,0.,1.);
    float spread=.93+1.35*pow(u,1.85);
    float lead=.052+.94*sin(1.56*clamp((z+2.01)/1.85,0.,1.));
    float trail=mix(lead,spread,smoothstep(-1.1,.11,z));
    float drift=phase+sin(p.x*8.7)-tick*3.;
    float width=.035+.44*u;
    float dist=(x-trail+sin(drift)*.041+sin(z*4.21+tick*2.2)*.033)/width;
    float life=crest*(1.-smoothstep(.49,1.,u));
    float ripples=sin(dist*7.6+sin(phase*1.9))+cos(drift*1.8-dist*3.1)+cos(18.*dist+drift*4.7)*.47;
    float sparkle=.135+.77*smoothstep(.04,1.78,ripples);
    float border=1.-smoothstep(.24,1.58,abs(dist));
    float scar=length(vec2(p.x*1.68,(z+.17)*.68));
    float shade=.52*(1.-smoothstep(.55,1.98,scar));
    float roll=.5+.5*sin(z*21.+3.*sin(p.x*8.+z*3.2)+tick*2.);
    float spray=roll*(1.-smoothstep(0.,.34,abs(x-w-.089)))*tail*crest;
    float foam=lip+drive*(life*border*sparkle+.57*spray);
    if(shade>foam){
     gl_FragColor=vec4(.012,.122,.135,shade);
     #include <colorspace_fragment>
     return;
    }
    if(foam<.008)discard;
    gl_FragColor=vec4(mix(vec3(.35,.92,.91),vec3(.89,1.,1.),clamp(foam*2.,0.,1.)),foam);
    #include <colorspace_fragment>
   }`
 })
 const wash=new T.Mesh(new T.PlaneGeometry(5.8,8.42).rotateX(-PI/2).translate(0,0,1.65),water)
 const n=54,rnd=random(732),foam=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xd9ffff,transparent:true,depthWrite:false}),n)
 const drops=Array.from({length:n},()=>[rnd(),rnd(),rnd()])
 const dummy=new T.Object3D()
 foam.frustumCulled=false
 parent.add(wash,foam)
 return (t,speed)=>{
  water.uniforms.drive.value=speed
  water.uniforms.tick.value=t
  foam.visible=speed>.04
  if(!foam.visible)return
  foam.material.opacity=.78*speed
  for(let i=0;i<n;i++){
   const [seed,str,size]=drops[i],u=(seed+t*(.82+str*.38))%1,s=i%2?1:-1
   const amp=sin(PI*u),r=(.009+.021*size)*amp
   const z=-2.06+2.72*u+str*.23
   const x=width(.045+.59*u)+u*(.08+.35*str)
   const y=.01+speed*amp**2*(.063+.232*str)
   dummy.position.set(s*x,y,z);dummy.scale.set(r,r*(.8+.71*size),r*1.06)
   dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix)
  }
  foam.instanceMatrix.needsUpdate=true
 }
}
export function skiff(){
 const group=new T.Group()
 group.add(hull())
 const sail=rig(group),flow=wake(group),lamp=firelight(group)
 return {group,step(t,speed=0,dt=.016,reduced=false,cam,closeup=false){
  const time=reduced?0:t
  lamp(time);sail(time,clamp(speed),cam,closeup);flow(time,reduced?0:clamp(speed))
 }}
}
