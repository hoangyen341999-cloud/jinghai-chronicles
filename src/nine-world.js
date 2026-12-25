import * as T from 'three'
import {Batch,disposeTree} from './craft.js'
import {season,firmament} from './poem-sky.js'
import {ridges} from './poem-ridge.js'
import {story} from './poem-life.js'
import {random,smooth,clamp,TAU} from './atlas.js'
const {sin,cos,PI}=Math

function stairway(scene){
 const b=new Batch(),dust=new Batch(),seed=random(618)
 for(let k=0;k<9;k++){
  const Y=k*9+10,R=8.4+k*.75
  b.band(0,Y,0,R,.16,0xffdd91,112)
  b.band(0,Y,0,R+.41,.046,0xffbb56,112)
  b.band(0,Y,0,R-.53,.056,0xffc682,112)
  for(let j=0;j<72;j++){
   const a=j*TAU/72+k*1.7
   b.cub(R*sin(a),Y,R*cos(a),.07,.11,j%6?.59:1.86,0xffdda0,a)
   if(!(j%6))b.ball((R-.93)*sin(a),Y,(R-.93)*cos(a),.19,.22,.19,j%3?0xffeed4:0x80f7ff,7,5)
  }
 }
 for(let j=0;j<1200;j++){
  const a=seed()*TAU,r=3+seed()*25
  dust.pole(r*cos(a),seed()*102,r*sin(a),.16+seed()**3*2,.022,j%2?0x9affff:0xffe1a4,.002,3)
 }
 const g=new T.Group(),m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 g.add(b.mesh(m,false,false),dust.mesh(m,false,false));scene.add(g)
 return (x,y,z,t,fade)=>{g.position.set(x,0,z);g.rotation.y=t*.12;m.opacity=fade;g.visible=fade>.005}
}
export function nineWorld(canvas,s){
 const lite=s.quality==='lite',camera=new T.PerspectiveCamera(55,1,.13,512)
 const renderer=new T.WebGLRenderer({canvas,antialias:!lite,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(lite?1.1:s.quality==='high'?2:1.58,devicePixelRatio))
 const ctr=new AbortController()
 const resize=()=>{
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize,{signal:ctr.signal})
 let scene,light,life,stair,tone
 function set(land,id){
  if(tone?.id===id)return
  if(scene){disposeTree(scene);light.dispose();renderer.renderLists.dispose()}
  scene=new T.Scene();tone=season(land,id)
  light=firmament(renderer,scene,tone,lite);ridges(scene,tone,lite)
  life=story(scene,tone,lite);stair=land===8?stairway(scene):null
 }
 function show(time,u,yaw,pitch,flight=1,wide=false,roll=0){
  const {land,id}=tone
  const p=clamp(u),l=sin(p*PI),s=.5-.5*cos(p*PI)
  // Keep clear of masts and cross the bridge above the balustrade.
  let z=54-82*p,y=6+10*l,x=1.33*sin(p*TAU)+(id%4-1.5)*.84
  let tilt=-.11,pan=.085*sin(p*TAU+.41*id)
  if(land===0||land===4||land===6){
   y=4.1+8.5*s+4.4*l*l
   if(land===6){y+=2.4+9*s;z=48-81*p}
   tilt=-.095-.145*l
  }
  if(land===1){
   y=3.6+(id===31?58:36)*s
   z=35-67*p;tilt=.122+.22*l-.46*s
   if(id===31)tilt-=.14*s
  }
  if(land===2){z=51-68*p;y=5.4-2.85*l+7.4*s;tilt=-.115-.069*s;pan+=.14*sin(p*PI*1.35)}
  if(land===3){y=7+7*l;z=42-66*p;tilt=-.096;pan=.29*cos(p*PI)}
  if(land===5){y=3.35+12.7*s;tilt=-.057+.24*s;pan=.18*cos(p*PI)}
  if(land===7){z=54-90*p;y=5+10*s;tilt=-.066-.12*l;pan=-.26+.57*p}
  if(land===8){
   y=14+17*s;z=61-95*p;tilt=.035+.045*l-.13*s;pan=.073*cos(p*PI)
   if(flight<1){
    const f=smooth(clamp((flight-.74)/.26))
    y=(5+flight*104)*(1-f)+y*f;tilt=1.43*(1-f)+tilt*f
    pan+=flight*(1-f)*1.34
   }
   stair(x,y,z,time,1-smooth(clamp((flight-.78)/.13)))
  }
  if(wide){z+=5;tilt-=.05}
  const aspect=camera.aspect
  camera.fov=(wide?61:53)+Math.max(0,1.23-aspect)*19+(flight<1?sin(flight*PI)*26:0)
  camera.updateProjectionMatrix()
  camera.position.set(x,y,z)
  camera.rotation.set(clamp(tilt+pitch,-1.33,1.51),pan+yaw,roll,'YXZ')
  life(time,p,z);light.draw(camera,time)
 }
 return {set,show,dispose(){
  ctr.abort();light?.dispose();if(scene)disposeTree(scene)
  renderer.dispose();renderer.forceContextLoss()
 }}
}
