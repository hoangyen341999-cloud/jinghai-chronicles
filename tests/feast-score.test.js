import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arranger,overture,treasures,capacity,beats,restoreNotes} from '../src/feast-score.js'
import {names,shades,petal} from '../src/feast-petal.js'
import {names as originals} from '../src/pyrography.js'
const note=(i=0,b=0,x=.5)=>({i,b,x,y:.28,c:2})
test('Partially imported shows retain valid notes within score limits',()=>{
 const many=[null,note(-1),note(12),note(1,16),note(2,1,'0.3'),note(3,15),...Array(120).fill(note())]
 assert.deepEqual(restoreNotes(many,names.length),[note(3,15),note(),note(),note(),note()])
 assert.deepEqual(restoreNotes(undefined,names.length),[])
})
test('Original save data remains live during edits, undo and redo',()=>{
 const a=note(1,9),b=note(4,2),score=[a,b],editor=arranger(score)
 assert(editor.undo());assert.deepEqual(score,[a])
 assert(editor.undo());assert.deepEqual(score,[])
 assert.equal(editor.undo(),false)
 assert(editor.redo());assert(editor.redo());assert.deepEqual(score,[a,b])
 assert(editor.update(a,{x:.82,b:10}));assert.deepEqual(score,[note(1,10,.82),b])
 assert.deepEqual(a,note(1,9))
 assert(editor.undo());assert.deepEqual(score,[a,b])
 assert(editor.remove(b));assert.deepEqual(score,[a])
 assert.equal(editor.redo(),false)
})
test('Four flowers per beat, no silent overwrites, atomic copy and clear',()=>{
 const first=note(2,4),score=[first],edit=arranger(score)
 for(let j=0;j<capacity;j++)assert(edit.add(note(0,j)))
 assert.equal(edit.add(note()),false);assert.deepEqual(score[0],first)
 assert.equal(edit.copy(0,0),false);assert.equal(edit.copy(7,2),false)
 assert(edit.copy(0,2))
 assert.equal(edit.at(2).length,4)
 assert.deepEqual(edit.at(2).map(p=>p.b),[0,1,2,3])
 assert(edit.clear(2));assert.equal(edit.at(2).length,0)
 assert(edit.undo());assert(edit.undo());assert.deepEqual(edit.at(2),[first])
 assert.equal(edit.borrow(overture(false)),false)
})
test('Demo is separate, dragon unlock is honoured and treasure order survives',()=>{
 const score=[],edit=arranger(score)
 for(const dragon of [false,true]){
  const preview=overture(dragon)
  assert.equal(new Set(preview.map(p=>p.i)).size,beats)
  assert.equal(preview.some(p=>p.b===9),dragon)
  assert(edit.borrow(preview));assert(edit.update(score[0],{x:.22}))
  assert.notEqual(score[0].x,preview[0].x)
  assert(edit.undo());assert(edit.undo());assert.deepEqual(score,[])
 }
 const order=[9,2,5,6,7,1,4,0,8]
 assert.deepEqual(treasures(order).slice(0,9).map(p=>p.b),order)
})
test('New shell trajectories have finite coordinates, bounded counts and distinct colours',()=>{
 assert.equal(names.length,16);assert.equal(names.length,shades.length)
 assert.deepEqual(names.slice(0,10),originals)
 for(let b=10;b<names.length;b++){
  const points=[]
  petal(b,(x,y,color,delay=0,size=1)=>{
   assert(Number.isFinite(x)&&Math.abs(x)<1.5)
   assert(Number.isFinite(y)&&Math.abs(y)<1.5)
   assert(delay>=0&&delay<=1);assert(size>0)
   assert.match(color,/^#[0-9a-f]{6}$/i)
   points.push(color)
  })
  assert(points.length>100&&points.length<520)
  assert(new Set(points).size>=2)
 }
})
