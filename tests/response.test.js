import test from 'node:test'
import assert from 'node:assert/strict'
import {respond,verses,duet} from '../src/response.js'
import {countVoice} from '../src/muse-score.js'
const input=[0,4,-1,3,6,-1,2,5]
test('Eight-step response keeps each sung note and its rests reversible',()=>{
 assert.deepEqual(respond(input,0),[5,2,-1,6,3,-1,4,0])
 assert.deepEqual(respond(input,1),[6,2,-1,3,0,-1,4,1])
 for(let k of [0,1])assert.deepEqual(respond(respond(input,k),k),input)
 let n=input
 for(let j=0;j<4;j++)n=respond(n,2)
 assert.deepEqual(n,input)
})
test('Split the flight melody into eight cells, ignoring silent bars and drum-only bars',()=>{
 const a=[{notes:[...Array(8).fill(0),...Array(8).fill(1<<21),33,4096,1<<20],name:'风',beat:96}]
 const before=JSON.stringify(a)
 const parts=verses(a)
 assert.equal(parts.length,2)
 assert.deepEqual(parts[0],{notes:[5,5,6,-1,-1,-1,-1,-1],name:'风',line:3,beat:96})
 assert.equal(JSON.stringify(a),before)
})
test('A response can travel to the music room with exactly one bar for each solo',()=>{
 for(let i=0;i<3;i++){
  const song=duet(input,i,84)
  assert.equal(song.notes.length,32)
  assert.ok(song.notes.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1<<21))
  assert.equal(countVoice(song.notes.slice(0,8),0),6)
  assert.equal(countVoice(song.notes.slice(8,16),1),6)
  assert.equal(song.notes.at(-1),0)
 }
})
