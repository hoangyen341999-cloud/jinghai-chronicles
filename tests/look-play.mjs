// GAME_FILE can point to an independent QA build. Sensor events are synthetic.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const file=pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:900,height:610},locale:'zh-CN',isMobile:true,hasTouch:true,offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.addInitScript(()=>{
  window.sensor={
   requests:0,grant:'granted',angle:0,
   orient(beta,gamma){dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}))},
   gravity(x,y,z){dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x,y,z}}))}
  }
  Object.defineProperty(window,'DeviceOrientationEvent',{value:class{
   static async requestPermission(){sensor.requests++;return sensor.grant}
  }})
  Object.defineProperty(screen.orientation,'angle',{get:()=>sensor.angle})
 })
 await page.goto(file)
 await page.waitForSelector('#start:enabled')
 await page.evaluate(()=>{lens.s.quality='lite';lens.s.started=true;lens.s.muted=true;lens.start()})
 await page.waitForFunction(()=>!!lens.world)
 const state=()=>page.evaluate(()=>{
  const {p,look,diveEye}=lens.world
  return {view:p.view,pitch:p.pitch,x:p.x,z:p.z,eye:diveEye?.toArray(),status:look.status,requests:sensor.requests}
 })
 const press=async(key,time=290)=>{
  await page.keyboard.down(key)
  await page.waitForTimeout(time)
  await page.keyboard.up(key)
  await page.waitForTimeout(165)
  return state()
 }
 const toggle=()=>page.locator('#sheet [data-a=tilt]').tap()
 const prefs=async()=>{await page.evaluate(()=>lens.open('prefs'));await page.locator('.tiltControl').waitFor()}
 const start=await state()
 assert.equal(start.requests,0)
 const right=await press('ArrowRight'),up=await press('ArrowUp')
 assert.ok(right.view<start.view&&up.pitch>right.pitch)
 assert.equal(start.x,up.x);assert.equal(start.z,up.z);assert.equal(up.view,right.view)
 const forward=await press('w')
 assert.ok(Math.hypot(up.x-forward.x,up.z-forward.z)>.05)
 await page.evaluate(()=>lens.world.stop())
 await page.mouse.move(600,310);await page.mouse.down()
 await page.mouse.move(709,344,{steps:5});await page.mouse.up()
 await page.waitForTimeout(320)
 const mouse=await state()
 assert.ok(mouse.view<forward.view-.3&&mouse.pitch<forward.pitch-.06)
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:0}]})
 await touch('touchStart',676,362)
 await touch('touchMove',602,337)
 await touch('touchMove',534,312)
 await touch('touchEnd')
 await page.waitForTimeout(320)
 const finger=await state()
 assert.ok(finger.view>mouse.view+.3&&finger.pitch>mouse.pitch+.05)
 console.log('land',start,right,up,mouse,finger)
 // Typing, selection and browser focus loss must never leave the camera turning.
 await page.evaluate(()=>{
  const field=document.createElement('input')
  field.id='focus-test';document.body.append(field);field.focus()
 })
 assert.deepEqual(await press('ArrowDown'),finger)
 await page.evaluate(()=>{document.querySelector('#focus-test').remove();document.querySelector('#mountain').focus()})
 await page.keyboard.down('ArrowLeft')
 await page.waitForFunction(v=>lens.world.p.view>v+.01,finger.view)
 await page.evaluate(()=>dispatchEvent(new Event('blur')))
 const blurred=await state()
 await page.keyboard.up('ArrowLeft')
 await page.waitForTimeout(180)
 assert.deepEqual(await state(),blurred)
 await page.evaluate(()=>dispatchEvent(new Event('focus')))
 await page.setViewportSize({width:390,height:844})
 await prefs();await toggle()
 assert.equal((await state()).status,'waiting')
 await page.evaluate(()=>sensor.orient(34,0))
 const fixed=await state()
 await page.evaluate(()=>sensor.orient(47,18))
 await press('ArrowRight')
 assert.deepEqual(await state(),fixed)
 await page.locator('#sheet [data-a=tiltCenter]').tap()
 await page.evaluate(()=>lens.back())
 await page.waitForTimeout(200)
 assert.deepEqual(await state(),fixed)
 await page.evaluate(()=>sensor.orient(55,-4))
 await page.waitForFunction(v=>lens.world.p.view>v+.03,fixed.view)
 await page.evaluate(()=>sensor.orient(47,18))
 const turned=await state()
 await page.waitForTimeout(190)
 assert.equal((await state()).view,turned.view)
 assert.equal(turned.requests,1)
 // Separate scenes own their controls. Neither sensor input nor arrows should leak.
 for(const mode of ['rest','ride','portrait','course','abyss','nine']){
  await page.evaluate(mode=>{lens.world.setIdle(mode);sensor.orient(30,-12)},mode)
  const suspended=await state()
  assert.deepEqual(await press('ArrowUp',95),suspended,mode)
  await page.evaluate(()=>{sensor.orient(47,18);lens.world.setIdle('')})
 }
 await page.evaluate(()=>{sensor.angle=90;sensor.orient(0,-45)})
 await page.waitForTimeout(150)
 assert.equal((await state()).view,turned.view)
 await page.evaluate(()=>sensor.orient(14,-45))
 await page.waitForFunction(v=>lens.world.p.view<v-.02,turned.view)
 await prefs();await toggle()
 assert.equal((await state()).status,'off')
 await page.evaluate(()=>sensor.grant='denied')
 await toggle()
 assert.equal((await state()).status,'denied')
 await page.evaluate(()=>sensor.grant='granted')
 await toggle()
 await page.evaluate(()=>{sensor.angle=0;sensor.gravity(0,6,8)})
 assert.equal((await state()).status,'gravity')
 await page.evaluate(()=>lens.open('roam'))
 await page.locator('#sheet [data-a="seek/bay"]').first().tap()
 await page.waitForFunction(()=>lens.world.submerged)
 await page.evaluate(()=>sensor.gravity(0,6,8))
 const sea=await state(),left=await press('ArrowLeft'),down=await press('ArrowDown')
 assert.deepEqual(sea.eye,down.eye)
 assert.ok(left.view>sea.view&&down.pitch<left.pitch)
 await page.evaluate(()=>sensor.gravity(-4,6,8))
 await page.waitForFunction(v=>lens.world.p.view<v-.03,down.view)
 await page.evaluate(()=>{sensor.gravity(0,6,8);lens.world.look.disable()})
 const swim=await press('w')
 assert.ok(Math.abs(swim.eye[2]-sea.eye[2])>.05)
 assert.equal(swim.status,'off')
 console.log('sea',sea,down,swim)
 assert.deepEqual(errors,[])
 console.log('OK · land, sea, keys, mouse, touch, permission, modal, calibration, rotation, gravity')
}finally{await browser.close()}
