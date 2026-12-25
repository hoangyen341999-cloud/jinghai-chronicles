import * as T from 'three'
import {kittenTail} from './kitten-tail.js'
import {Batch} from './craft.js'
import {clamp,mix,TAU} from './atlas.js'
export {skiff} from './voyage-boat.js'

const {sin,cos,PI,max,min,abs,exp,sqrt}=Math
const white=0xfff5e8,tip=0xfffcf6,warm=0xf6e3c9,dark=0x372333,gold=0xffb841,red=0xd84126
const sides=[-1,1]
const tint=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),clamp(f))

// Revolve curved cross sections, with shared normals all the way around each seam.
// A section is [height, horizontal radius, depth radius, centre z, centre x].
function loft(b,sections,k,n=24,detail=2){
 const start=b.pos.length/3,m=(sections.length-1)*detail
 const blend=(p,q,r,s,u)=>q+.5*u*((r-p)+u*((2*p-5*q+4*r-s)+u*(3*(q-r)+s-p)))
 for(let j=0;j<=m;j++){
  const f=min(j/detail,sections.length-1),v=min(sections.length-2,Math.floor(f))
  const row=sections[v].map((q,i)=>blend(sections[max(0,v-1)][i],q,sections[v+1][i],sections[min(v+2,sections.length-1)][i],f-v))
  const [y,w,d,z=0,x=0]=row
  for(let i=0;i<n;i++){
   const u=i*TAU/n,c=cos(u),s=sin(u)
   const col=typeof k==='function'?k(s,c,f,y):k
   const a=b.dot(x+w*s,y,z+d*c,col)
   if(j){
    const l=a-n,r=start+(j-1)*n+(i+1)%n
    b.ix.push(l,r,a,r,r+n,a)
   }
  }
 }
}
function tapered(b,points,r0,r1,k,n=5){
 const axis=new T.Vector3(0,0,1),start=new T.Vector3(),end=new T.Vector3()
 const dir=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
 for(let j=0;j<points.length;j++){
  start.fromArray(points[max(0,j-1)])
  end.fromArray(points[min(points.length-1,j+1)])
  dir.subVectors(end,start).normalize()
  u.crossVectors(dir,axis).normalize()
  v.crossVectors(dir,u)
  const [x,y,z]=points[j],r=mix(r0,r1,j/(points.length-1))
  for(let i=0;i<n;i++){
   const a=cos(i*TAU/n)*r,d=sin(i*TAU/n)*r
   const idx=b.dot(x+a*u.x+d*v.x,y+a*u.y+d*v.y,z+a*u.z+d*v.z,k)
   if(j){
    const l=idx-n,h=i===n-1?l+1-n:l+1
    b.ix.push(l,h,idx,h,h+n,idx)
   }
  }
 }
}
function earshell(s){
 const ear=new Batch()
 // A folded concha. Pale outer fur forms an uninterrupted soft rim.
 const profile=[
  [-.029,.033,.018,.002,0],
  [-.002,.063,.038,.005,0],
  [.031,.059,.036,.004,.012*s],
  [.066,.041,.025,.005,.027*s],
  [.098,.022,.015,.006,.039*s],
  [.115,.009,.008,.009,.045*s],
  [.119,.001,.001,.009,.046*s]
 ]
 loft(ear,profile,(x,z,f)=>{
  const cheek=clamp((-z-.36)*5)*clamp((f-.74)*4)*clamp((4.8-f)*2.5)
  return tint(white,tint(0xf6b498,0xb84746,(-z-.51)*.98+f*.04),cheek)
 },26,3)
 return ear.mesh()
}
function iris(){
 // A single convex cornea. Concentric colour bands meet without intersections.
 const b=new Batch(),n=38
 for(const f of [0,.23,.54,.569,.586,.69,.76,.81,.85,.89,.91,.95,1,1.06]){
  for(let j=0;j<n;j++){
   const s=sin(j*TAU/n),c=cos(j*TAU/n),p=clamp((.91-f)/.34)
   const x=f*s,y=f*c*(1+.08*p)+.098*p
   const sea=tint(0x173450,0x6bdcbe,clamp(.21-.74*y)**1.8)
   const iris=sea.multiplyScalar(.82+.09*sin(31*j)+.13*cos(16*j))
   const color=f<.58?tint(0x0e1624,0x233a4c,y*.66+.15):f<.9?iris:dark
   const a=b.dot(x*.0305,y*.034,-.014+.014*(x*x+y*y),color)
   if(f>0){
    const l=a-n,r=j===n-1?l+1-n:l+1
    b.ix.push(l,a,r,a,r+n,r)
   }
  }
 }
 // Light caught in the cornea, with three smaller flecks along the lower iris.
 b.ball(-.009,.012,-.0111,.0064,.0069,.0034,0xffffff,16,10)
 b.ball(.007,-.012,-.012,.0032,.0032,.0018,0xdcffff)
 b.ball(.015,-.005,-.0118,.0016,.0016,.001,0xeeffff,8,6)
 for(let j=-1;j<=1;j++)b.ball(j*.006,-.022+.002*abs(j),-.0089,.0011,.0018,.001,0xbffcf0,6,4)
 return b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false)
}
function kittenHead(){
 const head=new T.Group(),b=new Batch(),ears=[],eyes=[],lids=[]
 loft(b,[
  [-.126,0,0,-.026],[-.118,.068,.066,-.022],[-.1,.11,.099,-.017],
  [-.067,.146,.133,-.01],[-.03,.164,.146,-.004],[.007,.16,.145,0],
  [.058,.141,.128,0],[.1,.106,.093,0],[.13,.058,.052,0],[.141,0,0,0]
 ],(x,z,f,y)=>{
  let base=tint(white,tip,-y*6)
  const cheek=clamp(1-abs(abs(x)-.61)*6)*clamp(1-abs(y+.044)*53)*clamp(-z*3)
  return tint(base,0xffbea2,cheek*.63)
 },42,3)
 for(const s of sides){
  const ear=earshell(s)
  ear.position.set(s*.082,.076,0);ears.push(ear);head.add(ear)
  b.ball(s*.021,-.051,-.139,.037,.024,.019,tip,16,10)
  for(let j=0;j<3;j++){
   const x=.076+j*.005,y=-.051+.007*j,z=-.125+j*.0015
   const points=[]
   for(let i=0;i<=5;i++){
    const u=i/5
    points.push([s*(x+(.116+j*.007)*u),y+(.014*j-.015)*u-.014*u*u,z-.018*sin(u*PI*.8)])
   }
   tapered(b,points,.0017,.0004,warm,4)
  }
  // Smile and the two fine cheek tufts below the ears.
  const lips=[]
  for(let i=0;i<=9;i++){
   const u=i/9
   lips.push([s*.032*u,-.051-.009*sin(u*PI*.9),-.158+.002*(1-u)])
  }
  tapered(b,lips,.0025,.0013,0x6b3231,7)
  b.rod([s*.147,-.039,.001],[s*.172,-.043,.019],.012,.0003,white)
  b.rod([s*.14,-.054,.009],[s*.166,-.062,.027],.011,.0003,white)
  const lid=new Batch(),path=[]
  for(let j=0;j<=14;j++){
   const u=j/14
   path.push([.055*(u-.5),.012*sin(u*PI)-.006,-.009+.004*(u-.5)**2])
  }
  tapered(lid,path,.0039,.0039,dark,8)
  for(const end of [path[0],path.at(-1)])lid.ball(...end,.0039,.0039,.0039,dark,10,6)
  const m=iris(),l=lid.mesh(undefined,false,false)
  eyes.push(m);lids.push(l)
  for(const o of [m,l]){
   o.position.set(s*.070,-.012,-.135)
   o.rotation.y=-s*.43
   o.rotation.z=.035*s
   head.add(o)
  }
 }
 b.ball(0,-.042,-.156,.012,.008,.007,0xe27977,14,8)
 b.rod([0,-.042,-.16],[0,-.051,-.158],.007,.001,0xd96c67)
 b.ball(-.003,-.039,-.162,.003,.0014,.001,0xffcca8)
 head.add(b.mesh())
 return {head,step(t,joy,sit){
  const blink=(t+2.1)%5.35
  const closed=max(clamp(1-abs(blink-.13)/.115),clamp(1-abs(blink-.48)/.092),clamp(joy*2))
  for(let j=0;j<2;j++){
   eyes[j].scale.y=max(.02,1-closed)
   eyes[j].visible=closed<.87;lids[j].visible=!eyes[j].visible
   ears[j].rotation.z=sides[j]*(-.06-.18*joy+.19*max(0,cos(t*2.2+j))**45)
   ears[j].rotation.x=.05*sin(t*2+j)+joy*.095
  }
  head.rotation.set(.055+sit*.087+.214*joy+.025*sin(t*2.5),.19*sin(t*1.17)+.085*sin(t*2.2),.065*cos(t*1.2)-.19*joy)
 }}
}
function ribbon(){
 const b=new Batch()
 loft(b,[[-.029,.093,.092],[-.026,.107,.107],[-.022,.112,.111],[-.016,.112,.111],[.006,.115,.11],[.019,.107,.103],[.021,.098,.09]],(_,z,f)=>f<2.2&&f>1.3?gold:f>4?0xe44524:0xbf2a17,30)
 // Fine band, jade bead and open-mouthed bronze bell.
 b.ball(0,-.031,-.105,.014,.014,.01,gold)
 b.ball(0,-.03,-.115,.009,.009,.005,0x32aa97)
 b.ball(0,-.06,-.116,.022,.023,.022,0xef9c20,16,10)
 b.ball(0,-.059,-.116,.024,.005,.024,0xffdf7e,16,6)
 b.ball(0,-.067,-.137,.003,.003,.003,dark)
 b.rod([0,-.067,-.137],[0,-.078,-.13],.001,.001,dark)
 b.ball(-.007,-.05,-.134,.004,.005,.003,0xffefa3)
 // Two soft loops and forked ends tied at the left shoulder.
 b.ball(-.101,.006,.063,.025,.026,.024,red)
 for(const s of sides){
  b.ball(-.109-.016*s,.004+.012*s,.073+.026*s,.023,.017,.024,0xd2331b,12,8)
  const f=(u,v)=>[-.108-.025*u-.02*sin(u*PI)+.012*s*u,-.004-u*(.066-.025*s)+.03*v+sin(u*PI)*.008,.076+u*(.105+.024*s)+.015*v]
  for(let k=0;k<10;k++){
   const u=k*.1,v=u+.1
   b.tile(f(u,-.5),f(u,.5),f(v,.5),f(v,-.5),k===8?gold:s>0?0xe84322:0xb3231c)
  }
 }
 b.ball(-.123,.006,.06,.009,.009,.009,gold)
 return b.mesh()
}
function coat(){
 const b=new Batch(),c=new Batch()
 const fur=(x,z,f,y)=>tint(white,z<0?tip:warm,z<0?-z*.78:z*.22)
 loft(b,[
  [.128,0,0,.01],[.142,.068,.14,.005],[.185,.101,.215,.004],[.25,.118,.236,0],
  [.293,.112,.231,-.007],[.324,.104,.19,-.036],[.343,.096,.127,-.089],
  [.355,.095,.099,-.134],[.373,.085,.088,-.15],[.392,0,0,-.15]
 ],fur,26)
 loft(c,[
  [.004,0,0,.132],[.021,.072,.092,.136],[.079,.109,.165,.09],[.148,.125,.204,.047],
  [.203,.132,.189,.01],[.271,.123,.143,-.056],[.316,.111,.112,-.084],
  [.353,.096,.099,-.095],[.379,.085,.088,-.1],[.398,0,0,-.11]
 ],fur,26)
 const mesh=b.mesh()
 mesh.geometry.morphAttributes.position=[new T.Float32BufferAttribute(c.pos,3)]
 mesh.geometry.morphAttributes.normal=[c.mesh().geometry.attributes.normal]
 mesh.updateMorphTargets()
 return mesh
}
// Soft occlusion below the paws is independent of the game's shadow-map quality.
function pawShade(){
 const n=20,pos=[],color=[],ix=[]
 for(const r of [0,.37,.73,1]){
  for(let j=0;j<n;j++){
   const a=j*TAU/n,l=pos.length/3
   pos.push(r*sin(a)*.071,.002,-.015+r*cos(a)*.091)
   color.push(.067,.026,.013,(1-r*r)**2*.45)
   if(r){
    const h=j===n-1?l+1-n:l+1
    ix.push(l-n,h-n,l,h-n,h,l)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,4))
 geo.setIndex(ix)
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
}
function limb(hind){
 const b=new Batch()
 // One continuous rounded profile from toes through the hock.
 const front=[[.067,.036,.036,-.002],[.129,.042,.041,.011],[.202,.05,.053,.009],[.25,.051,.052,.004],[.289,.033,.032,.002],[.301,0,0,0]]
 const back=[[.061,.035,.038,.011],[.103,.04,.037,.019],[.145,.053,.069,.005],[.202,.06,.078,-.011],[.261,.056,.062,-.013],[.291,.032,.037,-.012],[.3,0,0,-.012]]
 loft(b,[[-.005,0,0,-.016],[-.002,.033,.041,-.016],[.022,.043,.052,-.017],[.041,.042,.047,-.014],...(hind?back:front)],(_,z,f,y)=>tint(tip,white,y*7),16)
 for(const toe of [-1,0,1]){
  b.ball(.021*toe,.022,-.049+.006*abs(toe),.018,.018,.022,tip,10,6)
  b.ball(.021*toe,.002,-.044+.006*abs(toe),.0076,.0038,.0087,0xf8baab,7,4)
 }
 b.ball(0,-.004,-.012,.018,.004,.014,0xe2a19e,9,4)
 return b.mesh()
}
export function companion(){
 const group=new T.Group(),body=coat(),face=kittenHead(),scarf=ribbon(),tail=kittenTail(),feet=[]
 group.name='小白 · 星舟的同行者'
 group.add(body,face.head,scarf,tail.mesh)
 for(const s of sides)for(let hind=0;hind<2;hind++){
  const leg=limb(hind),shade=pawShade()
  feet.push({s,hind,leg,shade});group.add(leg,shade)
 }
 let seat=null,cycle=0
 function step(t,run=0,dt=.016,pose={}){
  const rest=+!!pose.seated,reduced=!!pose.reduced,joy=clamp(pose.joy||0)
  if(seat===null||reduced)seat=rest
  seat=mix(seat,rest,1-exp(-12*dt))
  if(reduced)t=0
  run=reduced?0:clamp(run)*(1-seat)
  cycle=(cycle+dt*(10+run*10))%TAU
  const reach=pose.reach||0,crouch=pose.crouch||0
  const bob=.005*sin(3*t)+run*.018*sin(2*cycle)+joy*.006*cos(7*t)-crouch*.084
  body.morphTargetInfluences[0]=seat
  body.scale.y=1+bob*2.8;body.scale.z=1+.14*reach
  face.head.position.set(0,.448+bob+.013*seat+.018*joy,-.186+.057*seat-.039*reach)
  scarf.position.set(0,.337+bob+.011*seat,-.146+.052*seat-.027*reach)
  scarf.rotation.set(-.065+.025*sin(2*t),0,.038*sin(3*t)+.16*run*sin(cycle))
  for(const {s,hind,leg,shade} of feet){
   const stride=s*(hind?-1:1)*run,lift=max(0,stride*sin(cycle))
   leg.position.set(s*(.064+hind*seat*.026),lift*.071,(hind?.137:-.143)+stride*.114*cos(cycle)-hind*.055*seat)
   // Revolve each leg around the shoulder or hip while extended. The
   // adjacent paw leads slightly, leaving a little space between the pads.
   if(reach>0){
    const a=reach*(hind?-1.27+.14*s:1.37+.14*s)
    const length=.258*(1+reach*(hind?.137:.24))
    leg.position.set(s*(.064+.025*reach),.258-length*cos(a),(hind?.17:-.167)-length*sin(a))
    leg.rotation.x=a
   }else leg.rotation.x=-stride*.407*cos(cycle)+hind*.08*seat
   shade.position.set(leg.position.x,0,leg.position.z)
   shade.visible=!reach
   shade.material.opacity=1-lift*.96
   leg.scale.y=1-hind*.27*seat-.15*lift-.29*crouch+reach*(hind?.137:.24)
  }
  face.step(t,joy,seat)
  face.head.rotation.x+=pose.tilt||0
  face.head.rotation.y+=pose.gaze||0
  tail.step(t,seat,run,joy,reach,crouch,pose.roll||0,pose,dt,cycle)
 }
 return {group,step}
}
