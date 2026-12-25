import * as T from 'three'
import {clamp,mix,smooth,TAU} from './atlas.js'

const {sin,cos,exp,abs,max,min,PI,sqrt}=Math
const joints=36,around=18,stepLength=.616/joints
const ringSize=(u,fluff)=> (.037+.0082*sin(u*PI)+fluff*.0043)*sqrt(clamp((1-u)*8,0,1.35)/1.35)*(1-.24*u**4)
const L=new T.Color(0xfff7ed),cream=new T.Color(0xf0d4b7)

// Local tail coordinates point back (+Z) from the haunches. Hermite tangents
// specify the gesture, never the length: every segment below is a rigid link.
const curl=[[0,.11,.177],[.018,.086,.273],[.127,.056,.291],[.204,.053,.23],[.222,.056,.125],[.214,.055,.019],[.199,.056,-.094],[.211,.069,-.174],[.244,.101,-.219]]
const sit=[[0,.11,.177],[.073,.091,.271],[.168,.104,.323],[.232,.158,.305],[.239,.235,.263],[.214,.299,.27],[.208,.364,.324],[.254,.429,.352],[.323,.448,.336]]
const walk=[[0,.259,.158],[.009,.285,.283],[.041,.368,.357],[.091,.463,.367],[.117,.551,.334],[.087,.623,.291],[.027,.678,.302],[-.024,.697,.335],[-.057,.689,.399]]
const hunt=[[0,.25,.157],[.013,.279,.255],[.038,.296,.333],[.048,.306,.426],[.024,.295,.507],[-.022,.3,.59],[-.04,.323,.654],[-.02,.358,.71],[.043,.395,.729]]
const load=[[0,.2,.157],[.023,.186,.255],[.038,.159,.352],[.017,.119,.424],[-.022,.104,.49],[-.09,.101,.55],[-.125,.133,.615],[-.089,.153,.682],[-.014,.152,.702]]
const spring=[[0,.257,.183],[0,.275,.258],[0,.296,.34],[0,.276,.42],[0,.23,.5],[0,.207,.58],[0,.212,.66],[0,.244,.74],[0,.297,.813]]

