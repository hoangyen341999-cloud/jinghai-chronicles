import * as T from 'three'
import {floor,lookup,dist,TAU,clamp} from './atlas.js'
import {underTree} from './leaf-memory.js'
import {leafArt} from './leaf-art.js'
const {sin,cos,PI,hypot}=Math
const places=[[-1.09,1.03],[1.29,1.46],[-1.89,1.77],[1.97,.61],[-1.52,.1],[2.41,1.81],[-2.54,.72],[.74,2.85],[-1.57,2.81],[2.96,1.1]]
function perch(i){
 let [side,forward]=places[i]||[0,0]
 if(i>=places.length){
  const a=i*2.39996,r=1.85+1.54*((i*.4281)%1)
  side=r*sin(a);forward=1.48+r*cos(a)
 }
 const x=-52-.947*side-.324*forward,z=30-.324*side+.947*forward
 return new T.Vector3(x,floor(x,z)+.05,z)
}

export function wishGrove(scene,s,shade,project){
 const group=new T.Group();scene.add(group)
 let held,active=null,entries=new Map(),dirty=true,clock=0,still=false
 const curved=new T.PlaneGeometry(.64,.64,12,10),v=curved.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i)
  v.setZ(i,Math.abs(x)*.29-.84*y*y+.54*x*y)
 }
 curved.computeVertexNormals()
 const paints=new Map()
 function body(at){
  const k=at%4
  if(!paints.has(k)){
   const tex=new T.CanvasTexture(leafArt(k))
   tex.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,alphaTest:.31})
   paints.set(k,mat)
   group.userData.extraMaps=[...paints.values()].map(m=>m.map)
  }
  return new T.Mesh(curved,paints.get(k))
 }
 const pad=new T.PlaneGeometry(.81,.51),shadow=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.62,color:0x382407,depthWrite:false})
 const glow=new T.SpriteMaterial({map:shade,color:0xffba36,opacity:.34,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 function sync(){
  const wanted=underTree(s).reverse().map(v=>v.at)
  const old=entries
  entries=new Map()
  const taken=new Set(wanted.map(at=>old.get(at)?.index))
  let i=0
  for(const at of wanted){
   if(old.has(at)){entries.set(at,old.get(at));old.delete(at);continue}
   while(taken.has(i))i++
   const root=perch(i),leaf=body(at),blur=new T.Mesh(pad,shadow),light=new T.Sprite(glow)
   blur.rotation.x=-PI/2;blur.position.copy(root)
   light.scale.set(.95,.86,1)
   group.add(leaf,blur,light)
   entries.set(at,{index:i++,root,leaf,blur,light})
  }
  for(const e of old.values())group.remove(e.blur,e.leaf,e.light)
  dirty=false
 }
 function breeze(type,at){
  dirty=true
  if(active?.gust)group.remove(active.gust)
  active=null
  if(still||type==='erase')return true
  active={type,at,start:clock}
  if(type==='wind'){
   active.origin=entries.get(at)?.root||perch(0)
   active.gust=body(at)
   group.add(active.gust)
  }
  return group.visible
 }
 function step(p,t,night,reduce){
  clock=t;still=reduce
  group.visible=dist(lookup.tree,p)<26
  if(!group.visible)return
  if(dirty)sync()
  const elapsed=active?t-active.start:0,wind=active?.gust
  glow.opacity=.33+night*.2
  for(const [at,e] of entries){
   e.leaf.visible=held!==at
   if(!e.leaf.visible){e.light.visible=e.blur.visible=false;continue}
   const b=reduce?0:t*1.41+e.index*1.3
   const fall=reduce||wind||active?.at!==at?0:1-clamp(elapsed/1.32)
   const drop=active?.type==='return'?.42:1
   const size=e.index<places.length?1:.74
   e.leaf.position.copy(e.root)
   e.leaf.position.y+=size*(.207+.032*sin(b))+drop*fall*fall*1.61
   e.leaf.position.x+=sin(fall*TAU)*.37*drop
   e.leaf.rotation.set(-.9+.17*cos(b)+.89*fall,PI-.33+.43*sin(b*.61),.23+.35*sin(b*.76)+fall*4.3,'YXZ')
   e.leaf.scale.setScalar(size)
   e.light.visible=e.blur.visible=e.index<places.length
   e.light.position.copy(e.leaf.position)
  }
  if(wind){
   const q=clamp(elapsed/3.08)
   wind.position.copy(active.origin)
   wind.position.x+=sin(q*7.6)*(.47+q)-q*q*3.46
   wind.position.z+=sin(q*6.8)*.48+2.9*q*q
   wind.position.y+=.21+q*(4.15+q*2.7)+.25*sin(q*10)
   wind.rotation.set(-.86+.9*sin(q*17),PI-.33+.56*sin(q*9),q*7.2,'YXZ')
   wind.scale.setScalar((1-q*q*q)*1.22)
  }
  if(active&&elapsed>=(wind?3.08:1.32)){if(wind)group.remove(wind);active=null}
 }
 function marks(){
  const dots=[]
  if(group.visible)for(const [at,e] of entries){
   const {x,y,z}=e.leaf.position
   const dot=project(x,y,z)
   if(dot.visible)dots.push({...dot,at})
  }
  return dots
 }
 function pick(x,y,p,height){
  if(!p.on||dist(p,lookup.tree)>5.8)return
  let radius=Math.max(23,height*.048),key
  for(const d of marks()){
   const gap=hypot(d.x-x,d.y-y)
   if(gap<radius){key=d.at;radius=gap}
  }
  // A moving leaf also owns the little patch of ground it is settling onto.
  if(key===undefined&&active&&!active.gust){
   const base=entries.get(active.at)?.root
   if(base){
    const dot=project(base.x,base.y+.2,base.z)
    if(dot.visible&&hypot(dot.x-x,dot.y-y)<radius)return active.at
   }
  }
  return key
 }
 return {step,breeze,pick,marks,hold(at){held=at}}
}
