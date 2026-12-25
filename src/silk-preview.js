import * as T from 'three'
import {flyingBlade} from './travel.js'
import {disposeTree} from './craft.js'

// Use the flying model, including its moving vertices. In flat mode project
// those same triangles into a 2D canvas instead of requiring another GL context.
function flat(canvas,scene,camera){
 const ctx=canvas.getContext('2d')
 const matrix=new T.Matrix4(),point=new T.Vector3(),color=new T.Color()
 return ()=>{
  const w=canvas.width,h=canvas.height
  ctx.clearRect(0,0,w,h);scene.updateMatrixWorld();camera.updateMatrixWorld()
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   const geo=mesh.geometry,vertices=geo.attributes.position,colors=geo.attributes.color
   const ids=geo.index.array,n=Math.min(ids.length,geo.drawRange.count)
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
   for(let i=0;i<n;i+=3){
    let opacity=0
    ctx.beginPath()
    for(let j=i;j<i+3;j++){
     const k=ids[j]
     point.fromBufferAttribute(vertices,k).applyMatrix4(matrix)
     ctx.lineTo((1+point.x)*.5*w,(1-point.y)*.5*h)
     opacity+=colors.itemSize===4?colors.getW(k):1
    }
    color.fromBufferAttribute(colors,ids[i+1])
    ctx.fillStyle=color.getStyle();ctx.globalAlpha=mesh.material.opacity*opacity/3;ctx.fill()
   }
  })
 }
}
export function previewBlade(canvas,current){
 const scene=new T.Scene(),sword=flyingBlade(),camera=new T.OrthographicCamera(-7,7,2.5,-2.5,.1,80)
 const light=new T.DirectionalLight(0xfffcec,2.4)
 light.position.set(1,5,3)
 scene.add(sword.group,new T.HemisphereLight(0xfffbdf,0x6ca9d5,2.13),light)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 const gl=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
 const fallback=gl?null:flat(canvas,scene,camera)
 let id=0,time=0,last=-100,w=1,h=1
 function draw(){
  const frame=current(),angle=time*.86
  const zoom=frame.enabled?Math.max(14,frame.length+5.3):9
  const target=frame.enabled?(zoom-6.2)*.5:0
  camera.left=-zoom*.5;camera.right=zoom*.5
  camera.top=zoom*.5*h/w;camera.bottom=-camera.top
  camera.position.set(10,6.1+Math.sin(angle)*.7,target-1.2)
  camera.lookAt(0,0,target);camera.rotateZ(-.105)
  camera.updateProjectionMatrix()
  sword.group.rotation.z=.07*Math.sin(angle*.67)
  sword.step(time,1,frame)
  if(gl)gl.render(scene,camera)
  else fallback()
 }
 function resize(){
  const ratio=Math.min(devicePixelRatio,2)
  w=Math.max(1,Math.round(canvas.clientWidth*ratio));h=Math.max(1,Math.round(canvas.clientHeight*ratio))
  if(gl)gl.setSize(w,h,false)
  else{canvas.width=w;canvas.height=h}
  draw()
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas);resize()
 function tick(t){
  if(!reduced.matches&&t-last>=(gl?32:80)&&!document.hidden&&current().enabled){
   last=t;time=t*.001;draw()
  }
  id=requestAnimationFrame(tick)
 }
 id=requestAnimationFrame(tick)
 return {draw,stop(){
  cancelAnimationFrame(id);observer.disconnect();disposeTree(scene)
  if(gl){gl.dispose();gl.forceContextLoss()}
 }}
}
