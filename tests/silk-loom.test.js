import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanSilk,defaults,inks,styles} from '../src/silk-loom.js'
import {flyingBlade,travel} from '../src/travel.js'
import * as T from 'three'

test('Legacy and malformed flight settings are bounded without changing a save',()=>{
 assert.deepEqual(cleanSilk(),defaults)
 const s={style:-4,color:'not ink',enabled:false,length:300,opacity:-15}
 assert.deepEqual(cleanSilk(s),{...defaults,enabled:false,length:16,opacity:5})
 assert.equal(s.length,300)
 assert.equal(cleanSilk({color:'#aABC42'}).color,'#aabc42')
})
test('A preview or saved trail alone does not grant a sword seal',()=>{
 for(const qualified of [undefined,false,'true']){
  const group=new T.Group()
  const trek=travel({}, {group}, {modes:{sword:{qualified,silk:defaults}}},{})
  assert.equal(trek.action('sword'),false)
  assert.equal(trek.air,false)
 }
})
test('Styles change the live mesh and concentration, hiding does not hide the sword',()=>{
 const q=flyingBlade(),colors=q.silk.geometry.attributes.color
 const mesh=q.silk.geometry.attributes.position,sections=new Set()
 for(let style=0;style<styles.length;style++){
  q.step(3,1,{...defaults,style,color:inks[style][1],opacity:67})
  assert.equal(q.silk.material.opacity,.67)
  assert(mesh.array.every(Number.isFinite)&&colors.array.every(Number.isFinite))
  sections.add(mesh.array.slice(0,200).join())
 }
 assert.equal(sections.size,styles.length)
 q.step(2,1,{enabled:false})
 assert.equal(q.silk.visible,false)
 assert.equal(q.group.visible,true)
})
test('Trail grows with speed, follows turns and clears stale positions after a jump',()=>{
 const q=flyingBlade(),p=q.silk.geometry.attributes.position,tip=52*5+2
 q.step(1,0,{length:12});const hover=p.getZ(tip)
 q.step(1,1,{length:12});assert(p.getZ(tip)>hover+4)
 for(let i=0;i<70;i++){
  q.group.position.x=i*.27;q.step(1+i*.017,1,{length:7},true)
 }
 assert(p.getX(tip)<-5)
 q.group.position.x=300;q.step(2.2,1,{length:7},true)
 assert(Math.abs(p.getX(tip))<1)
})
