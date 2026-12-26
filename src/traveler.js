import {makeJoint,articulatedHand} from './portrait-hand.js'
import {locomotion,animateArm} from './portrait-motion.js'
import {wingRig} from './portrait-wings.js'
import {offerPearl,portraitRest} from './portrait-pearl.js'
import {woman,castById} from './cast.js'
import {pinnae,throat,flesh} from './portrait-detail.js'
import {portraitHair} from './portrait-hair.js'
import {portraitRobes} from './portrait-robes.js'
import {portraitId,dressedHair} from './portrait-atlas.js'
import {painter,extraHair} from './visage-adorn.js'
import {customLocks} from './tress-model.js'
import {cleanFace} from './visage.js'
import {sculpt} from './visage-surface.js'
import * as T from 'three'
import {styleOf,dressmaker} from './robe.js'
import {cleanCape,crest,edging,drop,yoke,seam} from './brocade.js'
import {seatAt} from './mounts.js'
import {beastSeat} from './beastPose.js'
import {beastOf} from './beastLore.js'
import {Batch,disposeTree} from './craft.js'
import {animalCoats,createAnimal} from './zodiac.js'
import {clamp,random,TAU,mix} from './atlas.js'

const {sin,cos,PI,abs,sqrt,pow,exp,max,min} = Math
const gold=0xf3bb58,pale=0xffe6a0,bronze=0xa6602d,navy=0x173449,night=0x192435,jade=0x21727a,sea=0x7edcd9,cream=0xffefcb,linen=0xe8d4a3,
 skin=0xffc298,leather=0x743c25,boot=0x422728,dark=0x201721
function anchor(group,x=0,y=0,z=0){
 const a=new T.Group();group.add(a);a.position.set(x,y,z);return a
}
function mesh(group,b,material,x=0,y=0,z=0){
 const o=b.mesh(material,true,false)
 o.position.set(x,y,z);group.add(o);return o
}
function lit(map){
 return new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:map||null})
}
function fabric(size){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=size
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return {map,c:sheet.getContext('2d')}
}
function paint(c){
 const oval=(x,y,rx,ry,k,a=0)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill()}
 const fill=(path,k)=>{c.fillStyle=k;c.fill(new Path2D(path))}
 const stroke=(path,k,w)=>{c.strokeStyle=k;c.lineWidth=w;c.stroke(new Path2D(path))}
 const fade=(x,y,w,h,k)=>{c.save();c.translate(x,y);c.scale(w,h)
  let f=c.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,k);f.addColorStop(1,k.slice(0,7)+'00');oval(0,0,1,1,f)
  c.restore()}
 c.lineCap=c.lineJoin='round'
 return {oval,fill,stroke,fade}
}
// Each lathe ring describes height, transverse radius, depth and displacement.
// Front is -Z, feet at Y=0. Join the last spoke to the first for smooth normals.
function rings(b,rows,k,n=20,bias=0){
 let last
 for(let j=0;j<rows.length;j++){
  let [y,w,d=w,z=0,x=0,wiggle=0]=rows[j],first=b.pos.length/3
  for(let i=0;i<n;i++){
   let a=TAU*i/n+2*PI/n*bias,q=1+wiggle*(.6*cos(8*a)+.4*cos(13*a+j*.28))
   const p=b.dot(x+sin(a)*w*q,y,z-cos(a)*d*q,k,0,0,.88+.12*cos(a*2))
   if(!j)continue
   let v=first+(i+1)%n,m=last+i,u=last+(i+1)%n
   b.ix.push(m,p,v,m,v,u)
  }
  last=first
 }
}
// Tapered curved strokes in 3D for cords, curls and piping.
function stroke3(b,points,radius,col,n=6,flat=1){
 let last,U
 for(let i=0;i<points.length;i++){
  const at=points[i],a=points[max(0,i-1)],z=points[min(i+1,points.length-1)]
  const N=new T.Vector3(z[0]-a[0],z[1]-a[1],z[2]-a[2]).normalize()
  if(!U)U=Math.abs(N.z)<.88?new T.Vector3(0,0,1):new T.Vector3(0,1,0)
  const V=new T.Vector3().crossVectors(N,U).normalize()
  U.crossVectors(V,N).normalize()
  const r=Array.isArray(radius)?radius[i]:radius,first=b.pos.length/3
  for(let j=0;j<n;j++){
   let t=j/n*TAU
   let x=cos(t)*flat*r,y=sin(t)*r
   let k=b.dot(at[0]+U.x*x+V.x*y,at[1]+U.y*x+V.y*y,at[2]+U.z*x+V.z*y,col,0,0,.92-.08*cos(t))
   if(i){
    let v=first+(j+1)%n,m=last+j,u=last+(j+1)%n
    b.ix.push(m,u,k,u,v,k)
   }
  }
  last=first
 }
}
function jewel(b,x,y,z,r){
 b.ball(x,y,z,r,r,.42*r,bronze,12,5)
 b.ball(x,y,z-.16*r,.92*r,.92*r,.42*r,pale,13,6)
 b.ball(x,y,z-.32*r,.72*r,.72*r,.42*r,jade,13,6)
 b.ball(x,y,z-.47*r,.54*r,.54*r,.38*r,sea,12,5)
 b.ball(x-.15*r,y+.2*r,z-.8*r,.15*r,.15*r,.065*r,0xffffff,7,4)
}
function star(b,x,y,z,r,k=pale){
 for(let j=0;j<4;j++){
  const a=j*PI/2
  b.tile([x,y,z-.002],[x+.23*r*sin(a-.785),y+.23*r*cos(a-.785),z],[x+sin(a)*r,y+cos(a)*r,z],[x+.23*r*sin(a+.785),y+.23*r*cos(a+.785),z],k)
 }
}
// Individual ridges from the hairline into the topknot, plus tapered
// windblown locks. A separate ornament group makes room for the rain hat.
function hair(target){
 const parted=new Batch(),scalp=new Batch(),rim=new Batch(),wisps=new Batch(),bun=new Batch(),flowers=new Batch()
 const rng=random(16),ink=0x211c25,jet=0x151824
 // Keep the scalp grid contiguous. Cap and strand vertices are added after
 // all neighbour indices, including the ring that meets the parting.
 const flyaways=new Batch()
 const root=(a,t)=>{
  const front=max(0,cos(a)),back=max(0,-cos(a))
  const start=.012+.097*front-.007*front**32-.094*back**.74+.003*sin(7*a)
  const theta=(1-t)*Math.acos((start-.053)/.179)
  const b=a-.18*t+.276*sin(a)*sin(PI*t),w=.133+.0007*cos(a*18)+.007*sin(t*PI*1.2)
  const tuck=(1-.24*(1-t)**12*(1-front*.3))
  return [w*sin(theta)*sin(b)*tuck,.059+.184*cos(theta),.014-(.161+.0014*cos(9*a))*cos(b)*sin(theta)*tuck+.016*t*t]
 }
 const count=125
 for(let i=0;i<count;i++){
  const a=i*TAU/count,f=.76+.21*rng(),tone=i%5?0x211e2a:0x2b2633
  for(let j=0;j<=14;j++){
   const t=j/14,pt=root(a,t)
   const l=f*(.72+1.11*exp(-((t-.26)**2)/.006)+.37*sin(t*PI))
   const k=scalp.dot(...pt,tone,0,0,l)
   if(j){
    const u=(i+1)%count*15+j
    scalp.ix.push(k-1,k,u,k-1,u,u-1)
   }
  }
  if(i%2===1)continue
  const pts=[]
  for(let j=0;j<11;j++){
   const t=j*.084
   const [x,y,z]=root(a,t)
   pts.push([x*1.017,y+.001,z*1.017])
  }
  stroke3(flyaways,pts,.00068,i%6?0x2a2737:0x3d333e,3)
 }
 const offset=scalp.pos.length/3
 // Merge the accent strands in one pass without spreading a large array.
 for(const attr of ['pos','col','uv'])scalp[attr].push(...flyaways[attr])
 for(const i of flyaways.ix)scalp.ix.push(i+offset)
 scalp.ball(0,.153,.012,.107,.078,.114,ink,31,19)
 // Hair slopes into the nape and curls behind the earlobes.
 scalp.ball(0,.016,.071,.114,.106,.09,ink,36,24)
 for(let s of [-1,1]){
  for(let i=0;i<9;i++){
   const x=(.102+i*.0023)*s,z=.087-i*.005
   const arc=new T.CubicBezierCurve3(new T.Vector3(.061*s,.158,z),new T.Vector3(.159*s,.071,z-.031),new T.Vector3(.12*s,-.05,z-.024),new T.Vector3(.071*s,-.106+i*.004,z-.017))
   const path=arc.getPoints(13).map(p=>p.toArray())
   stroke3(scalp,path,path.map((_,j)=>.013*(.071+max(0,sin(PI*j/13))**.76)),i%2?ink:jet,7)
  }
  for(let i=0;i<7;i++){
   const x=s*(.119+.002*i),z=.012*i-.051
   const path=[[.089*s,.164,z-.008],[x,.078,z-.011],[x,.024,z-.023],[(.111+.002*i)*s,-.012-.006*i,z-.015]]
   stroke3(scalp,path,[.014,.016,.011,.001],i%2?ink:jet,6)
  }
  // temple side curls and the strands swept over the brow
  for(let i=0;i<7;i++){
   const h=i*.002
   const rail=new T.CubicBezierCurve3(new T.Vector3(.027*s,.182-h,-.098),new T.Vector3(.116*s,.115,-.147),new T.Vector3(.15*s,-.022,-.052-h),new T.Vector3((.12+h)*s,-.159+h*5,-.075+.022*sin(i+.23)))
   const path=rail.getPoints(12).map(v=>v.toArray())
   stroke3(rim,path,path.map((_,j)=>.009*(.003+sin(PI*j/13)**.72)*(1-j*.062)),i%2?ink:jet,5,.65)
  }
  const p0=[.013,.163,-.112]
  for(let i=0;i<11;i++){
   const arc=new T.CubicBezierCurve3(new T.Vector3(...p0),new T.Vector3(.006*s,.122+.006*i,-.171),new T.Vector3(.103*s,.044+.006*i,-.148),new T.Vector3(.13*s,.017+.005*i,-.028))
   const path=arc.getPoints(13).map(v=>v.toArray())
   stroke3(parted,path,path.map((_,j)=>.003+.0089*sin(j/13*PI)),i%3?ink:jet,6,.84)
   if(i%2===0)stroke3(parted,path.map(([x,y,z])=>[x,y,z-.0099]),.00061,0x413644,3)
  }
 }
 for(let j=0;j<3;j++){
  const rail=new T.CubicBezierCurve3(new T.Vector3(.031+j*.007,.161,-.11),new T.Vector3(-.041,.121,-.184),new T.Vector3(.088,.044,-.162),new T.Vector3(.085+j*.006,.022-j*.014,-.101))
  const path=rail.getPoints(14).map(v=>v.toArray())
  stroke3(wisps,path,path.map((_,k)=>.005*(.005+sin(PI*k/14))),j?ink:jet,5)
 }
 bun.ball(0,.248,.047,.087,.078,.079,jet,23,14)
 for(let i=0;i<15;i++){
  const a=i/15*TAU
  const points=[]
  for(let j=0;j<=11;j++){
   const t=j/11,rr=.085*sin(t*PI),q=a+1.37*t
   points.push([rr*cos(q),.25-.07*cos(t*PI),.047+.078*sin(q)*sin(t*PI)])
  }
  stroke3(bun,points,.009,i%3?ink:0x352d37,6)
 }
 for(const [y,r,col] of [[.213,.092,bronze],[.217,.094,gold],[.222,.092,jade],[.232,.095,bronze],[.235,.096,pale]])rings(bun,[[y,r,r*.94,.047],[y+.004,r+.001,r*.94,.047]],col,24)
 bun.rod([-.171,.255,.055],[.176,.265,.045],.002,.005,0xe3bb7c)
 for(let s of [-1,1]){
  bun.ball(.17*s,.26+.005*s,.05,.007,.007,.007,0x80dec9)
  stroke3(bun,[[0,.216,-.044],[.032*s,.25,-.038],[.048*s,.274,-.028],[.034*s,.284,-.023],[.022*s,.274,-.034],[.028*s,.267,-.042]],.0026,gold,5)
 }
 jewel(bun,0,.234,-.048,.018)
 for(let i=0;i<10;i++){
  const a=i*TAU/10
  const tip=.048*(i%2?.86:1)
  const path=[[0,.004],[.014,-.011],[tip*.8,-.013],[tip,-.004],[tip*.79,-.018],[.013,-.018]].map(([r,z],j)=>{
   const q=a+(j===2?-.29:j===4?.29:0)
   return [.113+r*cos(q),.228+r*sin(q),z]
  })
  stroke3(flowers,path,[.005,.007,.01,.002,.009,.003],i%2?0xffd4c1:0xc75d61,7)
  stroke3(flowers,[path[1],path[2],path[3]],.0012,gold,5)
  flowers.ball(...path[3],.003,.003,.003,pale,6,4)
 }
 jewel(flowers,.113,.228,-.017,.017)
 for(let j=0;j<3;j++){
  const x=.17+.015*j
  flowers.rod([.147,.257,.043],[x,.249,.042],.004,.004,bronze,4)
  flowers.rod([x,.25,.042],[x,.08-.02*j,.042],.0014,.0014,gold,4)
  for(let i=0;i<6;i++)flowers.ball(x,.226-.024*i-j*.007,.042,.004,.004,.004,i%2?cream:gold,6,4)
  flowers.ball(x,.08-.02*j,.042,.008,.016,.008,jade,8,5)
 }
 
 const roots=mesh(target,scalp),part=mesh(target,parted),curl=mesh(target,wisps)
 const swept=mesh(target,rim),knot=mesh(target,bun),rose=mesh(target,flowers)
 const twin=new T.Mesh(rose.geometry,rose.material)
 twin.scale.x=-1;target.add(twin)
 const dyes=[roots,curl,swept,knot,part].map(o=>painter(o)).concat(painter(rose,"metal"))
 return {swept,knot,rose,twin,roots,part,curl,setFace(face){for(const dye of dyes)dye(face)}}
}