export function kittenTail(){
 const geo=new T.BufferGeometry(),ix=[],tints=[]
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
 mesh.name='小白 · 雪尾'
 mesh.castShadow=true;mesh.receiveShadow=true
 const pos=new T.Float32BufferAttribute(new Float32Array((joints+1)*around*3),3).setUsage(T.DynamicDrawUsage)
 const tan=[],nor=[],ring=[]
 for(let i=0;i<=joints;i++){
  tan.push(new T.Vector3());nor.push(new T.Vector3());ring.push(new T.Vector3())
  const u=i/joints
  for(let j=0;j<around;j++){
   // Cream half-tones under the white outer coat, fading to a pale tail tip.
   const a=TAU*j/around,band=max(0,cos(u*28+sin(a)*.57))**2
   const tint=L.clone().lerp(cream,.31*(1-u)+.53*band*smooth((u-.3)*3)*smooth((1-u)*8))
   tint.multiplyScalar(.97+.029*sin(7*a+.9*sin(u*4)))
   tints.push(...tint.toArray())
   if(i){
    const l=(i-1)*around+j,r=(i-1)*around+(j+1)%around
    ix.push(l,r,l+around,r,r+around,l+around)
   }
  }
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.setIndex(ix)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,.32,.24),1.06)
 const points=walk.map(()=>new T.Vector3())
 const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.5)
 const dir=new T.Vector3(),side=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3()
 const transport=new T.Quaternion()
 const anchor=new T.Vector3()
 let initial=true,pursuit=0,brake=0,stroke=0
 function step(t,seat,run,joy,reach,crouch,turn,pose,dt,cycle){
  const reduced=pose.reduced,idle=pose.mode==='rest',stalk=pose.mode==='load'
  const delay=(k)=>reduced||initial?1:1-exp(-k*dt)
  pursuit=mix(pursuit,max(run,.68*+(pose.mode==='chase')),delay(11))
  brake=mix(brake,max(crouch,.58*+stalk),delay(21))
  stroke=mix(stroke,joy,delay(12))
  const quiet=(idle?.81:.55)+.53*cos(.74*t)+.13*sin(1.43*t)
  const tuck=reduced?.28:smooth(quiet)*(1-stroke)
  const twitch=.78*max(0,sin(1.38*t+.1))**9+brake*.64
  for(let j=0;j<points.length;j++){
   const u=j/8,k=u*u,tail=points[j]
   for(let a=0;a<3;a++){
    const sitAt=mix(sit[j][a],curl[j][a],tuck)
    const onFoot=mix(mix(walk[j][a],hunt[j][a],pursuit),load[j][a],brake)
    tail.setComponent(a,mix(mix(onFoot,spring[j][a],reach),sitAt,seat))
   }
   const wobble=reduced?0:sin(2.07*t-3.84*u)+.44*sin(3.44*t-2.6*u)
   const balance=(.133*pursuit+turn*.78)*sin(PI*u)
   tail.x+=u*((1-seat)*(.122*wobble*(1-.69*reach)+balance)+seat*(.047*wobble+.014*stroke))
   tail.y+=u*(1-seat)*(.05*pursuit*sin(cycle-3*u)+.047*wobble*(1-.64*pursuit))
   tail.x+=k*k*(.048*twitch*sin(16*t-4*u)+stroke*.047*sin(9*t-6*u))
   tail.y+=k*k*(.045*twitch*cos(13*t-6*u)+stroke*(.077+.043*sin(8*t-4*u)))
   tail.z+=k*(1-seat)*(.042*sin(2.9*t-PI*u)-.048*stroke)
  }
  ring[0].copy(points[0])
  for(let i=1;i<=joints;i++){
   const u=(i-.5)/joints
   curve.getTangent(u,dir)
   // The root anticipates a turn while the lighter tip trails it. A change
   // of stance is absorbed progressively rather than snapping the whole tail.
   const v=tan[i],p=ring[i-1]
   v.lerp(dir,delay(1/(.025+.061*u))).normalize()
   if(v.lengthSq()<.01)v.copy(dir)
   if(i>1 && v.dot(tan[i-1])<.969){
    across.copy(v).addScaledVector(tan[i-1],-v.dot(tan[i-1])).normalize()
    v.copy(tan[i-1]).addScaledVector(across,.249).normalize()
   }
   // Sweep the occupied volume of body and paws during stand / sit changes.
   // Glide along the ellipse instead of projecting a joint through its neighbour.
   if(i>6&&p.y<.426&&p.z<.341){
    const nx=p.x/.202,nz=max(p.z-.01,0)/.315
    const norm=Math.hypot(nx,nz)
    if(norm<1.20){
     across.set(nx/.202,0,nz/.315).normalize()
     const inward=v.dot(across)
     const shell=1-smooth((norm-.99)/.2)
     if(inward<.022) {
      v.addScaledVector(across,(.022-inward)*shell)
      if(v.lengthSq()<.04)v.x+=.26
      v.normalize()
     }
    }
   }
   const floor=.053+.022*abs(turn)
   if(p.y+v.y*stepLength<floor){
    const y=clamp((floor-p.y)/stepLength,-1,1)
    v.y=0
    if(v.lengthSq()<.0001)v.z=1
    v.normalize().multiplyScalar(sqrt(1-y*y));v.y=y
   }
   ring[i].copy(p).addScaledVector(v,stepLength)
  }
  // Rotation-minimising sweep keeps the fur bands continuous through S turns.
  for(let i=0;i<=joints;i++){
   const u=i/joints,r=ringSize(u,brake)
   const axis=nor[i].subVectors(ring[min(joints,i+1)],ring[max(0,i-1)]).normalize()
   if(i===0){
    anchor.set(1,0,0)
    side.copy(anchor).addScaledVector(axis,-axis.x).normalize()
   }else side.applyQuaternion(transport.setFromUnitVectors(nor[i-1],axis)).normalize()
   up.crossVectors(axis,side)
   const p=ring[i]
   for(let j=0;j<around;j++){
    const a=j*TAU/around
    const fur=r*(1+.021*sin(7*a+1.04*sin(u*6))+.012*cos(11*a+u*5))
    const x=cos(a)*fur,y=sin(a)*fur
    pos.setXYZ(i*around+j,p.x+side.x*x+up.x*y,p.y+side.y*x+up.y*y,p.z+side.z*x+up.z*y)
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals();initial=false
 }
 return {mesh,step}
}
