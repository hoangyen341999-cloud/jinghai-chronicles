import * as T from 'three'

// The island contains several large batches, including both banks of
// trees and all waterfalls. Hide only the foreground *fragments* that
// actually encroach on the pilot. Keep distant scenery and shadows intact.
export function whaleSightline(town){
 const aperture={value:new T.Vector4()},center=new T.Vector3(),size=new T.Vector2()
 const seen=new Set()
 town.traverse(o=>{
  const m=o.material
  if(!o.isMesh||!m||seen.has(m))return
  seen.add(m)
  const key=m.customProgramCacheKey(),previous=m.onBeforeCompile
  m.customProgramCacheKey=()=>key+'whale-sight'
  m.onBeforeCompile=(s,r)=>{
   previous.call(m,s,r)
   s.uniforms.wingSight=aperture
   s.fragmentShader='uniform vec4 wingSight;\n'+s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,match=>match+`
     if(wingSight.z>0. && gl_FragCoord.w*wingSight.z>1.004){
      vec2 offset=(gl_FragCoord.xy-wingSight.xy)*vec2(.47,.68)*wingSight.w;
      float cover=smoothstep(.78,1.12,length(offset));
      if(cover<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))) discard;
     }`)
  }
 })
 return (cam,eye,renderer,active)=>{
  if(!active||eye.z>=0){aperture.value.z=0;return}
  renderer.getDrawingBufferSize(size)
  center.copy(eye);center.y+=.2;center.applyMatrix4(cam.projectionMatrix)
  aperture.value.set((1+center.x)*size.x*.5,(1+center.y)*size.y*.5,-eye.z,-2*eye.z/(size.y*cam.projectionMatrix.elements[5]))
 }
}
