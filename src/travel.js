import * as T from 'three'
import {constrain,avoidRock} from './solid.js'
import {palaceFlight} from './cloud-path.js'
import {beyond,cloudGate,court} from './cloud-map.js'
import {bounds} from './regions.js'
import {clamp,dist,mix,floor} from './atlas.js'
import {whaleClearance} from './whale-motion.js'
import {angleDiff,cancel} from './journey.js'
import {Batch} from './craft.js'
import {beastOf,bonded} from './beastLore.js'
import {caches} from './relics.js'
import {weave} from './silk-loom.js'
import {wingProfile} from './wing-rules.js'
const {sin,cos,min,max,abs,hypot,exp,atan2,PI}=Math

// The moving deck uses the same curve as the whale mesh. Both manual
// touchdown and the assisted approach end in this local coordinate system.
export function travel(p,whale,state,api,obstacles=[]){
 let mode='',pose='',goal='',dest=null,depart=0,phase='',turn=0,climb=0,deckYaw=0
 const local=new T.Vector3(),pad=new T.Vector3(),relative=new T.Vector3()
 const clearWhale=whaleClearance(whale)
 let approach=null,stall=0
 let spell=0,scent=null,portal=null,onTrail=false
 const recharge=Object.create(null)
 const airborne=()=>mode==='wing'||mode==='sword'||!!beastOf(mode)
 let design=state.wings,tuning=wingProfile(design)
 function wings(){
  if(design!==state.wings){design=state.wings;tuning=wingProfile(design)}
  return tuning
 }
 function cancelSpell(){spell=0;scent=null;onTrail=false}
 function invoke(a){
  if(!a)return false
  if(recharge[a.id]>0){api.toast?.(a.skill+' · 再等 '+Math.ceil(recharge[a.id])+' 秒',1200);return false}
  goal='';dest=null;climb=0;depart=1.65
  let line=''
  if(a.id==='qilin'){
   const length=c=>hypot(p.x-c.x,p.y-c.y,p.z-c.z)
   scent=null
   for(const c of caches){
    if(c.sub||state.found?.['cache/'+c.id])continue
    if(!scent||length(c)<length(scent))scent=c
   }
   if(!scent){api.toast?.('陆上宝匣已经找齐。',2200);return false}
   line='金线指向'+scent.name+' · '+Math.ceil(length(scent))+' 米'
   p.view=atan2(p.x-scent.x,p.z-scent.z)
  }else if(a.id==='dragon'){
   if(portal){
    Object.assign(p,portal,{vx:0,vy:0,vz:0})
    portal=null
    line='穿过龙门，重回留印处'
   }else{
    portal={x:p.x,z:p.z,y:p.y,view:p.view,yaw:p.yaw,pitch:p.pitch}
    line='此处已留龙门 · 再用一次即可返回'
   }
  }else if(a.id==='crane')line='鹤举 · 乘风高飞'
  else line='逐日 · 朝前疾驰'
  spell=a.active;recharge[a.id]=a.wait*(1-.05*clamp(state.modes?.ling?.allies?.[a.id]||0,0,5))
  api.sfx(a.id==='dragon'?'whale':a.id==='qilin'?'good':'wind')
  api.toast?.(line,2300)
  return true
 }
 const board=()=>mode==='aboard'
 const reset=()=>{
  cancelSpell()
  mode=pose=goal=phase='';dest=null;climb=turn=0;depart=0
  p.y=floor(p.x,p.z,p.y);p.vx=p.vz=p.vy=p.leap=p.run=p.fly=0;p.on=true;p.boat=p.y<.18
  cancel(p)
 }
 const onDeck=()=>local.set(-4.47,whale.dorsal(-4.47)-.018,0).multiplyScalar(whale.group.scale.x).applyQuaternion(whale.group.quaternion).add(whale.group.position)
 const orient=()=>PI/2+whale.group.rotation.y
 function take(kind='wing'){
  if(kind==='sword'&&state.modes.sword?.qualified!==true)return false
  const a=beastOf(kind)
  if(a&&!bonded(state,kind)){
   api.toast?.('到'+a.where+'开匣，或去御灵岛结契。',2600);return false
  }
  cancelSpell()
  const lift=!airborne()
  const fromBack=board()
  mode=kind;pose=goal='';cancel(p);dest=null;p.boat=p.on=false;p.leap=0
  p.vy=lift?(kind==='wing'?wings().lift*.87:9):0;climb=lift?.49:0;depart=1.28
  if(fromBack)p.view=orient()
  if(lift){p.pitch=-.26;p.zoom=6.65;p.y+=.16}
  if(a){
   p.pitch=kind==='dragon'?-.21:-.19;p.zoom=a.zoom
   if(kind==='qilin'&&p.y-floor(p.x,p.z,p.y)<1.2){
    onTrail=true;p.vy=climb=0
   }
   api.discovery?.('beast/'+a.id,'结缘 · '+a.name,a.skill+'，'+a.text+'。')
   api.toast?.(a.name+' · '+a.skill+'　'+a.text,3000)
  }
  api.sfx('wind')
  return true
 }
 function bind(){
  let at=onDeck()
  p.view+=angleDiff(orient(),deckYaw);deckYaw=orient()
  p.x=at.x;p.z=at.z;p.y=at.y;p.yaw=orient()
  p.on=true;p.boat=false;p.fly=p.run=p.vx=p.vy=p.vz=0
 }
 function landBack(){
  cancelSpell();mode='aboard';pose=goal='';cancel(p);bind()
  p.view=orient()-1.21;p.pitch=-.16;p.zoom=10.4
  api.discovery('back','鲸背来客','落在星鲸的背上，和白猫一起看云。')
  api.toast('已落在鲸背　·　可以坐卧、转镜或再次起飞',3000);api.sfx('whale')
 }
 function action(k){
  if(k==='wing'||k==='sword'||beastOf(k))return take(k)
  if(k==='pulse')return invoke(beastOf(mode))
  if(k==='whale'){
   cancelSpell()
   if(board())return
   if(!airborne())take()
   goal='whale';phase='rise';dest=null;climb=0;cancel(p);clearWhale.begin(p)
   api.sfx('whale')
  }else if(k==='land'){
   cancelSpell()
   if(board())take()
   if(airborne()){goal='land';climb=0;depart=1.8;cancel(p)}
  }else if(k==='horse'){
   if(!p.on||p.boat||board()){api.toast('落到陆地上再唤马吧');return}
   pose='';mode='horse';cancel(p);p.zoom=max(6.7,p.zoom);api.sfx('wind')
  }else if(k==='walk'){
   if(airborne())return action('land')
   // Automatic dismounts at the waterline keep the remaining waypoints.
   const boarding=mode==='horse'&&p.boat
   mode='';pose=''
   if(!boarding)cancel(p)
   p.zoom=5.48
  }
  else if(k==='stop'){spell=0;goal='';cancel(p);dest=null;p.vx=p.vz=p.vy=climb=0}
  else if(k==='rise'&&airborne()){
   // A tap starts climbing without braking through a turn or a sprint.
   goal='';dest=null;climb=0
   p.vy=max(p.vy,mode==='wing'?wings().lift*.65:6.5)
  }
  else if(['sit','lie','side','stand'].includes(k)){
   if(!p.on||p.boat){api.toast('在陆地或鲸背上歇一会儿吧');return}
   if(mode==='horse')mode=''
   cancel(p);p.run=p.vx=p.vz=0
   pose=k==='stand'?'':k
   if(pose){p.view=p.yaw+(board()?-1.47:2.52);p.pitch=pose==='sit'?-.18:-.51;p.zoom=board()?5.12:3.82}
   else {p.view=board()?orient()-1.21:p.yaw;p.pitch=-.19;p.zoom=board()?10.4:5.48}
  }
 }
 function step(dt,input){
  const n=airborne()?max(1,Math.ceil(dt*80)):1
  let taken=false
  for(let i=0;i<n;i++){
   const moved=travelSlice(dt/n,input)
   if(!moved)return taken
   taken=true
   if(!airborne())break
  }
  return taken
 }
 function travelSlice(dt,input){
  let {forward=0,right=0,up,down,sprint}=input
  for(const id in recharge)recharge[id]=max(0,recharge[id]-dt)
  spell=max(0,spell-dt)
  if(!spell)scent=null
  const beast=beastOf(mode)
  if(mode==='qilin'&&(up||goal))onTrail=false
  const l=hypot(forward,right)
  if(board()){
   bind()
   if(up)take()
   return true
  }
  if(!airborne()){
   if(pose&&(l>.05||p.way.length||!p.on)){
    pose='';p.pitch=-.2;p.zoom=5.48
   }
   turn=mix(turn,right,1-exp(-dt*7))
   return false
  }
  p.boost=max(0,p.boost-dt);climb=max(0,climb-dt);depart=max(0,depart-dt)
  if(l>.04||up||down)goal=''
  const wing=mode==='wing'?wings():null
  if(down)climb=0
  // During free flight climbing costs some airspeed. Pitching down
  // converts that height back into speed, especially on the swept bat wing.
  const pitch=clamp(p.vy/(wing?.lift||10),-1,1)
  const glide=!wing||goal?1:1-pitch*(wing.id==='rocket'?.032:wing.id==='demon'&&pitch<0?.235:.115)
  const speed=(beast?.speed??wing?.speed??18)*glide*(state.found?.['forge/ring']?1.3:1)*(sprint||p.boost>0?1.62:1)
  let dx=(-sin(p.view)*forward+cos(p.view)*right)/max(1,l)*speed
  let dz=(-cos(p.view)*forward-sin(p.view)*right)/max(1,l)*speed
  let vertical=(up||climb>0?1:0)-(down?1:0)
  let vy=vertical*(beast?.lift??wing?.lift??13)*(vertical>0&&state.found?.['cache/summit']?1.4:1)
  if(spell>0&&!goal){
   if(mode==='crane'){
    if(down)spell=0
    else vy=max(vy,25)
   }
   if(mode==='pegasus'){
    dx=-sin(p.view)*max(42,speed);dz=-cos(p.view)*max(42,speed)
   }
  }
  let target=onDeck()
  if(goal==='whale'||goal==='point'||goal==='region'){
   const q=goal==='whale'?target:dest,D=dist(q,p)
   if(goal==='whale'){
    if(D<1.75&&phase==='rise'&&p.y>q.y+1.7)phase='sink'
    const high=phase==='rise'?q.y+3.8:q.y-.33
    vy=clamp((high-p.y)*3,-6,14)
    const mark=phase==='rise'?clearWhale.meet(p,q):q
    dx=(mark.x-p.x)*3.6;dz=(mark.z-p.z)*3.6
    if(D<1.28&&phase==='sink'&&p.y<q.y+.31){landBack();return true}
   }else {
    dx=(q.x-p.x)*3;dz=(q.z-p.z)*3
    if(goal==='region'){
     vy=clamp((max(30,q.y+9)-p.y)*2.2,-8,14)
     if(q===cloudGate&&!beyond(state)&&abs(p.z-court.z)<47&&abs(p.x-court.x)<47){
      if(!approach)approach=palaceFlight(p,obstacles,!!beast)
      const a=approach[0]
      if(a){
       const len=hypot(a.x-p.x,a.y-p.y,a.z-p.z)
       const gain=min(3.6,min(13.5,speed)/max(len,.01))
       dx=(a.x-p.x)*gain;dz=(a.z-p.z)*gain;vy=(a.y-p.y)*gain
       if(len<.67&&approach.length>1)approach.shift()
      }
     }
     if(D<.5&&(q!==cloudGate||p.y>72&&(!approach||approach.length<2))){goal='land';dest=null;climb=0;p.view=q.view;p.pitch=q===cloudGate?.022:-.25}
    }else if(D<.36)goal=''
   }
   const mag=hypot(dx,dz),factor=min(1,speed/max(.01,mag))
   dx*=factor;dz*=factor
   if(D>4&&p.approach<=0)p.view+=angleDiff(atan2(p.x-q.x,p.z-q.z),p.view)*(1-exp(-dt*3.7))
  }
  if(goal==='land')vy=-11.5
  const control=wing&&!goal?wing.control:mode==='dragon'?6:mode==='qilin'?15:9
  const damp=1-exp(-dt*control)
  if(wing&&vy<0&&(down||goal==='land')){
   // Flare over the last few metres. Retain enough sink to reach the
   // ground on a high refresh display even after a slow precision approach.
   const room=max(0,p.y-floor(p.x,p.z,p.y)-.11)
   vy=max(vy,-Math.sqrt(4+24*room))
  }
  p.approach=max(0,p.approach-dt)
  p.vx=mix(p.vx,dx,damp);p.vz=mix(p.vz,dz,damp)
  p.vy=mix(p.vy,vy,wing&&!goal?1-exp(-dt*max(8,control)):damp)
  const prevX=p.x,prevZ=p.z,prevY=p.y
  p.x=clamp(p.x+dt*p.vx,bounds.west,bounds.east);p.z=clamp(p.z+dt*p.vz,bounds.north,bounds.south)
  const ceiling=state.found?.['forge/ring']?100:abs(p.x-court.x)<48&&abs(p.z-court.z)<48?98:85
  p.y=min(ceiling,p.y+dt*p.vy)
  if(!beyond(state)){
   constrain(p,obstacles,prevX,prevZ,prevY,beast?.68:.33,beast?3.26:1.84)
   avoidRock(p,prevY)
   clearWhale.push(p,!!beast)
  }
  const h=floor(p.x,p.z,p.y)
  if(goal==='region'||goal==='land'){
   stall=hypot(p.x-prevX,p.y-prevY,p.z-prevZ)<dt*.28?stall+dt:0
   if(stall>.72){
    stall=0
    if(approach?.length&&dest===cloudGate)approach=null
    else{goal='';dest=null;api.toast?.('前方有遮挡，已悬停。移到开阔处再试。',2100)}
   }
  }
  if(mode==='qilin'&&!goal&&!up&&!down){
   if(p.y-h<.57)onTrail=true
   if(onTrail){
    // Four hooves skim the sea or touch the meadow. Long drops glide
    // down at a bounded speed, even at the edge of a floating mountain.
    p.y=max(h+.033,p.y-17*dt);p.vy=0
   }
  }
  if(p.y>ceiling-.01)p.vy=min(0,p.vy)
  const v=hypot(p.vx,p.vz)
  const yawStep=v>.24?angleDiff(atan2(-p.vx,-p.vz),p.yaw)*(1-exp(-dt*(wing?.control??10))):0
  p.yaw+=yawStep
  // Lateral acceleration, not a held strafe key, banks the body. A
  // curved camera-steered or auto-guided path now leans into the bend.
  const lean=clamp(atan2(-yawStep*v,max(.00001,dt*19)),-1,1)
  turn=mix(turn,lean,1-exp(-dt*8.6));p.run=mix(p.run,clamp(v/15),damp);p.fly=1
  if(!depart&&!goal&&p.vy<=.2&&dist(p,target)<5.9){
   relative.set(p.x,p.y,p.z).sub(whale.group.position).applyQuaternion(whale.group.quaternion.clone().invert()).divideScalar(whale.group.scale.x)
   const {x,y,z}=relative
   if(x< -2.36&&x> -7.58&&abs(z)<1.98){
    let roof=whale.dorsal(x,z)
    if(y>roof-1.24&&y<roof+.45){landBack();return true}
   }
  }
  if(p.y<=h+.11&&(down||goal==='land')){
   reset();api.sfx('tap');return true
  }
  // Clearance applies only in cruise. Clamping a descending frame here
  // prevented the last 33 cm of descent on high-refresh displays.
  p.y=max(p.y,h+(down||goal==='land'?0:onTrail?.033:.44))
  return true
 }
 return {safeWhaleLens:clearWhale.safeLens,get wing(){return wings()},get beast(){return beastOf(mode)||null},
  get cooldown(){return Math.ceil(recharge[mode]||0)},
  get pulse(){return spell/(beastOf(mode)?.active||1)},
  get scent(){return scent},get gate(){return portal},get onTrail(){return onTrail},
  get mode(){return mode},get pose(){return pose},get goal(){return goal},get turn(){return turn},get air(){return airborne()},get aboard(){return board()},
  get height(){return Math.round(p.y-floor(p.x,p.z,p.y))},get range(){return Math.round(onDeck().distanceTo(pad.set(p.x,p.y,p.z)))},
  get destination(){return dest},setPoint(q){cancelSpell();approach=null;stall=0;goal=q.region?'region':'point';dest=q;climb=0},action,step,reset}
}