function ornaments(target,torso){
 const veil=anchor(target),b=new Batch(),c=new Batch(),d=new Batch()
 // Black silk cap with two knotted tabs, worn with the round collar.
 rings(b,[[.052,.127,.15,.018],[.087,.145,.171,.021],[.124,.153,.174,.026],[.189,.144,.148,.042],[.23,.118,.115,.069],[.285,.105,.096,.083],[.304,.055,.071,.087],[.312,.001,.003,.089]],0x222032,40)
 for(let i=0;i<4;i++){
  const y=.094+i*.0077
  rings(b,[[y,.15,.172,.016],[y+.0038,.153,.172,.016]],i===3?0x935a24:0x393047,36)
 }
 b.ball(0,.121,-.155,.019,.019,.008,gold)
 b.ball(0,.121,-.159,.013,.014,.006,0xb83b28)
 for(const s of [-1,1]){
  stroke3(b,[[0,.174,.181],[s*.055,.159,.204],[s*.132,.074,.23],[s*.152,.026,.206],[s*.19,-.069,.163]],[.02,.025,.028,.025,.021],0x262037,7,.31)
  b.ball(s*.037,.165,.187,.043,.041,.048,0x262633)
 }
 mesh(veil,b)
 // Long locks float above the back, independently of the head turn.
 for(let i=-6;i<=6;i++){
  const a=i/6,X=.068*a,z=.128+cos(a*1.52)*.031
  const arc=new T.CubicBezierCurve3(new T.Vector3(.051*a,.059,z-.052),new T.Vector3(X,-.043,z+.012),new T.Vector3(X*1.28,-.34,z+.03),new T.Vector3(.127*a,-.541+.103*abs(a)+.026*sin(i*4.1),z+.083))
  const path=arc.getPoints(14).map(v=>v.toArray())
  stroke3(c,path,path.map((_,j)=>.015*(.124+sin(PI*(j+.5)/15)**.65)),i%3?0x211d2b:0x2b2531,6)
  stroke3(c,path.map(([x,y,z])=>[x,y,z+.012]),.00078,i%3?0x53404a:0x65535e,3)
 }
 for(const s of [-1,1]){
  const points=[[s*.029,.092,.084],[s*.047,.038,.121],[s*.082,.024,.166],[s*.09,-.136,.193],[s*.114,-.28,.21],[s*.151,-.36,.23]]
  stroke3(d,points,[.018,.017,.016,.013,.012,.011],0xcfd7b5,6,.19)
  stroke3(d,points.map(([x,y,z])=>[x+.012*s,y,z+.002]),.00154,gold,4)
 }
 const tail=mesh(torso,c),bands=mesh(torso,d),tint=painter(tail)
 const pose=(style,t,compact,hat,coif,custom)=>{
  veil.visible=style==='tang'&&!hat
  const hang=!custom&&!hat&&(coif===2||coif===5||coif===6||(!coif&&(style==='han'||style==='rose')&&!compact))
  tail.visible=hang
  bands.visible=hang&&style==='han'&&!compact&&coif<5
  if(hang){
   for(const a of [tail,bands]){
    a.position.set(0,.61,compact?-.012:0)
    a.scale.y=compact?.31:1
    a.rotation.set(-.015*sin(t*2),.034*sin(t*1.64),.063*sin(t*1.22))
   }
  }
 }
 return {pose,tint,dispose(){
  for(const part of [tail,bands]){part.removeFromParent();disposeTree(part)}
 }}
}

