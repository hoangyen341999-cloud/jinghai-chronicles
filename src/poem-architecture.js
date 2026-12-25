import * as T from 'three'
import {Batch,lantern,pavilion,roof,tower} from './craft.js'
const {sin,cos,abs,PI}=Math
const ink=0x293949,gold=0xffcc6a,oak=0x743823,ruby=0xbd351d
const unlit=()=>new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
export function boat(scene,sail,night){
 const b=new Batch(),l=new Batch(),g=new T.Group()
 const hull=(t,s,d)=>[s*(.57+.63*d)*sin(t*PI)**.59,-.21+.88*d+.68*(t*2-1)**4,8*t-4]
 for(let k=0;k<16;k++){
  const a=k/16,c=(k+1)/16
  b.tile(hull(a,-1,1),hull(a,1,1),hull(c,1,1),hull(c,-1,1),0x8d5334)
  for(const s of [-1,1]){
   b.tile(hull(a,s,0),hull(a,s,1),hull(c,s,1),hull(c,s,0),k%2?0x562a22:0x603323)
   for(const h of [.7,1.1])b.rod(hull(a,s,h),hull(c,s,h),.046,.045,h===1.1?gold:oak,4)
  }
 }
 if(sail){
  b.pole(0,.4,.1,8,.084,0x512723,.048)
  const shape=(u,t)=>[(u-.46)*(4.49-t*t*1.97),1.36+t*6.4+u*.28,.21+sin(u*PI)*.86*sin(.5+t*2.5)+.73*u]
  for(let j=0;j<7;j++)for(let k=0;k<12;k++){
   const a=k/12,c=(k+1)/12,h=j/7,H=(j+1)/7
   b.tile(shape(a,h),shape(c,h),shape(c,H),shape(a,H),night?0xce4222:0xffecc4)
   b.rod(shape(a,h),shape(c,h),.032,.032,0x774025,4)
  }
  for(const s of [-1,1])b.rod([0,8.2,.1],[0,1.22,s*3.7],.016,.016,oak,3)
  b.cub(0,1,-1.48,1.65,.75,1.68,oak)
  roof(b,1.37,1.2,1.12,.7,ink,.45)
 }else{
  b.pole(0,.66,1.2,.89,.37,0x8e6235,.19,11)
  b.ball(0,1.63,1.24,.19,.22,.19,0xcd9863)
  b.pole(0,1.76,1.19,.31,.51,0xc59951,.04,16)
  b.rod([.07,1.3,1.31],[.59,1.41,1.83],.14,.098,0x8c562f)
  b.rod([.52,1.32,1.77],[4,2.91,3.45],.043,.017,ink)
  b.rod([4,2.91,3.45],[4,0,3.45],.009,.009,ink,3)
  for(let i=0;i<16;i++){
   const fn=(i,z)=>[cos(i*PI/16)*1.07,.7+sin(i*PI/16)*1.1,z]
   b.tile(fn(i,-2.44),fn(i+1,-2.44),fn(i+1,-.54),fn(i,-.54),i%3?0x936133:0xcb9958)
  }
 }
 b.pole(0,.93,-3,.92,.044,oak)
 l.ball(0,1.72,-3,.15,.22,.15,0xff7424)
 g.add(b.mesh(),l.mesh(unlit()));scene.add(g)
 return g
}
function span(b,z,h,night){
 const arch=(i,d,y)=>[i*17,h*(1-i*i)+y,z+d]
 for(let i=0;i<54;i++){
  const a=i/27-1,c=(i+1)/27-1
  b.tile(arch(a,2,0),arch(c,2,0),arch(c,-2,0),arch(a,-2,0),0xad8970)
  for(const s of [-1,1]){
   b.tile(arch(a,s*2,-1.7),arch(c,s*2,-1.7),arch(c,s*2,0),arch(a,s*2,0),i%2?0x787177:0x827877)
   b.rod(arch(a,2*s,1.04),arch(c,2*s,1.04),.096,.096,ruby)
   if(i%2===0)b.pole(...arch(a,2*s,0),1.14,.119,night?ruby:0xe8ceb0)
   if(i%6===0)lantern(b,...arch(a,s*2,-.68),.87)
  }
 }
}
export function dwellings(scene,tone,seed){
 const {land,id}=tone,b=new Batch(),fire=new Batch()
 const build=(x,z,y,n=0,s=1)=>{
  b.pivot(x,0,z,.16*sin(x))
  b.pole(0,-1,0,y+1,6.5*s,0x445163,5.31*s,11)
  b.cub(0,y,0,9*s,.49,9*s,0xcba879)
  b.cub(0,y+.27,0,9*s,.077,9*s,gold)
  b.pivot(x,y+.33,z,.16*sin(x))
  if(n)tower(b,n,s)
  else pavilion(b,0,s*2.77,s*2.31,s*2.96,land!==2,land===8?0x167474:0x174d54,.65)
  b.pivot()
 }
 if(land===0||land===6||land===4)span(b,land===0?-13:-6,7.6,land===6)
 if(land===0){build(18,-28,2.6,4,.97);build(-13,1,1.6,0,1.08)}
 if(land===4){build(-13,-15,2.6);build(14,-20,1.6);build(21,-26,2.8,3)}
 if(land===7){build(-18,4,3.26,4,1.24);build(19,-11,3.6)}
 if(land===2)build(-17,-27,1.7,0,.96)
 if(land===1)build(-19,-39,12,3,.87)
 if(land===8){
  build(2,-75,12,5,1.49)
  for(const s of [-1,1])for(const [x,z,y,n,k] of [[23,-9,6,3,1.16],[15,-38,12,0,1.35],[31,-62,16,4,1.12],[46,-80,22,5,1]])build(x*s,z,y,n,k)
  for(let r of [22,23.4,25.8]){
   const pt=t=>[2+r*cos(t),27+r*sin(t),-84]
   for(let k=0;k<128;k++){
    const a=2*PI*k/128
    fire.rod(pt(a),pt(a+2*PI/128),.071,.071,gold,4)
    if(k%8===0)fire.ball(...pt(a),.37,.37,.37,0xffefbd,7,4)
   }
  }
 }
 if(land===6){
  for(const s of [-1,1])for(let j=0;j<11;j++){
   const z=22-j*9.5,x=(13+seed()*3)*s,y=2+seed()*1.3
   build(x,z,y,j%4===1?3:0,1.03)
   for(let m=-2;m<=2;m++){
    fire.ball(x+m*1.3,y+2,z+3.34,.43,.77,.26,0xff9a38,6,4)
    b.pole(x+m*1.3,y+1.1,z+3.65,2,.052,oak)
   }
  }
  build(-2,-77,3,6,1.48)
  for(let k=0;k<9;k++){
   const z=19-k*10
   for(let j=0;j<21;j++){
    const x=1.34*(j-10),Y=14+k*1.7+x*x*.017
    b.rod([x,Y,z],[x+1.35,14+k*1.7+(x+1.34)**2*.017,z],.027,.027,oak)
    lantern(b,x,Y-.59,z,1.21);fire.ball(x,Y-.62,z+.26,.23,.25,.093,j%3?0xff6320:0xffce55,8,6)
   }
  }
 }
 if(land===3)for(let i=0;i<12;i++){
  const x=-63+i*10,z=-38-sin(i*.74)*13
  if(id===27){
   b.pole(x,0,z,3,4.1,0xf1dcab,4.1,14)
   b.pole(x,3,z,2.2,4.17,0xffe8bb,1.14,16)
   for(let h of [1,2.5])b.pole(x,h,z,.17,4.16,0x367385,4.16,16)
   b.cub(x,1,z+4,1.31,2,.42,0xb75829)
  }else{
   b.cub(x,1,z,11,5,7,0x9a5c33)
   if(i%3===0){
    b.cub(x,4,z,6,11,6,0x935230)
    for(let j=-2;j<=2;j++)for(const s of [-1,1])b.cub(x+j*1.25,10,z+s*2.6,.7,1,.87,0xad6032)
    for(let j=-1;j<=1;j++)b.cub(x+j*1.54,7,z+3.01,.58,1.2,.09,0x38172b)
   }
  }
 }
 if(b.pos.length)scene.add(b.mesh());if(fire.pos.length)scene.add(fire.mesh(unlit()))
}
export function cranes(scene,land){
 const flight=new T.Group();scene.add(flight)
 const birds=[],colors=land===0||land===5||land===8?[0xfaf8eb,0x26313c]:[0x23242e,0x191722]
 for(let i=0;i<10;i++){
  const g=new T.Group(),body=new Batch(),wings=[]
  body.ball(0,0,0,.15,.17,.49,colors[0],9,6)
  body.path([[0,0,.36],[0,.15,.5],[0,.26,1.13]],.062,colors[0])
  body.ball(0,.255,1.13,.089,.086,.158,0x9b3c23)
  body.rod([0,.25,1.18],[0,.238,1.54],.055,.003,colors[1])
  for(const d of [-1,1]){
   body.rod([d*.064,-.07,-.28],[d*.057,-.12,-1.1],.028,.013,colors[1])
   const b=new Batch()
   for(let k=0;k<12;k++){
    const x=1.5*k/12,y=sin(k*.29)*.32
    b.tile([x,y,.31-x*.27],[x+.136,y,.3-x*.27],[x+.27,y-.061,-.47-.026*k],[x+.064,y-.014,-.53],k>8?colors[1]:colors[0])
   }
   const wing=b.mesh();wing.scale.x=d;g.add(wing);wings.push(wing)
  }
  g.add(body.mesh());g.scale.setScalar(i<3?.76:.48);flight.add(g);birds.push([g,wings])
 }
 return (t,progress,z)=>{
  flight.position.set(sin(t*.17)*16,8+progress*8+sin(t*.3)*1.2,z-26)
  flight.rotation.y=PI+sin(t*.13)*.45
  birds.forEach(([g,w],i)=>{
   g.position.set((i%2?1:-1)*i*1.4,sin(t+i)*.45+i*.27,i*.66)
   g.rotation.z=sin(t*.5+i)*.13
   for(let j=0;j<2;j++)w[j].rotation.z=(j?1:-1)*(.21+sin(t*4.2+i*1.3)*.55)
  })
 }
}
