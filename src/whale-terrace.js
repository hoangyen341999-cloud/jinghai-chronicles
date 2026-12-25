import * as T from 'three'
import {TAU,clamp,random,mix} from './atlas.js'

const {PI,sin,cos}=Math
const copper=0xc8813f,cream=0xffdfa1,bronze=0x603824,slate=0x394d54
export function bank(x){
 const t=clamp((x+2.45+.26*.38)/9.1,.001,.999)
 return .26+1.68*Math.pow(sin(PI*t),.6)
}

// Each vault has a real intrados, alternating cut stones and a recessed back.
// Cross-sections follow the local deck and bend round the island on both sides.
export function arcade(b,crest,spray){
 const seeded=random(20250)
 const blocks=[0xcbae77,0xeed791,0xd6b880,0xeac693,0xffe7ae]
 for(const side of [-1,1]){
  const at=(x,h,d=0)=>[x,crest(x)+h,side*(bank(x)+d)]
  for(let j=0;j<10;j++){
   const x=-1.743+j*.819,r=.308,h=-.609
   const arch=(t,radius,depth)=>at(x-radius*cos(t*PI),h+radius*sin(t*PI),depth)
   const stone=0x9a8d6d
   const fill=(a,z)=>b.tile(at(a,h,.235),at(z,h,.235),at(z,-.121,.235),at(a,-.121,.235),stone)
   fill(x-.41,x-r);fill(x+r,x+.41)
   for(let k=0;k<11;k++){
    const u=k/11,v=(k+1)/11,cut=(v-u)*.032
    const archTop=t=>at(x-r*cos(t*PI),-.121,.235)
    b.tile(arch(u,r,.235),arch(v,r,.235),archTop(v),archTop(u),stone)
    b.tile(arch(u,r,.243),arch(v,r,.243),arch(v,r,-.215),arch(u,r,-.215),slate,undefined,.641+.236*cos(2*PI*u))
    const key=k===5,outer=key?r+.133:r+.085,d=key?.278:.26
    b.tile(arch(u+cut,r,d),arch(v-cut,r,d),arch(v-cut,outer,d),arch(u+cut,outer,d),blocks[(j+2*k)%5])
   }
   // Dark, recessed backing and low sill behind the curved arch.
   b.tile(at(x-r,-1.114,-.163),at(x+r,-1.114,-.163),at(x+r,-.259,-.163),at(x-r,-.259,-.163),0x294350)
   for(const sign of [-1,1]){
    const a=x+r*sign,m=x+.407*sign
    b.tile(at(a,-1.079,.251),at(m,-1.079,.251),at(m,h,.251),at(a,h,.251),blocks[(j+1)%5])
    b.tile(at(a,-1.079,-.181),at(a,-1.079,.251),at(a,h,.251),at(a,h,-.181),0x6e6950)
   }
   const x0=x-.41,x1=x+.41
   b.tile(at(x0,-.168,.268),at(x1,-.168,.268),at(x1,-.053,.268),at(x0,-.053,.268),0xe0bc79)
   b.tile(at(x0,-.053,.268),at(x1,-.053,.268),at(x1,-.053,-.09),at(x0,-.053,-.09),0xffe2a6)
   b.rod(at(x0,-.159,.27),at(x1,-.159,.27),.028,.028,0xb77838,5,false)
   // A stepped plinth bears the arcade. Its inner edge penetrates the
   // tapered back rather than hanging above it when viewed from below.
   b.tile(at(x0,-1.024,.279),at(x1,-1.024,.279),at(x1,-1.077,-.52),at(x0,-1.077,-.52),0x958255)
   b.tile(at(x0,-1.024,.279),at(x1,-1.024,.279),at(x1,-1.105,.273),at(x0,-1.105,.273),0x755d3b)
   b.tile(at(x0,-1.105,.273),at(x1,-1.105,.273),at(x1,-1.284,-.772),at(x0,-1.284,-.772),0x445656)
   const [px,py,pz]=at(x0,-1.091,.211)
   b.pole(px,py,pz,.475,.127,0xc29a5e,.096,6)
   b.pole(px,py+.449,pz,.066,.147,0xffdd90,.128,6)
   b.pole(px,py,pz,.075,.158,slate,.139,6)
   if(j%3!==2){
    for(const t of [0,1]){
     const [u,v,w]=at(mix(x0,x1,t),-.077,.166)
     b.pole(u,v,w,.259,.043,0xf1ce86,.045,5)
     b.ball(u,v+.259,w,.055,.06,.055,cream,5,3)
    }
    b.rod(at(x0,.118,.165),at(x1,.118,.165),.029,.029,0xffc06b,5,false)
   }
   for(let k=0;k<8;k++)spray(...at(x0+.037*k,-1.122,.319),.149+k*.019,k%3===0)
   for(let k=0;k<12;k++){
    const t=k/11,xx=x0+seeded()*.13-.059
    spray(...at(xx,-t*(j%2?.93:.67),.331+.059*sin(12*t)),.19+seeded()*.119,k%3===0,j%3!==0&&k%2===0)
   }
  }
 }
}