function makeHat(head){
 const hat=anchor(head,0,.123,.014)
 const b=new Batch()
 rings(b,[[.006,.348,.355],[.02,.389,.384],[.03,.389,.384],[.057,.32,.318],[.174,.133,.135],[.22,.042,.043],[.225,.002,.002]],0xb0783f,48)
 for(let i=0;i<56;i++){
  let a=i/56*TAU
  stroke3(b,[[.383*sin(a),.03,.38*cos(a)],[.324*sin(a),.058,.319*cos(a)],[.134*sin(a),.175,.138*cos(a)],[.04*sin(a),.222,.04*cos(a)]],.0025,pale,4)
 }
 for(let j=0;j<9;j++){
  let t=j/9,y=.055+t*.117,r=.33-.187*t
  rings(b,[[y,r,r],[y+.002,r-.002,r-.002]],j===1?night:0xd6954d,48)
 }
 rings(b,[[.003,.35,.36],[.018,.39,.388],[.032,.389,.386],[.038,.378,.375]],navy,56)
 rings(b,[[.024,.391,.389],[.029,.391,.389]],gold,56)
 rings(b,[[.178,.134,.134],[.197,.1,.1]],navy,40)
 b.ball(0,.22,0,.044,.016,.044,bronze)
 b.ball(0,.247,0,.026,.027,.026,sea)
 for(let d of [-1,1]){
  stroke3(b,[[d*.19,.033,.028],[d*.165,-.101,.021],[d*.145,-.195,.016],[d*.119,-.257,.006],[d*.058,-.326,-.035]],.004,leather)
  jewel(b,d*.12,-.252,.005,.011)
 }
 mesh(hat,b)
 return hat
}
function makeHead(torso){
 const rig=makeJoint(torso,'颈椎',0,.628,-.008),pivot=makeJoint(rig,'枕骨'),b=new Batch()
 rig.scale.set(.739,.755,.74)
 const face=sculpt(pivot),ornament=new Batch()
 for(let s of [-1,1]){
  b.ball(.116*s,-.017,-.001,.024,.041,.022,skin,18,12)
  b.ball(.13*s,-.017,-.009,.009,.024,.014,0xd88667,14,9)
  const curl=[[.125,.005,-.012],[.132,.012,-.006],[.136,.008,.005],[.138,-.006,.012],[.135,-.031,.01],[.13,-.045,.003]]
  stroke3(b,curl.map(([x,y,z])=>[x*s,y,z]),[.004,.005,.006,.005,.004,.003],skin,8)
  stroke3(b,[[.135*s,-.011,-.015],[.138*s,-.009,-.006],[.136*s,-.024,.003],[.135*s,-.034,-.004]],[.003,.0026,.002,.001],skin,7)
  ornament.ball(.128*s,-.054,-.015,.009,.009,.009,pale,10,6)
  jewel(ornament,.139*s,-.068,-.017,.01)
  stroke3(ornament,[[.142*s,-.073,-.016],[.15*s,-.084,-.018],[.154*s,-.094,-.019]],.0014,gold)
  ornament.ball(.154*s,-.104,-.019,.007,.017,.007,jade)
  ornament.ball(.151*s,-.1,-.025,.002,.005,.002,sea)
 }
 const earrings=mesh(pivot,ornament),ear=mesh(pivot,b)
 const realisticEar=pinnae(pivot,stroke3)
 const skinTone=painter(ear,'skin'),stones=painter(earrings,'ear')
 const groom=portraitHair(pivot)
 let regular,extra,locks,coif,detail,animal,baseFace
 const hat=makeHat(pivot)
 function dropAlternative(){
  if(!regular)return
  coif.dispose()
  regular.removeFromParent()
  disposeTree(regular)
  regular=extra=locks=coif=baseFace=null
 }
 // Do not keep a second wig under the portrait. Build generic hair only
 // when the player switches to an editable style or equips a hat.
 function alternative(){
  if(!regular){
   regular=anchor(pivot);extra=extraHair(regular,stroke3,jewel,rings)
   locks=hair(regular);coif=ornaments(regular,torso)
  }
  if(detail!==baseFace){
   baseFace=detail;extra.setFace(detail);locks.setFace(detail);coif.tint(detail)
  }
 }
 let hairId=-1
 const tailored=customLocks(pivot)
 
 function setFace(model){
  if(model.animal!==detail?.animal){
   if(animal){rig.remove(animal);disposeTree(animal);animal=null}
   pivot.visible=!model.animal
   if(model.animal){
    animal=createAnimal(model.animal-1);rig.add(animal)
    dropAlternative()
   }
  }
  detail=model
  hairId=dressedHair(model,portraitId(model))
  groom.setFace(model,hairId)
  tailored.setFace(model.animal?{}:model)
  if(animal)return
  face.setFace(model)
  if(hairId!==-1)dropAlternative()
  skinTone(model);stones(model)
  earrings.visible=model.ear!==1
  const id=portraitId(model)
  ear.visible=id===-1
  realisticEar(model,id)
  ear.scale.x=earrings.scale.x=1+.08*(model.width-50)*.02
  earrings.scale.x*=id===-1?1:woman(id)?.87:.94
 }
 return {pivot:rig,setFace,step(t,pose,run,rest,wave,bow,flight){
  const reduced=pose.reduced,still=reduced?0:t,joy=pose.expression==='joy',wow=pose.expression==='wonder'
  const shut=pose.expression==='eyes'||rest||bow>.56
  const gate=still%7.51
  const smooth=x=>(x=clamp(x),x*x*(3-2*x))
  const shutAt=k=>smooth((gate-k+.097)/.083)*(1-smooth((gate-k-.019)/.139))
  const close=shutAt(2.71)+shutAt(5.4)
  const expr=shut?'eyes':pose.expression||'calm'
  const glance=(pose.offering||0)*(.5-.5*cos(still*1.04))**5
  pivot.rotation.set(-.143*glance,-.186*(pose.offering||0)+.144*glance,0)
  const portrait=portraitId(detail)!==-1
  const saccade=smooth((gate-2.69)/.105)*(1-smooth((gate-5.39)/.121))
  const look=portrait?(run||shut?0:.211*sin(still*2.14)-1.26*saccade-2.84*glance)+(pose.cue?.gazeX||0)*4.48:
   run||shut||joy||wow?0:gate>5.4?0:gate>2.71?-2:0
  const vertical=2.85*glance-(pose.cue?.gazeY||0)*2.83
  const blink=shut||joy&&!portrait?1:portrait?close:Math.round(close*3)/3
  if(animal)animal.userData.step?.(still,{...pose,shut:blink,joy,look,expression:expr})
  else{
  face.draw(expr,blink,look,pose.plum,vertical)
  hat.visible=!!pose.hat
  hat.rotation.x=.125
  const style=pose.cut==='tang'&&detail.coif?'sail':pose.cut
  const landed=hairId!==-1&&!pose.hat&&style!=='tang'
  const hasEarrings=groom.step(still,run,flight,landed,rest,pose)
  earrings.visible=detail.ear!==1&&!hasEarrings
  if(landed){
   dropAlternative()
   tailored.step(still,run,flight,false,rest)
  }else{
  alternative()
  coif.pose(style,still,pose.shortHair,pose.hat,detail.coif,detail.tress)
  const covered=style==='tang'&&!pose.hat
  const open=!pose.hat&&!covered
  tailored.step(still,run,flight,open,rest||pose.activity==='lie'||pose.activity==='side')
  extra.pose(detail.tress&&detail.fringe===4?{...detail,fringe:1}:detail,!open,still,run)
  locks.part.visible=!open||(detail.coif<4&&detail.fringe<4)
  locks.knot.visible=open&&(detail.coif===0||detail.coif===1)
  locks.rose.visible=open&&(detail.pin>=2&&detail.pin<4||detail.pin===0&&!!pose.plum)
  locks.twin.visible=open&&detail.pin===3
  locks.curl.visible=open&&detail.fringe===0
  locks.roots.scale.set(covered?.937:1,covered?.816:1,covered?.819:1)
  locks.swept.visible=open&&!detail.tress&&detail.coif<4
  locks.rose.position.set(0,detail.coif===3?-.052:detail.coif===2?-.082:0,detail.coif>=2?-.066:0)
  locks.twin.position.copy(locks.rose.position)
  locks.swept.rotation.x=-.066*run-.027*sin(still*3.3)
  locks.swept.rotation.z=.041*sin(still*2.7+.14)
  }
  }
  rig.rotation.set(bow*-.25+flight*.23+(wow?.126:rest?-.1:0)+.022*sin(still*1.71)-.05*wave,
   -.7*torso.rotation.y+.093*sin(still*.63)*(!rest&&!run?1:.3),.025*sin(still*1.26)+(joy?.071:0)+.09*wave,'YXZ')
 }}
}


