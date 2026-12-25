import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unstack,countVoice} from '../src/muse-score.js'
test('听潮阁 · 空白、单音、已经分拍的旋律保持不动',()=>{
 for(const notes of [[0,0],[1,0],[3,1]])assert.equal(unstack(notes,0),null)
})
test('听潮阁 · 在末格拆分和音时，另一位的音与原稿保留',()=>{
 const chord=7<<7,a=[1,2,0,4|chord]
 const result=unstack(a,1)
 assert.equal(result.at,1)
 assert.deepEqual(a,[1,2,0,4|chord]);assert.deepEqual(result.notes,[1,130,256,516])
 assert.equal(countVoice(result.notes,1),3)
})

