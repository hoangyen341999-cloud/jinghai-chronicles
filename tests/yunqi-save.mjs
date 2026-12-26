// Follow real save and re-entry paths. Never inject a face or a backup into storage.
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const version=JSON.parse(readFileSync('package.json','utf8')).version
const game=pathToFileURL('dist/剑气长城-v'+version+'.html').href
const dir='tmp/yun-save/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1280,height:800}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  p.setDefaultTimeout(18000)
  const hit=s=>mobile?p.locator(s).first().tap():p.locator(s).first().click()
  const action=k=>hit('[data-a="'+k+'"]:visible'),mirror=k=>hit('[data-mr="'+k+'"]')
  const visage=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lingxiao-v5')).modes.visage)
  const key=k=>p.keyboard.press(k),focus=()=>p.evaluate(()=>document.activeElement.id)
  const shot=name=>p.screenshot({path:dir+(mobile?'phone-':'desktop-')+name+'.jpg',quality:85})
  const world=()=>p.waitForSelector('[data-a=story]:visible')
  const home=async()=>{
   if(await p.locator('[data-a=stop]:visible').count())await action('stop')
   await action('prefs');await action('home')
  }
  const preset=async id=>{
   await action('yunCast');await hit('[data-yun-id="'+id+'"]')
   await hit('#yunNext');await hit('#yunEnter')
  }
  try{
   await p.goto(game)
   await hit('#yunSkip');await hit('[data-yun-id="16"]');await hit('#yunNext');await hit('#yunEnter')
   await world();assert.equal((await visage()).face.bone,64)
   await home();await action('mirror');await mirror('tab/1')
   await p.locator('[data-face=bone]').press('Home')
   for(let i=0;i<7;i++)await key('ArrowRight')
   await mirror('clay');await hit('[data-clay=raise]')
   const {x,y,width:w,height:h}=await p.locator('.cyCanvas').boundingBox()
   if(mobile)await p.touchscreen.tap(x+w*.5,y+h*.43)
   else await p.mouse.click(x+w*.5,y+h*.43)
   await hit('[data-clay=apply]');await mirror('save')
   const saved=await visage()
   assert.equal(saved.face.bone,7);assert(saved.face.clay.d.length>0)
   assert.deepEqual(saved.slots,Array(6).fill(null))

   await preset(16);await p.waitForSelector('.yunConfirm[open]')
   assert.equal(await focus(),'yunRetain')
   assert.match(await p.locator('#yunWarning').innerText(),/谢停云/)
   await shot('guard')
   if(mobile)for(const size of [{width:320,height:568},{width:568,height:320},viewport]){
    await p.setViewportSize(size)
    const overflow=await p.locator('.yunConfirm').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    assert.deepEqual(overflow,[0,0])
   }
   await key('ArrowRight');await key('Shift+Tab');assert.equal(await focus(),'yunCancel')
   await key('Tab');assert.equal(await focus(),'yunRetain')
   await key('Escape');await p.locator('.yunConfirm').waitFor({state:'hidden'})
   assert.deepEqual(await visage(),saved)
   await hit('#yunEnter');await hit('#yunCancel');assert.deepEqual(await visage(),saved)
   await hit('#yunEnter')
   if(mobile)await hit('#yunRetain')
   else await key('Enter')
   await world();assert.deepEqual(await visage(),saved)

   await home();await action('yunCast');await hit('#yunKeep');await hit('#yunNext');await hit('#yunEnter')
   await world();assert.deepEqual(await visage(),saved)
   await home();await action('yunMode');await hit('[data-yun-mode=siege]');await hit('#yunEnter')
   await p.waitForSelector('.sqDial:visible');assert.deepEqual(await visage(),saved)
   await home();await action('yunMode');await hit('[data-yun-mode=peace]');await hit('#yunEnter')
   await world();assert.deepEqual(await visage(),saved)

   await home();await preset(16)
   if(mobile)await hit('#yunReplace')
   else{await key('Tab');assert.equal(await focus(),'yunReplace');await key('Enter')}
   await world();assert.equal((await visage()).face.bone,64);assert(!(await visage()).face.clay)

   // Unedited presets and exact album backups can be replaced without a warning.
   await home();await preset(17);await world();assert.equal((await visage()).face.likeness,17)
   await home();await action('mirror');await mirror('tab/1')
   await p.locator('[data-face=bone]').press('ArrowLeft')
   await mirror('tab/7');await mirror('store/0');await mirror('write/0');await mirror('save')
   const stored=await visage()
   assert.deepEqual(stored.slots[0].face,stored.face)
   // An older sketch of the same character cannot restore a later edit.
   await action('mirror');await mirror('tab/1')
   await p.locator('[data-face=bone]').press('ArrowLeft');await mirror('save')
   const edited=await visage()
   assert.notEqual(edited.face.bone,stored.face.bone)
   await preset(16);await hit('#yunRetain');await world();assert.deepEqual(await visage(),edited)
   await home();await action('mirror');await mirror('tab/7');await mirror('load/0');await mirror('save')
   await preset(16);await world();assert.deepEqual((await visage()).slots,stored.slots)
   assert.deepEqual(errors,[])
   console.log(mobile?'touch':'desktop','sculpted face, cancel, keep, mode changes, explicit replacement and album verified')
  }catch(e){await shot('failure');console.error(errors);throw e}
  finally{await p.close()}
 }
}finally{await browser.close()}
