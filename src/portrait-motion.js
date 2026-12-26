// Hand-authored action curves in hero space (+Y up, -Z forward). No capture
// data or root motion: the world still owns translation, velocity and hits.
import * as T from 'three'
import {clamp,mix,TAU} from './atlas.js'
const {sin,cos,abs,sqrt,PI,max,min}=Math
const smooth=u=>(u=clamp(u),u*u*(3-2*u))
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback
const signed=v=>clamp(finite(v),-1,1)
const pulse=(u,a,b,c,d)=>smooth((u-a)/(b-a))*(1-smooth((u-c)/(d-c)))
const actions=new Set(['slash','thrust','punch','kick','guard','dodge','takeoff','land','glide'])
export function motionCue(raw){
 const v=raw||{},action=actions.has(v.action)?v.action:''
 const phase=clamp(finite(v.phase,.5)),weight=action?clamp(finite(v.weight,1)):0
 const side=v.side===-1?-1:1
 const wind=weight*pulse(phase,0,.224,.241,.454)
 const hit=weight*pulse(phase,.226,.492,.524,.789)
 const follow=weight*pulse(phase,.473,.661,.7,1)
 const amount=!action?0:action==='glide'||action==='guard'?weight:weight*pulse(phase,0,.176,.732,1)
 return {action,phase,weight,side,wind,hit,follow,amount,bank:signed(v.bank),pitch:signed(v.pitch),
  gazeX:signed(v.gazeX),gazeY:signed(v.gazeY),grounded:v.grounded,verticalSpeed:finite(v.verticalSpeed)}
}

// Express motion as a fraction of one step per leg. Grounded intervals
// move linearly opposite the hero's velocity. The swing curve shares the
// end velocities of the contact interval, so neither ankle jumps at release.
export function strideAt(phase,speed,stature=1){
 const v=clamp(speed),p=phase-Math.floor(phase)
 const sprint=smooth((v-.17)/.69)
 const hz=1.24+1.08*v
 const speedPerStep=8.06*v/(hz*stature)
 const support=min(mix(.602,.259,sprint),.813/max(.01,speedPerStep))
 const span=speedPerStep*support
 const contact=p<support
 const u=contact?p/support:(p-support)/(1-support)
 const roll=.106+.13*sprint,push=.27+.29*sprint
 const runout=(1-support)/support
 const z=contact?span*(u-.5):span*(.5-smooth(u)+runout*u*(1-u)*(1-2*u)/(1+8*sprint*u*(1-u)))
 const height=contact?0:(.064+.189*sprint)*sin(PI*u)**2*(1.15-.55*u+.12*sin(PI*u))
 const tilt=contact?roll*(1-smooth(u*3.7))-push*smooth((u-.56)/.44):
  -push+(.13+push+.106+.13*sprint)*smooth((u-.321)/.641)-.13*smooth((u-.76)/.24)-(.19+.267*sprint)*pulse(u,0,.238,.293,.631)
 return {z,lift:height*smooth(v/.17),tilt:tilt*smooth(v/.17),contact,phase:p,hz,support}
}

// Analytical two-link solve. At the reach boundary reserve a little flexion.
// When the aim almost aligns with the pole, choose a perpendicular fallback.
const axisY=new T.Vector3(0,-1,0)
export function twoBone(){
 const dir=new T.Vector3(),pole=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3()
 const first=new T.Quaternion(),second=new T.Quaternion()
 return (a,b,l,m,x,y,z,px,py,pz)=>{
  dir.set(x,y,z)
  const len=clamp(dir.length(),abs(l-m)+.001,l+m-.00028)
  if(dir.lengthSq()<1e-12)dir.copy(axisY)
  dir.normalize()
  pole.set(px,py,pz).addScaledVector(dir,-(px*dir.x+py*dir.y+pz*dir.z))
  if(pole.lengthSq()<1e-9){
   if(abs(dir.z)<.8)pole.set(0,0,-1)
   else pole.set(0,-1,0)
   pole.addScaledVector(dir,-pole.dot(dir))
  }
  pole.normalize()
  const along=(len*len+l*l-m*m)/(2*len),height=sqrt(max(0,l*l-along*along))
  upper.copy(dir).multiplyScalar(along).addScaledVector(pole,height)
  lower.copy(dir).multiplyScalar(len).sub(upper)
  first.setFromUnitVectors(axisY,upper.normalize());second.setFromUnitVectors(axisY,lower.normalize())
  a.quaternion.copy(first)
  b.quaternion.copy(first.invert()).multiply(second)
  return second
 }
}

