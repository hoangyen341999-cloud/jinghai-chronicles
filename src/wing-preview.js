import * as T from 'three'
import {clamp} from './atlas.js'
import {disposeTree} from './craft.js'
import {createHero} from './traveler.js'
import {createWings} from './wing-kit.js'
import {wingPosture} from './wing-rules.js'

// Use the actual player and flight equipment. The modal owns its own rig
// so changing drafts can't move the player or replace an equipped design.
export function wingPreview(canvas,state){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!context)return null
 const gl=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
 const hero=createHero(state.color,state)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.1,36)
 const sun=new T.DirectionalLight(0xfff1d5,2.26),rim=new T.DirectionalLight(0xc0edff,1.94)
 sun.position.set(4,7,3);rim.position.set(-3,1,-5)
 scene.add(hero.group,sun,rim,new T.HemisphereLight(0xfefbff,0x9bacd8,1.68))
 let frame,time=0,last=0,current,next,angle=0,pitch=.29,zoom=1,drag=null,paused=false,dirty=true,phase=1
 function resize(){
  const ratio=Math.min(devicePixelRatio,2)
  gl.setSize(Math.max(1,canvas.clientWidth*ratio),Math.max(1,canvas.clientHeight*ratio),false)
  dirty=true
 }
 function render(dt){
  if(next!==current){
   // A pose slider can fire on every pointer move. Keep the same skin,
   // wing phase and material bindings while moving only the skeleton.
   if(!current||['id','span','sweep','trail','pattern','main','trim'].some(k=>next[k]!==current[k]))
    hero.attachWings(createWings(next))
   current=next
  }
  const {id,span}=current
  const flightForm=wingPosture(current)
  const aspect=canvas.width/canvas.height
  const halfWidth=({rocket:1.07,bamboo:1.6,elf:2.04}[id]||2.42)*span*.01
  const high=id==='elf'?1.67:id==='rocket'?1.31:1.217
  const roll=Math.abs(Math.sin(flightForm.bank*Math.PI/180))
  const side=Math.sin(angle)**4
  const width=Math.max(1.46,halfWidth*(1-.29*side)+.52*side*Math.abs(current.sweep)/30)+.21*roll
  const half=Math.max(width/aspect,high,halfWidth*roll+.74)*zoom
  camera.left=-half*aspect;camera.right=half*aspect
  camera.top=half;camera.bottom=-half
  const center=id==='bamboo'?1.24:id==='elf'?1.26:id==='rocket'?.914:1.143
  const radius=9*Math.cos(pitch)
  camera.position.set(Math.sin(angle)*radius,center+9*Math.sin(pitch),Math.cos(angle)*radius)
  camera.lookAt(0,center,0);camera.updateProjectionMatrix()
  const speed=phase<1?.21:.62
  hero.step(time,0,phase<.06?0:1,dt,0,false,{...state.attire,item:'none',activity:'wing',reduced:reduced.matches,
   speed,air:1,flightForm,motion:{action:phase<1?'takeoff':'glide',grounded:false,phase,pitch:phase<1?.84:.04,verticalSpeed:phase<1?8:0}})
  gl.render(scene,camera)
 }
 function tick(t){
  const motion=!paused&&!reduced.matches
  if(next&&!document.hidden&&(dirty||motion&&t-last>30)){
   const dt=motion?clamp((t-last)*.001,.001,.1):0
   if(motion){time+=dt;phase=clamp(phase+dt/1.03)}
   if(!current)for(let j=0;j<7;j++)hero.step(0,0,1,.08)
   render(dt);last=t;dirty=false
  }
  frame=requestAnimationFrame(tick)
 }
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pitch}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  angle=drag.angle-(e.clientX-drag.x)*5/canvas.clientWidth
  pitch=clamp(drag.pitch+(e.clientY-drag.y)*2.17/canvas.clientHeight,-1.1,1.18);dirty=true
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.56,1.38);dirty=true}
 const watch=new ResizeObserver(resize)
 watch.observe(canvas);resize()
 frame=requestAnimationFrame(tick)
 return {
  update(draft){next=draft;dirty=true},
  pose(v){
   if(v==='pause')paused=!paused
   else if(v==='takeoff'){time=phase=0;paused=false}
   else {angle=v==='front'?Math.PI:v==='side'?1.24:0;pitch=v==='side'?.08:.29;zoom=1}
   dirty=true;return paused
  },
  stop(){
   cancelAnimationFrame(frame);watch.disconnect();hero.attachWings(null);disposeTree(scene)
   gl.dispose();gl.forceContextLoss()
  }
 }
}
