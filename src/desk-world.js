import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {surface,D,mid,tiles,point,face,colors} from './desk-paper.js'
import {garden,materials} from './desk-garden.js'
import {clamp} from './desk-rules.js'

const radius=4.628,unit=2*radius/D
const {min,max,cos,sin,PI}=Math
const world=x=>(x-mid)*unit
const px=(v,span)=>span*(1+v)*.5
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const limited=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
function fallback(element,api){
 const canvas=document.createElement('canvas')
 canvas.className='d-field';element.prepend(canvas)
 canvas.width=D;canvas.height=D
 const c=canvas.getContext('2d')
 let state
 function fit(){
  const {top,bottom,width,boxWidth}=api.space()
  const edge=Math.min(bottom-top,boxWidth||width-10)
  canvas.style.cssText='width:'+edge+'px;height:'+edge+'px;left:'+((width-edge)*.5)+'px;top:'+((top+bottom-edge)*.5)+'px'
 }
 fit()
 return {canvas,flat:true,fit,redraw(s){state=s;tiles(c,s,true)},dispose(){canvas.remove()},
  rotate(){},reset(){},normal(){},pick(x,y){
   const b=canvas.getBoundingClientRect(),u=(x-b.left)*D/b.width,v=(y-b.top)*D/b.height
   return {u,v,index:target(state,u,v)}
  }}
}
function target(s,u,v){
 let best=-1,dist=Infinity
 const n=s.q.n
 for(let i=0;i<n*n+(s.id==='math'?4*n:0);i++){
  const [x,y,d]=point(s.id,n,i)
  const v0=Math.max(Math.abs(u-x),Math.abs(v-y))/d
  if(v0<=(i>=n*n?.43:.504)&&v0<dist){dist=v0;best=i}
 }
 return best
}
export function createWorld(element,id,api){
 const canvas=document.createElement('canvas')
 canvas.className='d-field';element.prepend(canvas)
 let renderer
 try{
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!context)throw new Error('No WebGL2')
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false})
 }catch{
  canvas.remove();return fallback(element,api)
 }
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.3,122)
 const night=id==='math'
 scene.background=new T.Color(night?'#102240':'#237272')
 const sun=new T.DirectionalLight(night?'#d5e1ff':'#ffecd0',night?2.17:2.49)
 sun.position.set(-6.8,12,-5.6);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00024;sun.shadow.normalBias=.019
 Object.assign(sun.shadow.camera,{near:1,far:38,left:-12,right:12,bottom:-10,top:10})
 sun.shadow.camera.updateProjectionMatrix()
 const edge=new T.DirectionalLight(night?'#8ef4ff':'#bff4ff',night?1.28:.74)
 edge.position.set(2.4,3,1.9)
 const fill=new T.HemisphereLight(night?'#c7e9ff':'#fff2df','#cbb49c',night?1.575:1.71)
 scene.add(fill,edge,sun)
 const art=materials(),animate=garden(scene,art,id)
 const c=surface(),map=art.texture('desk',c.canvas),boardMat=art.use(new T.MeshPhongMaterial({map,shininess:9,specular:0x12120d}))
 const faceBoard=art.object(scene,new T.PlaneGeometry(2*radius,2*radius),boardMat,0,.018,0)
 faceBoard.castShadow=false;faceBoard.rotation.x=-PI*.5
 const pieces=new T.Group();scene.add(pieces)
 let state=null,mode=0,motion=0,last=0,raf=0,dirty=true,ended=false,frozen=false
 let pitch=1,turn=.1,aimPitch=1,aimTurn=.1,depth=0,tilt=0,view=-1
 let w=0,h=0,top=0,bottom=0,boxWidth=0,reduced=limited(),snap=false
 function basePitch(){return state?.art?1.54:id==='math'?1.265:id==='shu'?1.21:1.019}
 function initial(){
  const first=state?.art||state?.view>=0
  tilt=mode===1?.45:0
  aimTurn=first||id==='math'?0:w<605?-.024:-.055
  aimPitch=Math.min(1.548,basePitch()+tilt)
 }
 function setView(k){
  if(!state||state.id!=='math'||view===k)return
  view=k
  if(k>=0){
   // View the profile with the clue on screen left. Cells then follow
   // exactly the same near-to-far order as the visible-count strip.
   const n=state.q.n,side=Math.floor(k/n),to=[0,-PI*.5,PI,PI*.5][side]
   aimTurn=to+PI*2*Math.round((turn-to)/(PI*2))
   aimPitch=.486
  }else{initial();turn=(turn%(2*PI)+3*PI)%(2*PI)-PI}
  dirty=true
 }
 function readSize(){
  const rect=api.space(),resized=w!==rect.width||h!==rect.height
  w=rect.width;h=rect.height;boxWidth=rect.boxWidth||rect.width;top=rect.top;bottom=rect.bottom
  const ratio=min(devicePixelRatio||1,2,Math.sqrt(2420000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  camera.aspect=w/h
  if(view<0&&resized)initial()
  dirty=true
 }
 readSize();pitch=aimPitch-.136;turn=aimTurn-.075
 function arrange(){
  camera.position.set(30*sin(turn)*cos(pitch),30*sin(pitch),30*cos(turn)*cos(pitch))
  camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  camera.clearViewOffset();camera.zoom=1;camera.updateProjectionMatrix()
  let lo=-1e7,hi=1e7,front=1e7,back=-1e7
  const r=4.869
  for(let x of [r,-r])for(let z of [r,-r])for(let y of [-.149,.086]){
   const p=V(x,y,z).project(camera)
   lo=max(lo,p.x);hi=min(hi,p.x);front=min(front,p.y);back=max(back,p.y)
  }
  const al=Math.max((back-front)/2,view>=0?.719:0)
  const zoom=min((boxWidth/w)*(w<610?.987:.953)/Math.max(Math.abs(lo),Math.abs(hi)),(bottom-top)/(h*al))
  const offset=w*zoom*(lo+hi)*.25,dy=(top+bottom-h)*.5+h*zoom*(front+back)*.25
  camera.zoom=zoom
  camera.setViewOffset(w,h,offset,-dy,w,h)
  camera.updateProjectionMatrix()
 }
 const dummy=new T.Matrix4()
 const vec=V(),ray=new T.Raycaster()
 const piecesByKey=new Map()
 const faceLevel=.032
 function diskTop(g,idx,width,high,label,ink,paper,kind,segments=36){
  const mat=art.map('glyph'+idx,()=>face(label,ink,paper,kind),kind!=='dial')
  const geo=art.cache('face'+kind+segments,()=>kind==='glyph'?new T.PlaneGeometry(1,1):new T.CircleGeometry(.5,segments))
  const mesh=art.object(g,geo,mat,0,high,0,false);mesh.rotation.x=-PI/2;mesh.scale.set(width,width,1)
  return mesh
 }
 function cacheMesh(g,key,f,m,x,y,z,scale=1){
  const obj=art.object(g,art.cache(key,f),m,x,y,z)
  obj.scale.setScalar(scale);return obj
 }
 function column(g,r,rt,h,y,m,sides=24){
  return cacheMesh(g,'col'+sides+'-'+(rt/r).toFixed(4),()=>new T.CylinderGeometry(rt/r,1,1,sides),m,0,y,0).scale.set(r,h,r)
 }
 const gilt=art.shiny('#d7a351','metal')
 const deep=art.shiny('#2e4862','jade')
 const teal=art.shiny('#248575','jade')
 const ivory=art.shiny('#e6cf9c','jade')
 function build(i,value,x,z,d,k){
  const g=new T.Group();pieces.add(g);g.position.set(world(x),faceLevel,world(z))
  const hub=new T.Group();g.add(hub)
  const mark={g,hub,x:g.position.x,z:g.position.z,top:0,value,k,i,elapsed:0}
  const end=id==='shu'
  if(id==='li'){
   const r=.351*d,mat=value===1?art.shiny('#e1eadb','jade'):art.shiny('#12314a','jade')
   const profile=[[0,.02],[.567,.025],[.883,.137],[1,.281],[.989,.38],[.925,.472],[.77,.536],[0,.555]]
   const smooth=cacheMesh(hub,'stone',()=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40),mat,0,0,0,r)
   smooth.position.y=-.017*r
   let last=state.analysis.last===i
   mark.top=.562*r
   mark.token=diskTop(hub,value+(last?'!':' '),r*1.56,mark.top,last,value===1?'#a78143':'#efc976',value===1?'#fff3db':'#264967','stone')
   if(state.analysis.win?.includes(i)){
    const halo=art.shiny('#ffe18b','emit')
    const obj=cacheMesh(hub,'halo',()=>new T.TorusGeometry(.9,.045,7,32),halo,0,.448*r,0,r)
    obj.rotation.x=-PI*.5
   }
  }else if(end){
   const ink=colors[value],mat=art.shiny(ink,'jade')
   const r=.72*d,high=.163*d
   const body=cacheMesh(hub,'chop',()=>new RoundedBoxGeometry(1,.18,1,3,.091),mat,0,.09*r,0,r)
   const upper=cacheMesh(hub,'wafer',()=>new RoundedBoxGeometry(1,.07,1,2,.026),gilt,0,.184*r,0,r*.93)
   mark.top=high
   mark.token=diskTop(hub,'char'+k+ink,.661*d,high,k,ink,'#fff1cb','glyph')
  }else{
   const hold=!!state.q.start[i],err=state.analysis.conflicts.has(i)
   const color=err?'#ff8e72':hold?'#ffdc89':'#87f9e3'
   const visible=state.view>=0&&state.axis?.includes(i)?state.visible[state.axis.indexOf(i)]:null
   const inner=visible===false?deep:hold?art.shiny('#64372a','jade'):deep
   const rim=visible===false?art.shiny('#637880'):hold?gilt:teal
   const core=art.shiny(visible===false?'#648a98':color,'emit')
   const r=d*.317,floor=.288*d
   column(hub,r*1.202,r*1.13,.123*d,.062*d,inner,8)
   for(let j=0;j<value;j++){
    const h=.118*d+floor*j
    const a=1-j*.039
    column(hub,r*a*.755,r*a*.755,floor*.711,h+floor*.33,(j%2?deep:inner),8)
    column(hub,r*a*.809,r*a*.847,floor*.29,h+floor*.306,core,8)
    column(hub,r*a*1.252,r*a*.872,floor*.406,h+floor*.84,rim,8)
    column(hub,r*a*1.269,r*a*1.21,floor*.105,h+floor*.687,visible===false?deep:gilt,8)
   }
   const cap=.115*d+value*floor
   column(hub,r*1.05,r*1.05,d*.047,cap,inner,16)
   mark.top=cap+.028*d
   mark.token=diskTop(hub,'num'+value+(visible===false?'ghost':color),r*1.998,mark.top,''+value,visible===false?'#122c3e':'#112c40',visible===false?'#6f98a8':color,'dial',24)
  }
  const scale=state.view>=0?(state.axis.includes(i)?1:.034):id==='math'?(.94-state.q.n*.083):1
  g.visible=scale>.05
  mark.scale=scale
  if(snap||reduced)mark.elapsed=1
  piecesByKey.set(i,mark)
 }
 function updatePieces(s){
  const n=s.q.n
  for(let [i,item] of piecesByKey){
   if(i>=n*n||item.n!==n||s.art){pieces.remove(item.g);piecesByKey.delete(i)}
  }
  if(s.art)return
  for(let i=0;i<n*n;i++){
   const prev=piecesByKey.get(i)
   let v=id==='shu'?s.q.ends[i]:id==='math'?s.values[i]:Math.max(0,s.analysis.board[i])
   const key=id==='shu'?s.q.letters[i]:id==='li'?''+(s.analysis.last===i)+(s.analysis.win?.includes(i)??false):''+s.view+s.analysis.conflicts.has(i)+!!s.q.start[i]
   if(prev&&prev.value===v&&prev.k===key)continue
   if(prev){pieces.remove(prev.g);piecesByKey.delete(i)}
   if(id==='shu'?v<0:!v)continue
   const [x,y,d]=point(id,n,i)
   build(i,v,x,y,d*unit,key)
   const it=piecesByKey.get(i)
   it.n=n
   if(prev?.value===v||id==='shu')it.elapsed=1
   if(!snap&&!reduced&&it.elapsed<1)s.animate?.(s,it,prev,unit)
  }
  // The next touch can arrive before the next render. New towers still
  // have identity world matrices until we update them explicitly.
  if(id==='math'){
   for(const item of piecesByKey.values())item.hub.scale.y=item.scale*(.21+.79*(1-Math.pow(1-item.elapsed,3)))
   pieces.updateMatrixWorld(true)
  }
  snap=false
 }
 function redraw(s){
  const changed=state!==s
  state=s
  if(s.view!==undefined)setView(s.view)
  // On leaving the writing desk, set the puzzle angle with the new
  // state. Otherwise the first change in caption height moves the board.
  if(id==='shu'&&(s.art||changed))initial()
  tiles(c,s);map.needsUpdate=true
  updatePieces(s);dirty=true
 }
 function frame(time){
  if(ended)return
  const dt=last?Math.min(.063,(time-last)/1000):0
  if(!dirty&&(reduced||frozen||document.hidden||dt<.029)){raf=requestAnimationFrame(frame);return}
  last=time;motion+=dt
  animate(reduced?1.25:motion)
  let changed=dirty
  const d=reduced?1:1-Math.exp(-dt*7.5)
  pitch+=(aimPitch-pitch)*d;turn+=(aimTurn-turn)*d
  if(Math.abs(pitch-aimPitch)<.001)pitch=aimPitch
  if(Math.abs(turn-aimTurn)<.001)turn=aimTurn
  arrange()
  for(let item of piecesByKey.values()){
   if(item.elapsed<1){item.elapsed=min(1,item.elapsed+dt*(item.speed||3.3));changed=true}
   const u=item.elapsed,v=1-Math.pow(1-u,3),rise=id==='li'?.452:0
   item.g.position.y=faceLevel+(1-v)*rise+.044*sin(u*2*PI)
   item.hub.scale.y=(.21+.79*v)*item.scale
   if(item.animate){item.animate(u,faceLevel);if(u===1)item.animate=null}
   if(item.token&&id==='math'){
    item.token.rotation.order='YXZ';item.token.rotation.y=turn
   }
  }
  if(changed)renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  dirty=false;raf=requestAnimationFrame(frame)
 }
 frame(0)
 const onLost=e=>{e.preventDefault();frozen=true;api.lost?.()}
 const onRestored=()=>{frozen=false;dirty=true;map.needsUpdate=true}
 canvas.addEventListener('webglcontextlost',onLost)
 canvas.addEventListener('webglcontextrestored',onRestored)
 function pick(x,y){
  const b=canvas.getBoundingClientRect()
  x-=b.left;y-=b.top
  ray.setFromCamera({x:x*2/w-1,y:1-y*2/h},camera)
  const p=ray.ray.at((.018-ray.ray.origin.y)/ray.ray.direction.y,vec)
  let u=mid+p.x/unit,v=mid+p.z/unit
  const index=target(state,u,v)
  if(id==='math'&&state.view<0){
   // Pick the upper face first so the far edge of a tall tower remains touchable.
   const hits=ray.intersectObjects(pieces.children,true)
   if(hits.length){
    let obj=hits[0].object
    while(obj&&obj.parent!==pieces)obj=obj.parent
    for(const [i,m] of piecesByKey)if(m.g===obj)return {u,v,index:i}
   }
  }
  return {u,v,index}
 }
 return {canvas,redraw,pick,fit:readSize,
  rotate(dx,dy){
   if(view>=0)return
   const gap=id==='math'?.14:.53
   aimTurn=clamp(aimTurn+dx/w*2.6,-gap,gap)
   aimPitch=clamp(aimPitch+dy/h*2.2,id==='math'?1.248:.72,1.548)
   dirty=true
  },
  reset(){mode=1-mode;initial();dirty=true;return mode},
  normal(){mode=0;view=-1;initial();dirty=true;snap=true},
  freeze(value){frozen=value;if(!value)dirty=true},
  dispose(){
   ended=true;cancelAnimationFrame(raf)
   canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored)
   art.dispose();sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
  }
 }
}