export function quilt(c,hue,preview=false,design){
 const pen=paint(c),{oval,stroke,fill}=pen
 const silk=new T.Color(hue)
 const tint=(k,v)=>'#'+silk.clone().lerp(new T.Color(k),v).getHexString()
 const highlight=k=>'#'+new T.Color(k).lerp(new T.Color(0xfff2d3),.36).getHexString()
 let thread=design?highlight(design.thread):'#ffe596',line=design?.thread||'#f6ba5f'
 const deep=design?tint(0x040e1c,.82):'#55251e'
 c.setTransform(1,0,0,1,0,0)
 const base=c.createLinearGradient(0,0,130,1024)
 if(design){
  base.addColorStop(0,tint(0x08101e,.56))
  base.addColorStop(.36,tint(0x000000,0))
  base.addColorStop(.65,tint(0xffffff,.03))
  base.addColorStop(1,tint(0x120921,.33))
 }else{
 base.addColorStop(0,tint(0x431324,.83))
 base.addColorStop(.35,tint(0xff6f32,.11))
 base.addColorStop(.71,tint(0x57192d,.26))
 base.addColorStop(1,tint(0xfe7029,.37))
 }
 c.fillStyle=base;c.fillRect(0,0,1024,1024)
 c.globalAlpha=.16
 if(design){line=design.trim;thread=highlight(line)}
 for(let j=0;j<10;j++)for(let k=0;k<13;k++){
  c.save();c.translate(k*93+j%2*47-40,93*j+14)
  stroke('M-44 0 Q-20 -3 0 -46 Q19 -5 46 0 Q20 7 0 45 Q-19 8 -44 0',deep,2)
  stroke('M-27 0 Q-14 -6 0 -24 Q13 -6 27 0 Q12 6 0 25 Q-13 5 -27 0',line,1.7)
  c.rotate(.08);fill('M0 -16 Q2 -4 12 0 Q3 2 0 14 Q-4 2 -12 0 Q-2 -4 0 -16',thread)
  c.restore()
 }
 c.globalAlpha=.82
 function sun(x,y,r){
  c.save();c.translate(x,y);c.scale(r,r)
  fill('M0 -1 Q.11 -.1 .69 0 Q.14 .03 0 1 Q-.1 .11 -.69 0 Q-.11 -.08 0 -1',thread);c.restore()
 }
 c.translate(512,design?448:468)
 if(design){line=design.thread;thread=highlight(line);c.globalAlpha=.97;c.scale(1.14,.98)}
 if(design&&design.mark!=='whale')crest(c,design,pen,tint(0x101025,.47),thread)
 else{
 // A constellation tracing the same arc as the whale.
 for(let s of [1,-1]){
  c.save();c.scale(s,1)
  stroke('M0 -166 A166 166 0 0 1 160 -44 M165 23 Q148 139 24 163',line,3.5)
  stroke('M64 -136 Q119 -107 144 -51 M146 48 Q119 122 43 147',thread,1.7)
  c.restore()
 }
 fill('M-144 25 C-143 -77 17 -95 81 -29 Q109 -2 138 -40 Q138 -86 177 -89 Q160 -69 159 -46 Q183 -50 198 -34 Q161 -36 143 -19 C104 35 48 -17 12 13 Q59 18 72 52 C42 64 17 36 -20 33 C-51 54 -113 58 -144 25',line)
 stroke('M-144 25 Q-109 13 -81 35 Q-59 50 -20 33 M-15 17 Q23 19 58 53 M-123 30 L-106 42 M-102 31 L-82 46 M-74 40 L-62 46',deep,4)
 oval(-85,14,5,5,deep)
 stroke('M-105 6 Q-83 -3 -62 8 M-53 -46 Q-25 -71 -17 -59 Q-14 -45 -37 -44 Q-49 -45 -38 -50 M-59 -64 Q-75 -82 -88 -77 Q-98 -67 -84 -67 M-59 -68 Q-60 -87 -46 -94',thread,4)
 stroke('M-130 72 C-67 102 -23 55 6 78 Q22 93 -3 96 Q-12 97 -12 87 M28 88 Q61 97 127 60 M-96 105 Q-58 126 -23 111 Q32 138 87 105',line,4)
 stroke('M-70 -107 L-4 -144 L62 -89 L112 -57 M-29 185 L42 192 L85 172',thread,2)
 for(let [x,y,r] of [[0,-166,36],[-71,-108,20],[62,-89,29],[114,-57,18],[0,164,21],[42,192,13],[-29,185,10],[85,172,14]])sun(x,y,r)
 }
 if(design){line=design.trim;thread=highlight(line)}
 c.setTransform(1,0,0,1,0,0)
 c.globalAlpha=1
 for(let s of [1,-1]){
  c.save();if(s<0){c.translate(1024,0);c.scale(-1,1)}
  c.fillStyle=deep;c.fillRect(0,0,21,1024)
  c.fillStyle=line;c.fillRect(8,0,6,1024);c.fillRect(26,0,3,1024)
  for(let i=0;i<13;i++)sun(50,64+64*i,16)
  c.restore()
 }
 if(design&&design.hem!=='wave')edging(c,design,pen,thread)
 else{
 fill('M0 926 Q64 856 128 923 Q186 848 254 929 Q341 843 405 901 Q513 794 625 901 Q674 847 767 919 Q846 855 900 922 Q956 854 1024 920 V1024 H0Z',tint(design?0x0a1123:0x682927,.52))
 const swell='M0 926 Q64 856 128 923 Q186 848 254 929 Q341 843 405 901 Q513 794 625 901 Q674 847 767 919 Q846 855 900 922 Q956 854 1024 920'
 stroke(swell,line,6);c.translate(0,-13);stroke(swell,thread,2);c.translate(0,13)
 for(let i=0;i<8;i++){
  c.save();c.translate(64+i*128,929)
  stroke('M-62 47 Q-13 42 -23 16 Q-31 -9 -9 -17 C23 -27 32 16 9 14 C-11 10 5 -6 11 4 Q32 25 62 47 M-51 22 Q-41 11 -30 30 M18 31 Q11 13 0 24 Q-17 32 -15 45',line,5.2)
  sun(43,-3,21);c.restore()
 }
 }
 c.fillStyle=thread;c.fillRect(0,985,1024,6)
 c.fillStyle=deep;c.fillRect(0,991,1024,34)
 c.fillStyle=line;c.fillRect(0,1001,1024,14)
 const r=random(807)
 c.globalAlpha=.065
 for(let i=0;i<(preview?0:11000);i++){
  c.fillStyle=r()>.53?'white':'black';c.fillRect(1024*r(),1024*r(),2+r()*6,.8+r()*1.5)
 }
 c.globalAlpha=1
}
function cloak(parent){
 const {map,c}=fabric(1024),W=32,H=24
 const b=new Batch()
 for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
  const n=b.dot(i,j,.2,0xffffff,i/W,1-j/H)
  if(i&&j)b.ix.push(n-W-2,n-1,n,n,n-W-1,n-W-2)
 }
 const coat=mesh(parent,b,lit(map)),geo=coat.geometry,a=geo.attributes.position
 coat.frustumCulled=false
 const cuts=new Float32Array(W+1)
 let body=1,shaped=false
 function dye(color,design){
  quilt(c,color,false,design);map.needsUpdate=true
  shaped=!!design
  body=design?yoke(design):1
  for(let i=0;i<=W;i++){
   const u=2*i/W-1
   cuts[i]=drop(design,u)-body
  }
 }
 function step(t,s,flight,rest,pose){
  const horse=pose.activity==='horse'||!!beastOf(pose.activity),lie=pose.activity==='lie',side=pose.activity==='side'
  const sailing=pose.boat||pose.riding,wind=clamp(.88*s+.76*flight+(sailing?.38:0)+(horse?.24:0)),fold=rest?.37:0
  const skating=pose.activity==='ski'
  const swing=skating?-.454*(pose.turn||0)+.093*sin(t*2.4):(pose.boat?-.315:sailing?.32:.144)+.073*sin(t*1.8+.1)
  const tuck=skating?(pose.skiPose?.low||0):0
  for(let j=0;j<=H;j++){
   const v=j/H,V=pow(v,1.3)
   const drift=.66*swing*V+.058*V*sin(2.65*t-4*v)
   const length=rest?.77:.938
   // Keep the loose fabric trailing behind the shoulders in a low tuck.
   // The correction grows toward the hem, keeping the clasp fixed.
   const tiltBack=skating?(.256*wind+.406*tuck+.151*(pose.air||0))*V:
    (pose.cue?.form?.pitch||0)*.84*V
   const ca=cos(tiltBack),sa=sin(tiltBack)
   const hem=max(0,(v-seam)/(1-seam))
   for(let i=0;i<=W;i++){
    const u=i/W*2-1,edge=u*u,q=sin(11*u+2.2*v+t*.7)+.52*cos(18*u-t*1.03)
    const gather=.244+.177*v+.096*v*wind+.14*fold*V
    // A short panel only reaches partway into the travelling wave. Sampling
    // the full phase at its hem could fold the fabric back over the emblem.
    const along=shaped?body*v+hem*cuts[i]:v,A=shaped?pow(along,1.3):V
    const tail=(wind*.53+.36*flight+.09)*along**1.74
    const tilt=1-(.48*wind+.09*flight)*along**.69
    const air=skating?.067*sin(6.9*t-6*along+u*1.4)+.018*sin(u*8-15*t):sin(t*3.1-5*along)*.054
    const swell=.026*q+.086*along*sin(u*5.7-t*2.7+along*6)
    const x=u*gather+drift+.012*q*(1-v)
    const y=.434-length*along*tilt+((shaped?0:.125*edge)+.029*q+air+swell*.57)*A-.064*edge*(1-v)
    const z=.16-.145*edge*(1-v*.81)+.075*along+.146*along*along+.49*fold*along*along+tail+air*A+swell*(.21+.79*along)
    if(lie||side){
     // Flatten the cape against the mat, then invert the shoulder turn so
     // the attachment stays under the hood even with a lifted head.
     const drape=clamp(v*4),fold=.007*sin(13*u+v*4)+.005*sin(v*7-u*12)
     const a1=side?.183:-.22,c=cos(a1),s=sin(a1),Y=.414-along*.99+.054*edge
     const X=side?.175+fold:u*(.244+.17*drape)
     const Z=side?.234+.225*u:.117+fold
     const px=side?X*c+Y*s:X,py=side?-X*s+Y*c:Y*c+Z*s,pz=side?Z:-Y*s+Z*c
     a.setXYZ(j*(W+1)+i,mix(.216*u,px,drape),mix(.418-v*.82,py,drape),mix(.16-.103*edge,pz,drape))
    }else if(skating||tiltBack){
     const sy=y-.387,sz=z-.162
     a.setXYZ(j*(W+1)+i,x,.387+sy*ca-sz*sa,.162+sy*sa+sz*ca)
    }else a.setXYZ(j*(W+1)+i,x,rest?max(-.265+.013*edge,y):horse?max(-.143+.087*edge,y):y,z)
   }
  }
  a.needsUpdate=true;geo.computeVertexNormals()
 }
 return {coat,dye,step}
}
// The cowl takes its colour from the chosen cape. Its monochrome brocade
// retains that dye, including player-mixed colours and custom capes.
function cowlCloth(){
 const {map,c}=fabric(512)
 c.canvas.height=256
 const {stroke,oval}=paint(c),rng=random(179)
 c.fillStyle='#ececec';c.fillRect(0,0,512,256)
 for(let y=0;y<256;y+=2){
  c.fillStyle=y%4===0?'#ffffff22':'#4220270e'
  c.fillRect(0,y,512,.67)
 }
 for(let i=0;i<1100;i++){
  c.fillStyle=rng()>.5?'#ffffff55':'#26132516'
  c.fillRect(rng()*512,rng()*256,1.1+rng()*5,.7+rng())
 }
 const cloud='M-32 2 Q-17 3 -13 -7 C-5 -23 14 -23 17 -11 C21 4 1 6 1 -5 Q1 -11 7 -9 Q12 -6 8 -3 M16 -5 Q17 -8 25 -6 Q32 -2 22 5 Q18 10 32 2 M-32 7 Q-18 11 -11 3 C-5 -5 2 7 12 6 Q20 5 25 4 M-6 -9 Q-2 -16 7 -15 M-20 15 Q-10 8 7 12 Q17 16 28 12'
 for(let j=0;j<7;j++)for(let i=-1;i<=8;i++){
  c.save();c.translate(i*64+(j%2?32:0),19+j*36)
  c.scale(j%2?1:-1,1)
  stroke(cloud,'#59243844',1.8)
  c.translate(0,-1.5);stroke(cloud,'#ffffffbf',1.2)
  c.restore()
 }
 for(const h of [44,178]){
  c.fillStyle='#47202b46';c.fillRect(0,h-8,512,18)
  for(let i=0;i<32;i++){
   c.save();c.translate(i*16,h)
   stroke('M0 0 L8 -6 L16 0 L8 6 Z','#ffffffca',1.33)
   oval(8,0,2,2,'#ffffffbe');c.restore()
  }
  for(const y of [h-11,h+10]){c.fillStyle='#ffffff';c.fillRect(0,y,512,1.8)}
 }
 map.wrapS=T.RepeatWrapping;map.repeat.x=3;map.needsUpdate=true
 return new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,map,specular:0x1c1616,shininess:22})
}
function scarf(torso){
 const b=new Batch(),edge=new Batch()
 // One continuous folded cowl. Each row has its own droop over the
 // sternum and shoulders. The return lip follows the back into the hood.
 const profiles=[
 // width, depth, shoulder, front drop, hood drop, shade, twist, offset Z
 [.225,.134,.396,.061,.054,.34,.85,.01],
 [.257,.173,.377,.067,.086,.54,.72,.018],
 [.294,.193,.376,.062,.092,.92,.78,.021],
 [.302,.201,.39,.058,.091,1.1,.81,.023],
 [.304,.21,.403,.052,.076,.85,1,.026],
 [.297,.211,.409,.046,.065,.59,1,.027],
 [.281,.208,.419,.041,.054,.47,1,.03],
 [.272,.216,.425,.039,.051,.95,.9,.033],
 [.259,.217,.436,.029,.037,1.04,.6,.037],
 [.232,.2,.449,.028,.03,.94,-.18,.041],
 [.213,.186,.454,.029,.031,.72,-.63,.042],
 [.207,.173,.46,.027,.042,.62,-1,.035],
 [.201,.174,.471,.025,.031,1.11,-1,.03],
 [.176,.151,.484,.026,.025,1.17,-.72,.028],
 [.162,.139,.492,.028,.017,.96,-.75,.025],
 [.138,.127,.497,.033,.025,.67,-.72,.018],
 [.106,.094,.478,.032,.037,.43,-.39,.012],
 [.062,.071,.467,.02,.025,.25,-.12,0]]
 const n=56,stitch=[],swag=[]
 profiles.forEach(([w,r,H,F,B,l,A,O],j)=>{
  const base=b.pos.length/3
  for(let i=0;i<=n;i++){
   const a=TAU*i/n,u=sin(a),v=cos(a)
   const folds=1+.014*sin(6*a+.17*j)+.009*sin(11*a-.21*j)
   const x=u*w*folds,y=H-F*max(0,v)**3-B*max(0,-v)**4+.019*A*sin(2*a)+.005*sin(4*a-.172*j)+.022*abs(u)**5*(1-j/18)
   const z=O-r*v*folds-.021*max(0,v)**8
   const p=b.dot(x,y,z,0xffffff,i/n,1-j/(profiles.length-1),l*(1-.18*abs(sin(2*a))))
   if(i<n&&j===3)stitch.push([x*1.008,y,z*1.012])
   if(i<n&&j===8)swag.push([x*1.011,y,z*1.015])
   if(j&&i<n){
    const q=base+i+1
    b.ix.push(p-n-1,p,q,p-n-1,q,q-n-1)
   }
  }
 })
 stroke3(edge,[...stitch,stitch[0]],.0037,gold,5)
 // Secured gold braid with star-shaped fastenings at the shoulders.
 for(let d of [-1,1]){
  let line=[]
  for(let j=0;j<=12;j++){
   const u=j/12
   line.push([d*(.021+u*.108),.329-.032*sin(u*PI)+.031*u+d*.009*u,-.209+.018*u*u])
  }
  stroke3(edge,line,.0025,pale,5)
  const [x,y,z]=line[12]
  jewel(edge,x,y,z-.001,.016)
  for(let j=0;j<10;j++){
   const a=TAU*j/10
   edge.ball(x+.018*cos(a),y+.019*sin(a),z,.0036,.004,.0037,j%2?gold:pale,7,4)
   const [u,v,w]=line[j+1]
   edge.ball(u,v,w,.0033,.0034,.0037,j%2?gold:cream,7,4)
  }
  // A second chain of smaller pearls sags below the twisted cord.
  stroke3(edge,line.map(([x,y,z],i)=>[x,y-.015*sin(PI*i/12),z+.001]),.0013,gold,5)
  for(let j=1;j<=11;j++){
   const [x,y,z]=line[j]
   edge.ball(x,y-.015*sin(PI*j/12),z,.0025,.0026,.0025,cream,6,3)
  }
  for(let j=0;j<3;j++){
   const [x,y,z]=swag[(n/2+d*(j+1)*2+n)%n]
   edge.ball(x,y,z,.004,.005,.004,pale,5,3)
  }
 }
 stroke3(edge,swag.slice(15,42),.0027,bronze,5)
 for(let j=0;j<12;j++){
  const a=TAU*j/12
  stroke3(edge,[[.026*cos(a-.27),.33+.026*sin(a-.27),-.217],[.046*cos(a),.33+.046*sin(a),-.217],[.026*cos(a+.27),.33+.026*sin(a+.27),-.217]],[.005,.0025,.005],j%2?gold:pale,5)
  edge.ball(.037*cos(a),.33+.037*sin(a),-.218,.0037,.0037,.0037,j%2?sea:gold,6,4)
 }
 jewel(edge,0,.33,-.214,.035)
 const hood=anchor(torso,0,.043,0)
 hood.scale.set(.807,.927,.756)
 mesh(hood,edge)
 return mesh(hood,b,cowlCloth())
}


