import * as T from 'three'
import {disposeTree} from './craft.js'
import {TAU,clamp,random,mix} from './atlas.js'
import {createHero} from './traveler.js'
import {podium} from './jade-podium.js'
import {art} from './images.js'

const {cos,sin,max,min,exp,PI}=Math
export const lights=[
 ['晴岚','#b2ecd6','#1e5c64','#6ea596','#fff5d3',0xfff1df,0xe8d8e2,0xffcf84,1.1,2.34,.55],
 ['夕照','#ffc895','#673c4a','#e98e6a','#ffddaa',0xffd4ae,0xd9bed6,0xffb853,1.18,2.58,.58],
 ['月华','#afd9ff','#152842','#315b83','#b3e2f4',0xc9daff,0x8799d9,0x94dfff,1.05,2.29,.58]
]
// Miniatures and the main portrait share a WebGL context, scene and wardrobe.
// Paint the gilded aperture and mountain veil only when the viewport or light changes.
function screen(canvas,aspect,index,view){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=min(w,h)
 const x=w*.5,y=h*.47,r=k*.435,rng=random(3087),[, ,dark,mid,pale]=lights[index]
 if(view.naturalWidth){
  // Each lighting setup shares a landscape with the playable world.
  const sw=view.naturalWidth,sh=view.naturalHeight
  const [u,v,area,offset]=[[.55,.32,.92,.32],[.829,.433,.335,.5],[.535,.531,.98,.43]][index]
  const a=Math.max(w/(sw*area),h/(sh*(index===1?.56:.89)))*1.12
  const left=clamp(.5*w-sw*a*u,w-sw*a+.04*w,-w*.04),top=clamp(offset*h-sh*a*v,h-sh*a+.04*h,-h*.04)
  c.save()
  c.filter='blur('+Math.max(2.6,k*.0092)+'px) saturate(86%)'
  c.drawImage(view,left,top,sw*a,sh*a)
  c.restore()
  const shade=c.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,['#133f5c70','#390e2280','#141e4d52'][index])
  shade.addColorStop(.54,['#97d6e123','#f7873724','#41718b2c'][index])
  shade.addColorStop(1,'#051729ca')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  const haze=c.createRadialGradient(x,h*.46,0,x,h*.46,h*.64)
  haze.addColorStop(0,['#ffe8bdba','#ffa54e84','#91b6fab0'][index])
  haze.addColorStop(.61,['#efecd642','#b7958220','#b7d0f502'][index])
  haze.addColorStop(1,'#07182d71')
  c.fillStyle=haze;c.fillRect(0,0,w,h)
  for(let i=0;i<115;i++){
   const radius=(.6+rng()**4*6)*k/1000
   c.beginPath();c.arc(w*rng(),h*rng(),radius,0,TAU)
   c.fillStyle=i%2?'#fefbdf':'#ffd18c';c.globalAlpha=.06+rng()*.44;c.fill()
  }
  c.globalAlpha=1
  return
 }
 const grad=(a,z,b)=>{const g=c.createLinearGradient(0,0,0,h);[a,z,b].forEach((v,i)=>g.addColorStop(i/2,v));return g}
 c.fillStyle=grad(dark,mid,dark);c.fillRect(0,0,w,h)
 const wash=c.createRadialGradient(x,y,0,x,y,r*1.25)
 wash.addColorStop(0,pale);wash.addColorStop(.68,pale+'bc');wash.addColorStop(1,pale+'00')
 c.fillStyle=wash;c.fillRect(0,0,w,h)
 if(view.naturalWidth){
  c.save();c.globalAlpha=index===2?.3:.47;c.globalCompositeOperation='soft-light'
  c.filter='blur('+max(2,k/208)+'px)'
  const a=max(w/view.naturalWidth,h/view.naturalHeight)*1.09
  c.drawImage(view,(w-a*view.naturalWidth)/2,(h-a*view.naturalHeight)/2,view.naturalWidth*a,view.naturalHeight*a)
  c.restore()
 }
 c.save();c.translate(x,y);c.scale(r,r)
 c.strokeStyle='#ffe3a4';c.fillStyle='#ffdf94'
 function circle(r,s=.0015,a=.5){
  c.lineWidth=s;c.globalAlpha=a;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
 }
 circle(.917,.0016,.46);circle(.97,.005,.56);circle(.982,.002,.8);circle(1.03,.0018,.56)
 for(let n=0;n<72;n++){
  c.rotate(TAU/72)
  c.globalAlpha=n%6===0?.95:.51
  c.beginPath();c.ellipse(0,-.948,.003,n%6===0?.011:.004,0,0,TAU);c.fill()
  c.beginPath();c.arc(0,-1.03,n%6===0?.006:.0018,0,TAU);c.fill()
  if(n%6)continue
  c.strokeStyle='#ffebb2';c.lineWidth=.002
  c.beginPath();c.moveTo(0,-1.09);c.quadraticCurveTo(.012,-1.04,.045,-1.03);c.quadraticCurveTo(.012,-1.023,0,-.987);c.quadraticCurveTo(-.012,-1.023,-.045,-1.03);c.quadraticCurveTo(-.012,-1.04,0,-1.09);c.stroke()
  c.beginPath();c.moveTo(-.16,-1.018);c.quadraticCurveTo(-.064,-1.028,0,-.976);c.quadraticCurveTo(.064,-1.028,.16,-1.018);c.stroke()
 }
 c.restore()
 // Silk-screen silhouettes across the bottom edge.
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(0,h)
  for(let j=0;j<=320;j++){
   const u=j/320,z=u*10
   const ridge=(.56+.067*i+.053*sin(2*z+i)+.024*sin(5*z+i*2)+.013*sin(21*z-i)+.005*rng()+.16*sin(u*PI))*h
   c.lineTo(u*w,ridge)
  }
  c.lineTo(w,h);c.fillStyle=dark;c.globalAlpha=.13+.09*i;c.fill()
 }
 for(let j=0;j<91;j++){
  const a=rng()*TAU,b=r*(.62+rng()*.8),d=r*(rng()**3*.012+.001)
  c.fillStyle='#fff5ca';c.globalAlpha=.16+.58*rng()
  c.beginPath();c.arc(x+b*cos(a),y+b*sin(a),d,0,TAU);c.fill()
 }
 c.globalAlpha=1
 const shade=grad('#0c243d64','#0c243d00','#09192584')
 c.fillStyle=shade;c.fillRect(0,0,w,h)
}
export function atelier(stage,s,face){
 const canvas=stage.querySelector('canvas')
 const gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const costume=Object.create(s)
 // In the portrait fitting room show the original costume. Keep a player's
 // own clothing choice intact on the island until they change it themselves.
 const unit=createHero(s.color,costume),scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.035,10)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const backing=document.createElement('canvas')
 let bg,theme=0,dirty=true,width=0,height=0
 const images=[art.celestialridge,art.starwar,art.lantern].map(src=>{
  const pic=new Image();pic.onload=()=>{dirty=true};pic.src=src;return pic
 })
 const sky=new T.HemisphereLight(),key=new T.DirectionalLight(),fill=new T.DirectionalLight(),edge=new T.DirectionalLight()
 key.position.set(-4.6,3.36,-4.6);fill.position.set(1.65,-.26,-3);edge.position.set(3.6,1.9,3.28)
 scene.add(unit.group,sky,key,edge,fill)
 const base=podium(scene)
 function light(i){
  const [, ,,,,sun,bounce,rim,amb,a,b]=lights[i]
  sky.color.set(sun);sky.groundColor.set(bounce);sky.intensity=amb
  key.color.set(sun);key.intensity=a
  fill.color.set(bounce);fill.intensity=b
  edge.color.set(rim);edge.intensity=i===0?4.25:4.62
  dirty=true;theme=i
 }
 light(0)
 function resize(){
  const w=max(1,stage.clientWidth),h=max(1,stage.clientHeight)
  if(w!==width||h!==height){
   width=w;height=h
   const d=min(max(s.quality==='lite'?1:1.35,devicePixelRatio||1),1.95,Math.sqrt((s.quality==='lite'?850000:2400000)/(w*h)))
   gl.setSize(Math.round(w*d),Math.round(h*d),false)
   dirty=true
  }
  if(dirty){
   bg?.dispose()
   backing.width=min(1900,canvas.width);backing.height=min(1900,canvas.height)
   screen(backing,w/h,theme,images[theme])
   bg=new T.CanvasTexture(backing);bg.colorSpace=T.SRGBColorSpace;scene.background=bg
   dirty=false
  }
 }
 let t=0,nextFace=face,shown=null,pitch=0,rotation=0,zoom=1.42,cameraY=1.538
 let goalPitch=0,goalRot=0,goalZoom=zoom,goalY=cameraY,pose='calm'
 const cache=new Map(),queue=new Map()
 function thumbnail(el,f){
  const shape=el.parentNode.dataset.mr?.startsWith('region/')?'region':'portrait'
  const id=shape+JSON.stringify(f)
  if(cache.has(id)){el.src=cache.get(id);return}
  queue.set(el,{id,f})
 }
 function shape(f){
  if(shown!==f){unit.setFace?.(f);shown=f}
 }
 function portrait(aspect,zoom,y,rot,tilt){
  const b=unit.proportions
  // Frame the eyes even at the tallest and smallest ends of the body controls.
  y+=mix(b.headY-1.526,(b.stature-1)*.85,clamp((zoom-1.42)/2.45))
  const head=b.headScale??1
  const framing=mix(head,1,clamp((zoom-1.1)/1.65))
  const distance=zoom*framing*max(1,(zoom>2.6?.59:.82)/aspect)*(1+clamp((zoom-1.42)/2.6)*max(0,b.stature-1))
  cam.aspect=aspect;cam.updateProjectionMatrix()
  cam.position.set(0,y+sin(tilt)*distance,-cos(tilt)*distance)
  cam.lookAt(0,y,0);unit.group.rotation.y=rot
  base.visible=zoom>1.76
  base.rotation.y=rot
  gl.render(scene,cam)
 }
 function next(){
  for(const [el,{id,f}] of queue){
   queue.delete(el)
   if(!el.isConnected)continue
   if(cache.has(id)){el.src=cache.get(id);continue}
   const d=min(canvas.height,canvas.width,308)
   const a=clamp(el.clientWidth/max(1,el.clientHeight),.75,1.95)
   const w=Math.round(min(d,d*a)),h=Math.round(min(d,d/a))
   gl.setViewport(0,0,w,h)
   shape(f);unit.step(0,0,0,0,0,false,{reduced:true,item:'none',expression:'calm'})
   const regional=el.parentNode.dataset.mr?.startsWith('region/')
   portrait(a,f.animal?1.195:regional?.753:1.073,regional?1.542:1.602,.127,0)
   const mini=document.createElement('canvas')
   mini.width=w;mini.height=h;mini.getContext('2d').drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h)
   const data=mini.toDataURL('image/webp',.91)
   cache.set(id,data);el.src=data
   if(cache.size>40)cache.delete(cache.keys().next().value)
   gl.setViewport(0,0,canvas.width,canvas.height)
   break
  }
 }
 function draw(dt){
  resize();next()
  shape(nextFace)
  t+=dt
  const a=reduced?1:1-exp(-16*dt)
  rotation=mix(rotation,goalRot,a);pitch=mix(pitch,goalPitch,a);zoom=mix(zoom,goalZoom,a);cameraY=mix(cameraY,goalY,a)
  unit.step(t,0,0,dt,0,false,{reduced,expression:pose,item:'none'})
  if(!reduced){unit.head.rotation.y*=.23;unit.head.rotation.x*=.45;unit.head.rotation.z*=.52}
  portrait(width/height,zoom,cameraY,rotation,pitch)
 }
 if(typeof location!=='undefined'&&location.hash==='#qa')window.atelierShot=({yaw=0,pitch=0,zoom=.83,y=1.536,pose='calm',t=0}={})=>{
  resize();shape(nextFace)
  unit.step(t,0,0,1/24,0,false,{reduced:false,expression:pose,item:'none'})
  unit.head.rotation.y*=.23;unit.head.rotation.x*=.45;unit.head.rotation.z*=.52
  portrait(width/height,zoom,y,yaw,pitch)
 }
 function angle(n){
  const target=[0,.75,PI*.5][n]
  goalRot=target+TAU*Math.round((rotation-target)/TAU);goalPitch=0
 }
 function lens(n){goalZoom=[.858,1.91,4.09][n];goalY=[1.566,1.298,.858][n]}
 function wheel(scale){
  goalZoom=clamp(goalZoom*scale,.53,4.92)
  goalY=1.538+.028*clamp((goalZoom-.53)/.328)-.268*clamp((goalZoom-.858)/1.052)-.44*clamp((goalZoom-1.91)/2.18)
 }
 function turn(dx,dy){goalRot-=dx/min(width,height)*5.4;goalPitch=clamp(goalPitch+dy/min(width,height)*1.8,-.425,.56)}
 function photo(){
  draw(0)
  const a=document.createElement('a')
  a.download='照影台-'+lights[theme][0]+'.png';a.href=canvas.toDataURL('image/png');a.click()
 }
 return {draw,angle,lens,turn,collection(on){costume.costume=on?'sail':s.costume},spin(dt){goalRot+=dt*TAU/13},light,photo,wheel,thumbnail,figure:on=>{costume.bareCape=on||s.bareCape===true},show:f=>{nextFace=f},pose:n=>{pose=['calm','joy','wonder','eyes'][n]},
  status:()=>({rotation,pitch,zoom,portraits:cache.size}),
  stop(){
   if(typeof window!=='undefined')delete window.atelierShot
   for(const image of images)image.onload=null
   queue.clear();cache.clear()
   bg?.dispose();disposeTree(scene);gl.dispose();gl.forceContextLoss()
  }}
}
