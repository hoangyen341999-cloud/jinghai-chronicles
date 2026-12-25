import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU,mix} from './atlas.js'
import {tile} from './old-surface.js'
const {sin,cos,hypot,PI}=Math
const pearl=0xfff4d7,fur=0xf4dbbd,beige=0xe7b887,hoof=0x4b302e,gold=0xffbf46

// The throat and ears rotate with the skull. Each pair of legs has
// a separate hoof, pastern, hock/carpus, lower leg and a tapered thigh.
function deer(ctx,x,z,s,a,stag){
 const {floor,scene}=ctx
 const base=new T.Group(),head=new T.Group(),earNode=new T.Group(),tail=new T.Group()
 base.position.set(x,floor(x,z),z);base.rotation.y=a;base.scale.setScalar(s)
 head.position.set(.45,1.19,0);base.add(head)
 earNode.position.set(.53,.82,0);head.add(earNode)
 tail.position.set(-.69,1.26,0);base.add(tail)
 const b=new Batch(),h=new Batch(),ears=new Batch(),tuft=new Batch(),horns=new Batch()
 const coat=stag?0xfff0d2:0xc5753b
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 b.ball(-.055,1.14,0,.79,.35,.315,coat,21,13)
 b.ball(-.11,1.031,0,.573,.268,.298,pearl,16,11)
 b.ball(-.5,1.19,0,.334,.342,.305,coat,16,9)
 b.ball(.41,1.175,0,.314,.371,.301,coat,15,9)
 for(let side of [-1,1]){
  for(let end of [-1,1]){
   const front=end===1,offset=side*.105
   const leg=[front?.452:-.48,1.165,side*.16]
   const elbow=[leg[0]+(front?-.078:.122)+offset*.64,.852,side*.17]
   const ankle=[leg[0]+(front?0:-.14)+offset,.495,side*.194]
   const foot=[leg[0]+(front?.018:-.065)+offset*1.68,.125,side*.215]
   const wx=base.position.x+(foot[0]*cos(a)+foot[2]*sin(a))*s
   const wz=base.position.z+(foot[2]*cos(a)-foot[0]*sin(a))*s
   foot[1]+=(floor(wx,wz)-base.position.y)/s-.04
   b.rod(leg,elbow,.179,.098,coat,11)
   b.ball(...elbow,.097,.13,.094,coat)
   b.rod(elbow,ankle,.097,.045,coat,10)
   b.ball(...ankle,.06,.07,.047,beige)
   b.rod(ankle,foot,.043,.034,fur,8)
   b.rod(foot,[foot[0]+.038,foot[1]-.074,foot[2]],.04,.047,fur,8)
   b.ball(foot[0]+.052,foot[1]-.083,foot[2],.077,.062,.045,hoof)
  }
  for(let i=0;i<17;i++){
   const u=i%8,p=i%2,k=-.56+u*.137,j=1.29-.095*p+.043*sin(i*2)
   const f=Math.sqrt(Math.max(0,1-((k+.055)/.79)**2-((j-1.14)/.35)**2))
   b.ball(k,j,side*.313*f,.028,.019,.015,stag?0xd8a461:0xffebbd,6,4)
  }
  ears.rod([.024,0,side*.098],[-.059,.205,side*.27],.042,.081,coat,9)
  ears.rod([-.059,.205,side*.27],[-.093,.31,side*.337],.081,.003,coat,9)
  ears.ball(-.003,.187,side*.26,.029,.072,.059,0xeb9678)
  if(stag){
   const stem=[[.484,.86,side*.112],[.398,1.093,side*.163],[.115,1.29,side*.265],[-.124,1.41,side*.284],[-.269,1.65,side*.32]]
   for(let j=0;j<4;j++){
    const w=.048-j*.008
    horns.rod(stem[j],stem[j+1],w,j===3?.003:w-.008,gold,7)
    if(j<3){
     const p=stem[j+1],q=[p[0]+.041,p[1]+.156,p[2]+side*.067]
     horns.rod(p,q,w*.7,w*.38,gold,7)
     horns.rod(q,[q[0]+.105,q[1]+.169,q[2]+side*.061],w*.39,.002,0xffe771,7)
    }
   }
  }
 }
 h.rod([0,0,0],[.46,.688,0],.291,.148,coat,18)
 h.rod([.124,-.06,0],[.526,.618,0],.15,.109,pearl,12)
 h.ball(.557,.747,0,.256,.207,.174,coat,18,9)
 h.rod([.646,.756,0],[.909,.579,0],.149,.092,fur,13)
 h.ball(.877,.556,0,.126,.074,.087,pearl)
 h.ball(.939,.606,0,.075,.059,.087,hoof)
 for(let v of [-1,1]){
  h.ball(.68,.773,.144*v,.064,.055,.035,beige,9,6)
  h.ball(.683,.773,.158*v,.048,.042,.029,0x351820,11,8)
  h.ball(.691,.792,.184*v,.012,.014,.012,0xffffff,7,5)
  h.rod([.629,.823,.152*v],[.729,.821,.137*v],.012,.004,hoof)
 }
 tuft.rod([0,0,0],[-.232,-.2,0],.109,.016,pearl,10)
 base.add(b.mesh(mat,false,false));head.add(h.mesh(mat,false,false))
 if(stag)head.add(horns.mesh(new T.MeshBasicMaterial({vertexColors:true}),false,false))
 earNode.add(ears.mesh(mat,false,false));tail.add(tuft.mesh(mat,false,false))
 const footShadow=tile(64,c=>{
  const u=c.createRadialGradient(32,32,0,32,32,32);u.addColorStop(0,'#061215b5');u.addColorStop(1,'#081b1d00')
  c.fillStyle=u;c.fillRect(0,0,64,64)
 })
 const g=new T.PlaneGeometry(2.8,1.56,8,5)
 g.rotateX(-PI/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getZ(i),h=floor(x+s*(u*cos(a)+v*sin(a)),z+s*(v*cos(a)-u*sin(a)))
  pos.setY(i,(h-base.position.y)/s+.043)
 }
 const shade=new T.Mesh(g,new T.MeshBasicMaterial({map:footShadow,transparent:true,depthWrite:false,side:T.DoubleSide}))
 base.add(shade);scene.add(base)
 return (t,p)=>{
  const delta=hypot(p.x-x,p.z-z)
  const bend=(1+sin(t*.66+z))*Math.min(1,Math.max(0,(delta-2.4)*.41))*.53
  head.rotation.z=-.16-bend
  head.rotation.y=.2*sin(t*.93)-.17
  earNode.rotation.x=.21*sin(t*7.2)*Math.pow(.5+.5*cos(t*2),4)
  tail.rotation.y=.48*sin(3.7*t+.33*sin(t))
 }
}
function ibis(ctx){
 const {scene,lite}=ctx,body=new Batch(),wings=new Batch(),nest=new Batch()
 const color=0xf7ead8
 body.ball(0,0,0,.445,.174,.207,color)
 body.rod([.25,.04,0],[.665,.19,0],.148,.08,color)
 body.ball(.723,.22,0,.133,.119,.11,color)
 body.rod([.826,.222,0],[1.19,.147,0],.055,.002,0xc2452b)
 body.rod([-.27,0,0],[-.864,-.041,0],.163,.018,0x17222c)
 for(let i of [-1,1]){
  body.ball(.76,.254,.09*i,.036,.037,.022,0x231817,6,4)
  body.rod([-.25,-.08,.062*i],[-.937,-.178,.07*i],.014,.009,0x91473c,6)
 }
 for(let i=0;i<12;i++){
  const j=i/12,x=.355-j*.88,z=1.46-.94*Math.pow(j,2)
  wings.tile([x,0,0],[x-.17,.128,z*.59],[x-.25,.12,z*.56],[x-.14,0,0],color)
  wings.tile([x-.17,.128,z*.59],[x-.27,-.076,z],[x-.42,-.072,z-.072],[x-.27,.12,z*.56],i<6?0x29323d:color)
 }
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const model=new T.Group(),wing=wings.mesh(m,false,false),left=wing.clone()
 left.scale.z=-1;model.add(body.mesh(m,false,false),wing,left)
 const flock=[]
 for(let i=0;i<(lite?5:10);i++){
  const o=model.clone();flock.push(o);scene.add(o)
  const q=.48+i%3*.19;o.scale.setScalar(q)
 }
 const r=random(6244)
 // The upper platform holds a woven nest and three speckled eggs. 
 for(let j=0;j<11;j++){
  const rad=.543+.036*j
  for(let i=0;i<13;i++){
   const p=a=>[23.67+rad*sin(a),64.093+.043*j+.036*cos(a*5),4.37+rad*cos(a)]
   const a=i*TAU/13+j*.62
   nest.rod(p(a),p(a+.79),.054,.033,[0x77503a,0xb08858,0xa78348][j%3],5,false)
  }
 }
 nest.pole(23.67,64.04,4.37,.14,.68,0x906443)
 for(let i of [-1,0,1]){
  const x=23.67+.33*i,z=4.41+.21*cos(i*PI)
  nest.ball(x,64.382,z,.215,.314,.216,0x96dfe3,17,10)
  for(let j=0;j<17;j++){
   const a=r()*TAU,g=r()*1.63
   nest.ball(x+.211*sin(a)*sin(g),64.383+.31*cos(g),z+.217*cos(a)*sin(g),.017,.017,.017,0x677a68,5,3)
  }
 }
 scene.add(nest.mesh(m,false,false))
 return t=>{
  flock.forEach((obj,i)=>{
   const b=t*.38-i*.33,h=i<3?66+i*1.42:i<5?11.2+i*.55:111+i*3
   const x=i<3?23:i<5?-.9:0,z=i<3?6:i<5?-9:0,rad=i<3?6:i<5?5:20
   obj.position.set(x+sin(b)*rad,h+sin(t*1.44+i)*.85,z+cos(b)*(rad*.76))
   obj.rotation.y=b
   const a=sin(t*4.3+i)*(.38+.28*cos(.91*t+i))-.26
   obj.children[1].rotation.x=a;obj.children[2].rotation.x=-a
  })
 }
}
function moonMoths(ctx){
 const {scene,lite,mat}=ctx
 const b=new Batch()
 const r=random(36891)
 // Tapered upper and lower wings have a small moon spot.
 function wing(x,z,w,h,side){
  for(let i=0;i<12;i++){
   const p=b.dot(x+cos(TAU*i/12)*w,0,(z+h*sin(TAU*i/12))*side,0xffd566)
   if(i>1)b.ix.push(p-i,p,p-1)
  }
 }
 wing(.073,.128,.095,.123,1);wing(-.064,.109,.071,.092,1)
 b.ball(.105,.001,.185,.032,.005,.025,0xb54520,7,4)
 const model=b.mesh(mat.material(null,0,.96),false,false)
 const flock=[]
 for(let i=0;i<(lite?8:16);i++){
  const o=new T.Group(),v=model.clone()
  v.scale.z=-1
  o.add(model.clone(),v);scene.add(o);flock.push(o)
 }
 return t=>flock.forEach((o,i)=>{
  const b=t*1.26+i*2.073,a=b*.74,z=i<7?7.2:i<11?-1.3:-8,x=i<7?-2.2:i<11?16:-1,y=i<7?2.02:i<11?20.51:2
  o.position.set(x+cos(a)*2+sin(b),y+.68*sin(b+.64*t),z+sin(b)*1.44)
  o.rotation.y=b
  const flap=.41+sin(t*14.1+i)*.89
  o.children[0].rotation.x=flap;o.children[1].rotation.x=-flap
 })
}
export function forestLife(ctx){
 const residents=[deer(ctx,-3.13,9.38,1.04,-.36,true),deer(ctx,-5.2,7.9,.68,-.25,false),ibis(ctx),moonMoths(ctx)]
 return (t,p={x:0,z:15})=>{for(const update of residents)update(t,p)}
}
