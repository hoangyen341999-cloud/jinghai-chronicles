import * as T from 'three'
import {clamp} from './atlas.js'
import {sculpt} from './visage-surface.js'
import {brush,decodeBrush,mold} from './clay-data.js'

const {min,max,abs,hypot,PI}=Math
const V=T.Vector3
const colors=[0xb96942,0xd6c7b2,0x609384]
function matte(paint,strength){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,color:colors[0],roughness:.69,metalness:0,bumpMap:paint,bumpScale:.00073})
 // The grain is sampled in local space, so it travels with the clay as it turns.
 mat.onBeforeCompile=shader=>{
  shader.uniforms.fineness=strength
  shader.vertexShader='varying vec3 clayPin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclayPin=position;')
  shader.fragmentShader=`varying vec3 clayPin;
   uniform float fineness;
   float pore(vec3 p){
    vec3 n=fract(p*vec3(.1031,.103,.0973));
    n+=dot(n,n.yxz+33.33);
    return fract((n.x+n.y)*n.z);
   }
   float flour(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec3 u=vec3(1.,0.,0.);
    return mix(mix(mix(pore(i),pore(i+u),f.x),mix(pore(i+u.yxz),pore(i+u+u.yxz),f.x),f.y),mix(mix(pore(i+u.yzx),pore(i+u+u.yzx),f.x),mix(pore(i+u.yxz+u.yzx),pore(i+1.),f.x),f.y),f.z);
   }
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float mottling=flour(clayPin*65.);
    float dust=flour(clayPin*1170.);
    vec3 pigment=texture2D(bumpMap,vBumpMapUv).rgb;
    float cut=1.-smoothstep(.075,.39,dot(pigment,vec3(.30,.59,.11)));
    diffuseColor.rgb*=(.957+.061*mottling+.055*dust)*(1.-.51*cut*fineness);
   `)
   .replace('#include <opaque_fragment>',`float edge=pow(1.-clamp(abs(dot(normal,vec3(0.,0.,1.))),0.,1.),3.);
    outgoingLight+=edge*vec3(.16,.11,.055);
    #include <opaque_fragment>`)
 }
 return mat
}
export function pottery(canvas,face,offset,state,notify,signal){
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 const stage=new T.Scene(),rig=new T.Group(),head=new T.Group()
 stage.add(rig);rig.add(head)
 head.position.y=-.037
 const artist=sculpt(head)
 artist.setFace({...face,clay:null})
 const mesh=head.children.find(a=>a.name==='妆镜 · 面骨'),geo=mesh.geometry
 const painted=mesh.material,strength={value:1},bisque=matte(painted.map,strength)
 const field=geo.attributes.position,source=field.array.slice()
 const amb=new T.HemisphereLight(0xfff7e4,0xa38881,1.2)
 function spot(color,intensity,x,y,z){
  const l=new T.DirectionalLight(color,intensity)
  l.position.set(x,y,z);stage.add(l);return l
 }
 stage.add(amb)
 const sun=spot(0xffebca,2.78,3.6,4.5,-4)
 const bounce=spot(0xbfd9ff,.65,-3.7,-.55,-3.7)
 const rim=spot(0xffd39f,3.0,-3,1.35,1.45)
 const cam=new T.OrthographicCamera(-1,1,1,-1,.04,4)
 cam.position.z=-1;cam.lookAt(0,0,0);cam.updateMatrixWorld()
 const needle=new T.Raycaster(),mouse=new T.Vector2(),scratch=new V()
 let width=1,height=1,unit=1,yaw=0,pitch=0,moved=false,panX=0,panY=0
 const panel=canvas.parentElement,cursor=panel.querySelector('.cyCursor'),twin=panel.querySelector('.cyTwin')
 let stopped=false,raf=0
 let sculpting=false,lastX=0,lastY=0
 function draw(){
  if(stopped)return
  const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight)
  if(w!==width||h!==height){
   const density=min(devicePixelRatio||1,2,Math.sqrt(2100000/(w*h)))
   width=w;height=h
   gl.setSize(Math.round(w*density),Math.round(h*density),false)
  }
  unit=max(.5/height,.353/width)/state.zoom
  cam.left=(-width*.5-panX)*unit;cam.right=(width*.5-panX)*unit
  cam.bottom=(-height*.5+panY)*unit;cam.top=(height*.5+panY)*unit
  cam.updateProjectionMatrix()
  rig.rotation.set(pitch,yaw,0,'XYZ')
  mesh.material=state.color===3?painted:bisque
  if(mesh.material===bisque){
   strength.value=state.base*.01
   bisque.bumpScale=.00092*strength.value
   bisque.color.setHex(colors[state.color])
  }
  amb.intensity=state.color===3?1.37:1.12
  sun.intensity=state.color===3?1.91:2.66
  bounce.intensity=state.color===3?.48:1.02
  rim.intensity=state.color===3?1.9:3.1
  gl.render(stage,cam)
 }
 const lightUp=()=>{if(!stopped&&!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
 function shape(){
  mold(field.array,source,state.base,offset)
  field.needsUpdate=true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  lightUp()
 }
 function load(saved){
  offset.set(decodeBrush(saved?.d))
  state.base=saved?.base??100
  shape()
 }
 const fit=new ResizeObserver(lightUp);fit.observe(canvas)
 let ringTime
 const hide=()=>{clearTimeout(ringTime);cursor.hidden=twin.hidden=true}
 const resizePen=()=>{
  hide()
  const size=state.rad/unit
  cursor.style.cssText=`width:${2*size}px;height:${2*size}px;left:50%;top:50%`
  cursor.hidden=false
  ringTime=setTimeout(hide,740)
 }
 function orient(a){
  yaw=a;pitch=0;panX=panY=0;hide();lightUp()
 }
 function restrict(){
  panX=clamp(panX,-.106/unit,.106/unit)
  panY=clamp(panY,-.145/unit,.145/unit)
 }
 function zoom(factor,x=0,y=0){
  const n=clamp(state.zoom*factor,.72,3.5),r=n/state.zoom
  panX=x+(panX-x)*r;panY=y+(panY-y)*r
  if(n<1.01){panX=panY=0}
  state.zoom=n;restrict();hide();lightUp();notify('zoom')
 }
 function probe(x,y,marker){
  const rect=canvas.getBoundingClientRect()
  mouse.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height)
  needle.setFromCamera(mouse,cam)
  const hit=needle.intersectObject(mesh,false)[0]
  if(!hit){hide();return null}
  const at=mesh.worldToLocal(hit.point)
  if(marker){
   clearTimeout(ringTime)
   const size=state.rad/unit
   cursor.hidden=false
   cursor.style.cssText=`width:${2*size}px;height:${2*size}px;left:${x-rect.left}px;top:${y-rect.top}px`
   twin.hidden=!state.paired||abs(at.x)<state.rad*.05
   if(!twin.hidden){
    scratch.copy(at);scratch.x=-scratch.x;mesh.localToWorld(scratch);scratch.project(cam)
    twin.style.cssText=`width:${size*2}px;height:${size*2}px;left:${(scratch.x*.5+.5)*width}px;top:${(.5-.5*scratch.y)*height}px`
   }
  }
  return at
 }
 const bind=(el,k,fn,options={})=>el.addEventListener(k,fn,{signal,...options})
 const touches=new Map(),snapshot=new Float32Array(offset.length),startPos=new Float32Array(offset.length)
 let active='',tool='',startPoint,firstX,firstY
 const pair=()=>{
  const [[x,y],[u,v]]=[...touches.values()]
  return [(x+u)*.5,(y+v)*.5,max(1,hypot(x-u,y-v))]
 }
 function press(at,x,y){
  const drag=tool==='move'
  const gain=tool==='smooth'?.6+state.power*2.8:drag?.38+state.power*1.27:(.00048+.0044*state.power)*min(1.18,state.rad/.029)
  if(drag){
   scratch.set((firstX-x)*unit,(firstY-y)*unit,0)
   scratch.applyQuaternion(rig.quaternion.clone().invert())
   scratch.clampLength(0,.64*state.rad/gain)
   offset.set(snapshot)
  }
  brush({tool,rad:state.rad,point:at,gain,paired:state.paired,vector:scratch.toArray()},offset,drag?startPos:field.array,geo.attributes.normal.array)
  moved=true;shape()
 }
 function end(){
  if(sculpting&&moved)notify('stroke')
  active='';moved=sculpting=false;canvas.style.cursor='';hide()
 }
 bind(canvas,'contextmenu',e=>e.preventDefault())
 bind(canvas,'pointerdown',e=>{
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])
  if(touches.size>1){
   if(sculpting&&moved){offset.set(snapshot);moved=false;shape()}
   end();active='pinch';return
  }
  firstX=lastX=e.clientX;firstY=lastY=e.clientY
  tool=e.shiftKey?'smooth':state.tool
  if(e.button===2||e.altKey||tool==='turn')active='turn'
  else if(e.button===1||tool==='pan')active='pan'
  else{
   const at=probe(lastX,lastY,e.pointerType!=='touch')
   if(!at)active='turn'
   else{
    active='paint';sculpting=true;startPoint=at
    snapshot.set(offset)
    if(tool==='move')startPos.set(field.array)
    else press(at,lastX,lastY)
   }
  }
  canvas.style.cursor=active==='paint'?'crosshair':'grabbing'
 })
 bind(canvas,'pointermove',e=>{
  const x=e.clientX,y=e.clientY
  if(!touches.has(e.pointerId)){
   if(!touches.size&&e.pointerType==='mouse'&&!['turn','pan'].includes(state.tool))probe(x,y,true)
   return
  }
  if(touches.size>=2){
   const [u,v,a]=pair()
   touches.set(e.pointerId,[x,y])
   const [i,j,b]=pair(),rect=canvas.getBoundingClientRect()
   panX+=i-u;panY+=j-v
   zoom(b/a,i-rect.left-width*.5,j-rect.top-height*.5)
   return
  }
  touches.set(e.pointerId,[x,y])
  const dx=x-lastX,dy=y-lastY
  if(active==='turn'){
   yaw-=dx*unit*9;pitch=clamp(pitch+dy*unit*8,-1.5,1.5)
   lightUp()
  }else if(active==='pan'){
   panX+=dx;panY+=dy;restrict();lightUp()
  }else if(active==='paint'){
   if(tool==='move'){
    press(startPoint,x,y)
    if(e.pointerType!=='touch')probe(x,y,true)
   }else{
    const dist=hypot(dx,dy)
    if(dist<max(1,state.rad/unit*.12))return
    const n=min(7,Math.ceil(dist/(state.rad/unit*.36)))
    for(let i=1;i<=n;i++){
     const at=probe(lastX+dx*i/n,lastY+dy*i/n,e.pointerType!=='touch'&&i===n)
     if(at)press(at,x,y)
    }
   }
  }
  lastX=x;lastY=y
 })
 function up(e){
  if(!touches.delete(e.pointerId))return
  if(e.type==='pointercancel'&&sculpting&&moved){offset.set(snapshot);shape();moved=false}
  if(!touches.size)end()
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])bind(canvas,name,up)
 bind(canvas,'pointerleave',hide)
 bind(canvas,'wheel',e=>{
  e.preventDefault()
  const r=canvas.getBoundingClientRect()
  zoom(Math.exp(-e.deltaY*.0017),e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.5)
 },{passive:false})
 shape();draw()
 return {draw:lightUp,zoom,orient,shape,load,hide,resizePen,
  stop(){
   stopped=true;hide();fit.disconnect();cancelAnimationFrame(raf);touches.clear()
   geo.dispose();bisque.dispose();painted.map.dispose();painted.dispose()
   gl.dispose();gl.forceContextLoss()
  }}
}