function neck(torso){
 const b=new Batch()
 rings(b,[[.398,.066,.063],[.458,.054,.053],[.498,.045,.044],[.539,.041,.041],[.565,.042,.043],[.601,.045,.046]],skin,32)
 const neck=mesh(torso,b),colors=neck.geometry.attributes.color
 for(let i=0;i<colors.count;i++){
  const factor=[.78,.79,.83,.65,.44,.41][Math.floor(i/32)]
  colors.setXYZ(i,colors.getX(i)*factor,colors.getY(i)*factor,colors.getZ(i)*factor)
 }
 const shaped=throat(torso)
 const tint=painter(neck,'skin')
 return face=>{
  neck.visible=!shaped(face,portraitId(face))
  const coat=animalCoats[face.animal-1]
  if(coat===undefined){tint(face);return}
  tint({tone:'#'+new T.Color(coat).getHexString()})
 }
}
function accessories(torso){
 const compass=anchor(torso,.149,-.072,-.114),flute=anchor(torso,.167,-.089,-.109),letter=anchor(torso,.14,-.077,-.128)
 let b=new Batch()
 // Compass rose, double gilt bezel, enamel dial and suspension loop.
 b.ball(0,0,0,.069,.069,.024,bronze,26,9)
 b.ball(0,0,-.011,.065,.065,.021,pale,26,9)
 b.ball(0,0,-.018,.059,.059,.019,jade,24,9)
 b.ball(0,0,-.024,.046,.046,.017,navy,20,8)
 for(let j=0;j<24;j++){
  let t=j/24*TAU,r=j%3?.051:.045
  const p=q=>[q*sin(t),q*cos(t),-.037]
  b.rod(p(r),p(.057),.0014,.0014,pale,4)
 }
 star(b,0,0,-.042,.041,pale)
 b.tile([-.011,0,-.043],[.024,.045,-.042],[.011,0,-.043],[-.022,-.041,-.042],0xe04625)
 b.ball(0,0,-.045,.008,.008,.005,gold,9,5)
 for(let j=-1;j<=1;j++)b.ball(0,.079+j*.012,0,.011,.012,.01,gold,7,4)
 let arc=[]
 for(let i=0;i<13;i++)arc.push([.02*sin(i*TAU/12),.096+.019*cos(i*TAU/12),0])
 stroke3(b,arc,.004,gold)
 mesh(compass,b)
 b=new Batch()
 b.pole(0,-.352,0,.569,.021,0xa35529,.021,14)
 for(let i=0;i<8;i++)b.ball(0,.11-i*.047,-.02,.006,.008,.003,dark,8,5)
 for(let y of [-.352,-.329,-.258,-.242,.135,.177,.206])b.pole(0,y,0,.012,.0235,gold,.0235,13)
 b.pole(0,-.351,0,.027,.024,night,.024,12)
 b.pole(0,.217,0,.004,.012,night,.012,12)
 b.ball(.018,-.25,0,.017,.022,.014,sea)
 for(let i=-1;i<=1;i++){
  stroke3(b,[[.023,-.27,0],[.041,-.316,0],[.052+.009*i,-.387-i*.01,0]],[.003,.008,.005],0xc5261b)
 }
 mesh(flute,b)
 b=new Batch()
 b.cub(0,0,0,.158,.112,.028,0xbd915c)
 b.cub(0,0,-.007,.151,.106,.02,cream)
 for(let d of [-1,1]){
  b.rod([d*.075,.05,-.018],[0,-.009,-.018],.002,.002,bronze)
  b.rod([d*.075,-.054,-.018],[0,.004,-.018],.001,.001,bronze)
 }
 b.ball(0,.001,-.019,.022,.022,.007,0xc53926,13,6)
 star(b,0,.002,-.028,.012)
 for(let d of [-1,1])b.rod([0,.091,0],[d*.057,.05,0],.004,.004,leather)
 mesh(letter,b)
 return (item,t,s)=>{
  compass.visible=item==='compass'||!item;flute.visible=item==='flute';letter.visible=item==='letter'
  const w=(.05+.15*s)*sin(3.21*t)
  compass.rotation.set(.02+w,-.44,-.18+w)
  flute.rotation.set(.15+s*.28,-.6,.33+w*.38)
  letter.rotation.set(.09+w,-.39,.22+.5*w)
 }
}
function arms(torso,d){
 const side=d>0?'右':'左'
 const clavicle=makeJoint(torso,side+'锁骨',d*.048,.408)
 const arm=makeJoint(torso,side+'肩关节',d*.17,.358)
 const elbow=makeJoint(arm,side+'肘关节',0,-.293,.003)
 const wrist=makeJoint(elbow,side+'腕关节',0,-.236,0)
 const hand=articulatedHand(wrist,d)
 // A traditional cupped-hands greeting, both hands meet in front of the chest.
 const down=new T.Vector3(0,-1,0)
 const armPose=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(.05*d,-.186,-.204).normalize())
 const elbowPose=armPose.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(down,new T.Vector3(-.233*d,.104,-.104-.023*d).normalize()))
 function greet(q){
  arm.quaternion.slerp(armPose,q)
  elbow.quaternion.slerp(elbowPose,q)
 }
 return {arm,elbow,wrist,greet,d,clavicle,hand,tint:hand.tint}
}
function legs(group,d){
 const side=d>0?'右':'左'
 const thigh=makeJoint(group,side+'髋关节',.096*d,.882)
 const knee=makeJoint(thigh,side+'膝关节',0,-.392,0)
 const shoe=makeJoint(knee,side+'踝关节',0,-.396,.009)
 const toe=makeJoint(shoe,side+'前掌',0,-.09,-.167)
 const heel=makeJoint(shoe,side+'足跟',0,-.09,.056)
 let b=new Batch()
 rings(b,[[-.408,.066,.066],[-.35,.074,.078],[-.293,.088,.09],[-.257,.08,.09],[0,.083,.107]],night,15)
 rings(b,[[-.275,.089,.111,.006],[-.246,.094,.124,.009,0,.016],[-.166,.095,.128,.007,0,.017],[-.094,.097,.124,.003],[-.011,.09,.115]],jade,17)
 rings(b,[[-.282,.094,.115,.006],[-.262,.096,.122,.006]],gold,17)
 b.ball(0,-.383,0,.069,.078,.08,night)
 b.ball(0,-.041,.005,.078,.058,.082,jade)
 const pants=mesh(thigh,b);pants.scale.set(.85,1,.78)
 b=new Batch()
 rings(b,[[-.389,.059,.056],[-.319,.062,.063],[-.247,.052,.062],[-.159,.074,.082],[-.086,.072,.074],[-.054,.064,.07],[.005,.064,.061]],boot,17)
 for(let i of [-.246,-.196,-.101]){
  let r=i<-.21?.065:.079
  rings(b,[[i,r,r],[i+.023,r+.001,r+.002]],i===-.196?0x543332:leather,17)
  b.cub(d*r,i+.011,-.017,.009,.024,.031,gold)
 }
 rings(b,[[-.073,.077,.079],[-.02,.082,.082]],jade,17)
 rings(b,[[-.071,.079,.08],[-.06,.079,.08]],gold,17)
 for(let i=0;i<4;i++){
  let h=-.269+i*.035,z=-.065-i*.005
  b.rod([-.021,h,z],[.021,h+.014,z],.003,.003,bronze)
  b.rod([.021,h,z],[-.021,h+.014,z],.003,.003,bronze)
 }
 mesh(knee,b).scale.set(.866,1,.839)
 b=new Batch()
 rings(b,[[-.09,.001,.001,-.055],[-.09,.071,.131,-.055],[-.076,.074,.14,-.059],[-.06,.073,.137,-.059],[-.025,.073,.136,-.061],[.002,.058,.079,-.009],[.042,.055,.061],[.049,.001,.001]],boot,20)
 rings(b,[[-.09,.072,.136,-.058],[-.08,.075,.143,-.058]],night,20)
 rings(b,[[-.08,.075,.143,-.058],[-.073,.075,.143,-.058]],bronze,20)
 b.ball(0,-.042,-.161,.055,.031,.059,boot)
 b.ball(0,-.048,-.068,.052,.039,.078,boot)
 mesh(shoe,b).scale.set(.828,1,.899)
 // Two nested shins in a cross-legged seat. Construct the world axes
 // once, then convert the knee and shoe to their parent's local axes.
 const seatFrame=(dir,front)=>{
  const Y=dir.normalize().negate(),X=new T.Vector3().crossVectors(Y,front).normalize()
  const Z=new T.Vector3().crossVectors(X,Y)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z))
 }
 const hipPose=seatFrame(new T.Vector3(.73*d,-.21,-.66),new T.Vector3(0,-1,0))
 const legPose=seatFrame(d>0?new T.Vector3(-.746,-.075,-.666):new T.Vector3(.977,-.075,-.192),new T.Vector3(0,-.7,.72))
 const kneePose=hipPose.clone().invert().multiply(legPose)
 const shoePose=legPose.clone().invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,1.45*d,-.28*d)))
 const sit=()=>{
  thigh.position.y=.206
  thigh.quaternion.copy(hipPose)
  knee.quaternion.copy(kneePose)
  shoe.quaternion.copy(shoePose)
 }
 return {thigh,knee,shoe,d,sit,pants,toe,heel}
}
function wings(torso){
 // The spars fan out like a flying fish's fins. The sail cups upwards
 // between each pair of spars. Both faces share a star-chart batik.
 const w=anchor(torso,0,.39,.166),b=new Batch(),cloth=new Batch()
 const {map,c}=fabric(512),{stroke,fill,oval}=paint(c)
 const silk=c.createLinearGradient(0,0,0,512)
 silk.addColorStop(0,'#164970');silk.addColorStop(.49,'#25749a')
 silk.addColorStop(.88,'#74dacf');silk.addColorStop(1,'#f4ffc5')
 c.fillStyle=silk;c.fillRect(0,0,512,512)
 const rnd=random(54)
 for(let i=0;i<145;i++)oval(rnd()*512,rnd()*473,rnd()*2,rnd()*1.8,'#c4ffe6ac')
 stroke('M-25 122 Q91 157 156 126 Q223 93 221 170 C217 222 179 213 181 188 Q187 164 197 186 M-53 188 Q40 221 110 156 M300 250 Q483 301 556 177','#f4e3a5',3)
 stroke('M-11 365 Q41 435 144 371 Q268 303 375 379 Q479 423 552 370','#eef8c1',5)
 stroke('M-11 378 Q41 448 144 384 Q268 316 375 392 Q479 436 552 383','#ecfec8',2)
 stroke('M-10 265 L76 272 L178 230 L246 285 L330 174 L396 237 L518 71','#f3eea7',2)
 for(let [x,y,r] of [[76,272,13],[178,230,21],[246,285,17],[330,174,37],[396,237,13]]){
  c.save();c.translate(x,y);c.scale(r,r)
  fill('M-1 0 Q-.1 -.1 0 -1.5 Q.1 -.1 1 0 Q.1 .1 0 1.5 Q-.1 .1 -1 0','#fff4ae')
  c.restore()
 }
 const span=9,l=8
 for(let d of [-1,1]){
  for(let i=0;i<=span;i++){
   const spine=[]
   for(let x=0;x<(i===span?1:4);x++){
    const a=(i+x/4)/span,f=sin(x*PI/4)
    for(let j=0;j<=l;j++){
     const t=j/l,v=t*t,p=.102*f*v
     const X=.077+.23*(1-a)+t*(1.33-1.14*a)+.19*v+.13*sin(PI*a)-p
     const Y=.032+.47*t-.127*a*t+.118*sin(PI*t)+.047*f*sin(PI*t)-.26*a*v
     const Z=.027-.104*(1-a)+.29*t+.962*t*a-.151*sin(PI*t)-.078*f*v
     const k=cloth.dot(X*d,Y,Z,0xffffff,a,1-t,.86+.14*f)
     if(x===0)spine.push([X*d,Y,Z])
     if(j&&(i||x)){
      const q=k-l-1
      cloth.ix.push(q-1,q,k,q-1,k,k-1)
     }
    }
   }
   stroke3(b,spine,i===0?.014:.006,i===0?gold:pale,5)
   const [x,y,z]=spine[l]
   b.ball(x,y,z,.017,.021,.017,pale,7,4)
  }
 }
 const clothMat=lit(map)
 clothMat.emissiveMap=map;clothMat.emissive.setScalar(.27)
 mesh(w,cloth,clothMat);mesh(w,b)
 return w
}

