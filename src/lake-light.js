import * as T from 'three'
import {bridge,clamp,random,floor} from './atlas.js'
import {zoneAt} from './regions.js'

// One projected view shared by the moving water and rain-wet paving.
// Clip the reflected frustum at the reflecting plane. Never draw into the
// texture that a shader is sampling. Use the old projection between updates.
export function lakeLight(renderer,scene,ground,env){
 const {draw,shared,dispose}=projectedMirror(renderer,scene,env)
 Object.assign(env.water.material.uniforms,shared)
 const material=ground.material,prior=material.onBeforeCompile
 material.onBeforeCompile=(s,r)=>{
  prior.call(material,s,r);Object.assign(s.uniforms,shared)
  s.fragmentShader='uniform mat4 mirrorVP;uniform sampler2D mirrorTexture;uniform float mirrorStrength,mirrorHeight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(wetness>.04&&mirrorStrength>.01&&mirrorHeight>.4&&abs(vStone.y-mirrorHeight)<.69){
     vec4 coord=mirrorVP*vec4(vStone,1.);
     vec2 uv=coord.xy/max(.001,coord.w)*.5+.5;
     float edge=smoothstep(.0,.13,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     float puddle=smoothstep(.37,.86,wetness);
     uv+=clamp(micro.xz*mix(.013,.003,puddle),vec2(-.011),vec2(.011));
     vec2 blur=vec2(.0017,.013)*(1.-.81*puddle);
     // Distort a puddle only around the expanding front of a raindrop.
     if(rainLevel>.5){
      vec2 cell=floor(vStone.xz*1.7),d=fract(vStone.xz*1.7)-.5;
      float phase=fract(stoneTime*1.68+fract(dot(cell,fract(cell.yx*.47+cell*.382))));
      float ring=(length(d)-phase*.43)*35.;
      uv+=d*(1.-phase)*.024*ring*exp(-ring*ring);
     }
     vec3 mirror=texture2D(mirrorTexture,uv).rgb*.48;
     mirror+=texture2D(mirrorTexture,uv+blur).rgb*.26;
     mirror+=texture2D(mirrorTexture,uv-blur).rgb*.26;
     float fresnel=pow(1.-clamp(seen.y,0.,1.),2.9);
     float sheen=wetness*edge*(.092+.14*puddle+.69*fresnel)*mirrorStrength;
     mirror*=vec3(.99,.974,.949);
     outgoingLight=mix(outgoingLight,mirror,sheen*(1.-smoothstep(.115,.69,abs(vStone.y-mirrorHeight))));
    }
    #include <opaque_fragment>`)
 }
 function before(cam,time,state,night,p,cut){
  const at=floor(p.x,p.z)
  const biome=zoneAt(p.x,p.z)
  // The arched timber deck has no puddles. Keep the reflected banks and
  // bridge piers there, even when the neighbouring stone path is wet.
  const terrace=state.rain&&!bridge(p.x,p.z)&&at>1.8&&p.y-at<1.1&&(!biome||biome.id==='sword')&&!p.boat
  const h=terrace?at-.06:.01
  draw(cam,time,state,night,h,cut)
 }
 return {before,dispose}
}

