import * as T from 'three'
import {random,clamp,smooth,TAU} from './atlas.js'
import {Batch} from './craft.js'
const {sin,cos,min,max,pow,PI}=Math
const glow={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}
const up=new T.Vector3(0,1,0)

// One draw call for the veins of the thunder cage. Two levels of smaller
// discharges branch away from a hot core. Their roots lie in the lethal annulus.
function lightning(scene,aura){
 const bolts=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(glow),640)
 bolts.frustumCulled=false;scene.add(bolts)
 const tr=new T.Object3D(),dir=new T.Vector3(),c=new T.Color()
 const star=aura(scene,0,0,0,6,0xdaaaff,.83)
 const rift=new T.PointLight(0xc661ff,9,11,1.48);scene.add(rift)
 let index=0
 function segment(x0,y0,z0,x1,y1,z1,r,color){
  dir.set(x1-x0,y1-y0,z1-z0)
  tr.position.set((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5)
  tr.scale.set(r,dir.length()*.61,r)
  tr.quaternion.setFromUnitVectors(up,dir.normalize())
  tr.updateMatrix()
  bolts.setMatrixAt(index,tr.matrix);bolts.setColorAt(index++,c.setHex(color))
 }
 return (h,wind,blast,t,still)=>{
  const on=h?.kind==='thunder'&&!h.parried
  bolts.visible=star.visible=rift.visible=on
  if(!on)return
  const randomize=random(still?803:803+Math.floor(t*12))
  const q=h.forms[0],r0=h.forms[1].r,amount=h.fired?blast:.22+.4*wind
  star.position.set(q.x,h.fired?.63:3.8-2.86*wind,q.z);star.material.opacity=amount
  rift.position.copy(star.position);rift.intensity=33*amount
  index=0
  for(let i=0;i<13;i++){
   const a=i*TAU/12+t*.31,d=i===0?0:r0-.72
   const x=q.x+d*cos(a),z=q.z+d*sin(a)
   let ax=x,ay=h.fired?.12:2.92-2.51*wind,az=z
   for(let j=1;j<=13;j++){
    const k=j/13,r=(.35+.7*k)
    const bx=x+(randomize()-.5)*r*2.27-d*cos(a)*k*k
    const by=ay+.91+(randomize()-.5)*.68
    const bz=z+(randomize()-.5)*r*1.66-d*sin(a)*k*k
    const width=(i===0?.174:.085)*amount
    segment(ax,ay,az,bx,by,bz,width*3.82,0x8523e9)
    segment(ax,ay,az,bx,by,bz,width,0xffedf8)
    if(randomize()<.32)segment(ax,ay,az,ax+(randomize()-.5)*1.75,ay-.79,az+randomize()*.66,width*.61,0xed95ff)
    ax=bx;ay=by;az=bz
   }
  }
  bolts.count=index;bolts.instanceMatrix.needsUpdate=true;bolts.instanceColor.needsUpdate=true
  bolts.material.opacity=min(1,amount*1.47)
 }
}

// Six hooked blades move in on the exact axes marked on the floor.
function wheel(scene){
 const batch=new Batch()
 const path=[[0,0],[.42,.95],[.55,2.12],[.31,2.75],[-.03,3.68],[-.7,2.16],[-.49,1.46],[.22,2.10]]
 const point=(a,z=0)=>[a[0],a[1],z]
 for(let side of [-1,1]){
  for(let j=0;j<path.length-1;j++){
   const a=point(path[j]),b=point(path[(j+1)%7])
   const o=point(path[7],side*.236)
   batch.tile(a,b,o,o,[0xffae62,0xac2245,0x602566,0xfa3667,0xff944c,0x630a35,0xe47353][j])
   batch.rod(a,b,.039,.039,j<4?0xffecaa:0xff6031,4)
  }
 }
 batch.rod([0,1.33,0],[0,4.68,0],.139,.084,0x671e46,6)
 batch.rod([-.98,2.83,0],[.91,2.83,0],.13,.15,0xff9039,6)
 for(const x of [-1,1])batch.rod([.8*x,2.83,0],[1.17*x,2.23,0],.165,.01,0xff9a3d,5)
 batch.ball(0,2.83,0,.28,.32,.26,0xffdf8b,9,6)
 const model=batch.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}))
 const blades=new T.InstancedMesh(model.geometry,model.material,6)
 blades.frustumCulled=false;scene.add(blades)
 const light=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...glow,color:0xff2844}),6)
 light.frustumCulled=false;scene.add(light)
 const tr=new T.Object3D()
 return (h,wind,blast,t)=>{
  blades.visible=light.visible=h?.kind==='wheel'&&!h.parried
  if(!blades.visible)return
  const k=pow(wind,4)
  for(let i=0;i<6;i++){
   const q=h.forms[i%3],a=q.a+PI*.5+(i<3?0:PI)
   const r=4.18-1.1*k-1.01*(h.fired?1-blast:0)
   const x=q.x+r*cos(a),z=q.z+r*sin(a),y=h.fired?-.43:1.78-1.62*k+.17*sin(i+t*4)
   tr.position.set(x,y,z)
   tr.rotation.set(0,-a,.58-.42*k,'YXZ')
   tr.scale.setScalar((h.fired?blast:smooth(wind*2.71))*.74);tr.updateMatrix()
   blades.setMatrixAt(i,tr.matrix)
   tr.position.set(x,1.4+y,z)
   tr.scale.set(.138,2.7,.14)
   tr.updateMatrix();light.setMatrixAt(i,tr.matrix)
  }
  light.material.opacity=h.fired?blast:.77*wind
  blades.instanceMatrix.needsUpdate=light.instanceMatrix.needsUpdate=true
 }
}
export function newOmens(scene,aura,still){
 const storm=lightning(scene,aura),knives=wheel(scene)
 return (h,wind,blast,t)=>{
  storm(h,wind,blast,t,still)
  knives(h,wind,blast,t)
 }
}

