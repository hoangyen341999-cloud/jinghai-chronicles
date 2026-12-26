import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {bakeCourt} from '../src/courtyard-light.js'
import {projectedMirror} from '../src/lake-light.js'

test('the courtyard field separates light, occlusion and the sun footprint',()=>{
 const buildings={walklights:[],schoolBlockers:[]}
 const field=bakeCourt(buildings,[{x:15,z:14,h:7,r:.62}],[[0,9.4,30]])
 const {data,width,height}=field.image
 const at=(x,z,c)=>data[(Math.floor((z+96)*height/176)*width+Math.floor((x+80)*width/160))*4+c]
 assert.ok(at(2.83,24.49,0)>at(0,24.49,0))
 assert.ok(at(2.83,24.49,1)>at(0,24.49,1))
 assert.ok(at(0,30,2)>at(0,37,2))
 assert.ok(at(10,18.4,3)>at(15,14,3))
 assert.ok(at(15,14,0)>at(15,14,3))
 field.dispose()
})

test('the projected pass excludes the back of wet slate, restores state and frees lite targets',()=>{
 const dome=new T.Group(),water=new T.Group(),camera=new T.PerspectiveCamera(52,1.5,.086,440)
 camera.position.set(0,8.6,37);camera.lookAt(0,7,30);camera.updateMatrixWorld()
 dome.position.copy(camera.position)
 let target=null,disposed=false,passes=0
 const renderer={
  shadowMap:{needsUpdate:true},
  getRenderTarget:()=>target,
  setRenderTarget:t=>{target=t},
  render(_,cam){
   assert.equal(water.visible,false)
   assert.equal(renderer.shadowMap.needsUpdate,false)
   assert.deepEqual(dome.position,cam.position)
   const z=y=>new T.Vector3(0,y,30).project(cam).z
   assert.ok(z(6.2)<-1,'back face must be outside the mirror frustum')
   assert.ok(z(9)>-1&&z(9)<1,'lantern must be inside the mirror frustum')
   target.addEventListener('dispose',()=>{disposed=true})
   passes++
  }
 }
 const mirror=projectedMirror(renderer,new T.Scene(),{water,dome})
 mirror.draw(camera,1,{quality:'high'},1,6.195)
 assert.equal(passes,1)
 assert.equal(target,null)
 assert.equal(renderer.shadowMap.needsUpdate,true)
 assert.equal(water.visible,true)
 assert.deepEqual(dome.position,camera.position)
 assert.ok(mirror.shared.mirrorTexture.value)
 mirror.draw(camera,1.014,{quality:'high'},1,6.195)
 assert.equal(passes,1)
 mirror.draw(camera,1.024,{quality:'lite'},1,6.195)
 assert.equal(mirror.shared.mirrorStrength.value,0)
 assert.equal(mirror.shared.mirrorTexture.value,null)
 assert.ok(disposed)
 mirror.dispose()
})
