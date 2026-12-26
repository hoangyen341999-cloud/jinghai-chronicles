import * as T from 'three'
import {clamp,smooth,mix} from './atlas.js'
import {disposeTree} from './craft.js'
import {castById} from './cast.js'
import {createHero} from './hero.js'
import {flyingBlade} from './travel.js'
import {blade,afterimage} from './sword-garden.js'
import {king} from './titan-king.js'
import {land} from './titan-land.js'
import {halo,sprite} from './titan-forge.js'
import {effects} from './titan-fx.js'
import {sparringCourt} from './arena-court.js'

const {PI,sin,cos,max,min,tan,abs,exp}=Math
const V=T.Vector3,up=new V(0,1,0),forward=new V(0,0,-1)
const blue=0x70e9ff,gold=0xffcd72,rose=0xff8078,mint=0x7bffba
const tint=[blue,gold,mint,0xcb93ff,rose,0xe1f3ff]
const noWake={enabled:false}
function mesh(root,shape,color,opacity=.86){
 const material=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending})
 material.forceSinglePass=true
 const q=new T.Mesh(shape,material)
 root.add(q)
 return q
}
function ring(root,radius,width,color,opacity,span=2*PI){
 const q=mesh(root,new T.RingGeometry(radius-width,radius,88,1,0,span),color,opacity)
 q.rotation.x=-PI/2
 return q
}
const age=(s,now)=>s?clamp((now-s.from)/(s.to-s.from)):1

// A compact sword fan for close-quarters duels. Its travel interval is the
// server's telegraph, including time spent lifting the sword before release.
function duelFan(root,glow,color){
 const blades=Array.from({length:9},()=>{
  const holder=new T.Group()
  root.add(holder)
  const ray=mesh(holder,new T.OctahedronGeometry(1),color)
  const wake=mesh(holder,new T.ConeGeometry(.048,1,7),color,.45)
  ray.scale.set(.054,.054,.31)
  wake.rotation.x=PI/2;wake.position.z=.43
  const light=sprite(holder,glow,color,0,0,0,1.22,.8)
  return {holder,ray,wake,light}
 })
 const delta=new V(),point=new V(),direction=new V()
 const slash=mesh(root,new T.RingGeometry(.87,.94,40,1,-1.22,2.44),color)
 return (cast,now,start,end)=>{
  const u=age(cast,now),burst=cast?.kind==='burst'
  const charge=burst?.36:.29
  const k=clamp((u-charge)/(1-charge)),power=sin(k*PI)
  delta.subVectors(end,start)
  slash.visible=!burst&&u<1&&k>0
  if(slash.visible){
   slash.position.lerpVectors(start,end,k)
   slash.position.y+=1.05
   slash.rotation.set(.26,delta.x<0?PI:0,cast.side*(.43+1.06*k),'YXZ')
   slash.material.opacity=.28+power*.63
   slash.scale.setScalar(cast.kind==='heavy'?1.28:.84)
  }
  for(const [j,b] of blades.entries()){
   b.holder.visible=u<1&&(burst||!j)
   if(!b.holder.visible)continue
   const a=j*2*PI/9,spread=burst?sin(PI*(.35*u+.65*k))*1.39:0
   const c=burst?gold:color
   const height=burst?sin(a)*spread:.39*power
   point.lerpVectors(start,end,k)
   point.y+=1.12+height+(burst?.58:0)*(1-k)
   point.z+=spread*cos(a)
   b.holder.position.copy(point)
   direction.subVectors(end,point);direction.y+=1.03
   b.holder.quaternion.setFromUnitVectors(forward,direction.normalize())
   b.ray.material.color.set(c);b.light.material.color.set(c);b.wake.material.color.set(c)
   b.holder.scale.setScalar(burst?.76:1.14)
   b.wake.visible=k>0
   b.light.material.opacity=burst?.48:.87
  }
 }
}

