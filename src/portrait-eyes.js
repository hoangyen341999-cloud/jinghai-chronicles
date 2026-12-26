// An ocular surface is registered to the deformed facial lattice, including
// player brush edits. Its movable lids travel over a shallow convex cornea.
// Coordinates on the original scan are in units of 1/102 of the pupil span.
import * as T from 'three'
import {clamp,mix} from './atlas.js'
import {longitude,latitudes} from './clay-data.js'
const {PI,max,min,sin,cos,abs}=Math
const traces=[
 [[133,173,157,158,159,160,161,246,33],[133,155,154,153,145,144,163,7,33]],
 [[362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263]]
]
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
function height(trace,u){
 let j=1
 while(j<trace.length-1&&trace[j][0]<u)j++
 const a=trace[max(0,j-2)],b=trace[j-1],c=trace[j],d=trace[min(j+1,trace.length-1)]
 const span=max(.01,c[0]-b[0]),x=clamp((u-b[0])/span)
 const m=(c[1]-a[1])/max(.01,c[0]-a[0]),n=(d[1]-b[1])/max(.01,d[0]-b[0])
 return mix(b[1],c[1],smooth(x))+x*(1-x)*span*((1-x)*m-x*n)
}
export function lidProfile(fit,index,u){
 const side=index?1:-1
 const [top,bottom]=traces[index].map(list=>list.map(i=>[abs(fit.marks[i][0]),fit.marks[i][1]]))
 const x=mix(top[0][0],top.at(-1)[0],u)
 const swell=max(0,sin(PI*u))**.61
 const upper=height(top,x)-.31*swell
 const lower=max(upper+.02,height(bottom,x)-.37*swell)
 return {x:x*side,upper,lower,closed:mix(top[0][1],top.at(-1)[1],u)+4.25*sin(PI*u),swell,side}
}