function rootAction(cue){
 const {side:d,amount:w,wind:a,hit:b,follow:c}=cue
 // Translation shifts the pelvic girdle over the support foot. Opposed
 // shoulder and pelvic rotations lead the strike, then settle in sequence.
 switch(cue.action){
  case 'slash':return [-.036*d*(b+c),.063*w+.024*a,-.074*b, d*(-.57*a+.64*b+.32*c),-.22*b,.127*d*(a-b)]
  case 'thrust':return [.026*d*a,.084*w,-.116*b,d*(-.43*a+.53*b+.14*c),-.258*b,.068*d*a]
  case 'punch':return [.027*d*(a-b),.074*w,-.107*b,d*(-.51*a+.608*b+.141*c),-.209*b,.085*d*(a-b)]
  case 'kick':return [-.097*d*w,.056*w+.052*a,-.028*w,d*(-.26*a+.287*b),.244*b,.181*d*b]
  case 'guard':return [d*.023*w,.087*w,-.031*w,.23*d*w,-.082*w,-.048*d*w]
  case 'dodge':return [d*.082*w,.167*w,.054*w,-.383*d*w,-.287*w,-.362*d*w]
  case 'land':return [0,.183*(a+.51*b),.039*w,0,-.282*(a+.61*b),.024*d*w]
  case 'takeoff':return [0,.162*a,.039*a,0,-.27*a+.077*b,.055*d*b]
  default:return [0,0,0,0,0,0]
 }
}
const easeMin=(a,b,k)=>min(a,b)-max(0,k-abs(a-b))**2/(4*k)
export function locomotion(torso,hip,limbs){
 const solve=twoBone(),end=new T.Quaternion(),q=new T.Quaternion(),e=new T.Euler()
 let cycle=0,lastAir=0,landing=0,impact=0,lastSpeed=0
 const tracks=limbs.map(limb=>({limb}))
 function advance(dt,run,flight,pose,active){
  const {motion,reduced}=pose
  const cue=motionCue(motion),v=clamp(run),speed=clamp(pose.speed??v)
  const delta=clamp(finite(dt),0,.108)
  cycle=(cycle+delta*(1.24+1.08*v)*smooth(v/.13))%1
  const altitude=active&&!pose.boat&&!pose.riding?clamp(pose.air||0):0
  const airborne=active&&cue.grounded!==true?max(flight,smooth(altitude/.46),cue.grounded===false&&pose.air==null?1:0):0
  if(!active||reduced){landing=0;impact=0;lastAir=0}
  else{
   if(lastAir>.04&&airborne<=.04){
    landing=.41;impact=clamp(lastSpeed/8,.44,1)
   }
   lastAir=airborne
   if(airborne>.04)lastSpeed=max(0,-cue.verticalSpeed)
   else landing=max(0,landing-delta)
  }
  cue.landing=cue.action==='land'?0:impact*pulse(.41-landing,0,.092,.126,.41)
  cue.air=airborne
  cue.cycle=cycle
  cue.speed=speed
  cue.glide=max(flight,cue.action==='glide'?cue.amount:0)
  cue.bank=clamp(cue.bank+(motion?.bank==null?finite(pose.turn):0),-1,1)
  cue.root=rootAction(cue)
  return cue
 }
 function body(cue,t,speed,flight,qbody,stance,offer,standing){
  const {root:[shift,lower,push,twist,pitch,roll],bank,glide,landing,air}=cue
  const run=clamp(speed)*(1-air)
  if(standing){
   const pendulum=sin(TAU*cycle)
   torso.rotation.x+=pitch-.21*landing+glide*(.156*cue.pitch-.086*cue.speed)
   torso.rotation.y+=twist+.087*run*cos(TAU*cycle)
   torso.rotation.z+=roll-.214*bank*glide-.026*run*pendulum
   hip.rotation.y+=twist*.39-.111*run*cos(TAU*cycle)
   hip.rotation.z=-.026*stance+.033*run*pendulum+roll*.24
   // The pelvic root is shared by both femurs and the lumbar spine.
   const x=shift+(.022+.014*offer)*stance+.028*run*pendulum
   const z=push+.033*landing+.008*stance
   const step=run*(.029+.04*speed+.018*cos(TAU*cycle*2+.37))
   torso.position.set(x,.898-lower-step-.144*landing+.0026*sin(t*2)*(1-run),z)
   hip.position.copy(torso.position)
  }else{
   torso.rotation.x+=pitch+cue.pitch*.102
   torso.rotation.y+=twist
   torso.rotation.z+=roll-.112*bank
   hip.rotation.y+=twist*.29
   // Keep both boots on the sword when compressing the knees before a cut.
   torso.position.y-=lower*.52;hip.position.y=torso.position.y
  }
 }
 function feet(cue,qbody,run,stance,offer,castBoots){
  const {amount:w,action,side,wind,hit,air,glide}=cue
  const L=.392*qbody.legs,M=.396*qbody.legs
  let top=hip.position.y-.0195*qbody.legs
  const sprint=smooth(run/.353),charge=['guard','punch','thrust','slash','dodge'].includes(action)?w:0
  const reach=L+M-.001
  for(const f of tracks){
   const {limb:l}=f,d=l.d
   const stride=strideAt(cue.cycle+(d<0?.5:0),run,qbody.legs)
   const step=(1-air)*(1-charge*.55)
   const kick=d===side&&action==='kick'?w:0
   const lead=d===side?1:-1
   const X=.096*d*qbody.hip
   const x=X*cos(hip.rotation.y)
   f.dx=hip.position.x+x
   f.dy=x*sin(hip.rotation.z)
   f.dz=hip.position.z-X*sin(hip.rotation.y)
   const ankleX=(.096*qbody.hip+.015*(1-sprint)+.03*offer+.048*charge)*d
   const groundZ=(.012-.061*d-.039*d*offer)*stance-.143*lead*charge+stride.z*step
   const groundTilt=stride.tilt*step
   const form=cue.form
   // Straighten the line from the hip to the toes as the body tips down.
   // Hovering leaves one knee bent, with the other boot hanging below it.
   const trail=form?form.weight*smooth((form.leanRad-.38)/.84):0
   const hover=form?.style==='hover'?form.weight:0
   const angle=groundTilt-air*(.327+.27*glide+.089*d-.18*trail-.21*hover)+kick*.253
   const roll=angle<0?(castBoots?.167:.171):(castBoots?.057:.061)
   const base=(castBoots?.092:.09)*qbody.legs
   const support=base*cos(angle)+roll*abs(sin(angle))*qbody.thigh
   f.x=ankleX*(1-sprint*.206)+air*(.051*d-.082*cue.bank)
   f.y=support+stride.lift*qbody.legs*step+air*(.103+.119*glide+.036*d)
   f.z=groundZ*qbody.legs+air*(.149+.239*glide+.16*d)
   if(form){
    f.y=mix(f.y,base+.056+.028*d,trail)
    f.z=mix(f.z,.118+.049*d,trail)
    f.x-=trail*.041*d
    f.y=mix(f.y,base+.111-.07*d,hover)
    f.z=mix(f.z,.16-.179*d,hover)
   }
   if(kick){
    f.y+=kick*.332+.182*wind+.56*hit
    f.z-=qbody.legs*(.19*kick+.528*hit)
   }
   f.angle=angle
   f.yaw=-d*(.142+.137*(d<0?offer:0))*(1-sprint*.74)-d*charge*.164
   const horizontal=(f.x-f.dx)**2+(f.z-f.dz)**2
   // A soft minimum avoids a vertical snap as support changes feet.
   const cap=f.y+sqrt(max(.01,reach*reach-horizontal))-f.dy
   top=easeMin(top,cap+.4*air,.007)
   f.contact=(run<.01||stride.contact)&&!air&&!kick
  }
  const drop=hip.position.y-.0195*qbody.legs-top
  hip.position.y-=drop;torso.position.y-=drop
  for(const f of tracks){
   const {limb:l}=f
   const {thigh,knee,shoe,d}=l
   thigh.position.set(f.dx,top+f.dy,f.dz)
   const ankle=solve(thigh,knee,L,M,f.x-f.dx,f.y-thigh.position.y,f.z-f.dz,.105*d,0,-1)
   end.setFromEuler(e.set(f.angle,f.yaw,0,'YXZ'))
   shoe.quaternion.copy(q.copy(ankle).invert()).multiply(end)
   l.contact=f.contact
  }
 }
 return {advance,body,feet}
}

