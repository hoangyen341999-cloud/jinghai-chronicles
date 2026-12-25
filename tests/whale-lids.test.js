import {test} from 'node:test'
import assert from 'node:assert/strict'
import {eyeSection,lidProfile} from '../src/whale-gaze.js'

function point(a,shut,smile){
 return [
  a.x,
  a.y+shut*a.amount+smile*a.smile,
  a.pad+a.lift*shut+4*(a.flex||0)*shut*(1-shut)
 ]
}
const same=(a,b)=>assert.ok(a.every((k,i)=>Math.abs(k-b[i])<1e-8),a+' / '+b)
test('星鲸 · 角膜始终与上下睑水线相接，合眼时整个开口收拢到同一条弧',()=>{
 for(let i=-36;i<=36;i++){
  const q=eyeSection(i/36)
  for(const shut of [0,.11,.25,.5,.75,.97,1]){
   for(const smile of [0,.62,1]){
    const top=point(q.lid(true,0),shut,smile)
    const bottom=point(q.lid(false,0),shut,smile)
    same(top,point(q.globe(1),shut,smile))
    same(bottom,point(q.globe(0),shut,smile))
    if(shut===1)for(let j=0;j<=10;j++)same(top,point(q.globe(j/10),shut,smile))
    else assert.ok(top[1]>=bottom[1])
   }
  }
 }
})
test('星鲸 · 眼角闭合，外侧眼皮固定在脸颊，眨眼时不同褶皱不交叉',()=>{
 for(const u of [-1,-.958,-.73,-.33,0,.58,.94,1]){
  const q=eyeSection(u)
  for(const upper of [false,true]){
   let prev
   for(let i=0;i<lidProfile.length;i++){
    const a=q.lid(upper,i)
    for(const t of [0,.13,.51,.9,1]){
     const p=point(a,t,.87)
     assert.ok(p.every(Number.isFinite)&&p[2]>0)
     if(Math.abs(u)===1)same(p,point(q.lid(!upper,i),t,.87))
     if(i===lidProfile.length-1)same(p,point(a,0,0))
     if(prev&&Math.abs(u)<1)assert.ok((p[1]-point(prev,t,.87)[1])*(upper?1:-1)>0)
    }
    prev=a
   }
  }
 }
})
