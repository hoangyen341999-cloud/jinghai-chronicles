import * as T from 'three'
import {clamp,mix,smooth} from './atlas.js'
import {disposeTree} from './craft.js'
import {blade as handBlade,afterimage} from './sword-garden.js'
import {king} from './titan-king.js'
import {land} from './titan-land.js'
import {halo} from './titan-forge.js'
import {effects} from './titan-fx.js'

const {PI,sin,cos,max,min,hypot,atan2,exp,tan,abs}=Math
const V=T.Vector3
const toward=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
export function summit(s,kit){
 const {renderer,hero,blade,home}=kit,lite=s.quality==='lite'
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.075,1180)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const glow=halo(),rig=king(scene,glow),landscape=land(scene,glow,lite),vfx=effects(scene,glow)
 const trail=afterimage(scene,true),shadow=new T.Mesh(new T.PlaneGeometry(2.82,1.91),new T.MeshBasicMaterial({color:0x070c18,map:glow,transparent:true,opacity:.86,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 const hand=hero.limbs[1].wrist
 const {base,tassel,sparkle}=handBlade(hand,true,glow)
 const shadowBefore=renderer.shadowMap.enabled
 const borrowed=[hero.group,blade.group].map(node=>({node,from:node.parent||home,visible:node.visible,pos:node.position.clone(),q:node.quaternion.clone(),scale:node.scale.clone()}))
 scene.add(hero.group,blade.group);hero.group.scale.setScalar(1);hero.group.visible=true
 hero.change(s.color);blade.reset()
 renderer.shadowMap.enabled=false
 let w=0,h=0,pitch=.32,yaw=0,angle=0,tilt=0,zoom=4.94,bank=0,initial=true,menuBefore=false,lensShift=0
 let stopped=false
 const point=new V(),up=new V(0,1,0),axis=new V(),inv=new T.Quaternion()
 const epic=new V()
 function resize(){
  w=innerWidth;h=innerHeight;cam.aspect=w/h
  const res=s.quality==='high'?3050000:lite?865000:1710000
  renderer.setPixelRatio(min(devicePixelRatio||1,lite?1:1.65,Math.sqrt(res/w/h)))
  renderer.setSize(w,h,false)
  initial=true
 }
 function frame(g,t,dt,menu){
  const portrait=w<h*1.04,aspect=w/h,close=clamp((117-hypot(g.x,g.z))/73)
  const mark=rig.targets[g.target]
  const level=atan2(g.x,g.z),r=hypot(g.x,g.z)
  const follow=clamp((g.y-1)/38)
  const target=atan2(g.x-mark.x,g.z-mark.z)
  let looking=atan2(42-g.y,r)
  if(follow)looking=mix(looking,atan2(75-g.y,r),follow)
  const wanted=atan2(mark.y-g.y,hypot(mark.x-g.x,mark.z-g.z))
  const sight=g.manual?.91:clamp(close*.54+(portrait?.29:.17))
  const damping=initial?1:1-exp(-dt*8)
  let goalPitch=mix(looking,wanted,sight)
  if(g.fall)goalPitch=mix(goalPitch,atan2(20-g.y,r),smooth(g.fall/1.91))
  if(menu)goalPitch=atan2(43-g.y,r)+(portrait?.035:0)
  const locked=menu?level:toward(level,target,portrait?.93:g.manual?.8:.51)
  yaw=toward(yaw,locked,damping)
  pitch=mix(pitch,clamp(goalPitch,-1.05,.91),damping)
  const φ=yaw+angle,θ=clamp(pitch+tilt,-1.24,1.23)
  const ground=g.y<=.01,wing=g.craft==='wing'&&!ground
  const baseFov=portrait?min(90,74+(.64-min(aspect,.64))*54):62
  cam.fov=baseFov+close*5+(!reduced?g.dash*12:0)
  lensShift=menu?(portrait?0:-.16):0
  cam.setViewOffset(w,h,w*lensShift,menu&&portrait?h*.151:0,w,h)
  cam.updateProjectionMatrix()
  const range=zoom+(wing?(portrait?2.69:1.21):0),span=range*tan(cam.fov*PI/360)
  const lateral=span*(portrait?(wing?.118:.347)*aspect:wing?.624:.52),height=span*(portrait?.25:.412)
  const shake=reduced?0:g.injury*g.injury*.52+g.blink*.025
  cam.rotation.set(θ,φ,reduced?0:-bank*.037+shake*sin(t*53)*.092,'YXZ')
  // Compose the hero over the near left shoulder and the lock slightly
  // above centre. Clamping camera height prevents underground orbit views.
  cam.position.set(lateral+shake*sin(t*73),height+shake*cos(t*61),range).applyQuaternion(cam.quaternion)
  cam.position.add(point.set(g.x,g.y+.91,g.z));cam.position.y=max(.33,cam.position.y)
  cam.updateMatrixWorld()
  initial=false
 }
 function pose(g,t,dt,menu){
  const air=g.y>.001,skate=air&&g.craft==='sword',wing=air&&!skate
  const mark=rig.targets[g.target]
  const yaw=atan2(g.x-mark.x,g.z-mark.z)
  const speed=clamp(hypot(g.vx,g.vz,g.vy)/(air?23:8))
  const lateral=g.vx*cos(yaw)-g.vz*sin(yaw)
  bank=mix(bank,clamp(lateral/(air?22:8),-1,1),1-exp(-dt*8.5))
  const tilt=clamp(g.vy/23,-1,1),wave=reduced?0:air?.068*sin(2.15*t):0
  const position=hero.group.position
  position.set(g.x,g.y+wave+(skate?.145:0),g.z)
  hero.group.rotation.set(skate?tilt*.133:0,yaw,skate?-bank*.24:0,'YXZ')
  if(menu)hero.group.rotation.y+=.24
  const activity=air?g.craft:''
  const action=g.motion?.action||(air?'glide':'')
  const phase=g.motion?clamp(g.motion.age/g.motion.duration):0
  const attack=action==='slash'||action==='thrust'
  const motion={action,phase,side:attack?1:g.motion?.side||1,weight:1,bank,pitch:tilt,verticalSpeed:g.vy,
   grounded:!air,gazeY:clamp((mark.y-g.y)/46,-1,1)}
  // Sword hand stays on the same side through both cuts. The second cut
  // reverses the blade arc, while the free hand forms the sword sign.
  hero.step(t,air?0:speed,wing?1:0,dt,0,false,{...s.attire,activity,speed,turn:bank,air:air?1:0,motion,reduced,expression:'calm'})
  blade.group.visible=skate
  if(skate){
   blade.group.position.copy(position);blade.group.position.y-=.037
   blade.group.quaternion.copy(hero.group.quaternion)
   blade.step(reduced?0:t,speed,s.modes.sword?.silk,!reduced)
  }else blade.reset()
  const swing=attack?sin(PI*phase):0
  const m=action==='thrust'?-.36:.75
  const azimuth=swing?mix(1.75,m+(g.motion.side<0?2.79:-1.24)*smooth(phase),swing):1.76
  const x=sin(azimuth),z=-cos(azimuth)
  axis.set(x*cos(yaw)+z*sin(yaw),-.48+swing*(.87+.93*cos(PI*phase)),-x*sin(yaw)+z*cos(yaw)).normalize()
  hand.getWorldQuaternion(inv).invert()
  base.quaternion.setFromUnitVectors(up,axis)
  tassel.quaternion.copy(base.quaternion).invert()
  base.quaternion.premultiply(inv)
  sparkle.scale.setScalar(.34+.54*swing)
  trail(base,reduced?0:swing*.94)
  shadow.visible=g.y<5
  if(shadow.visible){shadow.position.set(g.x,.027,g.z);shadow.material.opacity=.83*clamp(1-g.y/5)}
 }
 function draw(g,t,dt,events=[],menu=false){
  if(stopped)return
  if(w!==innerWidth||h!==innerHeight)resize()
  if(menu!==menuBefore){menuBefore=menu;initial=true}
  const realT=reduced?0:t
  rig.step(g,realT,reduced);frame(g,realT,dt,menu);pose(g,t,dt,menu)
  vfx.draw(g,rig,cam,realT,dt,events,reduced)
  landscape.step(g,realT,cam);landscape.render(renderer,cam,g)
 }
 function project(q){
  epic.copy(q).project(cam)
  return {x:(1+epic.x)*w*.5,y:(1-epic.y)*h*.5,visible:epic.z<1&&epic.z>-1&&abs(epic.x)<.985&&abs(epic.y)<.94}
 }
 function reset(all=true){
  angle=tilt=0
  if(all){zoom=4.94;initial=true;bank=0;blade.reset()}
 }
 function stop(){
  if(stopped)return
  stopped=true
  blade.reset()
  for(const {node,from,visible,pos,q,scale} of borrowed){
   from.add(node);node.visible=visible;node.position.copy(pos);node.quaternion.copy(q);node.scale.copy(scale)
  }
  base.removeFromParent();scene.add(base)
  renderer.shadowMap.enabled=shadowBefore;renderer.shadowMap.needsUpdate=true
  landscape.dispose();vfx.dispose();disposeTree(scene)
 }
 return {draw,project,reset,stop,targets:rig.targets,canvas:renderer.domElement,
  get bearing(){return yaw+angle},get zoom(){return zoom},get free(){return abs(angle)+abs(tilt)>.017},
  turn(dx,dy){angle-=dx*3.2/max(375,w);tilt=clamp(tilt+dy*2.5/max(360,h),-1.19,1.19)},
  scale(factor){zoom=clamp(zoom*factor,3.43,10.4)}
 }
}
