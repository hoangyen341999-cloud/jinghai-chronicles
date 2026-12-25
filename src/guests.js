import * as T from 'three'
import {stroke} from './whale-motion.js'
import {Batch,shade,gold,lantern} from './craft.js'
import {islands,dist} from './atlas.js'
const {cos,sin}=Math
export function guests(scene,state,whale){
 const group=new T.Group();scene.add(group)
 const passing=whale.group.clone()
 passing.scale.setScalar(.88);group.add(passing)
 let arch=new Batch()
 for(let i=0;i<5;i++){
  const x=-2.9+i*1.45
  arch.pole(x,2.47,63,3,.059,shade,.049)
  arch.pole(x,5.47,63,.16,.095,gold,.006)
 }
 const posts=arch.mesh();group.add(posts)
 const tokens=islands.map((a,i)=>{
  const b=new Batch(),x=-2.9+1.45*i
  lantern(b,0,0,0,1.4)
  let g=b.mesh()
  g.material.emissive.set(a.color);g.material.emissiveIntensity=.54
  g.position.set(x,4.56,63);group.add(g)
  return g
 })
 return (p,t)=>{
  passing.visible=dist(p,islands[0])<38
  if(passing.visible){
   const a=t*.078
   passing.position.set(islands[0].x+4+cos(a)*16,11.4+2.74*sin(1.89*a),islands[0].z-16+sin(a)*8.1)
   passing.rotation.set(.044*sin(.43*t),Math.atan2(8.1*cos(a),16*sin(a)),-.112*cos(1.89*a),'YZX')
   stroke(passing,t,0,1.3)
  }
  islands.forEach((a,i)=>{
   const q=state.trip?.[a.id]
   tokens[i].visible=!!q?.done
   tokens[i].position.y=4.82+.12*cos(t*1.35+i)
  })
  posts.visible=tokens.some(a=>a.visible)
 }
}
