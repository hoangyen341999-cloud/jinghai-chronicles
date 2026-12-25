import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp,mix} from './atlas.js'
const {pow,cos,sin,abs,min,max,exp,floor}=Math
export const ink=0x211b27,flax=0xffefce,brass=0xd18a36,gold=0xffd174,jade=0x2f8682
export const sides=[-1,1]
export const mirror=(pts,s)=>pts.map(([x,...rest])=>[s*x,...rest])
export const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
export const oval=(x,y,a,b)=>exp(-(x*x/(a*a)+y*y/(b*b)))
const dye=k=>k?.isColor?k:new T.Color(k)
export function palette(...ks){
 const tones=ks.map(dye)
 const shade=new T.Color()
 return t=>{
  const f=clamp(t)*(tones.length-1),i=floor(f)
  return shade.copy(tones[i]).lerp(tones[min(i+1,tones.length-1)],f-i)
 }
}
export function knit(b,j,i,n,k){
 const h=k-i+(i+1)%n
 if(j)b.ix.push(k-n,k,h,h,h-n,k-n)
}
// Tapered splines for fur locks, gilded piping and branching antlers.
// Each station carries its radius. Transport the last frame through tight bends.
export function sweep(b,path,tones,n=8,sub=4,flat=1,flute=0){
 const color=palette(...(Array.isArray(tones)?tones:[tones]))
 const wire=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)),false,'catmullrom',.46)
 const len=(path.length-1)*sub
 const at=new T.Vector3(),dir=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(0,0,-1)
 for(let j=0;j<=len;j++){
  const f=j/len,i=min(path.length-2,floor(j/sub)),q=j/sub-i,r=mix(path[i][3],path[i+1][3],q)
  wire.getPoint(f,at);wire.getTangent(f,dir)
  u.crossVectors(dir,v)
  if(u.lengthSq()<1e-7)u.crossVectors(dir,abs(dir.y)>.8?v.set(1,0,0):v.set(0,1,0))
  u.normalize();v.crossVectors(u,dir).normalize()
  for(let k=0;k<n;k++){
   const w=k*TAU/n,s=sin(w),c=cos(w),l=r*(1+flute*.055*cos(w*5+f*3)),a=l*s,d=l*flat*c
   const h=b.dot(at.x+u.x*a+v.x*d,at.y+u.y*a+v.y*d,at.z+u.z*a+v.z*d,color(f),k/n,f,.87+.12*c+flute*.097*cos(w*5+f*3))
   knit(b,j,k,n,h)
  }
 }
}
export function surface(b,rows,sides,point){
 for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
  const [x,y,z,k,lum=1]=point(i*TAU/sides,j/rows)
  const h=b.dot(x,y,z,k,i/sides,j/rows,lum)
  knit(b,j,i,sides,h)
 }
}
// A soft, anisotropic fibre at portrait distance. Screen derivatives fade the
// strands at normal play distance, avoiding shimmer on the moving head.
// Moving parts use otherwise unused negative V coordinates. Pinning depends
// on distance from the joint, so the bases follow the skull without gaps.
function stitchMotion(shader,pulse){
 shader.uniforms.pulse=pulse
 shader.vertexShader='uniform vec3 pulse;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  if(uv.y<-.05){
   float amount=(-uv.y-1.);
   if(abs(uv.x)>.5){
    float perk=amount*(uv.x>0.?pulse.x:pulse.y);
    transformed+=perk*vec3(.48*uv.x,-.26,.96);
   }else{
    transformed+=vec3(amount*pulse.z,0.,0.);
   }
  }`)
}
function silk(map,pulse){
 const m=new T.MeshPhongMaterial({map,side:T.DoubleSide,vertexColors:true,specular:0x19131a,shininess:21})
 m.onBeforeCompile=s=>{
  stitchMotion(s,pulse)
  s.vertexShader='varying vec3 tuft;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tuft=position;')
  s.fragmentShader='varying vec3 tuft;\n'+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`#include <color_fragment>
  if(vMapUv.y>=1.9){
    vec3 coat=texture2D(map,vMapUv-vec2(0.,2.)).rgb;
    diffuseColor.rgb=mix(coat,diffuseColor.rgb,smoothstep(.96,1.,vMapUv.x));
  }
  vec3 flow=tuft;
  float x=abs(flow.x),y=flow.y;
  float line=x*(1.+.313*y)+.052*sin(3.1*y+3.8*flow.z)+.015*cos(9.*x-11.*y);
  float fibre=sin(line*563.+sin(215.*line)*4.+1.5*sin(34.*y+25.*x));
  float haze=1.-smoothstep(.001,.014,fwidth(line));
  diffuseColor.rgb*=1.+haze*(.094*fibre+.061*sin(221.*line+1.1*sin(23.*y)));
  `).replace('#include <opaque_fragment>',`
   float v=smoothstep(.15,1.,1.-abs(dot(normalize(normal),normalize(vViewPosition))));
   outgoingLight+=.063*diffuseColor.rgb+.072*v*v*vec3(1.,.89,.79);
   #include <opaque_fragment>`)
 }
 return m
}
export function kit(){
 const hide=new Batch(),enamel=new Batch(),flash=new Batch()
 const pulse={value:new T.Vector3()}
 return {b:hide,metal:enamel,light:flash,
  move(t,pose){
   if(!t||pose.reduced){pulse.value.set(0,0,0);return}
   const twitch=(q,period)=>.136*sin(19*q)*exp(-24*q*q)+.012*sin(t*period)
   pulse.value.set(twitch(t%4.1-1.2,2.2),twitch(t%6.2-1.28,2.6),.069*sin(t*2.55)+.033*sin(t*4))
  },
  joint(side,weight,build){
   const start=hide.uv.length,trimStart=enamel.uv.length
   build()
   for(const b of [hide,enamel])for(let j=(b===hide?start:trimStart)/2;j<b.uv.length/2;j++){
    b.uv[j*2]=side
    b.uv[j*2+1]=-1-clamp(weight(b.pos[j*3],b.pos[j*3+1],b.pos[j*3+2]))
   }
  },
  hair:(path,c,n,sub,depth,f)=>sweep(hide,path,c,n,sub,depth,f),
  trim:(path,c,n,sub,depth,f)=>sweep(enamel,path,c,n,sub,depth,f),
  gleam:(path,c,n,sub,depth,f)=>sweep(flash,path,c,n,sub,depth,f),
  attach(parent){
   if(hide.ix.length)parent.add(hide.mesh(silk(this.coat,pulse),false,false))
   if(enamel.ix.length){
    const metal=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:54,specular:0x927968})
    metal.onBeforeCompile=s=>stitchMotion(s,pulse)
    parent.add(enamel.mesh(metal,false,false))
   }
   if(flash.ix.length)parent.add(flash.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),false,false))
   // The upload buffers now own copies of the geometry. Keep only the tiny
   // animation state alive after the workshop releases the construction data.
   for(const b of [hide,enamel,flash])b.pos=b.col=b.uv=b.ix=null
  }}
}
// All coordinates are in the actor's local space, with the muzzle towards -Z.
// Build each cornea on the actual orbital surface; a second position stream
// closes it along the lid crease. A single draw shades and blinks both eyes.
export function eyes(root,model,cfg,depth){
 const [cx,cy,w,h,tilt,iris,slit=0]=cfg
 const b=new Batch(),closed=[],side=[],n=32,m=12
 for(const s of sides){
  const pt=(u,v,shut=false)=>{
   const x=s*(cx+u*w),a=pow(max(.001,1-u*u),.7),crease=tilt*u
   const y=cy+crease+(shut?h*(a*.44+v*.085):v*h*a)
   const z=depth(x,y)-.015-(shut?.004:.069)*a*(1-v*v)
   return [x,y,z]
  }
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=2*i/n-1,v=j*2/m-1
   const k=b.dot(...pt(u,v),0xffffff,u,v)
   closed.push(...pt(u,v,true));side.push(s)
   if(i&&j)b.ix.push(k-1,k,k-n-2,k,k-n-1,k-n-2)
  }
  // Permanent lash points, following the outer canthus.
  const corners=[]
  for(let i=0;i<6;i++){
   const u=.85+.57*i/5,x=s*(cx+u*w),y=cy+tilt*u+h*(.16-.076*i+.018*i*i)
   corners.push([x,y,depth(x,y)-.009,.016*(1-i/5)+.001])
  }
  model.hair(corners,ink,6,2)
 }
 const u={squint:{value:0},glance:{value:0},wonder:{value:0},shade:{value:dye(iris)},slit:{value:slit},aspect:{value:w/h}}
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
  vertexShader:`attribute float side;attribute vec3 shut;
   uniform float squint;varying vec3 irisUV;
   void main(){irisUV=vec3(uv,side);gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,shut,squint),1.);}`,
  fragmentShader:`uniform float squint,glance,slit,aspect,wonder;uniform vec3 shade;
   varying vec3 irisUV;
   void main(){
    float x=irisUV.x,y=irisUV.y,s=irisUV.z;
    vec2 p=vec2((x+.093-glance*s)*s*aspect,y*pow(max(.001,1.-x*x),.7))*(.92-.092*wonder);
    float a=atan(p.y,p.x),d=length(p);
    vec3 dark=vec3(.009,.006,.014);
    vec3 color=mix(dark,vec3(.47,.33,.239),smoothstep(.84,1.88,d));
    vec3 radial=shade*(.73-.47*y+.14*sin(77.*a+2.*cos(a*10.))+.1*sin(a*57.+d*13.));
    radial+=vec3(.23,.14,.08)*exp(-6.*abs(d-.74));
    color=mix(color,radial,1.-smoothstep(.79,1.,d));
    float pupil=length(p*vec2(mix(1.,3.,slit),mix(1.,.74,slit)));
    color=mix(color,dark,1.-smoothstep(.53,.61,pupil));
    float top=1.-smoothstep(.12,.96,y);
    color*=.46+.54*top;
    color+=vec3(.09,.14,.21)*(1.-smoothstep(.18,.56,length(p-vec2(-.02,.46))));
    color+=vec3(.33,.27,.21)*exp(-85.*pow(abs(d-.72),2.))*smoothstep(.32,.9,-y);
    color+=vec3(.98,.95,.84)*(1.-smoothstep(.106,.188,length(p-vec2(.27,.33))));
    color+=vec3(.74,.9,1.)*(1.-smoothstep(.041,.085,length(p-vec2(-.31,-.31))));
    color=mix(color,dark,max(smoothstep(.66,.92,y),max(smoothstep(.75,.96,-y),smoothstep(.8,.96,abs(x)))));
    gl_FragColor=vec4(mix(color,dark,squint),1.);
    #include <colorspace_fragment>
   }`})
 const eye=b.mesh(mat,false,false)
 eye.name='瞳光'
 eye.geometry.setAttribute('shut',new T.Float32BufferAttribute(closed,3))
 eye.geometry.setAttribute('side',new T.Float32BufferAttribute(side,1))
 root.add(eye)
 return (t,pose={})=>{
  const still=pose.reduced||!t,gate=still?0:t%7.51
  const blink=clamp(1.4-min(abs(gate-2.71),abs(gate-5.4))/.095)
  u.squint.value=(pose.expression==='eyes'||pose.joy||pose.expression==='joy')?1:max(clamp(+pose.shut||0),blink)
  u.glance.value=still?0:.037*sin(t*.89)+.032*(pose.look||0)
  u.wonder.value=pose.expression==='wonder'?1:0
 }
}
