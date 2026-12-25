import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(let [w,h] of [[1260,790],[390,844],[740,360]]){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<900})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message?.slice(0,180))})
 p.on('console',m=>{if(m.type()==='error'){console.log('error',m.text().slice(0,200));errors.push(m.text().slice(0,180))}})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.click('#start')
 await p.waitForFunction(()=>lens.world?.renderer.info.render.calls>0)
 if(w===1260)fs.writeFileSync('tmp/block.json',JSON.stringify(await p.evaluate(()=>lens.world.block)))
 const shot=async n=>{await p.waitForTimeout(425);await p.screenshot({path:'tmp/lt'+w+'-'+n+'.jpg',quality:93})}
 const a=k=>p.locator('[data-a="'+k+'"]:visible').last().click()
 for(let [j,id] of ['east','south','west','north','star'].entries()){
  await p.keyboard.press('m')
  await a('pin/'+id);await a('hop/'+id)
  await p.waitForSelector('#wayfinding [data-a="meet/'+id+'"]')
  await shot(id)
  await p.keyboard.press('f')
  if(j===0||w===390)await shot('meet'+id)
  await a('take/'+[1,1,0,1,1][j])
  await shot('need'+id)
  if(j===4){await a('deliver');await shot('response');await a('notes');await shot('notes')}
  await p.keyboard.press('Escape')
 }
 console.log(w,await p.evaluate(()=>lens.s.trip))
 // Bring fixtures for the alternative branches after a full tour through visible controls.
 await p.evaluate(()=>{
  const s=lens.s
  s.modes.music={saved:[{notes:Array(16).fill(1),name:'测试已写曲',beat:72,duet:false}]}
  s.modes.shu={works:[{name:'试墨'}]}
  s.air={count:1,bests:{}}
  s.modes.ward={topWave:4}
  for(let id of ['li','math','archery'])s.milestones[id]={count:2,xp:100,victory:1,best:{key:{}}}
  for(let id of ['染','ink0','ink1','ink2'])s.found[id]={}
  s.show={song:0,score:[0,1,2,3].map(i=>({i,b:1,c:i,x:.5,y:.2}))}
 })
 for(let [j,id] of ['east','south','west','north','star'].entries()){
  await p.keyboard.press('m');await a('notes');await a('meet/'+id)
  if(j!==4)await a('deliver')
  const before=await p.evaluate(id=>lens.s.trip[id],id)
  await a('revise');await a('take/'+before.n)
  assert.equal(await p.locator('[data-a=revise]').innerText(),'另一种答法')
  await a('revise')
  await a('take/'+[0,0,1,0,0][j])
  await p.keyboard.press('Escape')
  assert.deepEqual(await p.evaluate(id=>lens.s.trip[id],id),before)
  await p.keyboard.press('m');await a('notes');await a('meet/'+id)
  await a('revise');await a('take/'+[0,0,1,0,0][j])
  await a('deliver')
  await a('listen')
  if(j===4){
   await a('direct/show');await shot('festival')
   assert.equal(await p.locator('.wh-choose').innerText(),'海上来信')
  }
  await p.keyboard.press('Escape')
 }
 await p.keyboard.press('j');await shot('learn');await p.keyboard.press('Escape')
 await p.reload();await p.waitForFunction(()=>lens.s.started)
 assert.equal(await p.evaluate(()=>Object.values(lens.s.trip).filter(a=>a.done).length),5)
 assert.deepEqual(errors,[])
 console.log(w,'verified')
 await p.close()
}
}finally{await browser.close()}
