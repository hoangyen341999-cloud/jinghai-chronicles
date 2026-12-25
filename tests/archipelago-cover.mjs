import {chromium,webkit} from 'playwright'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const file=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href
const apple=process.argv.includes('--webkit')
const dir='tmp/summit/cover'+(apple?'-webkit':'')
fs.mkdirSync(dir,{recursive:true})
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
let errors=[]
try{
 for(let [width,height] of [[1424,865],[375,812],[320,568],[568,320],[667,375],[980,735],[780,1024]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true})
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(e.message)).on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,185))})
  await p.goto(file)
  const tap=n=>p.locator('[data-a="'+n+'"]:visible').first().tap()
  await p.waitForSelector('#start:enabled')
  await p.waitForTimeout(940)
  const test=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(el=>{
   const box=el.getBoundingClientRect()
   if(!box.width||el.disabled)return false
   return box.left<0||box.right>innerWidth+.1||!el.contains(document.elementFromPoint(box.x+box.width*.5,box.y+box.height*.5))
  }).map(el=>el.dataset.a),sel)
  await p.screenshot({path:dir+'/'+width+'.jpg',quality:92})
  assert.deepEqual(await test('#title button'),[])
  await tap('trips')
  await p.waitForSelector('.ports')
  await p.waitForTimeout(600)
  await p.screenshot({path:dir+'/'+width+'-menu.jpg',quality:92})
  assert.deepEqual(await test('.roam > header button'),[],'shortcut bar at '+width)
  await tap('course/ski')
  await p.waitForSelector('[data-a="race/start"]')
  await p.waitForTimeout(550)
  assert.equal(await p.locator('#callout.show').count(),0)
  await tap('race/exit')
  await p.waitForTimeout(500)
  await tap('chart')
  await p.waitForSelector('.seaChart')
  await p.waitForTimeout(420)
  assert.deepEqual(await test('.chart > header button'),[],'map menu at '+width)
  await p.screenshot({path:dir+'/'+width+'-chart.jpg',quality:89})
  const broken=await p.evaluate(()=>{
   const all=[...document.querySelectorAll('.islePin')],bad=[]
   for(const [i,el] of all.entries()){
    const a=el.getBoundingClientRect()
    for(const child of all.slice(i+1)){
     const b=child.getBoundingClientRect()
     const d=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)
     if(d<(a.width+b.width)*.5-1)bad.push(el.title+' / '+child.title+' '+d.toFixed(1))
    }
   }
   return bad
  })
  console.log(width,broken);assert.deepEqual(broken,[])
  for(const id of ['ski','horse','sword']){
   await tap('pin/'+id)
   await p.waitForTimeout(380)
   await p.screenshot({path:dir+'/'+width+'-'+id+'.jpg',quality:88})
   assert.equal(await p.locator('.chartFocus .dock button').count(),3)
   assert.deepEqual(await test('.chartFocus button'),[],'travel controls '+id+' '+width)
   if(await p.locator('.choosePin').isVisible()){
    await tap('pinCenter')
    assert.deepEqual(await test('.islePin.on'),[])
    if(id==='sword')await tap('pin/'+id)
   }
  }
  await tap('hop/sword')
  await tap('roam')
  await tap('course/horse')
  await tap('race/start')
  await p.waitForTimeout(450)
  assert.equal(await p.locator('#callout.show').count(),0,'rank announcement must not hide first turn')
  await tap('race/pause')
  await tap('race/exit')
  await tap('roam')
  await tap('hop/gate')
  await tap('chart')
  await tap('hop/gate')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
