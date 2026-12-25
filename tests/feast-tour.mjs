import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const url=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const [width,height,reducedMotion] of [[1440,900,'no-preference'],[390,844,'no-preference'],[568,320,'reduce'],[320,568,'reduce']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  const act=a=>p.locator('.wh-show [data-a="'+a+'"]')
  const tap=a=>act(a).tap()
  const key=k=>p.keyboard.press(k)
  const score=()=>p.evaluate(()=>lens.s.show.score)
  const enter=async()=>{
   await p.waitForSelector('#start:enabled')
   await p.evaluate(()=>{lens.s.started=true;lens.s.muted=true;lens.start();lens.enter('show')})
   await p.waitForSelector('.wh-show canvas')
  }
  try{
   await p.goto(url);await enter()
   assert.equal(await p.locator('.wh-tick').count(),12)
   assert.equal(await p.locator('.wh-brush').count(),16)
   assert(await p.locator('.wh-show').evaluate(root=>[...root.querySelectorAll('button')].every(el=>!el.offsetParent||el.getBoundingClientRect().right<=innerWidth+1)))
   await tap('jump3');await tap('brush2');await p.touchscreen.tap(width*.52,height*.38)
   const initial=await score();assert.equal(initial.length,1);assert.equal(initial[0].i,3);assert.equal(initial[0].b,2)
   await tap('mark0');await tap('brush10')
   assert.equal((await score())[0].b,10)
   await tap('copy');await tap('jump7')
   assert.equal((await score())[1].i,7)
   await tap('remove');assert.equal((await score()).length,1)
   await tap('undo');assert.equal((await score()).length,2)
   await key('Control+Shift+z');assert.equal((await score()).length,1)
   await key('Control+z');assert.equal((await score()).length,2)
   const box=await act('mark0').boundingBox()
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await p.mouse.down();await p.mouse.move(width*.75,height*.28,{steps:6});await p.mouse.up()
   assert(Math.abs((await score())[1].x-.75)<.01)
   await act('jump7').focus();await key('ArrowRight')
   await key('ArrowUp');await key('Space')
   assert.equal((await score())[2].i,8)
   await tap('preview');await tap('run');await tap('watch')
   await p.waitForTimeout(1200)
   const saved=await score()
   const file=p.waitForEvent('download')
   await tap('photo')
   const jpeg=await readFile(await (await file).path())
   assert.equal((await sharp(jpeg).metadata()).width,width)
   await tap('watch');await tap('return');await p.reload();await enter()
   assert.deepEqual(await score(),saved)
   await tap('return')
   await p.evaluate(()=>{for(let k of ['summit','hollow','cave','maple','ice','ember','coral','tide','dragon'])lens.s.found['cache/'+k]=true;lens.enter('show')})
   await tap('encore');await tap('encore')
   assert.deepEqual(await score(),saved)
   assert.deepEqual(errors,[])
   console.log(width,height,reducedMotion,'passed')
  }finally{await p.close()}
 }
}finally{await browser.close()}