// Collect vertices from the equipped character once at the moment of impact.
// Coloured fragments follow the actual silhouette, then rise around a soul ember.
export function depart(scene,group,aura,still){
 const n=860,rng=random(443),arr=new Float32Array(n*3)
 const geom=new T.BufferGeometry()
 const attr=new T.BufferAttribute(arr,3)
 geom.setAttribute('position',attr)
 const data=Array.from({length:n},()=>({a:rng()*TAU,d:rng(),e:rng(),seed:rng(),p:new T.Vector3()}))
 const colors=new Float32Array(n*3),c=new T.Color()
 for(let i=0;i<n;i++)c.setHex([0xffffff,0x92edff,0xffdbb4,0x49ffda][i%4]).toArray(colors,i*3)
 geom.setAttribute('color',new T.BufferAttribute(colors,3))
 const sparks=new T.Points(geom,new T.PointsMaterial({...glow,vertexColors:true,size:.054}))
 sparks.frustumCulled=false;scene.add(sparks);sparks.visible=false
 const soul=aura(scene,0,0,0,2.3,0x69fff5,.91)
 const seed=aura(scene,0,0,0,.9,0xfff6c7,1.84)
 soul.visible=seed.visible=false
 const ring=new T.Mesh(new T.TorusGeometry(1,.018,6,96),new T.MeshBasicMaterial({...glow,color:0x89fff4}))
 ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring)
 let ready=false
 function sample(){
  const cloud=[]
  group.updateWorldMatrix(true,true)
  group.traverseVisible(mesh=>{
   const a=mesh.geometry?.attributes?.position
   if(!a||!mesh.isMesh||!a.count)return
   const count=Math.min(68,Math.floor(Math.sqrt(a.count)))
   for(let j=0;j<count;j++){
    const v=new T.Vector3().fromBufferAttribute(a,Math.floor(a.count*rng()))
    cloud.push(v.applyMatrix4(mesh.matrixWorld))
   }
  })
  if(cloud.length)for(const s of data)s.p.copy(cloud[Math.floor(cloud.length*rng())])
  ready=true
 }
 return g=>{
  if(g.end!=='loss')return
  if(!ready)sample()
  const t=g.dispersal,k=clamp(t/1.48)
  const up=1.02+1.6*k
  group.visible=t<.16
  soul.visible=seed.visible=sparks.visible=true
  soul.position.set(g.x,up,g.z);seed.position.copy(soul.position)
  soul.scale.setScalar(2.5+.83*sin(k*PI));seed.scale.setScalar(1.35+1.21*(1-k)**3)
  ring.visible=k<.75
  ring.position.set(g.x,.224+.44*k,g.z)
  ring.scale.setScalar(1+4.2*k)
  ring.material.opacity=(1-k)**3
  sparks.material.opacity=.97-.55*k
  for(let i=0;i<n;i++){
   const {a,d,e,seed,p}=data[i],j=i*3
   const f=still?.37*k:clamp((k-.052)*(1.72-.68*seed))
   const phase=a+f*d*4.46,r=.064+f*(.41+1.72*e)
   arr[j]=p.x+sin(phase)*r
   arr[j+1]=p.y+f*(1.21+3.91*seed)
   arr[j+2]=p.z+cos(phase)*r
  }
  attr.needsUpdate=true
 }
}
