// Offline camera checks. Read the actual rendered camera basis as well as inputs.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const file=pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:840,height:560},locale:'zh-CN',offline:true,reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.goto(file)
 await page.waitForSelector('#start:enabled')
 await page.evaluate(()=>{lens.s.quality='lite';lens.s.started=true;lens.s.muted=true;lens.start()})
 await page.waitForFunction(()=>!!lens.world)
 await page.evaluate(()=>{
  const {renderer,look,p}=lens.world,render=renderer.render
  lens.world.stop()
  renderer.render=function(scene,camera,...args){
   const result=render.call(this,scene,camera,...args)
   if(camera.isPerspectiveCamera&&!this.getRenderTarget()){
    const m=camera.matrixWorld.elements
    window.sample={roll:look.roll,lag:look.pitchLag,view:p.view,target:p.pitch,
     actual:Math.atan2(m[1],m[5]),elevation:Math.asin(-m[9])}
   }
   return result
  }
 })
 const held=async(key,predicate)=>{
  await page.keyboard.down(key)
  try{
   await page.waitForFunction(predicate)
   const q=await page.evaluate(()=>window.sample)
   assert.ok(Math.abs(q.actual-q.roll)<1e-6,JSON.stringify(q))
   return q
  }finally{await page.keyboard.up(key)}
 }
 const setting=async level=>{
  await page.evaluate(()=>lens.open('prefs'))
  const option=page.locator('[data-a="lookBank/'+level+'"]')
  await option.click()
  assert.equal(await option.getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>lens.s.lookBank),level)
  await page.evaluate(()=>lens.back())
 }
 const walk=await held('ArrowLeft',()=>window.sample?.roll>.078)
 await page.waitForFunction(()=>!window.sample.roll)
 const after=await page.evaluate(()=>window.sample)
 assert.ok(Math.abs(after.actual)<1e-6)
 console.log('walk',walk.roll*180/Math.PI)
 await setting(2)
 await page.evaluate(()=>lens.world.trek.action('wing'))
 const flight=await held('ArrowRight',()=>window.sample.roll<-.159)
 assert.ok(await page.evaluate(()=>lens.world.trek.air))
 console.log('wing',flight.roll*180/Math.PI)
 await page.evaluate(()=>lens.world.trek.reset())
 await page.keyboard.press('z')
 await page.waitForFunction(()=>lens.world.first)
 const first=await held('ArrowUp',()=>window.sample.lag<-.019)
 assert.ok(Math.abs(first.elevation-first.target-first.lag)<1e-6)
 await page.keyboard.press('z')
 await page.evaluate(()=>lens.open('roam'))
 await page.locator('#sheet [data-a="seek/bay"]').first().click()
 await page.waitForFunction(()=>lens.world.submerged)
 const sea=await held('ArrowDown',()=>window.sample.lag>.019)
 assert.ok(Math.abs(sea.elevation-sea.target-sea.lag)<1e-6)
 await held('ArrowRight',()=>window.sample.roll<-.043)
 console.log('first person / sea pitch lag',first.lag*180/Math.PI,sea.lag*180/Math.PI)
 await page.keyboard.press('z')
 await setting(0)
 for(const reduced of [false,true]){
  if(reduced){
   await setting(1)
   await page.emulateMedia({reducedMotion:'reduce'})
  }
  await page.waitForFunction(()=>window.sample.view===lens.world.p.view&&!lens.world.first&&!window.sample.roll)
  const before=await page.evaluate(()=>lens.world.p.view)
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction(v=>window.sample.view>v+.14,before)
  const q=await page.evaluate(()=>window.sample)
  assert.ok(Math.abs(q.actual)<1e-6&&q.roll===0&&q.lag===0,JSON.stringify({reduced,q}))
  await page.keyboard.up('ArrowLeft')
 }
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.evaluate(async()=>{
  await lens.world.look.enable()
  window.tiltDevice=(beta,gamma)=>dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}))
  tiltDevice(35,0)
  lens.rest('nine',12)
 })
 await page.waitForFunction(()=>lens.course?.phase==='travel')
 await page.keyboard.down('ArrowLeft')
 await page.waitForFunction(()=>lens.course?.roll>.03)
 await page.keyboard.up('ArrowLeft')
 await page.evaluate(()=>{window.timer=setInterval(()=>tiltDevice(46,24),100)})
 await page.waitForFunction(()=>lens.course?.roll<-.026&&lens.course.pitchLag<0)
 assert.equal(await page.evaluate(()=>lens.world.look.roll),0)
 await page.evaluate(()=>{clearInterval(window.timer);lens.world.look.disable();lens.resume()})
 assert.deepEqual(errors,[])
 console.log('OK · camera roll, pitch, release, disabled, reduced motion, poetic panorama, simulated phone')
}finally{await browser.close()}