// A double-edged blade with raised central ridge and swept bronze guard.
export function flyingBlade(){
 const group=new T.Group(),b=new Batch(),shine=new Batch()
 for(let s of [-1,1]){
  const shape=[[-2.28,0],[-1.73,.136],[-.11,.19],[.94,.148],[1.05,.1]]
  for(let i=0;i<shape.length-1;i++){
   const [a,w]=shape[i],[z,v]=shape[i+1]
   for(let h of [1,-1]){
    b.tile([0,h*.049,a],[s*w,0,a],[s*v,0,z],[0,h*.049,z],s===1?0xc6ebf2:0x66b1c9)
    shine.tile([s*w,0,a],[s*w*.89,h*.009,a],[s*v*.89,h*.009,z],[s*v,0,z],0xbdfdff)
   }
  }
  b.path([[0,0,1.07],[.22*s,.013,1.08],[.33*s,.02,.99],[.37*s,.02,.83]],.041,0xf0b152,8)
  b.ball(.365*s,.02,.83,.06,.06,.06,0xffcd69)
  shine.rod([0,.052,-1.87],[.056*s,.052,.91],.006,.013,0x67fff8)
 }
 b.rod([0,0,.99],[0,0,1.76],.091,.066,0x153f54,10)
 for(let k=0;k<=8;k++)b.rod([0,0,1.15+.07*k],[0,0,1.17+.07*k],.082,.081,0xefaf54,10)
 b.ball(0,0,1.78,.103,.104,.102,0xffbd56)
 b.ball(0,.05,1.046,.104,.064,.09,0x4aeee2)
 const blade=b.mesh(),glow=shine.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),false,false)
 group.add(blade,glow)
 return {group,...weave(group)}
}
