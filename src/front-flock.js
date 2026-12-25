import * as T from 'three'
import {fronts,total} from './front-rules.js'
import {day,exists} from './siege-rules.js'
import {TAU,random,clamp,smooth} from './atlas.js'

const {sin,cos,atan2,hypot,min,max}=Math
// One instanced drawing for both the demonic vanguard and distant ranks.
// The wrist leads the webbing by part of a beat. Light catches each wing rib.
function swarm(limit){
 const xyz=[],shades=[],tint=new T.Color()
 const tri=(a,b,c,color)=>{
  xyz.push(...a,...b,...c);tint.setHex(color)
  for(let i=0;i<3;i++)shades.push(tint.r,tint.g,tint.b)
 }
 for(const d of [-1,1]){
  const p=(x,y,z)=>[x*d,y,z]
  const nose=p(0,.12,.62),neck=p(0,.25,.21),tip=p(0,-.12,-.83),flank=p(.197,0,.09),belly=p(0,-.21,.07)
  tri(nose,neck,flank,0x39162a);tri(neck,tip,flank,0x211126)
  tri(nose,belly,flank,0xae2539);tri(belly,tip,flank,0x341433)
  tri(nose,p(.15,.085,.31),p(.06,.41,.23),0xff6238)
  tri(p(.04,.092,.585),p(.1,.125,.47),p(.06,.145,.45),0xffed81)
  tri(flank,p(.073,-.07,-.28),p(.27,-.41,-.56),0x291424)
  const shoulder=p(.11,.15,.14),wrist=p(.58,.51,.37),blade=p(1.46,.74,-.04)
  const web=[blade,p(1.06,.31,-.29),p(1.04,.16,-.62),p(.71,.11,-.37),p(.52,-.12,-.69),p(.32,.04,-.37),p(.08,.02,-.43),shoulder]
  for(let i=0;i<web.length-1;i++)tri(wrist,web[i],web[i+1],i%2?0x4e1436:0x801e39)
  tri(shoulder,web[6],neck,0x26122b)
  tri(shoulder,wrist,p(.58,.43,.31),0xff7541)
  tri(wrist,blade,p(.57,.412,.28),0xf44333)
  for(const j of [2,4])tri(wrist,web[j],p(.62,.38,.29),0x230d1b)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 geo.setAttribute('wingPhase',new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage))
 const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{sec:{value:0}},
 vertexShader:`uniform float sec;attribute float wingPhase;varying vec3 ink;
 void main(){
  vec3 p=position;
  float k=abs(p.x),beat=sec*7.4+wingPhase;
  float wing=smoothstep(.195,1.47,k);
  p.y+=wing*(1.26*sin(beat-.69*k+p.z)-.46);
  p.x*=1.-.17*wing*abs(sin(beat));
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
  ink=mix(color,vec3(.29,.29,.41),.48*smoothstep(55.,242.,-mv.z));
  gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`varying vec3 ink;
 void main(){
  gl_FragColor=vec4(ink,1.);
  #include <colorspace_fragment>
 }`})
 const mesh=new T.InstancedMesh(geo,mat,limit)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
 return mesh
}
function trails(){
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(3600*3),3).setUsage(T.DynamicDrawUsage)
 const ink=new T.BufferAttribute(new Float32Array(3600*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setAttribute('color',ink)
 const mesh=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false}))
 mesh.frustumCulled=false
 // The transparent ends of the feathers double as a dim trail of sparks.
 const sparks=new T.Points(g,new T.ShaderMaterial({
  vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec4 fire;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   fire=color;
   gl_PointSize=clamp(344./max(1.,-p.z),2.,13.);
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying vec4 fire;void main(){
   float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(mix(fire.rgb,vec3(1.),exp(-6.*r)),fire.a*(1.-smoothstep(.05,1.,r)));
   #include <colorspace_fragment>
  }`
 }))
 sparks.frustumCulled=false
 let i=0
 function ray(x,y,z,a,b,c,r,g,b1,power){
  pos.setXYZ(i,x,y,z);ink.setXYZW(i++,r,g,b1,power)
  pos.setXYZ(i,a,b,c);ink.setXYZW(i++,r,g,b1,.012)
 }
 function commit(){
  g.setDrawRange(0,i)
  for(const a of [pos,ink]){a.clearUpdateRanges();if(i)a.addUpdateRange(0,i*a.itemSize);a.needsUpdate=true}
  i=0
 }
 return {mesh,sparks,ray,commit}
}

