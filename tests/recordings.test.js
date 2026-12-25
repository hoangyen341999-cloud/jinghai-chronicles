import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seam,trackFor,director,splice} from '../src/recordings.js'
test('seven orchestral recordings are present with distinct headers and long loop regions',()=>{
 const songs=new Set()
 for(const [key,[seconds,fade]] of Object.entries(seam)){
  const source=readFileSync('score/'+key+'.mp3')
  assert.ok(source.length>=(seconds+fade)*24000)
  assert.ok(seconds>42&&fade>.8)
  songs.add(source.subarray(12000,12500).toString('base64'))
 }
 assert.equal(songs.size,7)
})
test('scene, altitude, mounted traversal, night, meditation and battle select appropriate recordings',()=>{
 for(const [key,states] of Object.entries({
  tide:[{mode:'title'},{mode:'studio'},{mode:'world'}],
  sky:[{altar:true},{court:true},{flight:true},{idle:'nine'},{idle:'ride'}],
  depth:[{submerged:true,flight:true},{idle:'mushroom',night:true}],
  moon:[{night:true},{idle:'treeWood'},{idle:'rest',quiet:'flute'},{mode:'ritual'},{idle:'front',fallen:true},{lost:true}],
  rush:[{mode:'show'},{ride:'horse',night:true},{idle:'course'}],
  army:[{idle:'front',night:true},{mode:'sword'},{mode:'archery'},{mode:'ward'}],
  doom:[{idle:'abyss'},{idle:'rampart',altar:true}],
  '':[{idle:'rest',quiet:'rain'},{idle:'rest',quiet:'sea'},{idle:'choir'},{mode:'music'}]
 }))for(const state of states)assert.equal(trackFor(state),key,JSON.stringify(state))
})
test('do not restart music on a brief hop or at the waterline, prioritize a deliberate combat entry',()=>{
 const tick=director()
 for(let n=0;n<10;n++){
  assert.equal(tick({mode:'world',flight:true},.4),'tide')
  assert.equal(tick({mode:'world',submerged:true},.6),'tide')
 }
 assert.equal(tick({mode:'world',submerged:true},.5),'depth')
 assert.equal(tick({mode:'world',idle:'front'},.2),'army')
 assert.equal(tick({mode:'music'},.01),'')
})
test('seam rejection leaves bad recordings untouched',()=>{
 assert.throws(()=>splice({sampleRate:44100,length:21},'tide'),/长度不足/)
})