// Joint targets are specified in the standing character's local world space.
// Point two fixed-length bones at a grip or ankle. Bend toward an explicit
// preferred pole so knees, elbows and wrists remain on the intended side.
function poseRig(){
 const down=new T.Vector3(0,-1,0),v=new T.Vector3(),n=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3()
 const a=new T.Quaternion(),b=new T.Quaternion(),out=new T.Quaternion()
 const at=new T.Vector3(),target=new T.Vector3(),euler=new T.Euler()
 function solve(start,end,one,two,L,M,x,y,z,parent){
  v.subVectors(end,start);const len=clamp(v.length(),abs(L-M)+.0004,L+M-.0004)
  v.normalize();n.set(x,y,z);n.addScaledVector(v,-n.dot(v)).normalize()
  const along=(len*len+L*L-M*M)/(2*len),rise=sqrt(max(0,L*L-along*along))
  upper.copy(v).multiplyScalar(along).addScaledVector(n,rise)
  lower.copy(v).multiplyScalar(len).sub(upper)
  a.setFromUnitVectors(down,upper.normalize());b.setFromUnitVectors(down,lower.normalize())
  one.quaternion.copy(a)
  if(parent)one.quaternion.premultiply(out.copy(parent).invert())
  two.quaternion.copy(a.invert()).multiply(b)
 }
 return (limb,torso,center,kind)=>{
  const {thigh,knee,shoe,arm,elbow,wrist,d}=limb
  const horse=kind==='horse'||!!beastOf(kind),ski=kind==='ski'
  const angle=horse?-.12*d:ski?.129*d*center.wedge:d<0?.115:-.642
  if(center.boot)target.set(center.boot[0]*d,center.boot[1],center.boot[2])
  else if(horse)target.set(.409*d,.996+center.body,-.061)
  else if(ski)target.set((.163+.092*center.wedge)*d,.137,-.046*d-.006)
  else target.set(.053*d,.089,.203*d)
  solve(thigh.position,target,thigh,knee,.392,.396,horse?d*.79:.07*d,0,-1)
  shoe.quaternion.copy(b.invert()).multiply(out.setFromEuler(euler.set(0,angle,ski?center.roll*.5:0)))
  if(kind==='sword'){
   arm.rotation.set(d<0?.54:-.46,.07*d,d*(d<0?.58:.83))
   elbow.rotation.set(d<0?1.05:.27,.47*d,d<0?.39:.18)
   wrist.rotation.set(.12,.49*d,-.18*d)
   return
  }
  at.copy(arm.position).applyQuaternion(torso.quaternion).add(torso.position)
  target.fromArray(center.hand(d))
  solve(at,target,arm,elbow,.293,.28,d*.46,-.81,.64,torso.quaternion)
  wrist.rotation.set(-.33,.58*d,0)
 }
}
function matRoll(group){
 const mat=anchor(group),b=new Batch()
 // A folded sleeping mat with braided edging. Keep it under the hips and
 // support the neck with a rolled quilt instead of hovering above ground.
 const reed=0xbc8b51,weave=0xcfab6c
 b.cub(0,.013,0,1.09,.022,2.08,reed)
 for(let i=0;i<56;i++)b.cub(0,.027,(i-27.5)*.037,1.083,.014,.034,i%4===0?0xeaC17d:weave)
 for(let d of [-1,1]){
  b.cub(d*.514,.032,0,.07,.025,2.091,navy)
  b.cub(d*.486,.046,0,.012,.004,2.091,gold)
  b.cub(d*.532,.046,0,.006,.004,2.091,pale)
  b.cub(0,.029,d*1.007,1.10,.029,.073,jade)
  b.cub(0,.046,d*.983,1.072,.005,.012,gold)
  for(let i=0;i<19;i++){
   const x=.508*d,z=(i-9)*.101
   b.tile([x,.046,z-.019],[x-.014,.046,z],[x,.046,z+.019],[x+.014,.046,z],sea)
  }
 }
 b.ball(0,.077,.733,.364,.062,.199,navy,22,8)
 b.ball(0,.091,.734,.34,.064,.189,jade,22,8)
 for(let d of [-1,1]){
  b.ball(d*.26,.09,.718,.019,.06,.143,gold,12,8)
  b.ball(d*.301,.09,.711,.013,.047,.113,pale,12,8)
 }
 mesh(mat,b);mat.visible=false
 return mat
}



