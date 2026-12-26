import * as T from 'three'
import {disposeTree} from './craft.js'
import {clamp,mix,TAU} from './atlas.js'
import {cleanWings,wingProfile} from './wing-rules.js'
import {enamel,machinery,wingPanel} from './wing-surfaces.js'
export {cleanWings,wingProfile,wingTypes} from './wing-rules.js'

const {sin,cos,abs,exp,min,max}=Math
const damp=(a,b,dt,rate)=>mix(a,b,1-exp(-rate*dt))

// Trails are shed at the actual deformed tips after the hero's torso and
// camera have been posed. Keep the recent path in world space so the wake
// stays behind when banking. Never draw a strip across a teleport or lens.
function vortex(root,anchors,design){
 const n=22,count=anchors.length*2*n*2
 const vertices=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const rgba=new T.BufferAttribute(new Float32Array(count*4),4)
 const color=new T.Color(design.trim).lerp(new T.Color(0xdffbff),.56)
 const indices=[]
 for(let i=0;i<count;i++){
  const u=Math.floor(i/2)%n/(n-1),fine=Math.floor(i/(2*n))%2
  rgba.setXYZW(i,color.r,color.g,color.b,(1-u)**1.74*(fine?.24:.61))
  if(i%2&&u>0)indices.push(i-3,i-1,i,i-3,i,i-2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',vertices);g.setAttribute('color',rgba);g.setIndex(indices)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}))
 mesh.name='翼尖涡';mesh.material.forceSinglePass=true;mesh.frustumCulled=false;mesh.visible=false
 root.add(mesh)
 const tracks=anchors.map(()=>Array.from({length:n},()=>new T.Vector3()))
 const inverse=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3(),axis=new T.Vector3()
 let age=0,spin=0
 function reset(){age=0;mesh.visible=false}
 function draw(camera,dt,amount){
  if(amount<.025){reset();return}
  root.updateWorldMatrix(true,true);inverse.copy(root.matrixWorld).invert()
  spin=(spin+dt*9)%TAU
  // Resample very slow frames, keeping lifetime independent of frame rate.
  const samples=min(n-1,dt*58),jet=design.id==='rocket'
  for(let j=0;j<anchors.length;j++){
   const anchor=anchors[j],path=tracks[j]
   a.setFromMatrixPosition(anchor.matrixWorld)
   if(!age||path[0].distanceToSquared(a)>30){
    for(const p of path)p.copy(a)
   }
   if(samples>0){
    for(let i=n-1;i>0;i--){
     const r=i-samples,k=Math.floor(r)
     if(r<0)path[i].lerpVectors(a,path[0],i/samples)
     else path[i].lerpVectors(path[k],path[k+1],r-k)
    }
   }
   path[0].copy(a)
   for(let i=0;i<n;i++){
    const u=i/(n-1),r=(jet?.033:.083)*sin(u*2.38),dir=j?1:-1
    const phase=spin+u*8.8
    q.copy(path[i]);q.y-=u*u*(jet?.78:.2)
    axis.subVectors(path[min(n-1,i+1)],path[max(0,i-1)])
    b.subVectors(camera.position,q)
    // A crossing behind the player must not smear through a near camera.
    const width=clamp((b.length()-.86)/1.17)*(.024+.017*u)*amount
    axis.cross(b).normalize()
    for(let line=0;line<2;line++){
     const phaseShift=phase+line*2.65
     b.copy(q).addScaledVector(axis,r*cos(phaseShift)*dir)
     b.y+=r*sin(phaseShift)
     const k=(j*2+line)*n*2+2*i
     for(let side=0;side<2;side++){
      a.copy(b).addScaledVector(axis,(side*2-1)*width*(line?.44:1)).applyMatrix4(inverse)
      vertices.setXYZ(k+side,a.x,a.y,a.z)
     }
    }
   }
  }
  age+=dt;vertices.needsUpdate=true
  mesh.visible=age>.025
 }
 return {draw,reset}
}

export function createWings(raw,{compact=false}={}){
 const design=cleanWings(raw),profile=wingProfile(design),root=new T.Group()
 const {id}=design,machine=id==='bamboo'||id==='rocket',double=id==='elf'||id==='dragonfly'
 root.name='翼具 · '+profile.title;root.userData.design=design
 const materials=enamel(design,compact),gear=machine?machinery(design,materials,compact):null
 const panels=[],anchors=[]
 if(gear){
  root.add(gear.group);anchors.push(...gear.anchors)
 }else for(let side=0;side<2;side++){
  for(let lower=0;lower<=(double?1:0);lower++){
   const panel=wingPanel(design,materials,lower,compact)
   panel.group.name=(side?'右':'左')+(lower?'后翼':'前翼')
   root.add(panel.group);panels.push({...panel,side,lower})
   if(!lower)anchors.push(panel.anchor)
  }
 }
 const wake=!compact&&design.trail&&id!=='bamboo'?vortex(root,anchors,design):null
 const span=design.span*.01,sweep=design.sweep*Math.PI/180
 let phase=0,loaded=0,bank=0,cruise=0,attack=0,throttle=0,emission=0,resting=true
 function step(t,dt,{open=1,speed=0,bank:lean=0,pitch=0,reduced=false,motion,scapulae}={}){
  if(open<.001){
   resting=true;emission=0;wake?.reset();return
  }
  dt=clamp(Number.isFinite(dt)?dt:0,0,.12)
  if(resting){
   phase=0;cruise=speed;bank=lean;loaded=1;attack=pitch;throttle=0;resting=false
  }
  const takeoff=motion?.action==='takeoff'?1-clamp(motion.phase??0):0
  const rise=clamp((motion?.verticalSpeed??0)/profile.lift,-1,1)
  const power=clamp(.79-.59*speed+.41*rise+.76*takeoff+.18*abs(lean),.12,1)
  if(reduced){
   phase=.81;loaded=0;bank=lean*.46;attack=pitch*.64;cruise=speed;throttle=.42
  }else{
   loaded=damp(loaded,power,dt,6.9)
   cruise=damp(cruise,speed,dt,6.5)
   bank=damp(bank,lean,dt,10.7);attack=damp(attack,pitch,dt,8)
   throttle=damp(throttle,clamp(.32+.53*speed+.44*rise+.52*takeoff,.12,1),dt,9)
   phase=(phase+TAU*profile.beat*dt*(machine?.8+.28*throttle:.56+.6*loaded))%TAU
  }
  const fold=1-open
  emission=reduced?0:open*clamp((cruise-.18)*1.5+(id==='rocket'?.6*throttle:.11*abs(rise)))
  if(machine){
   const {group,rotors,motors}=gear
   group.scale.set(open,open,open)
   // Compensate torso lean at the mast. A thrust-vectoring backpack
   // leans into forward thrust and angles its nozzles independently.
   group.rotation.set(.31-.142*attack+(id==='bamboo'?.013:-.11*cruise),0,.154*bank,'ZXY')
   for(const {rotor,d} of rotors){
    rotor.rotation.set(.026*d,phase*d+(d>0?0:1.57),.032*bank,'ZXY')
    rotor.scale.set(span,1,1+sweep*.77)
   }
   for(const {pack,plume,d} of motors){
    pack.rotation.set(-.085-.21*cruise-.27*sweep-.067*d*bank,0,d*(.092+sweep*.27)-bank*.16)
    pack.position.x=d*.213*span
    pack.scale.set(span,1,1)
    plume.scale.set(1,.34+1.24*throttle+(reduced?0:.067*sin(t*27+d)),1)
   }
   return
  }
  for(const {group,bones,side,lower} of panels){
   const d=side?1:-1,scapula=scapulae?.[side]
   if(scapula)group.position.copy(scapula.position)
   else group.position.set(.104*d,-.018,-.047)
   group.position.z+=.022+lower*.038
   group.scale.set(d*span*(.26+.74*open),open,open)
   const beat=phase-lower*(id==='dragonfly'?2.65:1.23)
   // Spread the outer hand on the power stroke. During recovery the
   // wrist folds back and rotates to present a narrower edge to the air.
   const up=clamp(-sin(beat)),amplitude=(id==='dragonfly'?.24:id==='elf'?.206:.335)*loaded
   const roll=-bank*d*(.097+.077*cruise)
   const joint=scapula?scapula.rotation.y*d-.16:0
   group.rotation.set(.024-.115*cruise+.078*attack, -.85*fold-.14*joint-.082*cruise,
    .125*fold+roll-.039*lower,'YXZ')
   for(let i=0;i<5;i++){
    const u=i*.25,osc=beat-u*1.44
    const stroke=i===0?cos(beat):.39*sin(osc+.18)
    const twist=(i===0?.19:-.046)*up*loaded
    bones[i].rotation.set((i===0?.071:-.022)*attack+twist+.024*sin(osc)*loaded,
     (i===0?-.49:-.155)*sweep-.046*up*loaded-.105*fold,
     amplitude*stroke+(i===0?.032:-.011)*cruise-.019*u*loaded,'ZYX')
   }
  }
 }
 function trace(camera,dt,hidden=false){
  if(hidden||!root.visible)wake?.reset()
  else wake?.draw(camera,dt,emission)
 }
 function dispose(){
  for(const panel of panels)panel.skeleton.dispose()
  disposeTree(root)
 }
 return {root,step,dispose,trace,profile,design}
}
