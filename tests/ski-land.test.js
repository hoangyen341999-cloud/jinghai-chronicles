import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {height,bend,base,shoulder,courseLayout} from '../src/course-route.js'
import {snowHeight,snowBlocks} from '../src/ski-land-track.js'
import {alpineLights} from '../src/ski-land-light.js'

test('Snow banks stay outside both lines of every ski course',()=>{
 const track=courseLayout('ski',3,true)
 for(let d=0;d<=track.length;d+=2.5){
  for(const f of [-1,-.78,-.5,-.24,0,.35,.75,1]){
   const x=bend(d,true)+f*shoulder(d,true)
   assert.equal(snowHeight(x,d),height(x,d,true))
  }
 }
 for(const {x,d} of track.pads)assert.equal(snowHeight(x,d),height(x,d,true))
})

test('Only the visible neighbourhood is built. Expired geometry is released once, shared materials stay alive',()=>{
 const stage=new T.Group(),material=new T.MeshBasicMaterial()
 let created=0,released=0
 const live=()=>assert.fail('live material disposed')
 material.addEventListener('dispose',live)
 const show=snowBlocks(stage,3200,(group,start,end)=>{
  created++
  group.userData={start,end}
  const geo=new T.BufferGeometry()
  geo.addEventListener('dispose',()=>released++)
  group.add(new T.Mesh(geo,material))
 })
 for(const d of [0,65,194,997,1582,2400,3199,3200,0]){
  show(d)
  assert.ok(stage.children.length<=6)
  assert.ok(stage.children.some(({userData:u})=>u.start<=d&&d<u.end))
  assert.equal(created-released,stage.children.length)
  const before=created
  show(d)
  assert.equal(created,before)
 }
 assert.ok(released>0)
 material.removeEventListener('dispose',live)
 material.dispose()
})

test('Distance drives cloud sea, sunset and aurora. Both mountain layers stay ahead of the skier across the full descent',()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
 scene.fog=new T.FogExp2()
 const peaks=new T.Group(),dome={material:{uniforms:{}}},track=courseLayout('ski',3,true)
 scene.add(peaks,sun,sky)
 const light=alpineLights({scene,sun,sky,dome,state:{quality:'high'}},peaks,track)
 const {lightDir,dusk,dark,cloudSea}=light.uniforms
 for(const lap of [1,2]){
  track.lap=lap
  const previous=new T.Vector3()
  for(let z=0;z<=track.length;z+=5){
   light.step(z*.1,{x:bend(z,true),z})
   assert.ok(Math.abs(lightDir.value.length()-1)<1e-6)
   if(z>0)assert.ok(previous.distanceTo(lightDir.value)<.1)
   previous.copy(lightDir.value)
   assert.equal(Math.sign(lightDir.value.x),lap===1?-1:1)
   assert.ok(Math.abs(peaks.position.z+z)<17)
   assert.ok(Math.abs(peaks.position.y-base(z))<11)
   assert.ok(scene.fog.density>0&&sky.intensity>0&&sun.intensity>0)
   if(z===1130)assert.equal(cloudSea.value,1)
   if(z===2150)assert.ok(dusk.value>=1)
   if(z>=2540)assert.equal(dark.value,1)
  }
 }
})