// Each participant uses the same articulated body, wrist attachment and
// flight rig as the mountain challenge. A peer only supplies a preset id and
// cloak colour. The local face stays local, including imported portraits.
function fighter(scene,glow,p,index,own,state){
 const group=new T.Group(),face=castById(p.avatar)?.face
 const suit=own?state:{bareCape:!!face,costume:'sail',modes:{visage:{face}}}
 const hero=createHero(p.color,suit),board=flyingBlade()
 const wrist=hero.limbs[1].wrist
 const {base,tassel,sparkle}=blade(wrist,!own,glow)
 const trail=afterimage(group,!own)
 const color=own?gold:tint[index%tint.length]
 const shadow=new T.Mesh(new T.PlaneGeometry(2.33,1.44),new T.MeshBasicMaterial({color:0x070b16,map:glow,transparent:true,opacity:.94,depthWrite:false}))
 shadow.rotation.x=-PI/2
 const aura=new T.Group(),shield=mesh(aura,new T.SphereGeometry(1.06,24,16),blue,.16)
 const edge=mesh(aura,new T.TorusGeometry(1.02,.014,8,56),blue,.86)
 const band=ring(aura,1.04,.028,blue,.76)
 const flare=sprite(group,glow,color,0,0,0,2.45,.8)
 const halo=ring(group,.748,.021,color,own?.88:.49)
 const second=ring(group,.68,.034,color,.76,1.41*PI)
 const lift=ring(group,.68,.04,mint,.76)
 const marker=sprite(group,glow,color,0,0,0,1.95,.35)
 const flash=sprite(group,glow,rose,0,0,0,3,.89)
 group.add(hero.group,board.group,shadow,aura)
 scene.add(group)
 const position=hero.group.position,anchor=new V(),axis=new V(),local=new T.Quaternion()
 const glowTrail=Array.from({length:6},()=>sprite(group,glow,blue,0,0,0,1.2,.45))
 let fan
 function pose(p,now,t,dt,raid,slot,still){
  const {x,y,z,yaw}=slot,c=p.action,u=age(c,now),kind=u<1?c.kind:''
  const dash=kind==='dodge',defend=p.guard>now,healing=kind==='heal'
  const fallen=!p.hp
  const attack=['heavy','burst','attack'].includes(kind)
  const phase=attack?clamp(u*(raid?1.31:1.04)):u
  const action=fallen?'':dash?'dodge':defend?'guard':healing?'takeoff':
   attack?kind==='attack'?'slash':'thrust':raid?'glide':''
  const swing=attack?sin(PI*phase):0
  const hurt=p.hurt?clamp(1-(now-p.hurt)/470):0
  const healed=p.healed?clamp(1-(now-p.healed)/1160):0
  const side=c?.side||1
  const lunge=raid?.71*swing:(kind==='heavy'?.71:kind==='burst'?.35:.56)*swing
  const evade=dash?sin(PI*u)**.76:0
  const sway=still||fallen?0:sin(t*2.28+index*.64)
  const liftY=(raid?.061*sway:0)+(raid?.24:.42)*evade
  const offset=(still?.38:1)*(raid?.58:1.1)*side*evade
  const recoil=still?0:hurt*.19
  const forwardStep=lunge-recoil-(raid?0:.33*evade)
  position.set(x+cos(yaw)*offset-sin(yaw)*forwardStep,y+liftY,z-sin(yaw)*offset-cos(yaw)*forwardStep)
  hero.group.rotation.set(raid?-.033:0,yaw,raid?-.16*evade*side:0,'YXZ')
  const motion={action,phase,side:dash?side:1,weight:1,bank:side*evade*.5,grounded:!raid,gazeY:raid?.46:0}
  hero.step(t,0,0,dt,0,fallen,{
   activity:fallen?'sit':raid?'sword':'',speed:raid?.31:.1,air:raid?1:0,motion,reduced:still,
   expression:fallen?'eyes':'calm'
  })
  board.group.visible=raid
  if(raid){
   board.group.position.copy(position);board.group.position.y-=.046
   board.group.quaternion.copy(hero.group.quaternion)
   board.step(t,.34,noWake)
  }
  shadow.visible=!raid
  shadow.position.set(position.x,.013,position.z)
  shadow.material.opacity=.91-.49*evade
  const angle=defend?.15:mix(1.59,.83+(side<0?2.89:-1.82)*smooth(phase),swing)
  const bx=sin(angle),bz=-cos(angle)
  axis.set(bx*cos(yaw)+bz*sin(yaw),defend?1.46:healing?1.31:-.38+swing*(1.16+.96*cos(PI*phase)),-bx*sin(yaw)+bz*cos(yaw)).normalize()
  wrist.getWorldQuaternion(local).invert()
  base.quaternion.setFromUnitVectors(up,axis)
  tassel.quaternion.copy(base.quaternion).invert();base.quaternion.premultiply(local)
  sparkle.scale.setScalar(.26+.71*swing+(defend?.32:0))
  base.visible=!fallen
  trail(base,still||fallen?0:swing*.86)
  anchor.set(x,y,z)
  const footY=y+(raid?-.03:.025)
  halo.visible=second.visible=!fallen
  halo.position.set(x,footY,z)
  second.position.copy(halo.position);second.rotation.z=t*1.39+index
  marker.position.set(x,footY,z);marker.visible=raid
  aura.position.copy(position);aura.position.y+=.93
  aura.visible=!!(defend||dash)&&!fallen
  shield.material.opacity=defend?.16+.04*sin(8*t):.09
  edge.rotation.set(.18*sin(t*3),yaw+.37*sin(t*3),0)
  band.rotation.z=t
  band.rotation.y=.31*sin(t*4)
  lift.visible=healed>0
  lift.position.set(position.x,position.y+(1-healed)*1.96,position.z)
  lift.material.opacity=healed
  flare.visible=!!(healing||healed||defend)
  flare.position.copy(aura.position)
  flare.material.color.set(healing||healed?mint:blue)
  flare.material.opacity=healing?.68:healed?.76*healed:.28
  flash.visible=hurt>0;flash.position.copy(aura.position)
  flash.material.opacity=hurt
  for(const [j,sp] of glowTrail.entries()){
   sp.visible=dash&&!still&&u>j*.041
   if(!sp.visible)continue
   const k=sin((u-j*.041)*PI)**.76
   sp.position.set(x+cos(yaw)*side*k*(raid?.58:1.1),y+.97+.3*k,z-sin(yaw)*side*k*(raid?.58:1.1))
   sp.material.opacity=(.64-.08*j)*evade
  }
 }
 function duel(p,other,now){
  if(!fan&&p.cast)fan=duelFan(group,glow,own?blue:rose)
  fan?.(p.cast,now,anchor,other.anchor)
 }
 return {pose,duel,group,anchor,position}
}

