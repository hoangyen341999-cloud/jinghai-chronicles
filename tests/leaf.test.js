import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {underTree,changeLeaf} from '../src/leaf-memory.js'
import {archive,fresh} from '../src/memory.js'

test('未标日期的旧信、同一毫秒保存和系统时钟回拨都不会覆盖别的叶子',()=>{
 const s=fresh(),save=()=>true
 s.wish='旧信'
 for(const [n,at] of [[1,200],[2,200],[3,123]])assert.ok(changeLeaf(s,null,String(n),save,at))
 assert.deepEqual(underTree(s).map(v=>v.at),[202,201,200,0])
 assert.ok(changeLeaf(s,201,'春日',save))
 assert.deepEqual(underTree(s).map(v=>v.ink),['3','春日','1','旧信'])
 assert.ok(changeLeaf(s,201,null,save))
 assert.ok(changeLeaf(s,202,null,save))
 assert.equal(s.wish,'1')
 assert.ok(changeLeaf(s,200,null,save))
 assert.deepEqual(underTree(s),[{at:0,ink:'旧信'}])
 assert.ok(changeLeaf(s,0,null,save))
 assert.deepEqual(underTree(s),[])
})
test('写入失败、删除失败、未选定及空信都不丢失已有记录',()=>{
 const s=fresh(),save=()=>true
 changeLeaf(s,null,'风',save,32)
 changeLeaf(s,null,'露',save,33)
 const before=JSON.stringify(s)
 for(const edit of [[32,'新风',()=>false],[null,'霜',()=>false],[33,null,()=>{throw Error()}],[32,null,()=>false],[30,null,save],[null,' ',save],[33,'叶'.repeat(681),save]]){
  assert.equal(changeLeaf(s,...edit),false)
  assert.equal(JSON.stringify(s),before)
 }
})
test('载入备份时锁定所有本机叶笺，不接受其他人的留言和日期',()=>{
 const writes=new Map()
 globalThis.localStorage={getItem:k=>writes.get(k)??null,setItem:(k,v)=>writes.set(k,v)}
 try{
  const book=archive('test')
  changeLeaf(book.s,null,'纸',book.save,301)
  changeLeaf(book.s,null,'墨',book.save,302)
  const incoming={wish:'外来',fallen:[{ink:'夹带',at:34}],leafAt:47,color:'#00a770'}
  assert.ok(book.replace(incoming))
  const restored=archive('test').s
  assert.equal(restored.color,incoming.color)
  assert.deepEqual(underTree(restored),[{ink:'墨',at:302},{ink:'纸',at:301}])
  assert.deepEqual(underTree(archive('other').s),[])
 }finally{delete globalThis.localStorage}
})