// A single pass carries water spray, lantern halos and tiny fireflies.
// Supplying the spring itself as the particle's initial position keeps the
// accelerated arc attached to its waterfall, even when the whale banks.
export function motes(){
 const seed=random(40851),points=[],phase=[]
 const emit=(x,y,z,k,r)=>{
  points.push(x,y,z);phase.push(k,r,seed(),seed())
 }
 function spray(x,y,z,h){
  for(let i=0;i<90;i++)emit(x+.58*(seed()-.5),y,z+.13*(seed()-.5),h*(.62+.53*seed()),.31+.89*seed())
 }
 function lamp(x,y,z,r){emit(x,y,z,-1,r)}
 function fireflies(){
  for(let i=0;i<129;i++)emit(-2.38+seed()*8.38,2.14+2.46*seed(),(seed()-.5)*4,0,.46+seed()*.84)
 }
 function create(t,night){
  fireflies()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,4))
  geo.computeBoundingSphere();geo.boundingSphere.radius+=6
  const mat=new T.ShaderMaterial({
   uniforms:{t,night},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`
    uniform float t;uniform float night;attribute vec4 phase;
    varying vec4 glow;
    void main(){
     float seed=phase.w*6.283;
     vec3 p=position;
     float size=phase.y*55.;
     if(phase.x>0.){
      float f=fract(phase.z+t*(.53+.18*phase.y)),h=f*f;
      float jitter=phase.w-.5;
      p.x+=h*(1.04+jitter*.606)+.06*sin(seed+t*2.9);
      p.y-=phase.x*h;
      p.z+=sign(p.z)*(1.74*f-.62*h+h*jitter*.62+.115*sin(5.*f+seed));
      glow=vec4(mix(vec3(.71,.92,1.),vec3(.27,.79,1.),night),.93*sin(f*3.142));
      size*=.81+f*.39;
     }else if(phase.x<0.){
      size*=983.;
      glow=vec4(1.,.38,.052,(.087+.605*night)*(.897+.103*sin(seed+t*3.4)));
     }else{
      p+=vec3(.27*sin(t+seed),.231*cos(1.31*t+seed),.196*sin(.69*t+seed));
      float pulse=.5+.5*cos(6.283*phase.z+2.3*t);
      glow=vec4(1.,.67,.147,(.16+.816*night)*pulse*pulse);
      size*=1.26;
     }
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_PointSize=clamp(size/max(2.,-v.z),1.,74.);
     gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    varying vec4 glow;
    void main(){
     float fade=max(.0,1.-length(gl_PointCoord*2.-1.));
     gl_FragColor=vec4(glow.rgb,glow.a*fade*fade);
    }`
  })
  return new T.Points(geo,mat)
 }
 return {spray,lamp,create}
}
export function lights(b,lit,fx){
 function lantern(x,y,z,r){
  b.pole(x,y-r*1.29,z,r*2.44,r*.58,bronze,.67*r,7)
  lit.ball(x,y,z,r,r*1.03,r,0xff732a,8,4)
  b.pole(x,y-r*2.05,z,.83*r,.16*r,0xdc4726,.087*r,4)
  b.pole(x,y-r*1.1,z,.18*r,r*.71,cream,.65*r,7)
  b.pole(x,y+r*.93,z,r*.16,r*.66,copper,r*.72,7)
  fx.lamp(x,y,z,r*4.2)
 }
 function line(a,z,n,sag){
  const pos=u=>[mix(a[0],z[0],u),mix(a[1],z[1],u)-4*u*(1-u)*sag,mix(a[2],z[2],u)]
  for(let i=0;i<n*2;i++)b.rod(pos(i/(n*2)),pos((i+1)/(n*2)),.011,.011,bronze,4,false)
  for(let i=1;i<n;i++){
   const [x,y,w]=pos(i/n)
   b.pole(x,y-.085,w,.091,.009,bronze,.009,4)
   lantern(x,y-.152,w,i%2?.076:.061)
  }
 }
 return {lantern,line}
}

// Sweep a warm, lightly scattered beam across the mist. Render just the exit
// surface of the cone to avoid an overbright streak close to the lighthouse.
export function beaconBeam(x,y,z){
 const geometry=new T.CylinderGeometry(.152,1.068,8.69,24,1,true)
 geometry.translate(0,-4.345,0);geometry.rotateZ(-PI/2)
 const night={value:0}
 const mat=new T.ShaderMaterial({
  transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{night},
  vertexShader:`
   varying vec3 ray,axis;
   varying float f;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    axis=normalMatrix*normal;
    ray=eye.xyz;
    f=uv.y;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float night;
   varying vec3 ray,axis;
   varying float f;
   void main(){
    float edge=abs(dot(normalize(ray),normalize(axis)));
    gl_FragColor=vec4(1.,.702,.312,.46*night*f*f*edge*edge);
   }`
 })
 const beam=new T.Mesh(geometry,mat);beam.position.set(x,y,z)
 return {beam,step(t,m){
  beam.visible=m>.1
  beam.rotation.y=t*.59+.018
  night.value=m
 }}
}