function place(raid,n,i,aspect){
 if(!raid){
  const side=i?1:-1
  const span=clamp((aspect-.4)/.69)
  return {x:side*mix(1.16,1.86,span),y:.008,z:48-side*(1-span)*.49,yaw:side*(PI/2+.13)}
 }
 const rows=aspect<.88&&n>3
 const perRow=rows?Math.ceil(n/2):n
 const front=rows&&i>=perRow,col=front?i-perRow:i
 const count=front?n-perRow:perRow
 const gap=aspect<.88?count<3?2.02:1.61:n<4?2.68:2.02
 const x=(col-(count-1)*.5)*gap
 const z=78+(front?0:rows?-2.74:abs(x)*.12)
 return {x,y:65.6+(rows&&!front?2.36:0),z,yaw:x*.053}
}

export function arenaWorld(state,kit,uid){
 const {renderer}=kit,scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.07,1150)
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,lite=state.quality==='lite'||innerWidth<740
 const glow=halo(),landscape=land(scene,glow,lite),actors=new Map()
 const oldShadow=renderer.shadowMap.enabled
 renderer.shadowMap.enabled=false
 const arena=new T.Group()
 scene.add(arena);arena.position.set(0,.014,48)
 ring(arena,3.78,.018,0xffbd65,.68)
 ring(arena,3.71,.038,0xffab46,.82)
 const orbit=ring(arena,3.51,.017,0xffdb9b,.76,1.57*PI)
 for(let i=0;i<16;i++){
  const u=i*PI/8
  const q=mesh(arena,new T.OctahedronGeometry(.15),gold,.7)
  q.scale.set(.39,.08,1)
  q.position.set(3.67*sin(u),.01,3.67*cos(u));q.rotation.y=u
 }
 let rig,vfx,court,stopped=false,width=0,height=0,pan=0,tilt=0,drift=0
 const focus=new V(),point=new V(),epic=new V()
 function resize(){
  width=innerWidth;height=innerHeight;cam.aspect=width/height
  const budget=lite?700000:state.quality==='high'?2700000:1480000
  renderer.setPixelRatio(min(devicePixelRatio||1,lite?1:1.57,Math.sqrt(budget/(width*height))))
  renderer.setSize(width,height,false)
 }
 function frame(raid,count,t,dt){
  const a=cam.aspect,narrow=a<.88
  const vspan=raid?max(narrow&&count>3?11.6:8.44,((narrow?min(3,count):count)-1)*(narrow?1.61:2.02)/a+1.9/a):
   max(4.4,3.82/a)
  cam.fov=raid?narrow?64:52:narrow?48:38
  cam.updateProjectionMatrix()
  const distance=.5*vspan/tan(PI*cam.fov/360)
  const θ=pan*(raid?.082:.41)+(still?0:sin(.28*t)*(raid?.009:.039))+(raid?0:narrow?.21:-.096)
  const φ=tilt*.073
  const ground=raid?65.6:0,z=raid?78:48
  const horizon=raid?(narrow?.031:.049):-.085
  const gy=ground+vspan*(raid?narrow?height<700?.192:.244:height<510?.191:.25:narrow?.137:.227)
  focus.set(0,gy,z)
  cam.position.set(distance*sin(θ),gy-distance*tan(horizon+φ),distance*cos(θ)+z)
  cam.lookAt(focus)
  cam.updateMatrixWorld()
  const fade=1-exp(-dt*2.5)
  if(!drift){pan*=1-fade;tilt*=1-fade}
 }
 function project(q,h=0){
  epic.copy(q);epic.y+=h;epic.project(cam)
  return {x:(1+epic.x)*width*.5,y:(1-epic.y)*height*.5}
 }
 function draw(a,now,dt,events){
  if(stopped||!a)return
  if(width!==innerWidth||height!==innerHeight)resize()
  const raid=a.mode==='raid',count=a.players.length
  const t=still?0:(now%1800000)*.001
  arena.visible=!raid;orbit.rotation.z=t*.38
  if(!raid){court??=sparringCourt(arena,glow);court(t)}
  if(raid&&!rig){rig=king(scene,glow);vfx=effects(scene,glow)}
  if(rig)rig.root.visible=raid
  frame(raid,count,t,dt)
  const slots=[]
  for(const [id,q] of actors)if(!a.players.some(p=>p.uid===id)){
   scene.remove(q.group);disposeTree(q.group);actors.delete(id)
  }
  for(const [i,p] of a.players.entries()){
   if(!actors.has(p.uid))actors.set(p.uid,fighter(scene,glow,p,i,p.uid===uid,state))
   const q=actors.get(p.uid),slot=place(raid,count,i,cam.aspect)
   q.group.visible=!p.left
   q.pose(p,now,t,dt,raid,slot,still)
   slots.push(project(q.anchor,raid?-.075:2.14))
  }
  const g={phase:a.phase,yaw:0,x:0,y:65.6,z:78,hazard:null,target:2,shots:[],stagger:max(0,(a.stagger-now)/1700),
   blink:0,fall:a.winner==='team'?clamp((now-a.ended)/2450)*2.45:0}
  if(raid){
   const h=a.hazard
   if(h){
    const target=actors.get(h.target)?.anchor||point.set(0,65.6,78)
    g.hazard={kind:h.kind,x:target.x,y:target.y+1,z:target.z,r:78,age:max(0,(now-h.from)*.001),wind:(h.to-h.from)*.001,
     width:h.kind==='storm'?count*1.02+.76:h.kind==='flare'?2.3:1.17,origin:rig.targets[3],fired:now>=h.to}
   }
   const hits=[]
   // The summit has fourteen projectile slots. Reserve all nine blades of
   // the local burst and at least one visible trail for every other player.
   const shots=a.players.filter(p=>p.cast&&p.hp&&!p.left)
   const bursts=shots.filter(p=>p.cast.kind==='burst').sort((a,b)=>Number(b.uid===uid)-Number(a.uid===uid))
   let spare=14-shots.length
   for(const p of [...bursts,...shots.filter(p=>p.cast.kind!=='burst')]){
    const c=p.cast,u=age(c,now)
    if(!p.hp||p.left||!c||u<.18||u>=1)continue
    const base=actors.get(p.uid).anchor,burst=c.kind==='burst'
    const total=burst?1+min(8,spare):1
    spare-=total-1
    for(let j=0;j<total;j++){
     const k=clamp((u-.18-j*.014)/(.82-j*.014))
     g.shots.push({target:burst?3:2,x:base.x,y:base.y+1.12,z:base.z,range:74,side:c.side,
      age:k,duration:1,number:j*9/total,burst,heavy:c.kind==='heavy'})
    }
   }
   for(const e of events)if(e.to==='king'){
    hits.push({type:'hit',target:e.kind==='nova'?3:2,heavy:e.kind!=='hit',burst:e.kind==='nova'})
    g.blink=.64
   }
   rig.step(g,t,still)
   vfx.draw(g,rig,cam,t,dt,hits,still)
  }else if(count===2){
   const [l,r]=a.players
   actors.get(l.uid).duel(l,actors.get(r.uid),now)
   actors.get(r.uid).duel(r,actors.get(l.uid),now)
  }
  landscape.step(g,t,cam)
  if(lite)renderer.render(scene,cam)
  else landscape.render(renderer,cam,g)
  return {slots,boss:raid?project(rig.targets[2]):null}
 }
 function stop(){
  if(stopped)return
  stopped=true
  renderer.shadowMap.enabled=oldShadow;renderer.shadowMap.needsUpdate=true
  landscape.dispose();vfx?.dispose();disposeTree(scene)
  actors.clear();glow.dispose()
 }
 return {draw,stop,canvas:renderer.domElement,
  orbit(x,y){drift=1;pan=clamp(pan-x/width*3,-1,1);tilt=clamp(tilt+y/height*3,-1,1)},
  release(){drift=0}
 }
}
