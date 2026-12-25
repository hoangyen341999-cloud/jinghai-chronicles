import * as T from 'three'
import {clamp,random,TAU} from './atlas.js'
import {height} from './course-route.js'

const {sin,cos}=Math
// A fixed allocation holds the most recent ski turns. Each segment is
// independently indexed so take-off and landing leave a real gap in the tracks.
function carve(scene){
 const count=244,verts=new Float32Array(count*16*3),colors=[],index=[]
 const g=new T.BufferGeometry()
 for(let i=0;i<count*4;i++){
  const color=new T.Color(i%2?0xf7fdff:0x678bb0)
  for(let j=0;j<4;j++)colors.push(color.r,color.g,color.b)
  const a=i*4
  index.push(a,a+1,a+2,a+2,a+3,a)
 }
 const attribute=new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage)
 g.setIndex(index)
 g.setAttribute('position',attribute)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const mesh=new T.Mesh(g,mat)
 mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh)
 let last=null,cursor=0
 function mark(x,d,dx,dd,width,stop=0){
  const points=[]
  for(let side of [-1,1])for(const span of [.163-width,.163+width,.193+width]){
   const drift=span+.092*stop+.004*sin(16*d+side*.97)
   const u=x+side*drift*dx,v=d-side*drift*dd
   points.push([u,height(u,v,true)+.035,-v])
  }
  return points
 }
 return function step(p){
  if(p.h>.06||p.v<.1){last=null;return}
  if(!last){last={x:p.x,d:p.z,points:mark(p.x,p.z,1,0,.053)};return}
  const distance=Math.hypot(p.x-last.x,p.z-last.d)
  if(distance<.145)return
  const dx=(p.z-last.d)/distance,dd=(p.x-last.x)/distance
  const points=mark(p.x,p.z,dx,dd,.028+.024*p.edge+.019*p.braking,p.braking)
  let idx=cursor*48
  for(let u of [0,1,3,4]){
   for(const point of [last.points[u],last.points[u+1],points[u+1],points[u]]){
    verts.set(point,idx);idx+=3
   }
  }
  last={x:p.x,d:p.z,points}
  cursor=(cursor+1)%count
  attribute.needsUpdate=true
 }
}
function cloud(scene,n,snow){
 const geom=new T.BufferGeometry()
 const pos=new Float32Array(n*3),properties=new Float32Array(n*3)
 for(const [id,arr] of [['position',pos],['life',properties]])geom.setAttribute(id,new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage))
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{scale:{value:720},ice:{value:snow?1:0}},
  vertexShader:`attribute vec3 life;
   uniform float scale;
   varying vec2 heat;
   void main(){
    heat=life.yz;
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(scale*life.x/max(.3,-p.z),1.,72.);
   }`,
  fragmentShader:`varying vec2 heat;
   uniform float ice;
   void main(){
    vec2 v=2.*gl_PointCoord-1.;
    float d=dot(v,v);
    float edge=(1.-smoothstep(.03,1.,d))*(.84+.16*cos(v.x*5.+v.y));
    vec3 powder=mix(vec3(.54,.78,1.),vec3(1.,1.,1.),heat.y);
    vec3 dust=mix(vec3(.544,.221,.044),vec3(1.,.82,.49),heat.y);
    gl_FragColor=vec4(mix(dust,powder,ice),heat.x*edge);
    #include <colorspace_fragment>
   }`
 })
 const system=new T.Points(geom,mat)
 system.frustumCulled=false;system.renderOrder=5
 scene.add(system)
 return {pos,properties,refresh(){
  mat.uniforms.scale.value=innerHeight
  geom.attributes.position.needsUpdate=true
  geom.attributes.life.needsUpdate=true
 }}
}
export function effects(scene,track){
 const {ski}=track,stepTrail=ski?carve(scene):null
 const r=random(794),n=ski?360:132
 const dust=cloud(scene,n,ski)
 const motes=cloud(scene,ski?420:210,ski)
 const fall=Float32Array.from({length:motes.pos.length},r)
 const records=Array.from({length:n},()=>({t:0}))
 let index=0,budget=0
 function spray(p,y){
  const q=records[index++%n]
  q.t=0;q.max=.24+r()*.47
  const s=r()<.5?-1:1
  const turn=ski?Math.max(p.edge,.76*p.braking):0
  const edge=ski?turn*2:0
  q.x=p.x+.18*s+.27*(r()-.5);q.d=p.z-(ski?.24:.83)-.45*r()
  q.y=ski?height(q.x,q.d,true)+.098:y+.088
  q.vx=s*(.31+r()*.9+p.landing*3)-p.turn*(1.5+edge)*r()
  q.vy=.63+r()*(1.8+edge+p.landing*2)
  // Snow kicked up by a moving edge travels with the ski for a moment.
  // The mix of fast glints and larger soft clumps keeps both tracks visible.
  q.vd=(ski?.26+.36*r():.14*(r()-.15))*p.v
  q.size=(ski?.135:.13)*(r()*.87+.27)*(1.4+turn)
  q.color=ski?.27+.73*r():r();q.alpha=(ski?.88:.62)*(.55+r()*.45)
  if(ski){
   q.vx+=p.vx*.37+s*(.15+r()*.63)
   q.vy+=r()*(.41+.55*turn)
   if(r()<.54){q.size=.008+r()*.023;q.color=.97;q.vy*=1.63}
  }
 }
 function step(dt,t,p,reduced){
  const y=height(p.x,p.z,ski)
  if(p.finished||reduced)budget=0
  else if(p.h<.07){
   budget+=dt*p.v*(ski?12+25*p.edge+22*p.landing+8*p.braking:5)
   while(budget>=1){budget--;spray(p,y)}
  }
  for(let i=0;i<n;i++){
   const k=3*i,a=records[i]
   if(!a.max||a.t>=a.max){dust.properties[k+1]=0;continue}
   const age=a.t/a.max
   dust.pos[k]=a.x+a.t*a.vx
   dust.pos[k+1]=a.y+a.t*(a.vy-4.25*a.t)
   dust.pos[k+2]=-a.d-a.t*a.vd
   dust.properties[k]=a.size*(1+age*2.5)
   dust.properties[k+1]=a.alpha*(1-age)**1.45
   if(ski){
    const behind=p.z-a.d-a.t*a.vd
    dust.properties[k+1]*=p.finished?0:clamp((4.5-behind)*.62)*clamp((1.12-a.t*a.vy)*1.8)
   }
   dust.properties[k+2]=a.color
   a.t+=dt
  }
  dust.refresh()
  const tt=reduced?0:t
  for(let i=0;i<fall.length;i+=3){
   const u=fall[i],v=fall[i+1],w=fall[i+2]
   const d=p.z-5+((u*62-p.z)%62+62)%62
   const h=((v*9-tt*(.56+w*.31))%9+9)%9
   const x=p.x+25*(w-.5)+1.44*sin(tt*.8+u*110)
   motes.pos[i]=x;motes.pos[i+1]=height(x,d,ski)+h;motes.pos[i+2]=-d
   motes.properties[i]=(ski?.049:.084)*(.5+v*.96)
   motes.properties[i+1]=.89*clamp(h*1.62)*clamp((9-h)*.87)
   motes.properties[i+2]=ski?.99:.42+.5*cos(TAU*u+2*tt)
  }
  motes.refresh()
 }
 return {step,stepTrail}
}