// Local upper arm elevation, abduction and axial rotation, then elbow flexion
// and forearm twist. Humerus reaches its peak before the wrist follows it.
const clips={
 slash:[
  [0,.24,.22,0,.71,.11,0],[.235,1.94,1.27,-.59,1.16,-.23,-.28],
  [.454,1.53,.52,-.15,.37,.31,.23],[.66,.987,-.346,.38,.52,.69,.47],[1,.24,.22,0,.71,.11,0]],
 thrust:[
  [0,.24,.22,0,.71,.11,0],[.229,-.53,.452,.12,1.985,-.42,-.134],
  [.462,1.388,.17,.073,.185,.026,.025],[.591,1.483,.123,0,.19,.063,.034],[1,.24,.22,0,.71,.11,0]],
 punch:[
  [0,.24,.22,0,.71,.11,0],[.234,-.396,.36,.12,2.04,-.1,-.21],
  [.45,1.32,.105,.047,.18,.11,.05],[.543,1.455,.086,.04,.146,0,.062],[1,.24,.22,0,.71,.11,0]],
 kick:[[0,.23,.29,0,.81,.38,0],[.311,.762,.71,-.48,1.11,.55,0],[.602,-.59,.81,-.39,.96,.22,0],[1,.23,.29,0,.81,.38,0]],
 guard:[[0,.196,.272,.19,1.949,.37,-.17],[1,.196,.272,.19,1.949,.37,-.17]],
 dodge:[[0,.105,.37,.42,1.42,0,0],[.481,-.275,.61,.416,1.177,.29,.36],[1,.105,.37,.42,1.42,0,0]],
 takeoff:[[0,.189,.28,.19,.84,0,0],[.232,-.536,.47,.193,.547,-.33,.39],[.603,.74,1.06,-.28,.726,.42,.16],[1,.189,.28,.19,.84,0,0]],
 land:[[0,.33,.65,-.12,.96,.57,0],[.235,.148,.987,-.23,.726,.52,.21],[1,.33,.65,-.12,.96,.57,0]]
}
export function actionFrame(action,phase){
 const keys=clips[action]
 if(!keys)return null
 let i=1
 while(i<keys.length-1&&phase>keys[i][0])i++
 const a=keys[i-1],b=keys[i],t=smooth((phase-a[0])/(b[0]-a[0]))
 return a.slice(1).map((x,j)=>mix(x,b[j+1],t))
}
const target=new T.Quaternion(),angles=new T.Euler()
function turn(joint,x,y,z,w){
 joint.quaternion.slerp(target.setFromEuler(angles.set(x,y,z,'YXZ')),w)
}
export function animateArm(limb,cue,pose,run,offering,bow,wave,shoot,special,t){
 const {d,arm,elbow,wrist,hand}=limb
 const {action,amount:w,hit,wind,follow,side,bank,glide,landing,air}=cue
 const lead=side===d
 let grip=pose.grip??(limb.armed?1:shoot?.88:special?.68:run*.47)
 if(pose.portraitCode==='N04'&&d===-1)grip=max(grip,.927*(pose.display||0))
 let open=wave,sign=0
 if(!special){
  arm.rotation.x-=.16*landing+.13*air
  arm.rotation.z+=d*(.33*landing+.18*air)+.213*glide*bank
  elbow.rotation.x+=.151*air+.279*landing
  wrist.rotation.x+=.156*air
  open=max(open,glide*.61)
 }
 if(cue.form&&!wave&&!shoot&&!bow&&!limb.armed){
  const {style,weight,leanRad}=cue.form
  const breeze=.022*sin(t*2.4+d*.71),trim=d*.11*bank
  // YXZ shoulder angles are relative to the chest. The pointing arm
  // compensates for torso inclination to keep the fingertips ahead.
  if(style==='reach'&&d>0){
   turn(arm,1.49+leanRad+breeze,.04,.1+trim,weight)
   turn(elbow,.155,-.22,.035,weight)
   turn(wrist,-.063,-.59,-.09,weight)
   open=mix(open,.3,weight)
  }else if(style==='dive'||style==='reach'){
   const sweep=style==='reach'?.76:.32
   turn(arm,-.36+breeze,d*-.21,d*(sweep+trim),weight)
   turn(elbow,.24,d*-.173,-d*.14,weight)
   turn(wrist,-.19,-d*.39,d*.044,weight)
   open=mix(open,.22,weight)
  }else if(style==='hover'){
   turn(arm,-.27+breeze,d*.125,d*(.65+trim),weight)
   turn(elbow,.81,d*.39,d*.41,weight)
   turn(wrist,-.39,d*-.82,-d*.08,weight)
   open=mix(open,.76,weight)
  }else{
   turn(arm,-.08+breeze,d*.049,d*(1.435+trim),weight)
   turn(elbow,.211,d*.094,-d*.095,weight)
   turn(wrist,.065,d*-.338,-d*.172,weight)
  }
 }
 const clip=actionFrame(action,cue.phase)
 if(clip&&w>0){
  const sword=action==='slash'||action==='thrust'
  const fist=action==='punch'||action==='kick'
  if(lead||action==='guard'||action==='land'||action==='takeoff'){
   const [raise,out,twist,curl,roll,flex]=clip
   turn(arm,raise,d*twist,d*out,w)
   turn(elbow,curl,d*roll,0,w)
   turn(wrist,flex,d*(sword?-.51+.52*hit+.55*follow:fist?.276:-.124),-.12*d*wind,w)
   grip=mix(grip,fist||sword||action==='guard'?1:.16,w)
  }else{
   const reach=sword?-.491*hit:-.195
   turn(arm,.22+.55*wind+reach,d*.174,d*(sword?.51+.53*hit:.266),w)
   turn(elbow,(sword?.852:1.71)-.37*wind,d*.381,0,w)
   turn(wrist,-.226,-d*.55,-.174*d,w)
   sign=sword?w:0
   grip=mix(grip,fist?.946:.12,w)
  }
 }
 // Scapulohumeral rhythm. The shoulder girdle follows, rather than taking
 // the entire upper arm's rotation and pulling the neckline up to the ear.
 const lift=clamp((1-arm.quaternion.w**2)*1.19)
 const shift=special?0:.025*lift
 arm.position.y+=shift
 arm.position.z=special?0:-.012*lift-.019*(lead?hit:0)
 limb.clavicle?.rotation.set(0,d*(.045*lift+.09*(lead?hit:0)),d*.16*lift)
 hand.poseHand(t,{grip:clamp(grip),offer:d>0?offering:0,open:clamp(open+bow*.335),sign,relax:1,reduced:pose.reduced})
}
