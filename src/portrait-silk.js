import * as T from 'three'
import {Batch} from './craft.js'
const {sin,cos,PI,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
const swatches={F03:[31,216,74,283],M04:[49,217,72,263],N04:[56,222,87,282],N15:[82,226,105,288]}

// One indexed piece of gauze per arm. Attachment points are evaluated after
// the arm pose, in the same coordinates as the coat. The free edge trails
// behind the elbow without twisting when the forearm rolls over.
export function floatingSilk(p,photo,limbs,torso,place){
 if(!swatches[p.code]||!photo?.naturalWidth)return
 const [x,y,X,Y]=swatches[p.code],linen=document.createElement('canvas')
 linen.width=240;linen.height=384
 const c=linen.getContext?.('2d')
 if(!c?.drawImage||!c?.fillRect)return
 const kx=photo.naturalWidth/256,ky=photo.naturalHeight/384
 c.drawImage(photo,x*kx,y*ky,(X-x)*kx,(Y-y)*ky,0,0,240,384)
 const cloud=p.code==='N04',sage=p.code==='N15',court=p.code==='F03'
 c.fillStyle=sage?'#c1a280':cloud?'#e8e5ff':'#ffedc9'
 for(const x of [0,5,234,239])c.fillRect(x,0,1,384)
 const map=new T.CanvasTexture(linen)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0x777476,vertexColors:true,
  specular:0x353337,shininess:19,transparent:true,opacity:sage?.984:cloud?.579:court?.489:.718,depthWrite:false,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 tc=vMapUv;
   float edge=min(min(tc.x,1.-tc.x),tc.y);
   float rim=1.-abs(dot(normalize(vViewPosition),normal));
   float border=1.-smoothstep(.004,.012+fwidth(edge),edge);
   float thread=pow(.5+.5*cos(544.*tc.x+6.*tc.y),3.);
   float twill=thread*(1.-smoothstep(.002,.006,fwidth(tc.x)));
   float silver=pow(rim,2.7)*.64;
   vec3 glint=vec3(.95,.81,.566)*border;
   outgoingLight=outgoingLight*(.866+.082*twill)+vec3(.117,.169,.168)*silver+.499*glint;
   diffuseColor.a=clamp(diffuseColor.a*(.816+.232*silver)+.331*border,0.,1.);
   #include <opaque_fragment>`)
 }
 // Four overlapping spiral flounces. Their inner radius is gathered to
 // the shoulder, elbow and cuff, so raising a wrist does not stretch them.
 function flounces(joint,d,lower){
  const b=new Batch()
  const rings=lower?[[-.022,.142,.064,.128],[-.127,.116,.052,.112]]:
   [[.049,.176,.069,.148],[-.087,.184,.074,.151]]
  const cols=48,rows=13
  for(const [root,length,r0,r1] of rings){
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows
    const a=PI*(u*1.79-.92)+v*.28
    const rim=sin(PI*u)**.52
    const gather=sin(7*a+v*2.7+root*9)+.47*sin(13*a-v*2.4)
    const roll=sin(PI*v)
    const r=mix(r0,r1,v)+(.003+.015*v)*gather+.009*roll-.009*v**6
    const x=d*(r*cos(a)+.011*v)
    const z=r*sin(a)+.022*v
    const y=root-v*(length+.057*sin(a)+.018*gather)-.089*v*max(0,sin(a))+.015*roll
    const id=b.dot(x,y,z,0xe1feff,u,1-v,.89+.12*rim+.076*gather)
    if(i&&j)b.ix.push(id-cols-2,id,id-1,id-cols-2,id-cols-1,id)
   }
  }
  const mesh=b.mesh(material,false,false)
  mesh.name=lower?'锦衣 · 腕口重纱':'锦衣 · 肩下重纱'
  place(joint,mesh)
 }
 const width=32,height=39
 const sides=limbs.map(({arm,elbow,d})=>{
  if(court){flounces(arm,d,false);flounces(elbow,d,true)}
  const b=new Batch(),vertices=[]
  const layers=court?2:1
  for(let layer=0;layer<layers;layer++)
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
   const u=i/width,v=j/height
   const k=b.dot(0,0,0,0xffffff,1-u,1-v,.92+.18*cos(19*u+v*4))
   vertices.push({u,v,k,layer})
   if(i&&j)b.ix.push(k-width-2,k,k-1,k-width-2,k-width-1,k)
  }
  const mesh=b.mesh(material,false,false)
  mesh.name='锦衣 · 披帛';mesh.frustumCulled=false
  place(torso,mesh)
  const cloth=mesh.geometry,pos=cloth.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  const end=new T.Vector3(),joint=new T.Vector3()
  return (t,wind,raised,active)=>{
   mesh.visible=active
   if(!active)return
   elbow.updateMatrix();arm.updateMatrix()
   joint.copy(elbow.position).applyMatrix4(arm.matrix)
   end.set(.012*d,-.183,.035).applyMatrix4(elbow.matrix).applyMatrix4(arm.matrix)
   const tail=sage?.443:cloud?.984:court?1.176:.962
   for(const {u,v,k,layer} of vertices){
    const at=raised&&d>0,root=min(1,u*2),seam=max(0,u*2-1)
    const wave=sin(2.2*t-6*v+3*u+d)+.51*sin(t*3.1-11*v+2*d)
    const fold=sin(6*PI*u+3*v+.41*wave)
    const ripple=.028*fold+.016*cos(11*PI*u+3.14*v)+(court?.026*sin(11.5*v+3*u):0)
    const flow=v*(.72+.28*v)
    const baseX=mix(mix(end.x,joint.x,root),arm.position.x,seam)
    const baseY=mix(mix(end.y,joint.y,root),arm.position.y,seam)
    const baseZ=mix(mix(end.z,joint.z,root),arm.position.z,seam)
    const spread=sage?.087:court?.181:cloud?.172:.184
    const drag=sin(v*PI*.75)
    const wavelet=.032*wave*(sage?.52:1)
    const width=.04+spread*drag*(1-wind*.5)+wavelet*v+(.034-.218*(1-u))*v
    const spiral=21.9*v+3*u+layer*2.9+wave*.38
    const drape=court?sin(spiral)*(.042+.023*cos(8*u))*(.32+.68*v):0
    const trim=.038*cos(PI*u*3+.46)*v**4+.014*v**3*fold
    const x=baseX+d*(width+ripple*(.33+.72*v)+drape+.041*layer*v)
    // The leading hem follows the cuff, the longer trailing edge starts
    // at the top of the upper arm. Keep the lowest point above the feet.
    const floor=sage?-.431:court?-.826:cloud?-.777:-.798
    const drop=min(baseY-floor,tail+.13*u+(at?.051:0)-.091*cos(PI*u)-wavelet+.054*fold)
    const y=baseY-v*drop*(1-.39*wind-.198*layer)+trim+(court?.052*cos(spiral)*v:0)
    const z=baseZ+.027+.011*u+ripple*(.32+v)+flow*(.22+.053*wave+.36*wind+.21*u)+layer*(.011-.158*v)+drape*.492
    pos.setXYZ(k,x,y,z)
   }
   pos.needsUpdate=true
   cloth.computeVertexNormals()
  }
 })
 return (t,pose,open)=>{
  const wind=min(1,max(0,pose.speed||0))
  for(const side of sides)side(t,wind,pose.offering,open&&!pose.customCape)
 }
}