import {humanForm} from './physique.js'
export function createHero(color=0xcc4334,wardrobe){
 const group=new T.Group(),rig=makeJoint(group,'身架'),torso=makeJoint(rig,'脊柱',0,.895,0),head=makeHead(torso)
 const limbs=[-1,1].map(d=>({...arms(torso,d),...legs(rig,d)}))
 const poseLimb=poseRig()
 let mat
 const hip=makeJoint(rig,'骨盆',0,.898,0),dress=dressmaker(torso,hip,limbs)
 const gait=locomotion(torso,hip,limbs)
 const regalia=portraitRobes(torso,limbs,hip)
 const figure=humanForm(torso,hip,head.pivot,limbs)
 const tint=neck(torso)
 const wrap=scarf(torso),cape=cloak(torso),charms=accessories(hip),wing=wings(torso)
 const flightGear=wingRig(torso,wing)
 cape.coat.scale.set(.876,1,.894)
 let last=null,lastCape,stride=0,portraitCode
 function change(c){
  const design=wardrobe?.cape
  if(last===c&&lastCape===design)return
  lastCape=design
  last=c;wrap.material.color.set(c);cape.dye(c,design?cleanCape(design):undefined)
 }
 function step(t,s=0,flight=0,dt=.016,shoot=0,rest=false,pose={}){
  if(pose.reduced)t=0
  dt=Number.isFinite(dt)?clamp(dt,0,.12):0
  const mode=pose.activity,side=mode==='side',asleep=mode==='lie'||side
  const beast=beastOf(mode),mounted=mode==='horse'||!!beast
  const astride=mounted||mode==='ski'||mode==='sword'
  if(mode==='sit')rest=true
  if(astride||rest||asleep)flight=0
  if(asleep&&!mat)mat=matRoll(group)
  if(mat){mat.visible=asleep;mat.position.y=side?.007:0}
  rig.position.set(0,asleep?side?.23:.176:0,asleep?-.882:0)
  rig.rotation.set(asleep?PI/2:0,0,side?-PI/2:0,'ZXY')
  torso.position.set(0,.898,0);hip.position.set(0,.898,0)
  const moving=flight>.04,run=rest||asleep||astride?0:s*(moving?.2:1)
  const amt=pose.amount??1,wave=pose.gesture==='wave'?amt:0,bow=pose.gesture==='bow'?amt:0
  const stand=!astride&&!rest&&!asleep
  const cue=gait.advance(dt,run,flight,pose,stand)
  const action=stand||mode==='sword'
  stride=TAU*cue.cycle+PI*.5
  flightGear.step(t,dt,flight,cue,pose)
  torso.position.y=(rest?.239:.898)+sin(2*t)*.007+run*.033*sin(2*stride)
  torso.rotation.set(rest?-.048:-.135*run-.34*flight-.41*bow,.07*run*cos(stride)-shoot*.93,0)
  hip.position.y=rest?torso.position.y:torso.position.y-run*.016*sin(2*stride)
  hip.rotation.set(0,torso.rotation.y*.28,0)
  let center
  const speed=clamp(pose.speed??s),turn=clamp(pose.turn??0,-1,1),air=clamp(pose.air??0)
  if(astride){
   center=beast?beastSeat(mode,t,speed,turn,pose.reduced):mode==='sword'?{x:0,y:.795-.051*speed,z:.05,pitch:-.073-.139*speed,roll:-.135*turn}:seatAt(mode,t,speed,turn,air,pose.reduced,pose.clubSide,pose.stroke,pose.skiPose)
   torso.position.set(center.x,center.y,center.z)
   torso.rotation.set(center.pitch,mode==='sword'?-.51:0,center.roll,'ZXY')
   hip.position.copy(torso.position);hip.rotation.y=mode==='sword'?-.33:0
  }
  if(asleep){
   torso.rotation.set(side?0:-.22,0,side?.183:0)
  }
  // Transfer a little weight to one foot at rest. The balance releases
  // before a mounted, running, resting, weapon or greeting pose takes over.
  let armed=!!pose.grip
  for(const limb of limbs){
   // A blade, longbow or tool parented to a wrist owns its grip while it
   // is visible. Personal portrait props are exempt from this test.
   limb.armed=limb.wrist.children.some(child=>child.visible&&child.isGroup&&!child.userData.ornament)
   armed=armed||limb.armed
  }
  const stillness=figure.values.retouched&&stand&&!bow&&!wave&&!shoot&&!armed&&pose.item!=='bow'?
   (1-clamp(run*2.8))*(1-cue.air)*(1-cue.amount)*(1-cue.landing):0
  const stance=stillness*(.83+.17*cos(t*.84))
  const display=styleOf(wardrobe?.costume)==='sail'?stillness:0
  const offering=portraitCode==='M04'?display:0
  if(stance){
   torso.rotation.y+=.083*stance+.188*offering
   torso.rotation.z+=.016*stance
   hip.rotation.y+=.048*stance
  }
  if(action)gait.body(cue,t,run,flight,figure.values,stance,offering,stand)
  const style=styleOf(wardrobe?.costume)
  pose={...pose,offering,display,cue,dt,portraitCode,cut:style,plum:style==='rose',shortHair:wardrobe?.bareCape!==true||asleep||astride||!!wardrobe?.qualify}
  head.step(t,asleep?{...pose,hat:false,expression:'eyes'}:pose,run,rest,wave,bow,flight)
  head.pivot.position.x=0
  if(astride)head.pivot.rotation.x+=-.64*center.pitch
  if(action){
   head.pivot.rotation.x+=.103*cue.gazeY-.63*cue.root[4]+.077*cue.landing
   head.pivot.rotation.y-=.192*cue.gazeX
   head.pivot.rotation.z-=.46*cue.root[5]+.06*cue.bank*cue.glide
   if(cue.form){
    head.pivot.rotation.x+=.58*cue.form.pitch
    head.pivot.rotation.z+=.42*cue.form.roll
   }
  }
  if(asleep){
   head.pivot.rotation.x=side?-.076:.231;head.pivot.rotation.y=side?.125:.29
   if(side){head.pivot.rotation.z=-.15;head.pivot.position.x=.02}
  }
  for(const limb of limbs){
   const {arm,elbow,wrist,greet,thigh,knee,shoe,d,sit}=limb
   thigh.position.set((mounted?.109:.096)*d,.882,0)
   limb.contact=false
   arm.position.z=0
   arm.position.y=figure.values.retouched&&!astride?.384:.358
   arm.position.x=side&&d>0?.149:d*(figure.values.retouched?.164:.171)
   const q=sin(stride)*d,w=d===1?wave:0
   wrist.rotation.set(-bow*.42,(rest?.47*d:0)-w*1.28+d*bow*.55,w*.12)
   if(astride){
    thigh.position.x+=center.x;thigh.position.y=center.y-.016;thigh.position.z=center.z
    poseLimb(limb,torso,center,mode)
   }else if(asleep){
    thigh.rotation.set(side?d>0?.425:.785:.054+.034*d,0,side?d>0?.082:.334:d*.103,'XYZ')
    knee.rotation.set(side?d>0?-.691:-1.317:-.155-.061*d,0,side?d>0?-.066:-.026:0)
    shoe.rotation.set(side?.37:-.246,-.159*d,0)
    arm.rotation.set(side?d>0?1.35:.42:-.087,0,d*(side?.037:.312))
    elbow.rotation.set(side?d>0?1.146:1.41:.165,0,-.144*d,'XYZ')
    wrist.rotation.set(.095,.642*d,0)
   }else if(rest){
    sit()
    arm.rotation.set(.33,0,.36*d)
    elbow.rotation.set(.785,d*.44,0,'YXZ')
   }else{
    arm.rotation.set(-.69*run*q-.106+shoot*1.36+w*.28+.017*sin(t*2.4+d*.78),0,
     d*(.094+sin(t*2.9)*.014+flight*1.18+shoot*.37)+w*1.56)
    elbow.rotation.set(.33+.756*run+shoot*(d<0?.05:1.69)+w*.04,0,w*(1.48+.36*sin(t*8)),'XYZ')
    if(figure.values.retouched&&!bow){
     const ease=(1-flight)*(1-shoot)*(1-w)*(1-run*.66)
     arm.rotation.z+=d*ease*(.109+.027*figure.values.sex)
     elbow.rotation.x-=ease*.055
     if(stance){
      const lead=d===1
      arm.rotation.x+=(lead?.12:-.08)*stance
      elbow.rotation.x+=(lead?.29:.056)*stance
      elbow.rotation.z-=d*(lead?.116:.03)*stance
      wrist.rotation.y-=d*(lead?.68:.29)*stance
      wrist.rotation.z-=d*(lead?.133:.11)*stance
     }
    }
    if(offering&&d===1)offerPearl(limb,t,offering)
    else if(display)portraitRest(limb,portraitCode,t,display)
    if(bow)greet(bow)
   }
   if(action)animateArm(limb,cue,pose,run,offering,bow,w,shoot,astride,t)
   else limb.hand.poseHand(t,{grip:astride?.82:0,relax:asleep?.65:1,reduced:pose.reduced})
  }
  const cut=figure.pose(astride,rest,asleep)
  if(stand)gait.feet(cue,cut,run,stance,offering,style==='sail'&&(cut.tailored||portraitCode==='F03'))
  if(cue.form){
   // Rotate around the fitted pelvis. The gameplay root, the solver's
   // contact points and the chase camera keep their own reference frames.
   rig.rotation.set(-cue.form.pitch,0,-cue.form.roll,'ZXY')
   rig.position.copy(hip.position).applyQuaternion(rig.quaternion).negate().add(hip.position)
  }
  dress(style,t,speed,flight,astride,rest,asleep,!!wardrobe?.qualify,cut)
  const exposed=wardrobe?.bareCape===true
  wrap.parent.visible=cape.coat.visible=!exposed
  const equipped=regalia.step(t,{...pose,customCape:!!wardrobe?.cape,bareCape:exposed},style)
  if(equipped){
   wrap.parent.visible=false
   if(!wardrobe?.cape)cape.coat.visible=false
  }
  if(!exposed&&cape.coat.visible)cape.step(t,astride?speed:asleep?0:s,flight,rest,pose)
  charms(rest||asleep||mounted?'none':pose.item,t,run)
 }
 let appearance=''
 function setFace(raw){
  const face=cleanFace(raw),key=JSON.stringify(face)
  if(key===appearance)return
  appearance=key
  portraitCode=castById(portraitId(face))?.code
  figure.apply(face.body,portraitId(face))
  head.setFace(face);tint(face)
  regalia.setFace(face,portraitId(face))
  for(const limb of limbs)limb.tint(face)
 }
 setFace(wardrobe?.modes?.visage?.face)
 change(color);step(0)
 return {group,torso,head:head.pivot,wings:wing,step,change,setFace,limbs,hip,
  wingMount:flightGear.wingMount,scapulae:flightGear.scapulae,attachWings:flightGear.attachWings,
  get wingOpen(){return flightGear.open},get proportions(){return figure.values}}
}

