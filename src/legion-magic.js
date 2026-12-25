import * as T from 'three'
import {clamp,random,TAU} from './atlas.js'
import {Batch} from './craft.js'
import {turbulence} from './legion-land.js'

const {sin,cos,max,min,abs,PI,pow}=Math
const vert=`
attribute vec4 detail;
varying vec4 params;
varying vec2 p;
varying vec2 pos;
void main(){
 vec4 v=instanceMatrix*vec4(position,1.);
 pos=v.xz;
 p=(uv-.5)*vec2(2.,-2.);
 params=detail;
 gl_Position=projectionMatrix*modelViewMatrix*v;
}`
const layer=`
uniform float time;
varying vec4 params;
varying vec2 p;
varying vec2 pos;
float line(float x,float w){return 1.-smoothstep(w*.5,w+fwidth(x),abs(x));}
float ring(float r,float at,float w){return line(r-at,w);}
float sq(float x){return x*x;}
const vec3 amber=vec3(1.,.53,.136);
const vec3 sun=vec3(1.,.97,.68);
const vec3 ice=vec3(.053,.9,.86);
const vec3 red=vec3(1.,.04,.006);
const vec3 ash=vec3(.67,.008,.23);
const vec3 bright=vec3(1.,1.,1.);
const vec3 voidBlue=vec3(.005,.004,.016);
`
const ground=layer+turbulence+`
void main(){
 float r=length(p);
 float kind=params.x;
 float f=params.y;
 float alpha=1.;
 vec3 col=vec3(0.);
 if(kind==0.){
  float n=fb(pos*1.8+.09*time);
  float m=grain(pos*6.-time*.5+n*5.);
  float e=r-.82+(n-.5)*.3;
  float veins=exp(-39.*abs(m-.457))*smoothstep(.33,.7,n);
  float edge=exp(-20.*abs(e));
  col=vec3(.021,.001,.056)+vec3(.36,.004,.37)*n*n+ash*.54*(veins+edge);
  alpha=(1.-smoothstep(-.036,.05,e))*.87+edge*.21;
 }else if(kind==1.){
  col=voidBlue;
  alpha=sq(max(0.,1.-r*r))*f;
 }else if(kind==2.){
  float angle=atan(p.x,p.y);
  float charge=ring(r,.15+.79*f,.036);
  float edge=ring(r,.952,.018);
  float ticks=smoothstep(.17,.28,sin(angle*21.-time*5.));
  float segments=ring(r,.87,.037)*ticks;
  float bloom=exp(-r*6.);
  col=mix(vec3(.47,.006,.018),red,.45*f)+amber*(edge*.55+charge+segments)*.78+bloom*.9;
  alpha=.22+f*.19+edge+charge*.38+segments*.91+.23*sin(time*13.)*f+bloom;
  alpha*=1.-smoothstep(.97,1.,r);
 }else{
  float a=atan(p.x,p.y);
  vec3 ink=kind==3.?amber:red;
  float tooth=pow(max(0.,cos(4.*a+time*2.1)),28.);
  float ring1=ring(r,.72,.034);
  float ring2=ring(r,.847,.013)*smoothstep(-.72,.35,cos(4.*a+time*2.1));
  float halo=exp(-abs(r-.71)*11.);
  float mark=tooth*smoothstep(.44,.63,r)*step(r,.976);
  col=ink*(1.2+.1*sin(a*4.+time))+.76*(ring1+mark);
  alpha=.37*halo+mark+ring1+ring2;
 }
 gl_FragColor=vec4(col,clamp(alpha,0.,1.));
 #include <colorspace_fragment>
}`
const magic=layer+`
void main(){
 float r=length(p);
 float k=params.x;
 float f=params.y;
 float a=atan(p.x,p.y);
 vec3 col;
 float w=0.;
 if(k==0.){
  float core=exp(-r*5.);
  float beam=exp(-abs(r-.83)*27.);
  float flare=pow(abs(cos(7.*a+f)),8.)*exp(-r*3.);
  col=mix(amber,ash,f);
  w=(core*2.3+beam*(1.-f)+.71*flare)*(1.-f);
 }else if(k==1.){
  float u=.64+.34*f;
  float wave=smoothstep(-1.95,-1.42,a)*(1.-smoothstep(1.04,1.91,a));
  float blades=step(.0,sin(a*22.))*ring(r,u*.9,.018);
  float sweep=pow(max(.0,cos(a*.75)),4.);
  float cap=pow(max(.0,cos(a*.83+f*3.2-1.7)),5.);
  col=mix(ice,sun,params.z);
  w=wave*(.52*(1.-smoothstep(u*.76,u,r))*r+ring(r,u,.025)*1.46+blades*.57
   +.37*exp(-abs(r-u)*14.)+ring(r,u*.52,.077)*sweep*.37);
  w*=1.-smoothstep(.37,1.,f);
  w+=cap*wave*exp(-abs(r-u)*11.)*1.03;
 }else if(k==2.){
  float fins=pow(abs(cos(a*16.+time)),24.);
  float q=r-f*.96;
  col=mix(sun,amber,f);
  w=(exp(-abs(q)*34.)*(.87+fins)+.46*exp(-r*6.)+ring(r,f*.82,.012)*.48)*(1.-f);
  w+=ring(r,.76,.007)*sin(f*3.1416)*.53;
 }else if(k==3.){
  float u=abs(p.x);
  col=mix(ice,sun,params.z);
  w=(exp(-u*4.8)+.62*exp(-u*34.))*smoothstep(-1.,.5,p.y);
  w*=1.-smoothstep(.55,1.,p.y);
 }else{
  float n=smoothstep(.2,.7,cos(a*41.+time));
  float e=ring(r,.77,.051)+ring(r,.8,.014);
  if(k==4.){
   col=ice;
   w=(e*.62+exp(-r*3.)*1.18)*f;
  }else{
   col=vec3(.85,.63,.1);
   w=pow(max(0.,1.-r),2.)*f;
  }
 }
 gl_FragColor=vec4(col,min(1.45,w));
 #include <colorspace_fragment>
}`
const scratch=new T.Object3D()
function sheets(scene,clock,add){
 const capacity=620
 const mat=new T.ShaderMaterial({uniforms:{time:clock},
  vertexShader:vert,fragmentShader:add?magic:ground,transparent:true,
  depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:add?T.AdditiveBlending:T.NormalBlending})
 const geo=new T.PlaneGeometry(2,2)
 geo.rotateX(-PI/2)
 const detail=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('detail',detail)
 const mesh=new T.InstancedMesh(geo,mat,capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
 mesh.renderOrder=add?5:1;scene.add(mesh)
 return {
  clear(){mesh.count=0},
  patch(x,y,z,w,d,a,k,f=0,s=0){
   if(mesh.count>=capacity)return
   const i=mesh.count++
   scratch.position.set(x,y,z);scratch.rotation.set(0,a,0);scratch.scale.set(w,1,d)
   scratch.updateMatrix();mesh.setMatrixAt(i,scratch.matrix)
   detail.setXYZW(i,k,f,+s,0)
  },
  commit(){mesh.instanceMatrix.needsUpdate=detail.needsUpdate=true}
 }
}
function ribbons(scene,clock){
 const cap=280,b=new Batch()
 // Upright double-edged celestial blade poised above each target.
 for(const side of [-1,1]){
  b.tile([0,0,0],[side*.072,.21,0],[side*.12,1.46,0],[0,1.49,.057],side===1?0xffdb72:0xfffdea)
  b.rod([0,1.49,0],[side*.44,1.69,0],.067,.004,0xffc344,5)
 }
 b.pole(0,1.45,0,.52,.061,0xffdf63,.042,5)
 b.ball(0,2,0,.067,.077,.064,0xffdc5b,6,4)
 const dart=new Batch()
 dart.rod([0,0,-.65],[0,0,.61],.029,.017,0xfffcad,6)
 dart.rod([0,0,.47],[0,0,.81],.093,.001,0xffffdf,6)
 for(const d of [-1,1])dart.tile([0,0,-.54],[d*.116,0,-.68],[d*.086,0,-.39],[0,0,-.25],0xffae35)
 const bud=new Batch()
 for(let j=0;j<8;j++){
  const a=TAU*j/8
  bud.rod([0,0,0],[sin(a)*.28,.29+.094*(j%3),cos(a)*.28],.081,.003,j%2===0?0xff5058:0xff9700,5)
 }
 bud.ball(0,.217,0,.145,.194,.145,0xffecd5,6,4)
 function column(b,capacity=cap){
  const geo=b.mesh().geometry
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;scene.add(mesh)
  return {
   mesh,
   add(x,y,z,rx,ry,rz,h){
    if(mesh.count>=capacity)return
    scratch.position.set(x,y,z);scratch.rotation.set(rx,ry,rz,'YXZ');scratch.scale.setScalar(h)
    scratch.updateMatrix();mesh.setMatrixAt(mesh.count++,scratch.matrix)
   }
  }
 }
 const swords=column(b),arrows=column(dart,40),blood=column(bud,96)
 return g=>{
  const t=clock.value
  swords.mesh.count=arrows.mesh.count=blood.mesh.count=0
  if(g.relic&&g.p){
   const {x,z}=g.p
   for(let i=0;i<3;i++){
    const a=t*1.97+i*TAU/3
    swords.add(x+.852*sin(a),.62+.27*sin(a+t),z+.852*cos(a),.34,a,.21,.58)
   }
  }
  for(const q of g.shots)arrows.add(q.x,1.11,q.z,0,q.a,0,g.relic?1.41:1.08)
  for(const b of g.bombs)blood.add(b.x,.19+.08*sin(t*13.),b.z,0,3*t,.08*sin(t*8),.91+b.f*.74)
  for(const q of g.fx){
   if(q.kind==='star'){
    const large=q.r>3
    if(large){
     for(let i=0;i<16;i++){
      const a=i*TAU/16,d=q.r*.91
      const y=max(.08,(.72-q.f)*14)
      swords.add(q.x+sin(a)*d,y,q.z+cos(a)*d,.24,a,.1,1.26*(1.-smoothFade(q.f)))
     }
    }else swords.add(q.x,max(.09,(.42-q.f)*12),q.z,.09,.17,.07,1.56*(1.-smoothFade(q.f)))
   }
  }
  for(const group of [swords,arrows,blood])group.mesh.instanceMatrix.needsUpdate=true
 }
}
const smoothFade=n=>clamp((n-.68)*3.125)
function moteCloud(scene,clock,theme,lite){
 const cap=lite?1000:2560,ambient=lite?184:530
 const rng=random(1964)
 const bits=Array.from({length:cap},()=>[rng(),rng(),rng(),rng()])
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
 const val=new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('shine',val)
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{tint:{value:new T.Color(({snow:0xdbf7ff,jade:0x80f4d7,sea:0x79fcff,night:0xc2adff,maple:0xffaf33,fire:0xff6013})[theme]||0xffc453)}},
  vertexShader:`attribute vec3 shine;varying vec2 lum;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(shine.x*25./max(1.,-p.z),1.,55.);
    lum=shine.yz;
   }`,
  fragmentShader:`varying vec2 lum;
   uniform vec3 tint;
   void main(){
    vec2 d=2.*gl_PointCoord-1.;
    float f=length(d);
    vec3 color=lum.y<.5?tint:lum.y<1.5?vec3(1.,.21,.034):lum.y<2.5?vec3(.91,.86,.47):vec3(.18,.91,1.);
    float shape=(exp(-f*4.77)+.16*exp(-13.*min(abs(d.x),abs(d.y)))*(1.-f))*(1.-smoothstep(.39,.93,f));
    gl_FragColor=vec4(color*lum.x,shape);
    #include <colorspace_fragment>
   }`})
 const points=new T.Points(geo,mat)
 points.renderOrder=7;points.frustumCulled=false;scene.add(points)
 return g=>{
  const t=clock.value,fall=theme==='snow'||theme==='maple'
  let idx=0
  function emit(x,y,z,r,p,c){
   if(idx>=cap)return
   pos.setXYZ(idx,x,y,z);val.setXYZ(idx,r,p,c);idx++
  }
  for(let j=0;j<ambient;j++){
   const [a,b,c,d]=bits[j],s=t*(.5+d)
   const y=((b*15+s)%15)
   emit((a-.5)*48+sin(t*1.21+b*43)*1.1,fall?15-y:y,c*47-31,.96+d*7,.54+d*.63,c<.34?1:0)
  }
  for(const v of g.fx){
   const {r,f,x,z,kind}=v
   const red=kind==='blast',spark=kind==='hit',wave=kind==='clean',blade=kind==='slash'
   const total=wave||blade?110:red?34:15
   for(let i=0;i<total;i++){
    const [a,b,c,d]=bits[ambient+i]
    const h=a*TAU+(x+z)*.34,A=blade?v.a+(a-.5)*3.35:h
    const dist=wave?r*f:blade?r*(.39+.59*f)*(.75+.24*d):r*(.21+.94*f)*(.41+d*.81)
    const y=blade?.55+c*1.24:spark?.78+.71*d:.018+sin(f*PI)*(.27+r*(wave?.12:1.44)*c)
    emit(x+dist*sin(A),y,z+dist*cos(A),4.7+c*9.4,1.7*(1.-f)*.73,red?1:blade&&!g.relic?3:2)
   }
  }
  for(const v of g.bombs){
   for(let i=0;i<9;i++){
    const a=TAU*i/9+t*2.7
    emit(v.x+.32*sin(a),((i*.178+t*1.54)%1),v.z+.32*cos(a),7,1.35,1)
   }
  }
  geo.setDrawRange(0,idx);pos.needsUpdate=val.needsUpdate=true
 }
}
function pointers(scene){
 const target=new Batch()
 for(const d of [-1,1]){
  target.rod([0,0,0],[d*.28,.26,0],.055,.067,0xfffbd9,4)
  target.rod([0,.14,0],[d*.32,.414,0],.067,.041,0xff3c21,4)
 }
 const pointer=target.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthTest:false}))
 pointer.renderOrder=13;pointer.material.transparent=true;pointer.material.depthWrite=false;scene.add(pointer)
 return (u,y,s,clock)=>{
  pointer.visible=!!u
  if(u){
   pointer.position.set(u.x,y+2.092*s+.29+.076*sin(clock*8),u.z)
   pointer.rotation.x=-.453
  }
 }
}
export function battleFX(scene,clock,site,lite){
 const ground=sheets(scene,clock,false),shine=sheets(scene,clock,true)
 const pointer=pointers(scene),rain=ribbons(scene,clock),glitter=moteCloud(scene,clock,site.theme,lite)
 return (g,march)=>{
  ground.clear();shine.clear();pointer(null)
  const t=clock.value,p=g.p
  for(const v of g.pools)ground.patch(v.x,.008,v.z,v.r*1.19,v.r*1.19,0,0)
  function shadow(x,z,r){
   ground.patch(x,.014,z,r*.91,r*.72,0,1,.78)
   ground.patch(x-.38*r,.014,z+.43*r,r*.53,r*1.32,-.61,1,.46)
  }
  march(g,(u,y,s,k)=>{
   shadow(u.x,u.z,s)
   if(g.target===u.id){
    ground.patch(u.x,.027,u.z,s*1.1,s*1.1,0,4)
    pointer(u,y,s,t)
   }
   if(k==='guard'&&u.attack>.03){
    shine.patch(u.x,.96,u.z,.94,1.46,u.a,1,1-u.attack*.61,0)
   }
  })
  for(const b of g.bombs)ground.patch(b.x,.02,b.z,b.r,b.r,0,2,b.f)
  if(p){
   shadow(p.x,p.z,1.2)
   ground.patch(p.x,.04,p.z,1.22,1.22,p.a,3)
   shine.patch(p.x,.06,p.z,2.03,2.03,p.a,5,g.relic?.54:.32)
   if(p.dash>.01)shine.patch(p.x-1.15*sin(p.a),.34,p.z-1.15*cos(p.a),1.17,3.08,p.a,3,p.dash,g.relic)
   if(p.ward>.025)shine.patch(p.x,.17,p.z,1.36,1.36,0,4,min(1,p.ward*2))
  }
  for(const q of g.shots)shine.patch(q.x-.73*sin(q.a),1.12,q.z-.73*cos(q.a),.57,1.82,q.a,3,1,g.relic)
  for(const q of g.fx){
   const {x,z,r,a,f,kind}=q
   if(kind==='slash')shine.patch(x,1.09,z,r,r,a,1,f,g.relic)
   else if(kind==='blast')shine.patch(x,.21,z,r,r,0,0,f)
   else if(kind==='clean'||kind==='star')shine.patch(x,.21,z,r,r,0,2,f)
   else if(kind==='hit')shine.patch(x,1.14,z,r,r,0,5,(1-f)*4)
  }
  ground.commit();shine.commit()
  rain(g);glitter(g)
 }
}
