
import * as T from 'three'
import {disposeTree} from './craft.js'
import {createHero} from './traveler.js'
import {smooth,random,TAU} from './atlas.js'
import {castById} from './cast.js'
import {rivals} from './sword-rules.js'
import {fieldEffects} from './sword-fx.js'
import {bodyMotion,cameraRig} from './sword-stance.js'
import {plan} from './sword-plan.js'
import {floorMap,paint,garden,blade,afterimage} from './sword-garden.js'
const {PI,sin,cos,max,min}=Math
// Actor cues share the same frame as the rules. All distances refer to the
// performer's local facing, allowing one articulated pose for either side.
function motion(g,enemy,t,reduced){
 const result={swing:0,attack:0,arm:.67,elbow:.66,angle:.43,reach:0,rise:0,lean:.04,side:0,braced:.32,light:0,glare:0}
 if(!g||g.done)return result
 const q=g.time/g.seconds,phase=g.phase
 const wind=phase==='tell'||phase==='feint',impact=phase==='resolve'
 const approach=wind?smooth(q*3.7):0
 const fade=impact?1-smooth((q-.43)/.57):0
 const sweep=impact?smooth(q/.32)*fade:0
 const cast=impact&&!reduced?sin(PI*q):0
 const type=g.feint&&phase==='feint'?g.fake:g.next
 const stagger=enemy?g.pose==='pierce'||g.pose==='counter'||g.pose==='vault' : g.pose==='stagger'
 if(g.pose==='heal'){
  if(!enemy){
   result.glare=cast
   result.angle+=1.1*sweep
   result.braced+=.48*sweep
  }
  return result
 }
 if(g.pose==='vault'&&!enemy){
  const lift=4*q*(1-q)
  result.rise=lift*(reduced?.51:1.07)
  result.angle+=lift*(1.94-3.04*smooth(q*2.2))
  result.lean=.48*lift
  result.arm+=1.02*lift
  result.elbow-=.48*lift
  result.reach=1.42*lift
  result.braced+=.73*lift
  result.glare=lift
  result.light=lift
  result.attack=lift
  return result
 }
 if(impact&&stagger){
  result.lean=-.31*sweep
  result.angle-=.86*sweep
  result.arm-=.48*sweep
  result.reach=-.39*sweep
  result.braced+=sweep*.31
  return result
 }
 if(enemy){
  const guard=wind?approach:impact&&g.pose!=='counter'?fade:0
  const away=phase==='opening'||phase==='recover'?1:0
  result.arm+=guard*[.31,1.47,-.09][type]+sweep*.62-away*.55
  result.elbow+=guard*[-.4,.21,-.27][type]-sweep*.43
  result.angle+=guard*[-.44,1.49,-1.03][type]+sweep*[.03,-1.55,.54][type]-away*.76
  result.side=type===2?guard*.86-sweep*1.72:0
  result.reach=guard*(type===1?-.12:.15)+sweep*(g.pose==='block'?.49:1.02)
  result.lean=.06+guard*.087+sweep*.23
  result.glare=guard*(.41+q*.59)
  result.braced+=guard*.35+sweep*.32
  result.attack=sweep
  result.light=cast
 }else if(impact){
  result.light=cast
  const block=g.pose==='block',jump=g.pose==='jump'
  if(block){
   result.arm+=.34*sweep
   result.elbow+=.12*sweep
   result.angle+=.81*sweep
   result.lean=-.09*sweep
   result.reach=sweep*.76
   result.braced+=sweep*.51
   result.glare=cast
  }else if(jump){
   const lift=4*q*(1-q)
   result.rise=lift*(reduced?.65:1.23)
   result.angle+=-1.29*lift
   result.lean=.43*lift
   result.arm+=.95*lift
   result.elbow-=.56*lift
   result.reach=.58*lift
   result.braced+=.8*lift
  }else{
   result.reach=1.55*sweep
   result.lean=.32*sweep
   result.arm+=.92*sweep
   result.elbow-=.45*sweep
   result.angle-=.38*sweep
   result.braced+=.73*sweep
   result.side+=.43*cast
   result.glare=cast
  }
  result.attack=sweep
 }else if(phase==='opening'){
  result.glare=1
  result.braced=.56
  result.angle=.12
 }
 return result
}
function fighter(scene,api,enemy,glow){
 const sign=enemy?-1:1
 let lastSeat=0
 const unit=createHero(enemy?rivals[0].hue:api.color,enemy?{bareCape:true,costume:'sail',modes:{visage:{face:castById(45).face}}}:api)
 const actor=unit.group
 const {torso,limbs,head,hip}=unit
 const arm=limbs.find(k=>k.d===sign),off=limbs.find(k=>k.d===-sign)
 const {base,tassel,sparkle}=blade(arm.wrist,enemy,glow)
 const trail=afterimage(scene,enemy)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.97,1.11),new T.MeshBasicMaterial({color:0x060a20,map:glow,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2
 scene.add(actor,shadow)
 const desired=new T.Quaternion(),v=new T.Vector3(),up=new T.Vector3(0,1,0)
 const inverse=new T.Quaternion(),orientation=new T.Quaternion()
 return function step(g,t,dt,width){
  const state=g?.mode==='field'?(enemy?g.e:g.p):null
  const m=state?bodyMotion(g,state,enemy,api.reduced):motion(g,enemy,t,api.reduced)
  const change=api.reduced?0:t
  const stance=enemy?sin(change*1.43+.5):sin(change*1.39)
  const foe=g?.foe||0
  if(enemy){
   unit.change(rivals[foe].hue)
   if(lastSeat!==foe){unit.setFace(castById(45+foe).face);lastSeat=foe}
  }
  const lean=m.lean,flex=m.braced
  unit.step(t,state?.v||0,0,dt,0,false,{item:'none',hat:false,reduced:api.reduced,expression:m.rise>.3?'joy':'calm'})
  const yaw=state?m.face+PI:-sign*(1.79+.04*stance)+m.side
  actor.rotation.y=yaw
  if(state)actor.position.set(state.x,m.rise,state.z)
  else actor.position.set(sign*(-width+m.reach),m.rise,enemy?-.074:.074)
  const stepAngle=.23+flex*.43
  const bend=flex*.48
  const lower=.39*(2-cos(stepAngle+bend)-cos(stepAngle-bend))
  torso.position.y-=lower
  hip.position.y-=lower
  torso.rotation.set(-lean,-sign*(m.twist??.19)+.11*stance,(m.roll||0)+.025*stance)
  head.rotation.x+=lean*.64
  head.rotation.y+=sign*.13
  for(const {d,thigh,knee,shoe} of limbs){
   const front=sign===d
   thigh.position.y-=lower
   const stride=state?state.v*Math.sin(state.walk)*d:0
   thigh.rotation.set((front?1:-1)*stepAngle*(1-(state?.v||0))+bend+.62*stride,0,d*.126)
   knee.rotation.set(-2*bend-.54*max(0,-stride),0,0)
   shoe.rotation.set(-thigh.rotation.x-knee.rotation.x,d*.28,-d*.131)
  }
  arm.arm.rotation.set(m.arm+lean+.04*stance,0,sign*.162)
  arm.elbow.rotation.set(m.elbow,.074*sign,0)
  off.arm.rotation.set(-.38-m.attack*.41-.58*m.rise,0,-sign*(.39+.2*stance+.32*flex))
  off.elbow.rotation.set(.86-m.attack*.36-.49*m.rise,0,-sign*.07)
  arm.wrist.getWorldQuaternion(inverse).invert()
  // Orient the sword in hand space. Its guard lies across the wrist;
  // the tassel hangs vertically while the blade arcs over the head.
  const angle=m.angle+.048*stance
  if(state)v.set(sin(m.face+sign*m.side)*cos(angle),sin(angle),cos(m.face+sign*m.side)*cos(angle))
  else v.set(sign*cos(angle)*cos(m.side),sin(angle),sin(m.side)*cos(angle))
  desired.setFromUnitVectors(up,v.normalize())
  orientation.setFromAxisAngle(up,sign*.85+(state?m.face:0))
  desired.multiply(orientation)
  base.quaternion.copy(inverse).multiply(desired)
  tassel.quaternion.copy(desired).invert()
  tassel.rotateZ(-m.attack*sign*.91+.13*stance)
  shadow.position.set(actor.position.x,.018,actor.position.z)
  shadow.material.opacity=.93-m.rise*.34
  sparkle.scale.setScalar(.24+m.glare*.73+.048*stance)
  trail(base,m.light)
 }
}
function flashes(scene,glow){
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffefa0}),40)
 const dummy=new T.Object3D(),rnd=random(214)
 const points=Array.from({length:mesh.count},()=>[rnd()*TAU,rnd(),rnd()])
 mesh.frustumCulled=false
 const star=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xffe2a8}))
 scene.add(mesh,star)
 return (g,reduced)=>{
  const t=(g?.time-.145)/.51
  const visible=!reduced&&g?.phase==='resolve'&&t>0&&t<1
  mesh.visible=star.visible=visible
  if(!visible)return
  const lost=g.pose==='stagger',heal=g.pose==='heal'
  const y=g.pose==='jump'?.45:1.16,x=heal?-1.56:lost?-.81:g.pose==='block'?-.23:1.26
  star.position.set(x,y,.29)
  star.material.opacity=(1-t)**3
  star.scale.setScalar(1.73+1.52*t)
  mesh.material.color.set(lost?0xff9264:heal||g.pose==='jump'?0x8ffaff:0xffdb7a)
  for(let j=0;j<points.length;j++){
   const [a,b,c]=points[j],u=1-(1-t)**3,r=u*(.29+b*1.29),s=.016*(1-t)
   if(heal)dummy.position.set(x+.47*cos(a),.15+1.88*b*t,.43*sin(a)+.08)
   else dummy.position.set(x+r*cos(a),y+.87*r*sin(a)-.63*t*t,.24+c*t)
   dummy.scale.set(s*(1+5*b),s,s)
   dummy.rotation.z=a-.55*t
   dummy.updateMatrix()
   mesh.setMatrixAt(j,dummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
export function arena(panel,api){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
 if(!ctx)return flatArena(panel,api)
 const renderer=new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.09,120)
 scene.fog=new T.FogExp2(0x35669f,.029)
 panel.append(canvas)
 const glow=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,k] of [[0,'#fff'],[.21,'#ffffffa6'],[.63,'#ffffff29'],[1,'#ffffff00']])g.addColorStop(x,k)
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const ambient=new T.HemisphereLight(0xd9e9ff,0x8b9aba,1.26)
 const key=new T.DirectionalLight(0xffdbb7,1.85)
 key.position.set(-3,6,4)
 const moon=new T.DirectionalLight(0x86d7ff,2.02)
 moon.position.set(3.1,5.8,-5.9)
 moon.castShadow=true;moon.shadow.mapSize.set(1024,1024)
 Object.assign(moon.shadow.camera,{left:-7.31,right:7.31,top:7.31,bottom:-7.31,near:.19,far:23})
 moon.shadow.camera.updateProjectionMatrix();moon.shadow.bias=-.0008;moon.shadow.normalBias=.018
 scene.add(ambient,key,moon)
 const petals=garden(scene,api.images,glow)
 const field=fieldEffects(scene,glow),camera=cameraRig(cam,api)
 const player=fighter(scene,api,false,glow),rival=fighter(scene,api,true,glow),impact=flashes(scene,glow)
 let W=0,H=0,flat=null
 function lost(e){e.preventDefault();canvas.hidden=true;flat=flatArena(panel,api)}
 canvas.addEventListener('webglcontextlost',lost)
 return {draw(g,t,dt){
  if(flat){flat.draw(g,t,dt);return}
  const w=panel.clientWidth,h=panel.clientHeight
  if(!w||!h)return
  const a=w/h
  if(W!==w||H!==h){
   W=w;H=h
   const ratio=min(devicePixelRatio,2,Math.sqrt(2850000/(W*H)))
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
   cam.aspect=a
   cam.updateProjectionMatrix()
  }
  const clock=api.reduced?0:t
  petals(clock)
  const width=min(1.69,max(1.37,1.43+a*.12))
  player(g,t,dt,width);rival(g,t,dt,width)
  impact(g,api.reduced)
  field(g,clock,dt,api.reduced)
  camera(g,clock,dt,w,h)
  scene.fog.density=.027*min(1,1.25*a)
  renderer.render(scene,cam)
 },dispose(){
  canvas.removeEventListener('webglcontextlost',lost)
  flat?.dispose();moon.shadow.dispose();disposeTree(scene);renderer.dispose();renderer.forceContextLoss()
 }}
}
function flatArena(panel,api){
 const map=floorMap(api.images?.slate)
 const c=document.createElement('canvas')
 const p=c.getContext('2d')
 panel.append(c)
 return {draw(g,t){
  const w=panel.clientWidth,h=panel.clientHeight
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  p.clearRect(0,0,w,h)
  if(g?.mode==='field'){plan(p,w,h,g,api.reduced?0:t,map.image);return}
  p.save()
  p.translate(w/2,h*.52)
  const s=min(w/5.2,h/4.8)
  p.scale(s,s)
  p.beginPath();p.ellipse(0,.56,4,.76,0,0,TAU)
  p.fillStyle='#123849';p.strokeStyle='#edc07c';p.lineWidth=.03;p.fill();p.stroke()
  p.save();p.clip();p.drawImage(map.image,-4,-.2,8,1.52);p.restore()
  for(const d of [-1,1]){
   const m=motion(g,d<0,t,true)
   p.save();p.translate((m.reach-1.51)*d,-m.rise*.5)
   p.rotate(d*(PI/2-m.angle))
   p.fillStyle=d>0?'#fcd27d':'#8adcec';p.strokeStyle=p.fillStyle
   p.fill(new Path2D('M0 -1.4 L .09 -.16 L -.09 -.16 Z'))
   p.fillRect(-.22,-.187,.44,.076);p.fillRect(-.046,-.16,.092,.47)
   p.beginPath();p.arc(0,.36,.081,0,TAU);p.fill();p.restore()
  }
  p.restore()
 },dispose(){map.dispose()}}
}