// Determine the exact host triangle using the same diagonal split as skull().
// Storing barycentric weights lets a new expression move the detail mesh
// without creating another material, eye texture or WebGL buffer.
function bindPoint(fit,x,y,out){
 const uv=fit.uv,U=.5+x/320,V=(194-y)/320
 let a=0,b=latitudes
 while(a+1<b){
  const j=(a+b)>>1
  if(uv[2*j*longitude+1]<V)a=j
  else b=j
 }
 const r=a*longitude,s=b*longitude
 const v=clamp((V-uv[2*r+1])/(uv[2*s+1]-uv[2*r+1]))
 let left=0,right=96
 while(left+1<right){
  const k=(left+right)>>1
  if(mix(uv[2*(r+k)],uv[2*(s+k)],v)>U)left=k
  else right=k
 }
 const A=r+left,B=s+left,C=B+1,D=A+1
 const division=mix(uv[2*A],uv[2*C],v)
 if(U>=division){
  const f=clamp((U-division)/max(.00001,uv[2*B]-uv[2*C]),0,v)
  out.push(3*A,3*B,3*C,1-v,f,v-f)
 }else{
  const f=clamp((division-U)/max(.00001,uv[2*A]-uv[2*D]),0,1-v)
  out.push(3*A,3*D,3*C,1-v-f,f,v)
 }
}
const templates=new Map()
function binding(fit){
 const open=[],closed=[],sample=[],facial=[],index=[]
 const dot=(q,y,shut,depth,depthShut,t,v,part,sourceY=y)=>{
  bindPoint(fit,q.x,y,open)
  bindPoint(fit,q.x,shut,closed)
  open.push(depth);closed.push(depthShut)
  sample.push(.5+q.x/320,(194-sourceY)/320)
  facial.push(q.x,y,t,v,part,q.side)
 }
 const grid=(n,m,point)=>{
  const offset=sample.length/2
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   point(i/n,j/m)
   if(i&&j){
    const k=offset+j*(n+1)+i
    index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
  }
 }
 for(let k=0;k<2;k++){
  const lid=t=>lidProfile(fit,k,t)
  // Sclera and dome, then upper and lower lid rolls. The closed edges
  // overlap by a fraction of a millimetre to seal the canthi at 3/4 view.
  grid(36,12,(t,v)=>{
   const q=lid(t),y=mix(q.upper,q.lower,v)
   const h=.22+q.swell*(.59+1.35*sin(v*PI))
   dot(q,y,y,h,h,t,v,0)
  })
  for(const lower of [false,true]){
   grid(36,8,(t,v)=>{
    const q=lid(t),edge=lower?q.lower:q.upper
    const outer=edge+(lower?6.25:-10.1)*q.swell
    const y=mix(outer,edge,v)
    const seal=q.closed+(lower?-.18:.18)
    const h=.09+q.swell*(1.17*v+.42*sin(v*PI))
    const h2=.12+q.swell*(1.75*v+2.06*sin(v*PI))
    dot(q,y,mix(outer,seal,v),h,h2,t,v,lower?2:1,y)
   })
  }
  grid(36,2,(t,v)=>{
   const q=lid(t),y=q.upper+(.2-v*1.02)*q.swell
   dot(q,y,q.closed+(.4-v*1.48)*q.swell,1.69*q.swell+.19,2.46*q.swell+.17,t,v,3)
  })
  for(let j=0;j<29;j++){
   const start=.093+.873*(j+.3*sin(j*13))/29
   const len=(.71+.27*cos(j*3.6))*(2.3+3.16*start)*sin(PI*start)**.31
   grid(1,4,(t,v)=>{
    const q=lid(clamp(start+v*v*len*.018+(t-.5)*.01*(1-.96*v),.02,.998))
    const bend=sin(v*PI*.65)*len
    dot(q,q.upper-.39-.56*bend,q.closed+.39+.21*bend,1.5*q.swell+.29+bend,2.46*q.swell+.24+bend,t,v,4)
   })
  }
 }
 return {open:new Float32Array(open),closed:new Float32Array(closed),facial:new Float32Array(facial),
  index:new Uint16Array(index),sample:new Float32Array(sample)}
}
export function eyeBinding(fit){
 const id=fit.id
 if(!templates.has(id)){
  if(templates.size>=8)templates.delete(templates.keys().next().value)
  templates.set(id,binding(fit))
 }
 return templates.get(id)
}
export function drapeEye(data,points,positions){
 for(let i=0,j=0;i<data.length;i+=7,j+=3){
  const a=data[i],b=data[i+1],c=data[i+2],x=data[i+3],y=data[i+4],z=data[i+5]
  for(let k=0;k<3;k++)positions[j+k]=points[a+k]*x+points[b+k]*y+points[c+k]*z
  positions[j+2]-=data[i+6]*.001
 }
}
function ocularMaterial(map,uniforms){
 const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,specular:0x161419,shininess:46})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  const vary='varying vec3 eyeChart; varying vec3 lidChart;\n'
  shader.vertexShader=vary+'attribute vec3 chart; attribute vec3 region;attribute vec3 closure;uniform float lidClosure;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   eyeChart=chart;lidChart=region;
   vec3 transformed=mix(position,closure,lidClosure);
  `)
  shader.fragmentShader=vary+`
  uniform vec3 eyeDye,eyeTone,eyeAdjust;
  uniform vec2 glance;
  uniform float lidClosure,aperture,lashWeight;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float part=lidChart.y;
   float side=lidChart.z;
   float u=eyeChart.z;
   float v=lidChart.x;
   vec3 E=normalize(vViewPosition);
   vec3 source=diffuseColor.rgb*eyeTone;
   vec3 diffuseLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
   vec3 illumination=clamp(diffuseLight/(diffuseColor.rgb+.003),vec3(.12),vec3(1.7));
   vec3 softLight=.45+.55*illumination;
   vec3 result=source*softLight;
   if(part<.5){
    vec2 at=eyeChart.xy-vec2(51.*side,0.);
    vec2 irisCoord=at-glance+vec2(.63*side,-.083);
    vec2 pupil=irisCoord/vec2(aperture,aperture*.966);
    float r=length(pupil);
    float aa=max(.013,fwidth(r)*.58);
    float border=smoothstep(.016,.285,u)*(1.-smoothstep(.77,1.,u));
    vec3 white=mix(vec3(.149,.053,.044),vec3(.321,.277,.263),border);
    float shadow=(.18+.761*smoothstep(.018,.61,v))*(1.-.41*smoothstep(.742,1.,v));
    vec2 eyeUv=vec2((160.+51.*side+9.8*pupil.x)/320.,(194.-9.4*pupil.y)/320.);
    vec3 onFilm=texture2D(map,eyeUv).rgb*eyeAdjust;
    onFilm=min(onFilm,vec3(.173,.139,.129));
    float angle=atan(pupil.y,pupil.x+.0001);
    float threads=sin(angle*38.+3.9*r)+.52*sin(79.*angle+2.7*r)+.61*cos(18.*angle);
    float detail=1.-smoothstep(.07,.36,aa);
    float lower=smoothstep(-.52,.91,pupil.y);
    vec3 iris=mix(eyeDye*(.28+.6*lower),onFilm,.76)*(1.+detail*.137*threads)+.004;
    iris+=vec3(.028,.019,.011)*lower*exp(-96.*(r-.766)*(r-.766));
    iris=mix(iris,vec3(.009,.006,.008),smoothstep(.785,.995,r));
    iris=mix(vec3(.005,.004,.006),iris,smoothstep(.426-aa,.48+aa,r));
    vec3 wet=mix(iris,white,smoothstep(.855-aa,1.09+aa,r))*shadow;
    float edge=smoothstep(9.,15.,length(at))*smoothstep(.88,1.36,r);
    wet=mix(wet,source,edge*.825);
    vec2 centre=vec2(-.296+E.x*.26,-.255+E.y*.26);
    vec2 spec=pupil-centre,small=spec-vec2(.255,.098);
    float focus=exp(-dot(spec,spec)*89.)+.27*exp(-dot(small,small)*158.);
    vec2 bounce=pupil-vec2(.313,.492);
    focus+=.069*exp(-dot(bounce,bounce)*65.);
    float tear=exp(-517.*(v-.948)*(v-.948))*border;
    float seal=min(.6,9.*(1.-v));
    wet=mix(min(wet,source),wet,smoothstep(.01,.47,seal));
    result=wet*softLight+(.026*tear+.41*focus)*vec3(1.,.957,.874)*detail;
   }else if(part<2.5){
    bool bottom=part>1.5;
    vec2 sampleUv=vMapUv;
    sampleUv.y+=(bottom?-1.:1.)*(bottom?4.:8.)*v/320.;
    if(!bottom) sampleUv.y=mix(sampleUv.y,(194.+17.8-5.4*v)/320.,.63);
    vec3 complexion=(texture2D(map,sampleUv).rgb*.5+
     texture2D(map,sampleUv+vec2(.011,.005)).rgb*.25+
     texture2D(map,sampleUv-vec2(.011,.005)).rgb*.25)*eyeTone;
    float lambert=(bottom?.964:.97)+.073*sin(3.141592*v)-.24*smoothstep(.71,1.,v);
    vec3 lid=complexion*softLight*lambert;
    float fold=exp(-185.*(v-.36)*(v-.36));
    lid*=1.-.149*fold;
    // Match the head at the lid perimeter, then shade the roll and lash roots.
    if(lidClosure>.001){
     vec2 eyePos=vec2(abs(eyeChart.x)-51.,eyeChart.y);
     float eyeMask=smoothstep(-34.,-22.,eyePos.x)*(1.-smoothstep(30.,40.,eyePos.x))*(1.-smoothstep(6.7,16.,abs(eyePos.y)));
     vec2 eyeUv=vec2(vMapUv.x,(194.+14.-.23*eyePos.y)/320.);
     vec3 lidSkin=mix(texture2D(map,eyeUv).rgb,texture2D(map,eyeUv-vec2(0.,30./320.)).rgb,smoothstep(-14.,14.,eyePos.y));
     result=mix(result,lidSkin*eyeTone*softLight,eyeMask*lidClosure);
    }
    float taper=smoothstep(.008,.23,u)*(1.-smoothstep(.774,.984,u));
    result=mix(result,lid,lidClosure*smoothstep(.0,.46,v)*taper);
    if(bottom)result+=vec3(.047,.034,.028)*exp(-163.*(v-.883)*(v-.883))*sin(3.14159*u);
    result=mix(result,vec3(.019,.009,.011),lidClosure*taper*.75*smoothstep(bottom?.39:.77,1.,v));
   }else{
    result=vec3(.015,.007,.008)*(1.218-.47*lashWeight)*(1.+.21*lidChart.x+lidClosure*.48);
   }
   outgoingLight=result;
   #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=> 'lingxiao-fitted-eye-v1'
 return mat
}

