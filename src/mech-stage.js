import * as T from 'three'
import {disposeTree} from './craft.js'
import {court,impacts} from './mech-garden.js'
import {heroAt,fushan} from './mech-actors.js'
const {sin,cos,exp,max,min,hypot}=Math
const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
export function stage(host,s,api){
 const reduced=api.reduced,low=s.quality==='lite'||innerWidth<650
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,68)
 host.append(renderer.domElement)
 if(api.images?.moon?.src)host.style.backgroundImage='url("'+api.images.moon.src+'")'
 scene.fog=new T.FogExp2(0x325f8e,.028)
 const sun=(color,power,x,y,z)=>{
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
 }
 scene.add(new T.HemisphereLight(0xe2f2ff,0xbda2ad,1.218))
 const key=sun(0xffe3be,2.42,-4.2,6.1,2.82)
 renderer.shadowMap.enabled=!low
 renderer.shadowMap.type=T.PCFSoftShadowMap
 key.castShadow=!low
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-4.68,right:4.68,top:4.68,bottom:-4.68,near:.1,far:19})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.0008;key.shadow.normalBias=.017
 sun(0x91ceff,3.67,2.5,3,-4)
 sun(0xf8bc94,.79,5,1,1.6)
 const garden=court(scene,api.images,low)
 const fx=impacts(scene,garden.glow,reduced)
 const hero=heroAt(s,scene)
 hero.root.traverse(o=>{if(o.isMesh&&o.material?.opacity>.86)o.castShadow=true})
 const target=new T.Vector3(),hitPoint=new T.Vector3()
 const warn=garden.halo(0,0,0,.885,0xff6929)
 const edge=garden.halo(0,0,0,.529,0xffff96)
 const lamp=new T.PointLight(0xff873d,0,1.73,2)
 scene.add(lamp)
 const boot=[0,0]
 let bot,disposed=false,lastW=0,lastH=0,oldMenu=null,t=0,x=0,z=0,yaw=0,zoom=5,shake=0,flash=0
 const ready=fushan(scene).then(b=>{
  if(disposed)b.dispose()
  else bot=b
 })
 function resize(){
  const w=host.clientWidth,h=host.clientHeight
  if(w===lastW&&h===lastH||!w||!h)return
  const scale=min(window.devicePixelRatio||1,low?1.45:1.72,Math.sqrt((low?940000:1930000)/(w*h)))
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  lastW=w;lastH=h
 }
 function draw(g,dt,menu,down){
  if(disposed||!bot)return
  resize()
  const h=g.hero,b=g.bot,a=camera.aspect,narrow=a<.83,short=lastH<=520
  t+=menu?dt:g.freeze?0:dt
  const time=reduced?0:t
  hero.root.visible=!menu
  if(!menu)hero.update(g,t,dt,down&&!h.hp?down:0,reduced)
  bot.update(g,time,dt,down&&!b.hp?down:0,reduced,menu)
  garden.update(g,time,menu)
  for(const e of g.events){
   if(e.type==='swing'&&e.key==='dodge')fx.dust(e.x,e.z,1.43,-1)
   if(e.type==='hit'||e.type==='block'){
    const hitter=e.ai?hero:bot
    hitter.strikingPoint(e.key,e.side,hitPoint)
    fx.contact(e,hitPoint)
    lamp.position.copy(hitPoint);lamp.position.z+=.313
    flash=.16
    if(!reduced)shake=min(.043,e.force*.012)
   }
  }
  for(const [index,q] of [h,b].entries()){
   const step=Math.floor(q.stride/.55)
   if(!menu&&!reduced&&step!==boot[index]&&q.walk>.23)fx.dust(q.x,q.z,.404,index?1:-1)
   boot[index]=step
  }
  fx.update(dt)
  flash=max(0,flash-dt);lamp.intensity=flash*(reduced?1.47:7.71)
  const active=b.act&&!b.act.hit
  warn.visible=!!active;edge.visible=!!active
  if(active){
   bot.parts.Rotor.localToWorld(warn.position.set(0,0,-.119))
   bot.strikingPoint(b.act.key,b.act.side,edge.position)
   edge.position.z+=.058;warn.position.z+=.11
   warn.material.opacity=.39+b.act.phase
   edge.material.opacity=.409+b.act.phase
   edge.material.color.set(b.act.key==='hammer'?0xff5031:0xffce5a)
  }
  const change=menu!==oldMenu
  oldMenu=menu
  if(menu){
   const right=narrow?.018:.813
   const distance=max(narrow?6.26:4.29,(narrow?2.38:3.25)/a)
   target.set(b.x-right,narrow?.994:short?.856:.89,.018)
   camera.position.set(target.x-.224+.078*sin(.35*time),1.154,distance)
  }else{
   const midX=(h.x+b.x)*.5,midZ=(h.z+b.z)*.5
   const sep=hypot(b.x-h.x,.46*(b.z-h.z))
   const height=(short?3.15:narrow?3.57:3.074)
   const want=max(height,(sep+(narrow?1.312:1.741))/a)*1.748
   x=change?midX:damp(x,midX,10.3,dt)
   z=change?midZ:damp(z,midZ,10.8,dt)
   zoom=change?want:damp(zoom,want,want>zoom?14:6.7,dt)
   // Preserve room for both fighters while a sideways step changes depth.
   const side=max(-.718,min(.718,-Math.atan2(b.z-h.z,b.x-h.x)*.605))
   yaw=change?side:damp(yaw,side,16.4,dt)
   const elevated=short?.152:.127
   const y=narrow?.638:.968
   target.set(x,y,z);camera.position.set(x+sin(yaw)*zoom,y+elevated*zoom,z+cos(yaw)*zoom)
  }
  if(!menu&&shake>.00018){
   target.x+=shake*sin(g.time*127.13)
   target.y+=shake*cos(g.time*106.7)
   shake*=exp(-dt*18.2)
  }
  camera.lookAt(target)
  renderer.render(scene,camera)
 }
 return {ready,draw,dispose(){
  disposed=true;key.shadow.dispose();disposeTree(scene);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()
 }}
}
