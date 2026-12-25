import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const [w,h] of [[1280,790],[390,844],[568,320]]){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<700})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,200))).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
 p.setDefaultTimeout(10000)
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 const act=k=>p.locator('[data-a="'+k+'"]:visible').first()[w<700?'tap':'click']()
 const shot=async(k,ms=330)=>{await delay(ms);await p.screenshot({path:'tmp/stars-'+w+'-'+k+'.jpg',quality:94})}
 await p.click('#start')
 await p.waitForFunction(()=>lens.world)
 await p.keyboard.press('m')
 await act('hop/gate')
 await act('walk/plaza')
 await p.waitForFunction(()=>!!lens.s.found.ink0)
 await p.waitForTimeout(1550)
 await act('notes');await shot('notes')
 await act('stars/first');await shot('first')
 let cv=p.locator('.polar canvas')
 const box=await cv.boundingBox()
 const x=box.x+box.width/2,y=box.y+box.height/2,dx=Math.min(box.width,box.height)*.466
 if(w===1280){
  await p.mouse.move(x,y)
  await p.mouse.down();await p.mouse.move(x+dx,y,{steps:14});await p.mouse.move(x-dx,y,{steps:31});await p.mouse.up()
 }else{
  let dev=await p.context().newCDPSession(p)
  const touch=(type,a)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:a,y}]})
  await touch('touchStart',x)
  for(let i=1;i<=15;i++)await touch('touchMove',x+dx*i/15)
  for(let i=14;i>=-15;i--)await touch('touchMove',x+dx*i/15)
  await touch('touchEnd')
 }
 await p.waitForSelector('[data-a="overhead/0"]')
 await shot('fish')
 await act('overhead/0')
 await shot('planted',2600)
 await p.keyboard.press('Escape')
 // Fixture for later poem chapters, no changes to their puzzles.
 for(let i=1;i<7;i++){
  await p.evaluate(i=>lens.go('ink'+i,true),i)
  await p.waitForFunction(i=>lens.s.found['ink'+i],i)
 }
 for(let i=1;i<7;i++){
  await act('notes');await act('stars/'+i)
  await act('clue')
  if(i===6)await shot('whale')
  for(let layer=0;layer<(i<3?1:2);layer++){
   if(layer)await delay(780)
   let tip=await p.locator('.astralTip').innerText()
   const moves=[...tip.matchAll(/往([上下左右])(\d+) 步/g)]
   assert.ok(moves.length,tip)
   for(let [,direction,times] of moves){
    const key={左:'Left',右:'Right',上:'Up',下:'Down'}[direction]
    for(let k=0;k<+times;k++)if(w===390&&i===2)await act('turn/'+key);else await p.keyboard.press('Arrow'+key)
   }
  }
  await p.waitForSelector('[data-a="overhead/'+i+'"]')
  await shot('done'+i)
  if(i===6){await act('overhead/6');await shot('end',2600)}
  await p.keyboard.press('Escape')
 }
 await p.reload();await p.waitForSelector('#start:enabled')
 assert.equal(await p.evaluate(()=>Object.keys(lens.s.found).filter(k=>k.startsWith('stars/')).length),7)
 assert.equal(await p.evaluate(()=>lens.s.constellation),6)
 assert.deepEqual(errors,[])
 console.log(w,h,'7 puzzles, saved and restored')
 await p.close()
}
}finally{await browser.close()}
