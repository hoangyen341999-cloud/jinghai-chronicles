import * as T from 'three'
import {Batch,disposeTree} from './craft.js'
import {clamp} from './atlas.js'
import {createHero} from './traveler.js'
import {blade,afterimage,paint} from './sword-garden.js'
import {army} from './legion-army.js'
import {setting} from './legion-land.js'
import {lanternGrade} from './legion-finish.js'
import {battleFX} from './legion-magic.js'
const {sin,cos,PI,max,min,sqrt,exp,atan2}=Math
function recurve(hand){
 const b=new Batch()
 b.pole(0,-.16,0,.32,.04,0x432430,.04,8)
 for(let i=-3;i<4;i++)b.pole(0,i*.046,0,.018,.044,0xf3b14c,.044,8)
 for(const d of [-1,1]){
  const horn=[[0,.11*d,0],[0,.21*d,-.07],[0,.41*d,-.078],[0,.59*d,.041],[0,.76*d,.152],[0,.867*d,.137],[0,.958*d,.065]]
  for(let j=1;j<horn.length;j++){
   b.rod(horn[j-1],horn[j],.048-j*.004,.046-j*.004,j%2?0x27374e:0xffcd62,7)
   b.rod(horn[j-1].map((u,i)=>i===0?u+.036:u),horn[j].map((u,i)=>i===0?u+.029:u),.014,.013,0x9effff,5)
  }
  b.rod([0,.931*d,.073],[0,0,.306],.007,.007,0xfbf3c9,4)
  b.ball(0,.741*d,.15,.036,.051,.034,0xf3bc57,6,4)
 }
 const obj=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 hand.add(obj)
 return obj
}
function champion(scene,s){
 const u=createHero(s.color,s),{group,limbs,torso}=u,arm=limbs[1]
 const shine=paint(82,82,c=>{
  const hue=c.createRadialGradient(41,41,0,41,41,41)
  hue.addColorStop(0,'#ffffff');hue.addColorStop(.12,'#fffbd396');hue.addColorStop(.49,'#e0f2ff2e');hue.addColorStop(1,'#e0f2ff00')
  c.fillStyle=hue;c.fillRect(0,0,82,82)
 })
 const {base,tassel,sparkle}=blade(arm.wrist,false,shine),trail=afterimage(scene,false)
 const bow=recurve(limbs[0].wrist)
 const marker=paint(96,96,c=>{
  const glow=c.createRadialGradient(48,48,0,48,48,47)
  glow.addColorStop(0,'#fff9c9');glow.addColorStop(.52,'#ffc74771');glow.addColorStop(1,'#ff8d2600')
  c.fillStyle=glow;c.fillRect(0,0,96,96)
  c.fillStyle='#fff4b9';c.beginPath();c.moveTo(48,2)
  for(const p of [[57,39],[87,48],[57,57],[48,94],[39,57],[9,48],[39,39]])c.lineTo(...p)
  c.closePath();c.fill()
 })
 const sign=new T.Sprite(new T.SpriteMaterial({map:marker,depthTest:false,depthWrite:false,transparent:true}))
 sign.renderOrder=16;scene.add(sign)
 const light=new T.PointLight(0xffdfa1,5,4,1.7)
 scene.add(group,light);group.scale.setScalar(1.23)
 const up=new T.Vector3(0,1,0),inv=new T.Quaternion(),dir=new T.Vector3(),rot=new T.Quaternion()
 let angle=0,lastT=-100
 return (g,dt)=>{
  const p=g.p
  group.visible=light.visible=sign.visible=!!p
  if(!p){trail(base,0);return}
  const t=g.t
  const swing=sin(PI*p.attack),archery=p.weapon==='bow',jump=sin(PI*p.dash)
  const target=p.a+PI
  angle+=atan2(sin(target-angle),cos(target-angle))*(1-exp(-dt*(p.attack?37:18)))
  u.step(t,p.move?1:0,0,dt,archery?.86-.23*p.attack:0,false,{item:'none',expression:'calm'})
  group.rotation.y=angle
  group.position.set(p.x,.016+jump*.47,p.z)
  const crowded=g.enemies.some(u=>Math.hypot(u.x-p.x,u.z-p.z)<2.91)
  sign.position.set(p.x,2.76+.094*sin(t*4.19)+jump*.47,p.z)
  sign.material.opacity=crowded?1:.56
  sign.scale.setScalar((g.relic?.91:.67)*(crowded?1.18:.74))
  light.position.set(p.x,2.57,p.z+1.38);light.intensity=g.relic?8:5
  if(p.hit)light.color.setHex(0xff6844)
  else light.color.setHex(g.relic?0xffd676:0xffefcb)
  base.visible=!archery;bow.visible=archery
  torso.rotation.x-=jump*.45
  if(!archery){
   const move=1.3-2.64*p.attack
   torso.rotation.y+=swing*.91
   arm.arm.rotation.set(.37+.89*swing,.17,.52+.47*swing)
   arm.elbow.rotation.x=.43-.26*swing
   dir.set(cos(move-angle),.58+.31*swing,sin(move-angle)).normalize()
   arm.wrist.getWorldQuaternion(inv).invert()
   base.quaternion.setFromUnitVectors(up,dir)
   tassel.quaternion.copy(base.quaternion).invert()
   base.quaternion.premultiply(inv)
   sparkle.scale.setScalar(g.relic?1.39:.87)
   trail(base,Math.abs(t-lastT)>.09?0:.055+swing*.83)
  }else{
   limbs[0].wrist.getWorldQuaternion(inv).invert()
   rot.setFromEuler(new T.Euler(.16,angle,.54,'YXZ'))
   bow.quaternion.copy(rot).premultiply(inv)
   trail(base,0)
  }
  lastT=t
 }
}
export function legionView(host,s,site){
 const lite=s.quality==='lite'
 const renderer=new T.WebGLRenderer({antialias:!lite,alpha:false,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block'
 renderer.outputColorSpace=T.SRGBColorSpace
 host.append(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.21,240)
 const clock={value:0}
 const grade=lite?null:lanternGrade(renderer)
 renderer.info.autoReset=false
 const world=setting(scene,clock,site,lite),march=army(scene,clock,lite),hero=champion(scene,s),fx=battleFX(scene,clock,site,lite)
 let enemies=[]
 const ray=new T.Raycaster(),spot=new T.Vector3(),ground=new T.Plane(new T.Vector3(0,1,0),0)
 let width=0,height=0,disposed=false
 let angle=.627,distance=23.5,zoom=.493,ratio=1,previousX=0,previousZ=0
 let close=0,wantClose=0,anchorX=0,anchorZ=0
 const reduced=!!(s.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)
 function setClose(enabled){wantClose=+!!enabled}
 function resize(){
  const w=max(1,host.clientWidth),h=max(1,host.clientHeight)
  if(width===w&&height===h)return
  width=w;height=h
  renderer.setPixelRatio(min(devicePixelRatio||1,lite?1:1.7,sqrt((lite?905000:s.quality==='high'?3650000:2240000)/(w*h))))
  renderer.setSize(w,h,false)
  ratio=w/h
  const dist=23.5+clamp((1.48-ratio)*.78)*13
  const pitch=.627+clamp((1.46-ratio)*1.1)*.228
  const focus=2.42
  // Keep both ends of the breach line and the entire rear rank visible.
  const scale=max(.493,13.27/((dist-cos(pitch)*(12-focus))*ratio))
  angle=pitch;distance=dist;zoom=scale
  camera.aspect=ratio
  aimCamera()
 }
 function aimCamera(){
  const narrow=clamp((1-ratio)*1.3)
  const pitch=angle+close*(.532+narrow*.16-angle)
  const dist=distance+close*(8.28+narrow*3.56-distance)
  camera.fov=2*Math.atan(zoom+close*(.604+narrow*.14-zoom))*180/PI
  const x=anchorX*close,y=close*.78,z=2.42+close*(anchorZ-4.41)
  camera.position.set(x,y+dist*sin(pitch),z+dist*cos(pitch))
  camera.lookAt(x,y,z)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function draw(g,dt){
  if(disposed)return
  resize()
  clock.value=g.t||0
  const delta=min(.088,dt||.016)
  close+=(wantClose-close)*(reduced?1:1-exp(-delta*8.24))
  if(Math.abs(wantClose-close)<.002)close=wantClose
  if(g.p){
   const speed=reduced||!close||Math.hypot(g.p.x-previousX,g.p.z-previousZ)>3?1:1-exp(-delta*18)
   anchorX+=(g.p.x-anchorX)*speed;anchorZ+=(g.p.z-anchorZ)*speed
   previousX=g.p.x;previousZ=g.p.z
  }
  aimCamera()
  world(g);hero(g,min(.1,dt||.016));fx(g,march);enemies=g.enemies
  renderer.info.reset()
  if(grade)grade.draw(scene,camera,g.p?.hit)
  else renderer.render(scene,camera)
 }
 function pick(clientX,clientY,snap=true){
  resize()
  const r=canvas.getBoundingClientRect()
  const x=(clientX-r.left)/r.width*2-1,y=1-(clientY-r.top)/r.height*2
  if(snap){
   // Resolve the nearest visible torso first. Ground rays passing through
   // a giant's head would otherwise land several ranks behind it.
   let target=null,distance=1e9
   for(const u of enemies){
    const size=u.kind==='brute'?1.42:1,feet=u.kind==='wing'?.74:0
    spot.set(u.x,feet+.23*size,u.z).project(camera)
    const bottom=spot.y
    spot.set(u.x,feet+1.94*size,u.z).project(camera)
    if(y<bottom||y>spot.y)continue
    const radius=(spot.y-bottom)*.38/ratio
    if(Math.abs(x-spot.x)<=radius&&spot.z<distance){distance=spot.z;target=u}
   }
   if(target)return {x:target.x,z:target.z}
  }
  ray.setFromCamera({x,y},camera)
  if(ray.ray.intersectPlane(ground,spot))return {x:spot.x,z:spot.z}
  return {x:0,z:-12}
 }
 const stats=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
 function dispose(){
  if(disposed)return
  disposed=true
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  grade?.dispose();disposeTree(scene);renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 return {draw,dispose,pick,stats,setClose}
}
