import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {guardian} from '../src/abyss-guardian.js'
import {disposeTree} from '../src/craft.js'

function aura(root,x,y,z,size,color,opacity){
 const s=new T.Sprite(new T.SpriteMaterial({color,opacity}))
 s.position.set(x,y,z)
 s.scale.setScalar(size)
 root.add(s)
 return s
}

test('镇妖窟 · 四位守将各有造型，可反复切换，蓄力、受击和降伏不产生无效顶点',()=>{
 const scene=new T.Scene(),tick=guardian(scene,aura)
 const names=['烬麟','玄霜螭','雷翎鸾','蚀月魇']
 const silhouettes=new Set(),geometries=new Set(),lights=[]
 let t=0
 for(const boss of [0,1,2,3,0,3,1,2]){
  const g={boss,phase:0,tier:1,hazard:null,flash:0,x:0,done:''}
  tick(g,t+=.2,true)
  const active=scene.children.filter(o=>o.visible)
  assert.equal(active.length,1)
  assert.equal(active[0].name,'镇妖窟 · '+names[boss])
  let triangles=0,lamps=0
  active[0].traverseVisible(o=>{
   if(o.isLight)lamps++
   if(!o.isMesh)return
   const geo=o.geometry
   triangles+=geo.index.count/3
   if(geometries.has(geo))return
   geometries.add(geo)
   for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
   assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
  })
  silhouettes.add(triangles)
  lights.push(lamps)
  const read=()=>{
   scene.updateMatrixWorld(true)
   let pose=[]
   active[0].traverse(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    pose.push(...o.matrixWorld.elements)
   })
   return pose
  }
  const initial=read()
  g.hazard={age:1,wind:1.2,kind:'claw',fired:false}
  g.x=5.5;g.tier=4;g.phase=2
  tick(g,t+=.9,false)
  assert.notDeepEqual(read(),initial)
  g.hazard.fired=true;g.hazard.age=1.4;g.flash=.12;g.stagger=3
  tick(g,t+=.2,false)
  assert.ok(active[0].position.y<0)
  g.hazard=null;g.flash=0;g.stagger=0;g.done='win'
  tick(g,t+=.1,false);const release=read()
  tick(g,t+=1,false)
  assert.notDeepEqual(read(),release)
  assert.ok(active[0].visible)
 }
 assert.equal(scene.children.length,4)
 assert.equal(silhouettes.size,4)
 assert.ok(lights.every(n=>n===1))
 let disposed=0
 for(const geo of geometries)geo.addEventListener('dispose',()=>disposed++)
 disposeTree(scene)
 assert.equal(disposed,geometries.size)
})

