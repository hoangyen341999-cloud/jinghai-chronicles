import * as T from 'three'
import {disposeTree} from './craft.js'
import {random} from './atlas.js'
import {icon} from './mark.js'
import {carve} from './treasury-models.js'
import {coffer} from './treasury-box.js'

const {sin,cos,PI,min,max,exp}=Math
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),lerp=(x,y,t)=>x+(y-x)*t
const ease=(t,start,end)=>{const v=clamp((t-start)/(end-start));return v*v*(3-2*v)}
export const insideAt=2.48,inspectAt=4.25
// A continuous timeline is reversible. Looking back into the coffer always
// returns the object to its socket before closing/replaying the mechanism.
export function sequence(t){
 const approach=ease(t,0,1.288),over=ease(t,.737,2.22),lift=ease(t,2.789,inspectAt)
 const open=ease(t,.737,1.806)
 return {open,lift,approach,over,latch:ease(t,.412,.761),
  distance:4.624-.477*approach+.243*over-1.634*lift,
  height:lerp(.904+.712*over,4.839,lift),
  elevation:lerp(.264+.361*approach+.314*over,.066,lift),
  azimuth:lerp(.488,.078,approach)+.074*over-.152*lift,
  angle:-(1.96+.044*sin(7*t)*ease(t,1.56,1.88)*(1-ease(t,1.88,2.258)))*open}
}
function texture(n,fill){
 const pixels=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)pixels.set(fill(i/n,j/n),4*(j*n+i))
 const map=new T.DataTexture(pixels,n,n)
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
function studio(){
 // A small high-dynamic-range light tent. Reflective metals read the pale
 // overhead strip, two side windows and the warm lacquer floor separately.
 const w=192,h=96,px=new Uint16Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h
  const side=exp(-(((u-.178)*28)**2+((v-.55)*2.8)**2))+.92*exp(-(((u-.773)*23)**2+((v-.687)*3.5)**2))
  const key=exp(-(((v-.746)*18)**2))*(.52+.46*cos(u*12.56))
  const warm=exp(-(((v-.34)*14)**2))*max(0,cos(u*12.56))
  const blue=.248+v*.197
  const color=[.079+side*3.7+key*3.91+warm*2.4,.119+side*3.3+key*4.21+warm*.91,blue+side*2.55+key*4.74+warm*.32,1]
  for(let k=0;k<4;k++)px[(w*j+i)*4+k]=T.DataUtils.toHalfFloat(color[k])
 }
 const map=new T.DataTexture(px,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping
 map.needsUpdate=true
 return map
}
function aura(camera,halo,hue){
 const rng=random(459)
 const line=[]
 const point=(r,a)=>[r*cos(a),r*sin(a),0]
 for(let n=0;n<192;n++){
  const a=n*PI/96,b=(n+1)*PI/96
  for(let r of [1.139,1.162,1.379])line.push(...point(r,a),...point(r,b))
  line.push(...point(1.184,a),...point(n%12===0?1.315:n%3===0?1.241:1.204,a))
  if(n%24===0)for(let k of [-1,1])line.push(...point(1.224,a),...point(1.336,a+k*.024),...point(1.336,a+k*.024),...point(1.431,a))
 }
 const face=new T.BufferGeometry()
 face.setAttribute('position',new T.Float32BufferAttribute(line,3))
 const dial=new T.LineSegments(face,new T.LineBasicMaterial({color:0xffd785,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:612},(_,i)=>i%3===2?-6.5-rng()*5:(rng()-.5)*11),3))
 const stars=new T.Points(dust,new T.PointsMaterial({color:0xffdd9f,transparent:true,opacity:.775,depthWrite:false,blending:T.AdditiveBlending,map:halo,size:.065}))
 const glints=new T.Sprite(new T.SpriteMaterial({color:hue,transparent:true,opacity:.327,depthWrite:false,blending:T.AdditiveBlending,map:halo}))
 glints.position.set(0,0,-13);glints.scale.setScalar(12)
 dial.position.set(0,0,-12.78)
 camera.add(dial,stars,glints)
 return (t,lift)=>{
  dial.scale.setScalar(2.57*min(1,camera.aspect))
  dial.material.opacity=.061+.279*lift
  glints.material.opacity=.086+.172*lift
  dial.rotation.z=.025*t
  stars.rotation.z=.019*t
  stars.position.y=sin(.346*t)*.139
 }
}
function theatre(scene,cam,c,hue){
 const halo=texture(128,(x,y)=>{
  const d=Math.hypot(x-.5,y-.5)*2
  return [255,255,255,255*clamp(1-d)**2]
 })
 const dark=new T.Mesh(new T.PlaneGeometry(6.74,4.48),new T.MeshBasicMaterial({map:halo,color:0x01040b,transparent:true,opacity:.966,depthWrite:false}))
 dark.rotation.x=-PI/2;dark.position.y=-.012
 const environment=studio()
 scene.environment=environment;scene.environmentIntensity=.623
 const warm=new T.DirectionalLight(0xffe6b8,1.82)
 warm.position.set(-3,5.42,5.811)
 const cool=new T.DirectionalLight(0xb9ecff,1.73)
 cool.position.set(2,3,-4)
 const accent=new T.PointLight(hue,1,4.82)
 scene.add(cam,new T.HemisphereLight(0xd7faff,0x56332a,.922),warm,cool,accent,dark)
 const chest=coffer(scene,c,hue)
 const artifact=carve(c.artifact||c.id);scene.add(artifact)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.14,1.58),new T.MeshBasicMaterial({map:halo,color:0x020612,transparent:true,opacity:.82,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.739;scene.add(shadow)
 const dust=aura(cam,halo,hue)
 const rng=random(1008),count=66,flashes=new T.BufferGeometry(),bits=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 const pearls=Array.from({length:count},()=>[rng()*PI*2,.23+rng()*.81,rng(),.8+rng()*1.3])
 flashes.setAttribute('position',bits)
 const sparks=new T.Points(flashes,new T.PointsMaterial({color:0xffd985,map:halo,size:.082,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 sparks.frustumCulled=false;scene.add(sparks)
 return {environment,pose(t,clock,orbit,pitch,zoom,caseMode){
  const {open,lift,angle,azimuth,elevation,height,latch,distance}=sequence(t)
  const shimmer=ease(t,1.04,1.66)*(1-ease(t,2.53,3.46))
  sparks.visible=shimmer>.005
  if(sparks.visible){
   sparks.material.opacity=shimmer
   pearls.forEach(([a,r,s,v],i)=>{
    const u=(s+t*.55)%1,theta=a+t*.38
    bits.setXYZ(i,r*cos(theta)*(1+u*.31),.82+u*v,.69*r*sin(theta))
   })
   bits.needsUpdate=true
  }
  chest.drop.rotation.z=.032*sin(clock*1.6)+sin(11*t)*.376*latch*(1-ease(t,.78,1.89))
  chest.badge.rotation.z=.412*latch
  chest.drop.rotation.z-=chest.badge.rotation.z
  chest.hinge.rotation.x=angle
  chest.hasp.rotation.x=-.277*sin(latch*PI)
  chest.hasp.position.y=1.118-.17*latch
  chest.hasp.scale.setScalar(1-latch*.234)
  chest.hasp.visible=lift<.99
  chest.base.visible=chest.hinge.visible=lift<.99
  const float=.044*sin(clock*1.61)
  const size=.657+lift*.376
  artifact.scale.setScalar(size)
  artifact.position.set(0,lerp(.882,4.812+float,lift),lerp(.012,.502,lift))
  artifact.rotation.set(lerp(-1.571,pitch,lift),lift*orbit,0,'YXZ')
  const span=(distance/max(.38,min(cam.aspect,1)))/(caseMode?zoom:lerp(1,zoom,lift))
  const r=span/(2*Math.tan(cam.fov*PI/360))
  const z=lift*.48
  const a=azimuth+(caseMode?orbit:0),ph=clamp(elevation+(caseMode?pitch:0),.047,1.49)
  cam.position.set(r*cos(ph)*sin(a),height+r*sin(ph),z+r*cos(ph)*cos(a))
  cam.lookAt(0,height,z)
  accent.position.set(.14,height+.459,.34+lift*1.58)
  accent.intensity=lerp(.61*open+1.574*sin(open*PI),.55,lift)
  shadow.material.opacity=(1-lift)*.898
  dark.material.opacity=1-lift
  dust(clock,lift)
 }}
}

export function exhibit(root,c,hue,sfx){
 const pane=root.querySelector('.vaultPane'),controls=root.querySelector('.vaultTools')
 const svg=pane.querySelector('svg'),toggle=root.querySelector('[data-vault="inside"]')
 const outer=root.querySelector('[data-vault="outside"]')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const canvas=document.createElement('canvas')
 canvas.tabIndex=0
 canvas.setAttribute('aria-label',c.loot+'三维藏品。拖动旋转，双指或滚轮缩放。')
 let renderer,stage,frame=0,observer,ended=false
 const listeners=new AbortController()
 const on=(el,key,fn,options={})=>el.addEventListener(key,fn,{...options,signal:listeners.signal})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.032,64)
 function dispose(){
  if(ended)return
  ended=true
  listeners.abort();cancelAnimationFrame(frame);observer?.disconnect()
  scene.environment?.dispose()
  disposeTree(scene);renderer?.dispose();renderer?.forceContextLoss()
  canvas.remove()
 }
 function flat(){
  dispose();svg.removeAttribute('hidden');controls.hidden=true
 }
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,stencil:false})
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
  renderer.setPixelRatio(min(devicePixelRatio||1,1.66))
  stage=theatre(scene,camera,c,hue)
 }catch(err){
  console.warn('藏品已切换为纹样图。',err)
  flat();return dispose
 }
 svg.setAttribute('hidden','')
 pane.append(canvas)
 let time=reduced?inspectAt:0,aim=inspectAt,clock=0,previous=0
 let yaw=.154,lean=0,zoom=1,moved=false,automatic=!reduced
 const contacts=new Map()
 let startDist=0,baseZoom=1
 const paint=()=>{
  const caseMode=aim!==inspectAt&&time===aim
  stage.pose(time,clock,caseMode?yaw:yaw+(moved?0:.186*sin(clock*.678)),lean,zoom,caseMode)
  renderer.render(scene,camera)
 }
 function fit(){
  if(ended)return
  const w=max(1,pane.clientWidth),h=max(1,pane.clientHeight)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setSize(w,h,false);paint()
 }
 function preview(target,replay=false){
  aim=target
  automatic=replay||!reduced
  if(replay)time=0
  else if(reduced||target===0)time=aim
  zoom=1;yaw=target===inspectAt?.083:0;lean=0;moved=false
  toggle.innerHTML=target===insideAt?icon('full')+'看藏品':icon('eye')+'看箱内'
  if(outer)outer.innerHTML=target===0?icon('full')+'看藏品':icon('bag')+'看外匣'
  const hint=controls.querySelector('span')
  if(hint)hint.textContent=target===0?'拖动赏纹':target===insideAt?'转看内衬':'拖动旋转'
  paint()
 }
 const inspect=()=>{
  if(time!==aim){time=aim;preview(aim)}
  moved=true
 }
 on(controls,'click',e=>{
  const k=e.target.closest('[data-vault]')?.dataset.vault
  if(k==='inside')preview(aim===insideAt?inspectAt:insideAt)
  if(k==='outside')preview(aim===0?inspectAt:0)
  if(k==='replay')preview(inspectAt,true)
 })
 const pinch=()=>{
  const [a,b]=contacts.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 on(canvas,'pointerdown',e=>{
  if(e.button!==0)return
  inspect();canvas.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(contacts.size===2){startDist=pinch();baseZoom=zoom}
  paint()
 })
 on(canvas,'pointermove',e=>{
  const q=contacts.get(e.pointerId)
  if(!q)return
  const dx=e.clientX-q.x,dy=e.clientY-q.y
  q.x=e.clientX;q.y=e.clientY
  if(contacts.size===1){yaw+=dx*.012;lean=clamp(lean+dy*.009,-1.39,1.39)}
  else if(contacts.size===2)zoom=clamp(baseZoom*pinch()/max(1,startDist),.73,1.93)
  paint()
 })
 for(let key of ['pointerup','lostpointercapture','pointercancel'])on(canvas,key,e=>contacts.delete(e.pointerId))
 on(canvas,'wheel',e=>{
  e.preventDefault();inspect()
  zoom=clamp(zoom*exp(-e.deltaY*.0016),.73,1.93);paint()
 },{passive:false})
 on(root,'keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))return
  e.preventDefault();inspect()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowRight'?.126:-.126
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')lean=clamp(lean+(e.key==='ArrowDown'?.126:-.126),-1.39,1.39)
  else zoom=clamp(zoom+(e.key==='-'?-.095:.095),.73,1.93)
  paint()
 })
 on(canvas,'webglcontextlost',flat)
 function animate(now){
  if(ended)return
  const dt=previous?clamp((now-previous)/1000,0,.09):0
  previous=now
  if(!document.hidden&&(!reduced||time!==aim)){
   const last=time
   if(automatic)time+=clamp(aim-time,-dt*1.76,dt)
   if(!reduced)clock+=dt
   if(last<.614&&time>=.614)sfx('tap')
   if(last<1.546&&time>=1.546)sfx('note',6)
   if(last<3.324&&time>=3.324)sfx('good')
   paint()
  }
  frame=requestAnimationFrame(animate)
 }
 observer=new ResizeObserver(fit);observer.observe(pane)
 fit();preview(inspectAt)
 frame=requestAnimationFrame(animate)
 return dispose
}
