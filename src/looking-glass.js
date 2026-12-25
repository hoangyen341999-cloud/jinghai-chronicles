import * as T from 'three'
import {lookResponse} from './whale-gaze.js'
import {clamp,mix} from './atlas.js'
import {angleDiff} from './journey.js'

const {sin,cos,PI,exp,min,max}=Math
const v=new T.Vector3()
export function deck(group,boat,x,z,yaw=0){
 group.position.set(x,.35,z).applyQuaternion(boat.quaternion).add(boat.position)
 group.quaternion.copy(boat.quaternion);group.rotateY(yaw)
}

export function clothing(state){
 let a=state.attire
 state.attire={
  hat:a?.hat===true,
  item:['compass','flute','letter','none'].includes(a?.item)?a.item:'compass',
  expression:['calm','joy','eyes','wonder'].includes(a?.expression)?a.expression:'calm'
 }
 return state.attire
}

export function lookingGlass({scene,renderer,env,whale,town,skiff,hero,cat,state,api,still}){
 const cam=new T.PerspectiveCamera(39,1,.031,440)
 const sea=-176,boat=skiff.group,w=whale.group,h=hero.group,c=cat.group,dock=new T.Vector3(0,0,sea)
 const fill=new T.DirectionalLight(0xffeed6,1.21)
 fill.target.position.set(0,1,sea)
 fill.visible=false;scene.add(fill,fill.target)
 const keep=new Set([w,town.group,boat,h,c,env.dome,env.water])
 const gaze=lookResponse()
 const hidden=[],portraitLevels=[]
 // A portrait-format screen places the camera far enough back to trigger
 // the offshore silhouettes. Keep the full model while the lens is open.
 for(const m of [w,town.group])m.traverse(x=>{if(x.isLOD)portraitLevels.push(x)})
 let frame={x:0,y:0,area:1}
 let on=false,close=false,subject='hero',aim=0,yaw=0,pitch=0,tilt=0,radius=1,scale=1,focus=0
 let gesture='none',age=10,detail='',isle=0,waist=0,smile=0
 const tune=()=>{const a=subject==='hero'?.38:subject==='cat'?-.46:subject==='whale'?(close?-.12:-.343):0;aim=a;pitch=0;radius=1;detail=''}
 function select(k){
  gaze.reset();subject=k;close=k==='hero';gesture='none';age=10
  tune();yaw=aim;tilt=0;scale=1;focus=+close;isle=waist=smile=0
 }
 function switchMode(active){
  if(active===on)return
  on=active
  for(const lod of portraitLevels){
   lod.autoUpdate=!on
   if(on)lod.levels.forEach(({object},i)=>{object.visible=i===0})
  }
  if(on){
   select('hero')
   for(const child of scene.children){
    if(child.visible&&!keep.has(child)&&!child.isLight&&child!==fill.target&&child!==env.sun.target){
     hidden.push(child);child.visible=false
    }
   }
  }else{
   hidden.forEach(m=>m.visible=true);hidden.length=0
   w.visible=h.visible=c.visible=town.group.visible=true
   renderer.shadowMap.needsUpdate=true
  }
  fill.visible=on
 }
 function react(k){
  gesture=k||'wave';age=0
  if(subject==='whale'||subject==='together')gaze.call()
  api.sfx(subject==='whale'||subject==='together'?'whale':subject==='cat'?'good':'note',5)
 }
 function draw(t,dt,night){
  age+=dt
  const reduced=still.matches
  const pace=reduced?1:1-exp(-dt*12)
  const W=innerWidth,H=innerHeight,a=W/H,narrow=W<730&&H>=W
  yaw+=angleDiff(aim,yaw)*pace;tilt=mix(tilt,pitch,pace)
  focus=mix(focus,+close,pace);scale=mix(scale,radius,pace)
  isle=mix(isle,+(detail==='island'),pace)
  waist=mix(waist,+(detail==='item'),pace)
  smile=mix(smile,+(detail==='face'),pace)
  const joy=clamp(min(age*5,(2.35-age)*2.2)),ship=subject==='together',wh=subject==='whale',kitty=subject==='cat',player=subject==='hero'
  const breeze=reduced?0:t
  w.visible=town.group.visible=wh||ship
  h.visible=player||ship;c.visible=boat.visible=!wh
  w.scale.setScalar(1);h.scale.setScalar(1)
  boat.position.set(0,reduced?0:.022*sin(2*breeze),sea)
  boat.rotation.set(.014*sin(1.1*breeze),ship?.25:0,.017*sin(1.5*breeze))
  deck(h,boat,-.115,0,ship?-.38:PI)
  c.scale.setScalar(1.10);deck(c,boat,.508,-.46,ship?-.42:PI-.21)
  if(!wh){
   hero.change(state.color)
   hero.step(t,0,0,dt,0,false,{...state.attire,gesture,amount:joy,boat:true,reduced})
   cat.step(t,0,dt,{seated:true,joy,reduced})
  }
  if(wh||ship){
   w.position.set(ship?(narrow?3.29:3.36):0,(ship?(narrow?8.07:8.22):5.7)+.121*sin(.415*breeze),sea-(ship?(narrow?16.72:16.92):0))
   w.rotation.set(.01*sin(.522*breeze),ship?.24:0,ship?.071+.014*cos(.62*breeze):-.027+.009*cos(.55*breeze),'YZX')
   whale.step(t,joy,reduced,night,gaze.step(dt,t,reduced))
   town.step(w,t,night,reduced)
  }
  // Frame the portrait above the controls. Keep the camera projection independent
  // from the walker's position, FOV and save file.
  let q=yaw,dy=tilt,range,dy0=0
  cam.aspect=a;cam.fov=39
  if(wh){
   const near=focus
   const center=2.61+1.82*sin(q)*(1-isle)
   v.set(mix(center,-4.86,near)-1.2*isle,mix(1.04,.866,near)+2.89*isle,mix(0,2.76,near)+.42*isle).applyQuaternion(w.quaternion).add(w.position)
   range=(mix(max(22.5,39.5/a),max(3.36,3.66/a),near)+isle*(max(10.6,14.1/a)-max(22.5,39.5/a)))*scale
   dy0=mix(-.083,.012,near)+.393*isle
  }else if(ship){
   cam.fov=narrow?64:52
   range=(narrow?7.38:7.92)*scale;v.set(-.01,2.26,sea)
   if(!narrow&&H<630)cam.fov=58
   q=clamp(q,-.68,.68);dy0=-.142
  }else if(kitty){
   v.copy(c.position);v.y+=mix(.361,.478,focus)
   range=mix(1.71,1.02,focus)*scale*max(1,.75/a);dy0=.13
  }else{
   v.copy(h.position)
   v.y+=mix(.963,1.35,focus)-waist*.21+smile*.17
   range=(mix(4.18,2.21,focus)-smile*(state.attire.hat?.57:.856)+waist*1.71)*scale*max(1,.6/a)
   if(narrow)range/=max(1,.6/a)
   dy0=mix(.023,.078,focus)+waist*.027
  }
  const {x,y,area}=frame
  if(player||kitty)range*=max(.94,.805/area)
  if(wh){
   range*=max(1,.68/area)
   // Widen the lens instead of retreating into sea mist on tall phones.
   const spread=clamp(range/43,1,1.85)
   cam.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)*spread)
   range/=spread
  }
  const phi=clamp(dy0+dy,-Math.asin(min(.95,(v.y-.12)/range)),.72)
  cam.position.set(sin(q)*range*cos(phi),sin(phi)*range,cos(q)*range*cos(phi)).add(v)
  cam.lookAt(v)

  cam.setViewOffset(W,H,x,y,W,H);cam.updateMatrixWorld()
  if(!wh)skiff.step(t,ship?.68:0,dt,reduced,cam,!ship)
  fill.position.set(-2+3*sin(q),4.8,sea+4.8*cos(q));fill.intensity=(wh||ship?.68:1.22)*(1-night*.42)
  env.step(cam,dock,t,night)
  renderer.shadowMap.needsUpdate=state.quality!=='lite'
  renderer.render(scene,cam)
 }
 return {switchMode,select,draw,tune,react,get active(){return on},get subject(){return subject},get close(){return close},
  size(rect){frame=rect},
  follow(x,y){if(on&&subject==='whale'&&close)gaze.follow(2*x/innerWidth-1,1-2*y/innerHeight)},
  show(k){
   tune()
   detail=k
   close=k==='face'||k==='item'
   if(k==='cape')aim=PI-.24
   if(k==='item')aim=-.29
   if(k==='face')aim=.23
   if(k==='island')aim=-.34
  },
  get detail(){return detail},
  near(){close=!close;tune()},
  turn(dx,dy){
   aim-=dx*.007
   if((subject==='whale'&&close)||subject==='together'){
    const limit=subject==='whale'?.93:.68
    aim=clamp(aim,-limit,limit)
   }
   pitch=clamp(pitch+dy*.005,-.44,.56)
  },
  zoom(d){radius=clamp(radius*Math.exp(d*.164),subject==='together'?.7:.67,1.53)},
  photo(){
   const name='鲸海纪元·'+({hero:'旅人',cat:'白猫',whale:'星鲸',together:'同行'})[subject]
   const link=document.createElement('a')
   link.download=name+'.png'
   const offset={...cam.view}
   const {fullWidth:W,fullHeight:H}=offset
   const ratio=renderer.getPixelRatio()
   const density=state.quality==='lite'?ratio:max(ratio,min(3,2048/max(W,H)))
   try{
    if(density>ratio)renderer.setDrawingBufferSize(W,H,density)
    cam.clearViewOffset()
    renderer.render(scene,cam)
    link.href=renderer.domElement.toDataURL('image/png')
    link.click()
   }finally{
    if(density>ratio)renderer.setDrawingBufferSize(W,H,ratio)
    const o=offset
    cam.setViewOffset(o.fullWidth,o.fullHeight,o.offsetX,o.offsetY,o.width,o.height)
    renderer.render(scene,cam)
   }
  }
 }
}
