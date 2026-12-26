// Exhaust the endings without substituting this for a playthrough.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {fresh} from '../src/memory.js'
import {islands} from '../src/atlas.js'
import {melody} from '../src/letters.js'
import {chooseRoad} from '../src/story-road.js'
import {bridgeLight} from '../src/story-lamp.js'
import {returnLamp,storyPage} from '../src/story.js'

test('云起 · 五个承诺的 32 种答法在尾声、灯色与回音中均能分辨',()=>{
 const endings=new Set(),light=new Set(),songs=new Set()
 const scene=new Group(),s=fresh()
 chooseRoad(s,'peace')
 const animate=bridgeLight(scene,s),lamp=scene.children[0]
 animate(false,0)
 assert.equal(lamp.visible,false)
 for(let bits=0;bits<32;bits++){
  for(const [i,{id}] of islands.entries())s.trip[id]={n:(bits>>i)&1,done:true}
  assert.equal(returnLamp(s),bits===0)
  animate(true,2)
  assert.equal(lamp.visible,true)
  light.add(lamp.children.slice(-5).map(g=>g.material.color.getHexString()).join('-'))
  const {html}=storyPage(s,{lantern:{src:'light'}})
  const prose=html.match(/<h3>人间有灯<\/h3><p>(.*?)<\/p>/)?.[1]
  assert.ok(prose)
  assert(!prose.includes('undefined'))
  endings.add(prose)
  songs.add(melody(s).notes.join(','))
 }
 assert.deepEqual([endings.size,light.size,songs.size],[32,32,32])
})