export function projectedMirror(renderer,scene,env){
 const eye=new T.PerspectiveCamera(),aim=new T.Vector3(),clip=new T.Plane()
 const position=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Vector4(),c=new T.Vector4()
 const pm={value:new T.Matrix4()},map={value:null},strength={value:0},elevation={value:0}
 const shared={mirrorVP:pm,mirrorTexture:map,mirrorStrength:strength,mirrorHeight:elevation}
 let target=null,last=-3,prevHeight=-20,prevEye=new T.Vector3(),prevDir=new T.Vector3(),prevDusk=-1
 function draw(cam,time,state,night,h,cut=false){
  if(state.quality==='lite'||cut||cam.position.y<.11+h||cam.position.y>45){
   strength.value=0;last=-3
   if(target&&state.quality==='lite'){map.value=null;target.dispose();target=null}
   return
  }
  const dir=cam.getWorldDirection(aim)
  const width=state.quality==='high'?768:438,height=Math.round(width/clamp(cam.aspect,.78,2.15))
  const near=cam.position.y-h<5
  const stationary=cam.position.distanceToSquared(prevEye)<.042&&prevDir.dot(dir)>.9995
  if(target&&Math.abs(prevHeight-h)<.32&&Math.abs(prevDusk-night)<.06&&target.width===width&&target.height===height
    &&time-last<(state.quality==='high'?(stationary?.098:near?.052:.091):(near?.119:.19))
    &&cam.position.distanceTo(prevEye)<1.65&&prevDir.dot(dir)>.986)return
  last=time;prevEye.copy(cam.position);prevHeight=h;prevDusk=night;prevDir.copy(dir)
  if(!target)target=new T.WebGLRenderTarget(width,height,{depthBuffer:true})
  else if(target.width!==width||target.height!==height)target.setSize(width,height)
  eye.position.copy(cam.position);eye.position.y=2*h-eye.position.y
  dir.y=-dir.y;dir.add(eye.position)
  eye.up.set(0,-1,0);eye.lookAt(dir)
  eye.near=cam.near;eye.far=cam.far;eye.updateMatrixWorld(true)
  const proj=eye.projectionMatrix.copy(cam.projectionMatrix)
  pm.value.multiplyMatrices(proj,eye.matrixWorldInverse)
  // The slate is double sided. Clipping below it lets its underside
  // occlude the lanterns in the entire reflected image.
  clip.setFromNormalAndCoplanarPoint(up,position.set(0,h+(h>1.8?.039:-.024),0)).applyMatrix4(eye.matrixWorldInverse)
  c.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
  const m=proj.elements
  q.set((Math.sign(c.x)+m[8])/m[0],(Math.sign(c.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  c.multiplyScalar(2/c.dot(q))
  m[2]=c.x;m[6]=c.y;m[10]=c.z+1-.0001;m[14]=c.w
  eye.projectionMatrixInverse.copy(proj).invert()
  const oldTarget=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate,water=env.water.visible
  const old=env.dome.position.clone()
  env.water.visible=false;env.dome.position.copy(eye.position)
  map.value=null;strength.value=0
  try{
   renderer.shadowMap.needsUpdate=false
   renderer.setRenderTarget(target);renderer.render(scene,eye)
  }finally{
   renderer.setRenderTarget(oldTarget);env.water.visible=water
   env.dome.position.copy(old);renderer.shadowMap.needsUpdate=shadow
   map.value=target.texture;strength.value=clamp((45-cam.position.y)/9);elevation.value=h
  }
 }
 return {shared,draw,dispose(){map.value=null;target?.dispose()}}
}

// Sparse falling leaves with broadside rotation, snow crystals and falling rain.
export function weather(scene){
 const r=random(902),count=1580
 const points=new Float32Array(count*3)
 for(let n=0;n<points.length;n++)points[n]=r()
 const clock={value:0},snow={value:0},rain={value:0},night={value:0},eye={value:new T.Vector3()}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(points,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,snow,rain,night,eye},
 vertexShader:`uniform float clock,snow,rain;uniform vec3 eye;varying float alpha;varying float twist;
 void main(){
  vec3 seed=position;
  vec3 d=vec3(seed.x-.5,fract(seed.y-clock*mix(.062,.834,rain)),seed.z-.5);
  float phase=seed.y*61.+clock*1.34;
  d.x+=sin(phase)*.052-.115*d.y;
  d.z+=cos(phase*1.13)*.034;
  vec3 pos=eye+vec3(d.x*31.,(d.y-.5)*18.,d.z*31.);
  vec4 view=viewMatrix*vec4(pos,1.);
  gl_Position=projectionMatrix*view;
  float range=length(view.xyz);
  alpha=smoothstep(.49,2.3,range)*(1.-smoothstep(11.,16.,range))*(.44+seed.z*.45);
  twist=phase;
  gl_PointSize=clamp((rain>.5?128.:snow>.5?32.:67.)/max(1.,-view.z),1.2,36.);
 }`,
 fragmentShader:`uniform float snow,rain,night;varying float alpha;varying float twist;
 void main(){
  vec2 d=gl_PointCoord-.5;
  vec3 col=vec3(.98,.51,.094);
  float a;
  if(rain>.5){
   a=(1.-smoothstep(.009,.061,abs(d.x+.092*d.y)))*(1.-abs(d.y)*2.)*.61;
   col=vec3(.65,.89,1.);
  }else if(snow>.5){
   a=1.-smoothstep(.19,.495,length(d));col=vec3(.91,.963,1.);
  }else{
   d=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*d;
   a=(1.-smoothstep(.35,.48,abs(d.x)*(2.6+1.3*sin(twist))+abs(d.y)))*.89;
   col*=vec3(1.,.68+.28*cos(twist),1.);
  }
  gl_FragColor=vec4(col*(1.-night*.553),max(0.,a*alpha));
  #include <colorspace_fragment>
 }`})
 const drops=new T.Points(g,mat);drops.frustumCulled=false;drops.renderOrder=4;scene.add(drops)
 return (cam,t,area,evening,drizzle,hidden)=>{
  drops.visible=!hidden&&(drizzle||area==='ski'||area==='horse'||area==='sword')
  if(!drops.visible)return
  clock.value=t;snow.value=area==='ski'?1:0;rain.value=drizzle&&!snow.value?1:0;night.value=evening;eye.value.copy(cam.position)
  g.setDrawRange(0,rain.value?count:snow.value?840:119)
 }
}