export function ocularRig(parent,map){
 const uniforms={eyeDye:{value:new T.Color()},eyeTone:{value:new T.Color()},eyeAdjust:{value:new T.Color()},
  glance:{value:new T.Vector2()},lidClosure:{value:0},aperture:{value:9},lashWeight:{value:0}}
 const geometry=new T.BufferGeometry(),material=ocularMaterial(map,uniforms)
 const shell=new T.Mesh(geometry,material)
 shell.name='眼神 · 角膜、眼睑与睫毛'
 shell.visible=false;parent.add(shell)
 let previous
 function place(fit,s,points,tone,irisSize,adjust){
  const data=eyeBinding(fit)
  if(!previous){
   geometry.setIndex(new T.BufferAttribute(data.index,1))
   const count=data.sample.length/2
   const vector=()=>new T.BufferAttribute(new Float32Array(count*3),3)
   geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(data.sample.length),2))
   for(const k of ['position','chart','region'])geometry.setAttribute(k,vector())
   geometry.setAttribute('closure',vector())
  }
  if(previous!==data){
   const {uv,chart,region}=geometry.attributes
   uv.array.set(data.sample)
   for(let i=0,j=0;i<data.facial.length;i+=6,j++){
    const f=data.facial
    chart.setXYZ(j,f[i],f[i+1],f[i+2]);region.setXYZ(j,f[i+3],f[i+4],f[i+5])
   }
   uv.needsUpdate=chart.needsUpdate=region.needsUpdate=true
   previous=data
  }
  const opened=geometry.attributes.position,closed=geometry.attributes.closure
  drapeEye(data.open,points,opened.array);drapeEye(data.closed,points,closed.array)
  opened.needsUpdate=closed.needsUpdate=true
  geometry.computeVertexNormals();geometry.computeBoundingSphere()
  shell.visible=true
  uniforms.eyeDye.value.set(s.iris)
  uniforms.eyeTone.value.copy(tone)
  uniforms.eyeAdjust.value.copy(adjust)
  const m=fit.marks
  const measured=(abs(m[469][0]-m[471][0])+abs(m[474][0]-m[476][0]))/4
  uniforms.aperture.value=clamp(measured,8.3,11.3)*irisSize
  uniforms.lashWeight.value=s.lash/100
 }
 function draw(shut,horizontal,vertical){
  if(!shell.visible)return
  uniforms.lidClosure.value=clamp(shut)
  uniforms.glance.value.set(clamp(horizontal,-6,6),clamp(vertical,-3.1,3.1))
 }
 return {place,draw,hide(){shell.visible=false}}
}
