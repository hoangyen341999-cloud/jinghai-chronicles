// Geometry for the four seals. All attachments are local to the moving part.
// Smooth spindle sections, tapered ribbons and emissive inlays are batched separately.
import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp,mix,random} from './atlas.js'
const {cos,sin,PI,floor,max,min,pow}=Math
export const sides=[-1,1],gold=0xffc476,white=0xffefd6,ink=0x120e22
export const part=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g)
 return g
}
export function reflect(s,pts){return pts.map(([x,...rest])=>[s*x,...rest])}
// Parallel frame transport stabilizes thin ornaments through bends, including
// sections which point directly at the camera. The first normal faces the viewer.
function sweep(b,pts,colors,sides,sub,depth,mark){
 const path=pts.map(p=>new T.Vector3(...p))
 const spline=new T.CatmullRomCurve3(path,false,'catmullrom',.48)
 const m=(pts.length-1)*sub
 const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(0,0,1),p=new T.Vector3(),q=new T.Vector3()
 const palette=Array.isArray(colors)?colors.map(k=>new T.Color(k)):[new T.Color(colors)]
 const tint=new T.Color(),dye=new T.Color()
 const stamps=[]
 for(let i=0;i<=m;i++){
  const t=i/m,idx=min(floor(i/sub),pts.length-2),a=i/sub-idx,r=mix(pts[idx][3],pts[idx+1][3],a)
  spline.getPoint(t,p);spline.getTangent(t,axis)
  u.crossVectors(axis,v)
  if(u.lengthSq()<.0001)u.crossVectors(axis,Math.abs(axis.y)<.9?v.set(0,1,0):v.set(1,0,0))
  u.normalize();v.crossVectors(u,axis).normalize()
  const j=t*(palette.length-1),h=min(floor(j),palette.length-1)
  tint.copy(palette[h]).lerp(palette[min(h+1,palette.length-1)],j-h)
  const base=b.pos.length/3
  for(let k=0;k<sides;k++){
   const angle=k*TAU/sides,dx=sin(angle),dy=cos(angle)
   q.copy(p).addScaledVector(u,dx*r).addScaledVector(v,dy*depth*r)
   dye.copy(tint)
   if(mark)mark(dye,t,dx,dy,k)
   const a=b.dot(q.x,q.y,q.z,dye,k/sides,t,.92+.08*dy)
   if(i){
    const next=base+(k+1)%sides
    b.ix.push(a-sides,next-sides,a,next-sides,next,a)
   }
  }
  if(i%sub===0)stamps.push([p.x+v.x*r*depth,p.y+v.y*r*depth,p.z+v.z*r*depth,max(.008*clamp(1.3-t),r*.065)])
 }
 return stamps
}
// A continuous, grazing sheen makes each barb, scale and raised rib read from afar.
function lacquer(tint,flow,charge){
 const m=new T.MeshPhongMaterial({vertexColors:true,shininess:44,specular:0x40384b,side:T.DoubleSide})
 m.onBeforeCompile=shader=>{
  shader.uniforms.sealColor={value:new T.Color(tint)}
  shader.uniforms.spiritTime=flow
  shader.uniforms.sealCharge=charge
  shader.vertexShader='varying vec3 sealP;varying vec2 sealUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsealP=position;sealUV=uv;')
  shader.fragmentShader='uniform vec3 sealColor;uniform float spiritTime;uniform float sealCharge; varying vec3 sealP;varying vec2 sealUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
   float fibre=sin(146.2*sealUV.x+13.*sealUV.y+1.68*sin(sealP.y*5.42));
   float streak=sin(104.*sealP.x+13.*sealP.z+7.*sealP.y+sin(8.*sealP.z)*3.);
   outgoingLight*=.97+.055*fibre+.041*streak;
   float pulse=max(0.,sin(4.4*sealP.y+2.4*sealP.z-spiritTime*4.3));
   outgoingLight+=sealColor*(.012+.53*rim*rim*rim+sealCharge*(.15+.47*pulse*pulse))+.29*diffuseColor.rgb;
   #include <opaque_fragment>`)
 }
 return m
}
export function forge(tint){
 const flow={value:0},charge={value:0}
 const coat=lacquer(tint,flow,charge),lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 attach.pulse=(g,t,fall)=>{
  flow.value=t
  const opening=clamp((g.stagger||0)*2)
  charge.value=(opening*(.32+.16*cos(7*t))+.045*(g.tier||0)+.91*clamp(g.flash*8.7))*(1-fall)
 }
 return attach
 function attach(parent){
  const b=new Batch(),f=new Batch()
  const cut=(p,c,s=9,d=3,a=1,m)=>sweep(b,p,c,s,d,a,m)
  const line=(p,c,s=5,d=2,a=1)=>sweep(f,p,c,s,d,a)
  const finish=()=>{
   const parts=[]
   if(b.ix.length)parts.push(b.mesh(coat,false,false))
   if(f.ix.length)parts.push(f.mesh(lit,false,false))
   if(parts.length)parent.add(...parts)
   return parts
  }
  return {b,f,cut,line,finish}
 }
}
export function iris(attach,head,aura,x,y,z,size,hue,inner,outer=gold){
 const lids=[]
 for(const side of sides){
  const eye=part(head,side*x,y,z)
  eye.rotation.z=side*.32;eye.rotation.y=.24*side
  const {b,f,cut,line,finish}=attach(eye)
  b.ball(0,0,-.05,.64,.325,.27,ink,24,10)
  f.ball(0,0,.028,.54,.25,.246,hue,24,14)
  f.ball(0,0,.09,.33,.234,.21,inner,20,12)
  b.ball(0,.015,.28,.078,.246,.05,ink,18,12)
  f.ball(-.091,.087,.315,.068,.047,.023,0xffffff,10,6)
  f.ball(.071,-.093,.31,.033,.021,.018,0xfffdff)
  cut([[-.59,0,.08,.02],[-.3,.196,.23,.052],[0,.22,.195,.087],[.41,.15,.17,.076],[.88,.21,0,.004]],ink,8,4)
  cut([[-.57,0,.075,.02],[-.31,-.18,.18,.036],[0,-.225,.18,.038],[.41,-.142,.16,.045],[.67,.01,.08,.004]],outer,7,3)
  line([[-.5,.049,.13,.01],[-.31,.212,.25,.023],[.13,.252,.25,.026],[.42,.17,.21,.022],[.76,.196,.112,.005]],outer)
  eye.scale.setScalar(size)
  finish()
  const light=aura(eye,0,0,.28,1.93,hue,.36)
  lids.push({eye,light})
 }
 return (blink,charge)=>{
  for(const {eye,light} of lids){
   eye.scale.y=size*blink
   light.material.opacity=(.28+.34*charge)*blink
  }
 }
}
export function pendant(kit,x,y,z,l,r,k){
 const {b,f,cut,line}=kit
 const top=y+l*.57,base=y-l*.46
 cut([[x,top,z,.008],[x,y+.065*l,z,r],[x,y-.24*l,z,r*.64],[x,base,z,.006]],gold,8,2,.49)
 line([[x,top-.13*l,z+.05,.001],[x,y+.065*l,z+r*.41,r*.64],[x,y-.22*l,z+r*.26,r*.34],[x,base+.08*l,z+.067,.001]],k,6,2,.32)
 f.ball(x-r*.14,y+.11*l,z+r*.72,r*.14,r*.29,r*.11,0xffffff)
}
export function gesture(g,t,menu,fall){
 const h=g.hazard,q=h?clamp(h.age/h.wind):0
 const span=h?.span||.31
 const recoil=h?.fired?clamp((h.age-h.wind)/span):0
 const slam=h?.fired?sin(PI*clamp((h.age-h.wind)/min(span,.38))):0
 const tell=sin(q*PI*.5)**2*(1-recoil*recoil*(3-2*recoil))
 const rage=(tell+g.phase*.23+.045*(g.tier||0))*(1-fall)
 const look=menu?sin(.66*t)*.75:clamp(g.x*.21,-1,1)
 return {h,q,tell,slam,rage,look,shut:1-.95*max(fall,pow(max(0,cos(t*1.53+.83)),340)),flinch:clamp(g.flash*8.8)*(1-fall)}
}
export function moteField(root,color,alt,rngSeed){
 const rnd=random(rngSeed),geo=new T.BufferGeometry(),motes=new Float32Array(92*3),hue=[],params=[]
 for(let i=0;i<92;i++){
  const c=new T.Color(i%4?color:alt)
  hue.push(c.r,c.g,c.b)
  params.push([.38+rnd()*.31,rnd()*TAU,3.15+4.85*rnd(),rnd()*TAU,rnd()])
 }
 geo.setAttribute('position',new T.BufferAttribute(motes,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.Float32BufferAttribute(hue,3))
 const mat=new T.PointsMaterial({size:.093,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexColors:true})
 const mist=new T.Points(geo,mat)
 mist.frustumCulled=false
 root.add(mist)
 return (t,rage,fall)=>{
  mat.size=.075+.041*rage
  mat.opacity=.88-.71*fall
  for(let i=0;i<params.length;i++){
   const [speed,a,r,b,y]=params[i],angle=a+t*speed,h=(y+t*speed*.23)%1,d=r-.48*rage+sin(t+b)*.49
   motes[i*3]=d*cos(angle)
   motes[i*3+1]=-1+11*h+.87*sin(t*speed+a)
   motes[i*3+2]=d*.64*sin(angle)-.53
  }
  geo.attributes.position.needsUpdate=true
 }
}

