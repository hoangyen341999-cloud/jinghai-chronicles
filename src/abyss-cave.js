import * as T from 'three'
import {random,TAU} from './atlas.js'
import {Batch} from './craft.js'
import {paint} from './sword-garden.js'

const {PI,sin,cos}=Math
const gold=0xffbf5f,rock=0x272235,sides=[-1,1]
const noise=`
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
            mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
float rock(vec2 p){return .56*noise(p)+.26*noise(p*2.12)+.12*noise(p*4.32)+.06*noise(p*9.1);}
`
function surface(clock,shade){
 return new T.ShaderMaterial({uniforms:{t:clock,palette:clock.palette},side:T.DoubleSide,vertexShader:`
 varying vec3 v;
 void main(){
  v=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,fragmentShader:`
 varying vec3 v;
 uniform float t,palette;
 ${noise}
 void main(){
  vec3 col;
  ${shade}
  if(palette>.5&&palette<1.5)col=col.bgr*vec3(.75,.94,1.14)+vec3(.016,.44,0.)*col.r;
  if(palette>1.5&&palette<2.5)col=vec3(col.r*.52+col.g*.26,col.g*.91+col.r*.14,col.r*.39+col.b+col.g*.49);
  if(palette>2.5)col=vec3(col.r*.55+col.b*.25,col.g*.51,col.b+.91*col.r);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`})
}
function seal(ground){
 return paint(1536,1536,c=>{
  c.translate(768,768)
  const stroke=(r,w,color)=>{
   c.strokeStyle=color;c.lineWidth=w;c.beginPath()
   c.arc(0,0,r,0,TAU);c.stroke()
  }
  const copper=ground?'#d9854866':'#ffb453',pale=ground?'#ffd379cc':'#ffecb7'
  for(const [r,w] of [[754,6],[739,2],[706,3],[681,1],[598,4],[589,2],[556,5],[487,1],[401,3],[306,3]])stroke(r,w,w===6?pale:copper)
  const rays=(n,r,h,w,k)=>{
   c.fillStyle=k
   for(let i=0;i<n;i++){
    c.fillRect(-w/2,r,w,i%3===0?h:h*.55);c.rotate(TAU/n)
   }
  }
  rays(288,711,23,3,pale);rays(216,563,19,3,copper)
  for(let i=0;i<24;i++){
   c.rotate(TAU/24)
   c.save();c.translate(0,-647);c.rotate(PI*.25)
   c.lineWidth=3;c.strokeStyle=copper;c.strokeRect(-29,-29,58,58)
   c.fillStyle=i%3?pale:copper;c.fillRect(-11,-11,22,22)
   c.restore()
   for(const d of sides)for(let j=0;j<3;j++){
    c.fillStyle=copper
    c.fillRect(d*(44+j*9),-650+j*15,15*d,5)
   }
   c.beginPath();c.moveTo(0,551);c.lineTo(140,363);c.lineTo(0,134)
   c.lineTo(-140,363);c.closePath();c.strokeStyle=copper;c.stroke()
  }
  if(ground){
   stroke(674,3,pale)
   for(let i=0;i<48;i++){
    c.rotate(TAU/48);c.fillStyle='#ffbf6630';c.fillRect(-1,84,2,492)
   }
  }
 })
}
function chamber(scene,clock,aura){
 const b=new Batch(),g=new Batch(),rnd=random(133)
 for(const d of sides){
  for(let i=0;i<76;i++){
   const x=d*(8+rnd()*27),z=6-rnd()*41
   if(z>-4&&Math.abs(x)<9.1)continue
   const h=rnd()**1.8*(Math.abs(x)*.84)+1
   const r=.52+1.55*rnd()
   const k=[0x241c31,0x423046,0x281a2c,0x3d2735][i%4]
   b.rod([x,-2,z],[x+d*h*.18,h,z],r*1.2,r*.82,k,6)
   b.rod([x+d*h*.18,h,z],[x+d*h*.23,h+1.41*r,z],r*.88,r*.1,k,6)
   for(let j=0;j<3;j++){
    const l=x+r*rnd()*d
    b.rod([l,-3,z+r],[l+d*h*.14,h*.65,z+r],r*.47,r*.11,rock,5)
   }
  }
  for(let i=0;i<68;i++){
   const x=d*(2+32*rnd()),z=-6-rnd()*42
   b.rod([x,31,z],[x*.87,22-rnd()*10,z],1.76+2.4*rnd(),0,rock,6)
   b.rod([x,-4,-39-rnd()*7],[x,5+rnd()*10,-42],3,.28,rock,5)
  }
  // Seal columns and suspended chains arch over the fissure.
  for(let i=0;i<3;i++){
   const x=(9.3+3*i)*d,z=-6.3-i*7,h=7.8+i*3
   b.pole(x,-3,z,h+3,.78,rock,.59,8)
   for(let j=0;j<4;j++){
    b.pole(x,h-j*.24,z,.17,.91-j*.075,0x604151,.88-j*.075,8)
    g.pole(x,h-j*.24,z,.035,.93-j*.075,gold,.93-j*.075,8)
   }
   g.rod([x,h+.31,z],[x,h+1.83,z],.2,.01,gold)
   aura(scene,x,h+.66,z,5.9,0xff590b,.77)
   const n=15+i*6
   const cable=a=>[x*(1-a)+d*3.28*a,h*(1-a)+3.1*a-sin(a*PI)*2.36,z*(1-a)-11*a]
   for(let j=0;j<n;j++){
    const a=(j+.5)/n
    const link=Array.from({length:11},(_,k)=>{
     const p=cable(a+.84*cos(TAU*k/10)/n),r=sin(TAU*k/10)*.162
     if(j%2)p[2]+=r
     else{p[1]+=r;p[0]-=d*r*.62}
     return p
    })
    b.path(link,.058,0x835456,5)
    if(!(j%4))g.ball(...cable(a),.076,.073,.073,gold,5,3)
   }
  }
 }
 const mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:8})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=position;')
  s.fragmentShader='varying vec3 p;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 uvRock=vec2(p.x+p.z*.51,p.y*.48+p.z*.17);
  float fault=rock(uvRock*1.53);
  diffuseColor.rgb*=.46+fault*1.21;
  totalEmissiveRadiance+=vec3(1.,.086,.002)*exp(-.68*max(p.y+1.,0.))*(.52+fault);
  totalEmissiveRadiance+=vec3(.87,.08,.003)*smoothstep(.693,.799,fault)*exp(-.18*max(p.y+1.,0.));`)
 }
 scene.add(b.mesh(mat),g.mesh(new T.MeshBasicMaterial({vertexColors:true})))
 for(const d of sides)for(let i=0;i<4;i++){
  const falls=new T.Mesh(new T.PlaneGeometry(1.58+1.9*rnd(),62),surface(clock,`
   vec2 p=vec2(v.x*4.,v.y*.31+t*2.4);
   float u=rock(p+vec2(.35*noise(p*.42),0.));
   col=mix(vec3(.39,.015,.006),vec3(1.,.64,.095),smoothstep(.19,.76,u));
   col=mix(col*vec3(.88,.41,.36),vec3(.14,.039,.066),smoothstep(6.,16.,v.y));
  `))
  falls.position.set(d*(8.65+i*3.45),11,-24-i*2.5)
  scene.add(falls)
  aura(scene,falls.position.x,3,falls.position.z+1,19,0xff6119,1.03)
 }
}
function dust(scene,clock){
 const rnd=random(811),a=[]
 for(let j=0;j<1140;j++)a.push(rnd()*43-21,rnd()*22-2.1,rnd()*32-22)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 const m=new T.ShaderMaterial({uniforms:{t:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float t;varying float w;
 void main(){
  vec3 p=position;
  w=fract(p.x*16.);
  p.y=mod(p.y+t*(.46+w*.88)+2.,22.)-2.;
  p.x+=sin(p.y*.67+p.z)*.52;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((4.+w*63.)/max(.34,-eye.z),1.,13.);
 }`,fragmentShader:`varying float w;void main(){
  float d=length(gl_PointCoord-vec2(.5));
  gl_FragColor=vec4(1.,.38+.48*w,.27,(1.-smoothstep(.11,.46,d))*(.41+.39*w));
 }`})
 const sparks=new T.Points(geo,m);sparks.frustumCulled=false;scene.add(sparks)
}
export function cavern(scene,clock,aura){
 const flares=[]
 const glow=aura
 aura=(...args)=>{const f=glow(...args);flares.push([f,f.material.color.clone()]);return f}
 clock.palette={value:0}
 scene.fog=new T.FogExp2(0x562745,.023)
 const sky=new T.Mesh(new T.SphereGeometry(120,28,16),surface(clock,`
  vec3 p=normalize(v-cameraPosition);
  float vCloud=rock(vec2(p.x*6.+t*.025,p.y*8.));
  float s=clamp(p.y*1.74+.24*vCloud,0.,1.);
  col=mix(vec3(.48,.074,.036),vec3(.014,.008,.046),s)*(.63+vCloud);
  col+=vec3(1.,.29,.04)*exp(-7.9*length(p.xy-vec2(0.,.19)));
 `))
 scene.add(sky)
 const magma=new T.Mesh(new T.PlaneGeometry(120,121),surface(clock,`
  vec2 p=v.xz*.65;
  float q=rock(p+vec2(.16*t,.35*t));
  float a=rock(p*1.61+vec2(q*2.,t*.27));
  float cracks=smoothstep(.22,.44,a)*(1.-smoothstep(.48,.54,a));
  col=mix(vec3(.084,.004,.011),vec3(1.,.155,.007),cracks+smoothstep(.28,.87,q));
  col+=vec3(1.,.64,.097)*smoothstep(.65,.86,q);
 `))
 magma.rotation.x=-PI/2;magma.position.y=-1.57;scene.add(magma)
 chamber(scene,clock,aura)
 const ring=new T.Mesh(new T.PlaneGeometry(17.9,17.9),new T.MeshBasicMaterial({map:seal(false),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
 ring.position.set(0,4.31,-17.8);scene.add(ring)
 aura(scene,0,4.31,-18,33,0xff6825,.78)
 for(const i of sides){
  aura(scene,i*6,.08,-6.91,14,0xf83908,.93)
  aura(scene,i*8,-.68,1,11,0xff5611,.92)
 }
 const stone=new T.Mesh(new T.CircleGeometry(6.65,128),surface(clock,`
  vec2 p=v.xz;
  float r=length(p*vec2(1.,1.34));
  float n=rock(p*2.62)+.14*noise(p*124.);
  float line=abs(fract((n*.3+rock(p*1.38))*5.)-.5);
  vec3 base=vec3(.018,.024,.055)*(.61+n*.81);
  float wet=pow(.64+.61*n,4.)+smoothstep(.444,.5,line)*.27;
  col=base;
  col+=vec3(.21,.031,.009)*wet*pow(r/6.65,5.);
  col+=vec3(.038,.082,.127)*wet*exp(-2.*abs(p.x-.28*n))*smoothstep(-2.,3.,p.y);
  float gleam=abs(p.x)-2.97+.37*(n-.46);
  col+=vec3(.49,.071,.008)*exp(-abs(gleam)*1.16)*(1.-smoothstep(-5.,1.,p.y))*(.29+.17*sin(t+gleam))*wet;
  col+=vec3(.42,.147,.039)*smoothstep(.988,1.,fract(r*1.03));
  col+=vec3(.086,.057,.024)*smoothstep(.992,1.,fract(atan(p.y*1.34,p.x)*4.457));
 `))
 stone.rotation.x=-PI/2;stone.scale.y=1/1.34;scene.add(stone)
 const base=new T.Mesh(new T.CylinderGeometry(6.65,6.88,2,64),new T.MeshPhongMaterial({color:0x6b3443}))
 base.position.y=-1.007;base.scale.z=1/1.34;scene.add(base)
 const rimStone=new Batch(),rimLight=new Batch()
 for(let j=0;j<56;j++){
  const a=TAU*j/56
  rimStone.pivot(6.63*sin(a),0,6.63*cos(a),a)
  rimStone.cub(0,-.93,0,.72,1.82,.22,0x392835)
  rimLight.pivot(6.71*sin(a),0,6.71*cos(a),a)
  for(const d of sides){
   rimLight.rod([0,-.59,.05],[.22*d,-.93,.05],.018,.012,gold,4)
   rimLight.rod([0,-1.27,.05],[.22*d,-.93,.05],.018,.012,gold,4)
  }
 }
 rimStone.pivot();rimLight.pivot()
 for(const y of [-.11,-.26,-1.38]){
  rimStone.pole(0,y,0,.074,6.79,0x95614c,6.79,112)
  rimLight.pole(0,y-.03,0,.017,6.782,0xe38e52,6.782,112)
 }
 const bevel=rimStone.mesh(),trim=rimLight.mesh(new T.MeshBasicMaterial({vertexColors:true}))
 bevel.scale.z=trim.scale.z=1/1.34;scene.add(bevel,trim)
 const mark=new T.Mesh(new T.PlaneGeometry(13.3,13.3/1.34),new T.MeshBasicMaterial({color:0xffddab,map:seal(true),transparent:true,opacity:.85,depthWrite:false}))
 mark.position.y=.013;mark.rotation.x=-PI/2;scene.add(mark)
 dust(scene,clock)
 const sun=new T.DirectionalLight(0xffbe8d,2.32)
 sun.position.set(-4,8,6)
 const rim=new T.DirectionalLight(0x82dcff,3.58)
 rim.position.set(5,3,-2)
 const stronger=new T.PointLight(0xff4817,136,23)
 stronger.position.set(0,.17,-5)
 scene.add(sun,rim,stronger,new T.HemisphereLight(0xffd4bc,0x9b585c,1.39))
 let last=-1
 const hues=[0xff4817,0x37cdff,0xffac3d,0xbb5dff]
 return (g,t)=>{
  const i=g.boss||0
  if(last!==i){
   clock.palette.value=last=i
   for(const [f,c] of flares)if(i)f.material.color.setHex(hues[i]);else f.material.color.copy(c)
   scene.fog.color.setHex([0x562745,0x1a4371,0x423766,0x3c1b61][i])
   sun.color.setHex([0xffbe8d,0xb0f4ff,0xffdc93,0xe0bfff][i])
   rim.color.setHex([0x82dcff,0x6b92ff,0xb599ff,0xfa9afc][i])
   stronger.color.setHex(hues[i])
  }
  ring.rotation.z=t*.062
  ring.material.color.setHex(i?hues[i]:[0xffffff,0xff946f,0xff76cf][g.phase])
  ring.material.opacity=g.done==='win'?.18:.9
  stronger.intensity=(163+28*sin(t*7.1)+g.phase*35)*(i?.61:1)
 }
}