export function makeFlocks(scene,state){
 const root=new T.Group(),swarmMesh=swarm(fronts.length*46),stroke=trails()
 root.add(swarmMesh,stroke.mesh,stroke.sparks);scene.add(root)
 const dummy=new T.Object3D(),rng=random(637191),ray=stroke.ray
 const sites=fronts.map(q=>{
  const span=hypot(q.x,q.z+115),yaw=atan2(q.x,q.z+115)
  return {q,span,yaw,phase:rng(),lanes:Array.from({length:46},(_,i)=>({
   phase:rng(),a:rng()*TAU,h:rng(),r:rng(),size:i%7===0?1.29:.63+rng()*.46
  }))}
 })
 return (cam,w,t,view)=>{
  const war=state.modes.fronts
  root.visible=!!war&&w.outcome==='active'&&w.elapsed<day+64&&!view?.altar&&!(view?.talk>=0)
  if(!root.visible)return
  const lite=state.quality==='lite',pos=cam.position
  let n=0
  swarmMesh.material.uniforms.sec.value=t
  function demon(x,y,z,yaw,pitch,size,bank,tail,wingPhase){
   if(size<.03)return
   const dist=hypot(pos.x-x,pos.y-y,pos.z-z)
   size*=smooth((dist-6)/14)
   if(size<.03)return
   dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,bank,'YXZ')
   dummy.scale.setScalar(size);dummy.updateMatrix()
   swarmMesh.geometry.attributes.wingPhase.setX(n,wingPhase)
   swarmMesh.setMatrixAt(n++,dummy.matrix)
   if(tail){
    const d=size*tail
    ray(x,y,z,x-sin(yaw)*d,y+sin(pitch)*d+.2,z-cos(yaw)*d,1,.134,.04,.96)
    ray(x,y+.08,z,x-sin(yaw)*size,y+sin(pitch)*size+.12,z-cos(yaw)*size,1,.65,.13,.84)
   }
  }
  for(const {q,span,yaw,phase,lanes} of sites){
   const site=war.sites[q.i]
   if(!site||site.result==='saved'||!exists(w,q))continue
   const lost=site.result==='lost',defense=lost?0:site.guards.length/q.count
   const y0=q.y+(q.i===2?19:12),air=site.taint
   const waves=lite?3:5,row=lite?4:7
   const density=lost?0:clamp((total-site.spawn+site.enemies.length)/80)
   // Staggered wedges of attackers break through the eye of the rift.
   for(let j=0;j<waves*density;j++){
    const u=(phase+j/waves+t/(8+span*.043))%1
    for(let k=0;k<row;k++){
     const d=lanes[j*row+k],wing=Math.ceil(k/2),v=u-wing*.023-.013*d.phase
     if(v<0)continue
     const offset=(wing*(k%2?1:-1)*2.35+sin(t*.76+v*6+q.i)*4)*(.35+.76*smooth(v*5)-v*.34)
     const x=q.x*v+cos(yaw)*offset,z=-115+(q.z+115)*v-sin(yaw)*offset
     const h=7+9*d.h,y=59+(y0-59)*v+sin(v*Math.PI)*h+sin(t*2+d.a)*.55+d.r*3
     const pitch=atan2(59-y0-h*Math.PI*cos(v*Math.PI),span)
     demon(x,y,z,yaw,pitch,d.size*smooth(v*11)*smooth((1-v)*8),.13*sin(t+d.a),k===0||k===3?6:0,d.a)
    }
   }
   // The local garrison intercepts circling winged demons. With the final
   // defender gone the arrows fall silent and the surviving swarm descends.
   const orbit=lite?6:11
   for(let i=0;i<orbit;i++){
    const d=lanes[i+35],r=7+d.r*10,speed=.38+d.phase*.31
    const a=t*speed+d.a,flight=t/(4+d.h*1.8)+d.phase,beat=flight%1
    const firing=i<Math.ceil(orbit*defense*.66)
    const y=y0+4*d.h-4*air+sin(a*2+d.a)*3
    const x=q.x+r*sin(a),z=q.z+r*cos(a)
    const age=(beat-.54)*(4+d.h*1.8)
    const size=firing&&age>0?smooth((age-.9)/.67)+1-smooth(age/.23):1
    demon(x,y,z,a+Math.PI/2,.07,d.size*size,-.38,i%3===0?3:0,d.a)
    if(!firing||age<-1.08||age>.54)continue
    const goal=a-age*speed
    const gx=q.x+r*sin(goal),gy=y0+4*d.h-4*air+sin(goal*2+d.a)*3,gz=q.z+r*cos(goal)
    if(age<=0){
     for(let b=-1;b<=1;b++){
      const u=1+age/1.08,tail=max(0,u-.31)
      const sx=q.x+cos(d.a)*5+b*2.27,sz=q.z+sin(d.a)*5,sy=q.y+1.7
      const dx=gx-sx,dz=gz-sz,dy=gy-sy
      ray(sx+u*dx,sy+u*dy+u*(1-u)*7,sz+u*dz,sx+tail*dx,sy+tail*dy+tail*(1-tail)*7,sz+tail*dz,.41,.99,1,.96)
     }
    }else{
     for(let j=0;j<10;j++){
      const angle=d.a+j*2.4,l=age*9,dx=sin(angle),dy=cos(angle),dz=sin(angle*3)
      ray(gx+l*dx,gy+l*dy,gz+l*dz,gx+l*.29*dx,gy+l*.29*dy,gz+l*.29*dz,1,j%2?.35:.96,.21,1-age/.54)
     }
    }
   }
  }
  swarmMesh.count=n;swarmMesh.instanceMatrix.needsUpdate=true
  swarmMesh.geometry.attributes.wingPhase.needsUpdate=true;stroke.commit()
 }
}
