import * as T from 'three'
import {random} from './atlas.js'

// A tileable 64³ density field, generated once per visit. The coarsest
// octaves determine banks and gaps; the finest layer erodes the lit fringes.
function volume(){
 const n=64,buf=new Float32Array(n**3),rng=random(2479)
 let weight=1
 for(let k=4;k<=64;k*=2){
  const c=Float32Array.from({length:k**3},()=>rng()-.5)
  const lo=i=>Math.floor(i*k/n)
  const d=Float32Array.from({length:n},(_,i)=>{const v=i*k/n-lo(i);return v*v*(3-2*v)})
  for(let z=0;z<n;z++){
   const z0=lo(z)*k*k,z1=(lo(z)+1)%k*k*k,nz=1-d[z]
   for(let y=0;y<n;y++){
    const y0=lo(y)*k,y1=(lo(y)+1)%k*k,ny=1-d[y],start=z*n*n+y*n
    for(let x=0;x<n;x++){
     const x0=lo(x),x1=(x0+1)%k,nx=1-d[x]
     const a=nx*c[z0+y0+x0]+d[x]*c[z0+y0+x1],b=nx*c[z0+y1+x0]+d[x]*c[z0+y1+x1]
     const f=nx*c[z1+y0+x0]+d[x]*c[z1+y0+x1],g=nx*c[z1+y1+x0]+d[x]*c[z1+y1+x1]
     buf[start+x]+=weight*(nz*(ny*a+d[y]*b)+d[z]*(ny*f+d[y]*g))
    }
   }
  }
  weight*=.51
 }
 const tex=new T.Data3DTexture(Uint8Array.from(buf,v=>Math.min(255,Math.max(0,128+v*193))),n,n,n)
 tex.format=T.RedFormat
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

// March only between the entry/exit of the cloud slab. The scene's actual
// depth cuts the march short at a gauntlet, a peak or the player's sleeve.
export function cloudSea(lite){
 const tex=volume(),target=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1),samples:lite?0:2,colorSpace:T.SRGBColorSpace
 })
 const uniforms={
  colour:{value:target.texture},depth:{value:target.depthTexture},mist:{value:tex},
  inverseView:{value:new T.Matrix4()},eye:{value:new T.Vector3()},time:{value:0},rage:{value:0},end:{value:0}
 }
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 v;
   uniform sampler2D colour,depth;
   uniform highp sampler3D mist;
   uniform vec3 eye;
   uniform float time,rage,end;
   uniform mat4 inverseView;
   const int STEPS=${lite?13:22};
   vec3 clouds(vec3 scene){
    float z=texture2D(depth,v).x;
    vec4 hit=inverseView*vec4(v*2.-1.,z*2.-1.,1.);
    vec3 ray=hit.xyz/hit.w-eye;
    float distanceToScene=min(length(ray),540.);
    vec3 d=normalize(ray);
    float iy=1./(abs(d.y)<.0001?.0001:d.y);
    vec2 span=(vec2(30.,63.)-eye.y)*iy;
    float lo=max(2.2,min(span.x,span.y)),hi=min(distanceToScene,max(span.x,span.y));
    if(hi<=lo)return scene;
    float stepSize=(hi-lo)/float(STEPS);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 sum=vec3(0.);
    float trans=1.;
    vec3 sunDir=normalize(vec3(.69,.28,-1.));
    float toward=pow(max(dot(d,sunDir),0.),4.);
    vec3 lit=mix(vec3(1.,.886,.812),vec3(1.,.46,.248),rage*.29)+toward*vec3(.51,.19,.04);
    vec3 low=mix(vec3(.119,.181,.309),vec3(.345,.128,.132),rage*.31);
    for(int j=0;j<STEPS;j++){
     float dist=lo+stepSize*(float(j)+.26+.46*jitter);
     vec3 p=eye+d*dist;
     vec3 uv=(p-vec3(time*1.77,0.,time*.33))*vec3(.00573,.0082,.00587);
     float n=texture(mist,uv).r;
     float base=n*.82+texture(mist,uv*3.77+vec3(.13,.014*time,.11)).r*.32;
     float h=abs(p.y-46.3)/14.7;
     float fringe=base-.23-h*h*.97;
     if(fringe<0.)continue;
     float density=fringe*smoothstep(2.,26.,dist);
     float radial=length(p.xz);
     float bank=max((1.-smoothstep(24.,47.,radial))*.37,smoothstep(114.,183.,radial));
     float band=1.-smoothstep(126.,180.,distanceToScene);
     density*=.043+.92*bank;
     density*=mix(1.,.66,band);
     density*=mix(.81,1.19,smoothstep(.19,.58,base));
     density*=1.-end*.92;
     float cover=1.-exp(-density*min(13.,stepSize)*.172);
     float occlusion=texture(mist,uv+vec3(.026,.037,-.019)).r;
     float light=clamp((p.y-29.)*.027+(.56-occlusion)*.69-.087,0.,1.);
     vec3 scatter=mix(low,lit,light);
     scatter+=max(0.,n-occlusion)*vec3(.78,.55,.43);
     sum+=trans*cover*scatter;
     trans*=1.-cover;
     if(trans<.025)break;
    }
    return scene*trans+sum;
   }
   void main(){
    vec3 base=texture2D(colour,v).rgb;
    vec3 c=clouds(base);
    vec2 corner=2.*v-1.;
    float vignette=dot(corner*corner,corner*corner);
    c*=1.-.113*vignette;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }))
 quad.frustumCulled=false
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
 scene.add(quad)
 const dimensions=new T.Vector2()
 return {
  draw(renderer,world,camera,t,g){
   renderer.getDrawingBufferSize(dimensions)
   if(target.width!==dimensions.x||target.height!==dimensions.y)target.setSize(dimensions.x,dimensions.y)
   const prev=renderer.getRenderTarget()
   try{
    renderer.setRenderTarget(target)
    renderer.render(world,camera)
   }finally{renderer.setRenderTarget(prev)}
   uniforms.inverseView.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
   uniforms.eye.value.copy(camera.position);uniforms.time.value=t;uniforms.rage.value=g.phase;uniforms.end.value=Math.min(1,(g.fall||0)/2.2)
   renderer.render(scene,cam)
  },
  dispose(){quad.geometry.dispose();quad.material.dispose();tex.dispose();target.dispose()}
 }
}
