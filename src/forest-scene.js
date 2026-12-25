import * as T from 'three'
import {oldGrowth} from './old-growth.js'
import {mycelium} from './mycelium.js'
import {forestCoffer} from './treasury-field.js'
import {disposeTree} from './craft.js'
import {pointsOf,unlockedItem} from './forest-book.js'
import {park,traveller,distance} from './forest-path.js'
import {clamp,random} from './atlas.js'

const {sin,cos,hypot,abs,exp,min,max}=Math
const V=T.Vector3
function halo(){
 const a=document.createElement('canvas')
 a.width=a.height=128
 const c=a.getContext('2d'),k=c.createRadialGradient(64,64,0,64,64,64)
 for(const [p,v] of [[0,1],[.13,.9],[.27,.36],[.65,.097],[1,0]])k.addColorStop(p,'rgba(255,255,255,'+v+')')
 c.fillStyle=k;c.fillRect(0,0,128,128)
 return new T.CanvasTexture(a)
}
export function woodStage(kind,s,kit){
 const {renderer,hero,cat,blade,home}=kit,wood=kind==='tree'
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.05,400)
 const lite=s.quality==='lite',still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const dayKey=kind+'Night'
 const pref=s.modes.groves??={}
 let night=+(pref[dayKey]??(!wood||s.night)),target=night
 const g=(wood?oldGrowth:mycelium)({renderer,scene,camera,night,still,lite})
 const p=traveller(g),terrain=park(kind,g),list=pointsOf(kind,g)
 const lamp=new T.PointLight(0x9adfff,0,7,1.65)
 const spark=halo(),rng=random(73)
 scene.add(lamp)
 const shine=list.map(q=>{
  const box=q.box?forestCoffer(scene,{...q,kind,yaw:Math.atan2(-q.x,15-q.z)}):null
  const mesh=new T.Sprite(new T.SpriteMaterial({map:spark,color:q.box?0xffb32b:wood?0xffeb97:0x98ffed,blending:T.AdditiveBlending,transparent:true,opacity:.9,depthWrite:false}))
  const orb=new T.Mesh(new T.OctahedronGeometry(q.box?.094:.064),new T.MeshBasicMaterial({color:q.box?0xffda76:0xfffdca}))
  scene.add(orb,mesh)
  return {orb,box,mesh,q}
 })
 // Shared costume, cat and sword are borrowed from the campus, never disposed here.
 const models=[hero.group,cat.group,blade.group]
 scene.add(...models);hero.group.scale.setScalar(1);cat.group.scale.setScalar(1)
 hero.change(s.color);blade.reset()
 const shade=new T.Mesh(new T.PlaneGeometry(2.2,1.46),new T.MeshBasicMaterial({color:0x211622,map:spark,opacity:.78,depthWrite:false,transparent:true}))
 shade.rotation.x=-Math.PI/2;scene.add(shade)
 const specks=[]
 for(let j=0;j<32;j++){
  const leaf=j%2===0
  const m=leaf?new T.Mesh(new T.SphereGeometry(.056,6,3),new T.MeshBasicMaterial({color:0xffd974})):new T.Sprite(new T.SpriteMaterial({map:spark,color:0x96f9ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  if(leaf)m.scale.set(.45,.18,1.9);else m.scale.setScalar(.33)
  scene.add(m);specks.push({m,leaf,offset:rng(),age:0})
 }
 const origin=new V(),aim=new V(),goal=new V(),point=new V()
 let distanceCam=1,nearCam=false,w=0,h=0,catIdle=0
 const shadowBefore=renderer.shadowMap.enabled
 renderer.shadowMap.enabled=false
 const pet=cat.group
 pet.position.set(1.3,p.y,14.35);pet.rotation.set(0,0,0)
 function resize(){
  w=innerWidth;h=innerHeight
  camera.aspect=w/h;camera.fov=w<h?76:62;camera.updateProjectionMatrix()
  const res=s.quality==='high'?3600000:lite?865000:1920000
  renderer.setPixelRatio(min(devicePixelRatio||1,lite?1:1.8,Math.sqrt(res/w/h)))
  renderer.setSize(w,h,false)
 }
 function view(dt,first,bank,zoom){
  const a=p.view,pitch=p.pitch+bank.pitch
  const x=sin(a),z=cos(a),cs=cos(pitch),sn=sin(pitch)
  const h0=first?1.51:1.67
  origin.set(p.x,p.y+h0,p.z)
  const delta=Math.min(.05,pitch)
  const range=first?0:zoom
  goal.set(p.x+x*range*cs,p.y+h0+range*(.092-sin(delta)),p.z+z*range*cs)
  const limit=first?1:terrain.camera(origin,goal)
  distanceCam=min(limit,distanceCam+(limit-distanceCam)*(1-exp(-8*dt)))
  camera.position.lerpVectors(origin,goal,distanceCam)
  const tilt=first?pitch:pitch-.032
  aim.set(-x*cos(tilt),sin(tilt),-z*cos(tilt)).add(camera.position)
  camera.lookAt(aim);camera.rotateZ(bank.roll)
  camera.updateMatrixWorld()
  nearCam=range*distanceCam<1.06
 }
 function petStep(t,dt){
  const a=p.yaw,x=p.x+1.33*cos(a)+.69*sin(a),z=p.z-1.33*sin(a)+.69*cos(a)
  let high=p.y-g.floor(p.x,p.z)>2
  if(high||p.air){
   pet.visible=false;pet.position.copy(hero.group.position);return
  }
  pet.visible=true
  const vx=x-pet.position.x,vz=z-pet.position.z,d=hypot(vx,vz)
  if(d>.85)catIdle=0;else catIdle+=dt
  const move=min(d,dt*(p.run*6+max(2,d*2.8)))
  if(d>.3&&move>0){
   pet.rotation.set(0,Math.atan2(-vx,-vz),0)
   pet.position.x+=vx*move/d;pet.position.z+=vz*move/d
  }
  pet.position.y=g.floor(pet.position.x,pet.position.z)+.03
  if(!terrain.clear(pet.position.x,pet.position.y,pet.position.z)){
   pet.position.copy(hero.group.position);pet.visible=false
  }
  cat.step(t,clamp(d*.8),dt,{seated:catIdle>3,joy:catIdle>1?.55:0,reduced:still})
 }
 function render(t,dt,options){
  if(w!==innerWidth||h!==innerHeight)resize()
  const {first,sword,bank,zoom,turn}=options
  night+=(target-night)*(still?1:1-exp(-2.8*dt))
  if(abs(target-night)<.001)night=target
  view(dt,first,bank,zoom)
  const low=terrain.floor(p.x,p.z,p.y),gap=max(0,p.y-low)
  const active=p.air&&sword
  hero.group.visible=!nearCam
  hero.group.position.set(p.x,p.y,p.z)
  hero.group.rotation.set(0,p.yaw,active?-turn*.12:0,'YXZ')
  blade.group.visible=active&&!nearCam
  if(active){
   blade.group.position.copy(hero.group.position);blade.group.position.y-=.04
   blade.group.quaternion.copy(hero.group.quaternion)
   blade.step(still?0:t,p.run,s.modes.sword?.silk,!still)
  }else blade.reset()
  hero.step(t,p.air?0:p.run,p.air&&!active?1:0,dt,0,false,{...s.attire,activity:active?'sword':p.air?'wing':'',air:p.air?1:0,speed:p.run,turn,reduced:still})
  shade.position.set(p.x,low+.051,p.z);shade.material.opacity=.84*clamp(1-gap/4)
  lamp.intensity=unlockedItem(s,'mushroom',0)?night*3.4:0
  lamp.position.set(p.x,p.y+1.3,p.z)
  petStep(t,dt)
  for(const {orb,box,mesh,q} of shine){
   const open=!!s.found[q.key]
   const u=still?0:t
   if(box)box.step(u,open)
   orb.visible=mesh.visible=!open
   if(!open){
    orb.position.set(q.x,q.y+(box?1.55:1.15)+.11*sin(2*u+q.index),q.z)
    orb.rotation.y=u*1.27;orb.rotation.z=.16
    mesh.position.copy(orb.position);mesh.scale.setScalar((box?1.6:.9)+.18*sin(u*3+q.index))
   }
  }
  for(const dot of specks){
   const {m,leaf,offset}=dot
   if(!p.air||still||!unlockedItem(s,leaf?'tree':'mushroom',2)){m.visible=false;dot.age=0;continue}
   if(dot.age<=0){
    dot.age=1.2*offset+.19
    m.position.set(p.x+sin(t+offset*6)*.47,p.y+.64,p.z+cos(t+offset*6)*.47)
   }
   m.visible=true;dot.age-=dt
   m.position.y+=dt*(leaf?-.59:.36);m.position.x+=sin(t*3+offset*7)*.5*dt
   if(leaf)m.rotation.set(t+offset,t*3,offset*6)
   else m.material.opacity=clamp(dot.age*3)
  }
  g.tick(t,dt,night,p);renderer.render(scene,camera)
 }
 return {list,p,terrain,g,render,still,wood,get night(){return !!target},
  cycle(){target=1-target;pref[dayKey]=!!target},
  savePhoto(){
   const link=document.createElement('a')
   link.href=renderer.domElement.toDataURL('image/png')
   link.download=(wood?'巨木之森':'蘑菇世界')+'-'+(target?'夜':'昼')+'景.png';link.click()
  },
  project(q){
   point.set(q.x,q.y+1.68,q.z).project(camera)
   return {x:(1+point.x)*.5*w,y:(1-point.y)*.5*h,off:point.z>1||point.z< -1}
  },
  stop(){
   blade.reset();home.add(...models);g.dispose?.()
   renderer.shadowMap.enabled=shadowBefore;renderer.shadowMap.needsUpdate=true
   disposeTree(scene)
  }}
}
