import * as T from 'three'
import {Batch} from './craft.js'

// Planar projection into the stream. Only the upper storey of the forest needs
// to be reflected. Minor vegetation and particles never get submitted twice.
export function pool(scene,paint,giant,lite){
 const reflected=new T.Scene(),eye=new T.PerspectiveCamera()
 const yFlip=new T.Matrix4().makeScale(1,-1,1)
 const target=new T.WebGLRenderTarget(lite?260:590,lite?166:360,{depthBuffer:true})
 const matrix=new T.Matrix4()
 const vir=giant.mesh.clone()
 reflected.add(vir)
 eye.matrixAutoUpdate=false;eye.matrixWorldAutoUpdate=false
 const material=paint(`
  vec2 u=P.xz;
  vec4 b=cloud(u*vec2(.086,.35)+vec2(.0,t*.104));
  vec4 a=cloud(u*vec2(.073,.23)+vec2(.018*t,-.047*t)+b.r*.043);
  vec4 c=cloud(u*.068);
  float crest=(a.r-.5)*.6+(b.b-.5)*.24+(b.g-.5)*.18;
  vec4 q=mirror*vec4(P,1.);
  vec2 s=q.xy/q.w*.5+.5;
  float strength=clamp((.85-V.y)*2.,.19,1.);
  vec2 delta=vec2((a.b-.5)*.011,crest*.118)*strength;
  vec3 view=sqrt(max(vec3(0.),texture2D(reflection,s+delta).rgb));
  float sheen=power(1.-V.y,3.);
  vec3 dark=mix(vec3(.092,.36,.37),vec3(.044,.164,.285),night);
  vec3 clear=mix(vec3(.166,.73,.63),vec3(.078,.64,.73),night);
  float caustic=(1.-smoothstep(.002,.033,abs(.5-a.b)))*.19;
  vec3 under=mix(dark,clear,clamp(.21+.48*crest+.36*c.b+caustic,.14,.75));
  col=mix(under,view,clamp(.25+.49*sheen,.21,.80));
  col+=vec3(.46,.81,.91)*smoothstep(.68,.82,b.g)*smoothstep(.53,.76,a.g)*.65;
  col+=.21*vec3(.99,.94,.63)*power(dot(reflect(-V,normalize(vec3(.14*(a.r-.5),1.,crest*.27))),L),22.);
 `,{frag:'uniform highp mat4 mirror; uniform sampler2D reflection;',side:T.FrontSide})
 material.uniforms={...material.uniforms,mirror:{value:matrix},reflection:{value:target.texture}}
 const water=new T.Mesh(new T.PlaneGeometry(112,112),material)
 water.rotation.x=-Math.PI/2
 const saved=new T.Matrix4(),previous=new T.Matrix4()
 let last=-1,lit=-1,fov=-1
 water.onBeforeRender=(renderer,scene,camera)=>{
  const now=material.uniforms.t.value,night=material.uniforms.night.value
  const stationary=previous.equals(camera.matrixWorld)&&camera.fov===fov
  if(last>=0&&Math.abs(lit-night)<.04&&camera.projectionMatrix.equals(saved)){
   if(stationary&&now-last<.31)return
   if(now>last&&now-last<(lite?.082:.033))return
   if(stationary&&camera.position.y>14)return
  }
  last=now;lit=night;fov=camera.fov
  saved.copy(camera.projectionMatrix);previous.copy(camera.matrixWorld)
  eye.matrixWorld.multiplyMatrices(yFlip,camera.matrixWorld)
  eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
  eye.projectionMatrix.copy(camera.projectionMatrix)
  eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  reflected.background=scene.fog.color
  const old=renderer.getRenderTarget()
  const range=vir.geometry.drawRange.count
  try{
   vir.geometry.setDrawRange(0,giant.priority)
   renderer.setRenderTarget(target);renderer.render(reflected,eye)
  }finally{
   renderer.setRenderTarget(old);vir.geometry.setDrawRange(0,range)
  }
 }
 scene.add(water)
 return {dispose(){target.dispose()}}
}

export function fall(scene,paint,rand,glow,maps){
 const rock=new Batch(),falls=new Batch()
 for(let i=0;i<18;i++){
  const a=(i+.5)*Math.PI/18,x=-4+9*Math.cos(a),z=-33-4*Math.sin(a)
  const h=14+Math.sin(i*.71)*2.1+rand()*3.
  rock.rod([x,-2,z],[x,h,z],2.1,1.4,i%2?0x78918f:0x4f6f71,7)
  rock.ball(x,h-.18,z,1.47,.77+.43*Math.sin(i*.79),1.37,0x75a893,7,4)
  for(let j=0;j<4;j++){
   const y=h*(.13+j*.235)
   rock.ball(x+.28*Math.sin(j*1.83+i),y,z+.73,1.75,1.49,1.6,0x7a858c,7,4)
  }
  maps.obstacles.push({x,z,r:2.23,top:h+.38})
 }
 for(let i=0;i<5;i++){
  const x=-4+(i-2)*1.42,w=1.03+rand()*.49,z=-31-Math.sin(i*.79)*2
  rock.rod([x,-1,z-2.78],[x,12.62,z-1.8],2.82,1.81,0x638793,8)
  rock.ball(x,12.52,z-1.18,2.02,.78,1.83,0x87977a,8,4)
  maps.obstacles.push({x,z:z-1.86,r:2.42,top:13.27})
  const at=(u,v)=>[x+w*u*(1.+.18*v),13.-v*v*13.24,z+4.6*v]
  for(let j=0;j<12;j++){
   const a=j/12,c=(j+1)/12
   falls.tile(at(-1,a),at(1,a),at(1,c),at(-1,c),0xffffff,[0,a,1,c])
  }
  glow(x,.32,z+4,5,0x88ffff,.57)
 }
 const cliffs=rock.mesh(paint(`
  vec4 r=cloud(P.xy*.074+P.z*.08);
  col=C*(.32+.48*r.b+.52*lambert)*mix(vec3(.72,1.,.9),vec3(.4,.43,.77),night);
  col=mix(col,vec3(.12,.37,.24)*(.53+.56*r.g)*(1.-night*.56),smoothstep(.2,.74,n.y+r.g*.31));
 `),false,false)
 scene.add(cliffs)
 const waterfall=falls.mesh(paint(`
  vec4 a=cloud(vec2(P.x*.64,P.y*.095+t*.43));
  vec4 b=cloud(vec2(P.x*.43,P.y*.051+t*.21));
  float f=smoothstep(.04,.28,U.x)*(1.-smoothstep(.71,.97,U.x));
  col=mix(vec3(.58,.94,.96),vec3(.32,.84,1.),night)+.38*b.r;
  opacity=f*smoothstep(.01,.19,U.y)*clamp(.17+.66*b.g+.48*a.r,.07,.79);
 `,{transparent:true,depthWrite:false}),false,false)
 scene.add(waterfall)
}

