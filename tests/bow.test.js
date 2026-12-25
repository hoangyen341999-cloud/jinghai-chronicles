import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRound,loose,updateUnit,tick,forecast,tally,absorb,focus,fovTangent} from '../src/bow-rules.js'
export function agentPlay(i,aspect,spread=0){
 const g=createRound(i,82363,aspect);let next=.47
 for(let j=0;j<13000&&!g.done;j++){
  tick(g,1/60)
  if(g.time>next&&g.units.length){
   let u=g.units.filter(u=>u.fade<=.04).sort((a,b)=>a.attackAt-b.attackAt)[0]
   if(!u)continue
   let dt=u.depth/(41+24*.82)
   let preview={...u},future={...g,time:g.time+dt}
   updateUnit(future,preview)
   let point=forecast(g,{x:0,y:0,v:41+.82*24},u.depth)
   loose(g,preview.x-point.x+spread*Math.sin(j*.5),preview.y-point.y+spread*Math.cos(j*.2),.82)
   next=g.time+.85
  }
 }
 return tally(g)
}
test('二十四关和日阵均能在宽屏与竖屏靠预判命中',()=>{
 for(let i=0;i<25;i++)for(let a of [1.8,.5]){
  const result=agentPlay(i,a)
  assert.equal(result.won,true,String(i))
 }
})
test('迎击有时限和冷却，凝神耗费心力',()=>{
 const g=createRound(13,1)
 assert.ok(absorb(g));assert.equal(absorb(g),false)
 assert.ok(focus(g));assert.equal(focus(g),false)
 for(let i=0;i<670;i++)tick(g,.016)
 assert.ok(g.life<4);assert.ok(g.focus<1)
})
test('试弓不限箭数，连发有间隔',()=>{
 const g=createRound(25,1)
 assert.equal(loose(g,0,0),true);assert.equal(loose(g,0,0),false)
 for(let i=0;i<1800;i++){tick(g,1/60);loose(g,0,0)}
 assert.equal(g.done,false)
})
