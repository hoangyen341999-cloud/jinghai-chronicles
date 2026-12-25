import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,cos,sin}=Math
export const tau=PI*2
export const sides=[-1,1]
export const fanout=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n*tau,i))
export const series=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const orbit=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z]
export const mat=(color,metalness=.25,roughness=.32,other={})=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...other})
export function item(parent,geo,material,x=0,y=0,z=0){
 const m=new T.Mesh(geo,material)
 m.position.set(x,y,z);parent.add(m)
 return m
}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export function gem(g,m,x,y,z,w,h=w,d=w,n=24){
 const mesh=item(g,new T.SphereGeometry(1,n,Math.max(8,n/2)),m,x,y,z)
 mesh.scale.set(w,h,d);return mesh
}
export function slab(g,m,x,y,z,w,h,d,b=.02){
 return item(g,b?new RoundedBoxGeometry(w,h,d,2,b):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function ring(g,m,x,y,z,r,w,n=80){
 return item(g,new T.TorusGeometry(r,w,8,n),m,x,y,z)
}
export function bar(g,m,start,end,a,b=a,n=24){
 const A=new T.Vector3(...start),B=new T.Vector3(...end)
 const q=item(g,new T.CylinderGeometry(b,a,A.distanceTo(B),n),m)
 q.position.lerpVectors(A,B,.5)
 q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())
 return q
}
export function wire(g,m,points,w,loop=false,n=points.length*4){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop)
 return item(g,new T.TubeGeometry(path,n,w,6,loop),m)
}
export function seal(g,m,points,d,b=.009){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelSegments:3,bevelSize:b,bevelThickness:b,curveSegments:8})
 geo.translate(0,0,-d/2)
 return item(g,geo,m)
}
// Parametric surfaces preserve a continuous normal across engraving and fabric.
export function weave(g,m,fn,u=32,v=16){
 const xyz=[],uv=[],ix=[]
 for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
  xyz.push(...fn(i/u,j/v));uv.push(i/u,j/v)
  const a=j*(u+1)+i
  if(i&&j)ix.push(a-u-2,a-u-1,a,a-u-2,a,a-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 return item(g,geo,m)
}
export function alloys(){
 return {
  gold:mat(0xffcb73,.76,.24),light:mat(0xffedba,.59,.2),bronze:mat(0xb56831,.76,.34),
  silver:mat(0xd6ecfc,.74,.25),black:mat(0x0d202b,.38,.45),silk:mat(0xf8efcf,.16,.38),
  cord:mat(0xc53428,.16,.44),lapis:mat(0x193258,.44,.29),
  jade:mat(0x23a495,.21,.19,{emissive:0x012e27}),enamel:mat(0x005867,.31,.21),
  jewel:mat(0xff6734,.18,.23,{emissive:0x7e1f04})
 }
}
export function star(g,m,x,y,z,r,count=8,inner=.34){
 const t=seal(g,m,fanout(count*2,(a,i)=>[r*cos(a)*(i%2?inner:1),r*sin(a)*(i%2?inner:1)]),.012,r*.04)
 t.position.set(x,y,z);return t
}
export function knot(g,a,x,y,z,w=1){
 const q=group(g,x,y,z);q.scale.setScalar(w)
 for(let s of sides){
  wire(q,a.cord,[[0,.08,0],[s*.134,.142,.003],[s*.212,.053,0],[s*.091,.024,.012],[0,-.083,.012]],.024)
  wire(q,a.gold,[[0,.129,.022],[s*.077,.056,.048],[0,-.019,.039]],.015)
 }
 gem(q,a.jade,0,.047,.061,.042)
 bar(q,a.gold,[0,-.098,.01],[0,-.169,.022],.065)
 for(let i=-5;i<=5;i++){
  const dy=-.52+.024*sin(i*5.31)
  wire(q,i%3?a.cord:a.jewel,[[i*.007,-.153,.04],[i*.011+.012,-.276,.082],[i*.016+.066,dy,.129]],.012,false,7)
 }
}
// Consolidate immobile components, retaining the independent lid, latch,
// treasure and socket so that the camera can reveal the real hollow box.
export function fuse(root){
 const groups=new Map()
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert()
 root.traverse(o=>{
  if(!o.isMesh)return
  if(!groups.has(o.material))groups.set(o.material,[])
  groups.get(o.material).push(o)
 })
 for(const [material,parts] of groups){
  if(parts.length<3)continue
  const shapes=parts.map(o=>{
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
   o.removeFromParent();o.geometry.dispose()
   return geo
  })
  const geo=mergeGeometries(shapes)
  for(let s of shapes)s.dispose()
  item(root,geo,material)
 }
 return root
}
