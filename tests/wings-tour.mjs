// Public offline file, fresh browser contexts, normal menus and real input.
// Read back localStorage only to confirm a save. No QA hooks or injected state.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const version=JSON.parse(readFileSync('package.json','utf8')).version
const url=pathToFileURL('dist/剑气长城-v'+version+'.html').href
const dir='tmp/wings/tour/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const only=process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true]
try{
 for(const mobile of only){
  const tag=mobile?'touch':'desktop'
  const p=await browser.newPage({offline:true,hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  const cdp=mobile?await p.context().newCDPSession(p):null
  const errors=[]
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  p.setDefaultTimeout(22000)
  const shot=async id=>{
   await p.waitForTimeout(380)
   await p.screenshot({path:dir+tag+'-'+id+'.jpg',quality:94})
   console.log(tag,id)
  }
  const one=q=>p.locator(q).first()
  const hit=q=>mobile?one(q).tap():one(q).click()
  const action=q=>hit('[data-a="'+q+'"]:visible')
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lingxiao-v5')))
  const active=()=>p.locator('#flightHeight').innerText()
  const altitude=async()=>Number((await active()).match(/\d+/)?.[0])
  const control=async(q,u=.5)=>{
   const b=one(q)
   await b.scrollIntoViewIfNeeded()
   const box=await b.boundingBox()
   return {x:Math.round(box.x+box.width*u),y:Math.round(box.y+box.height*.5)}
  }
  const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  const hold=async(q,ms)=>{
   const pt=await control('[data-a="'+q+'"]:visible')
   await touch('touchStart',pt);await p.waitForTimeout(ms);await touch('touchEnd')
  }
  const start=async()=>{
   await hit('#yunSkip');await hit('[data-yun-id="28"]');await hit('#yunNext');await hit('[data-yun-mode=peace]');await hit('#yunEnter')
   await p.waitForSelector('#pilot:not([hidden])')
  }
  const lab=async()=>{await action('roam');await action('wings');await one('.wkVista canvas').waitFor()}
  try{
   await p.goto(url);await start()
   assert.equal(await p.evaluate(()=>!!window.lens),false)
   await lab()
   assert.equal(await p.locator('[data-wing-type]').count(),6)
   assert.equal(await p.locator('[data-wing-pattern]').count(),5)
   for(const id of ['angel','elf','demon','dragonfly','bamboo','rocket']){
    await hit('[data-wing-type='+id+']')
    assert.equal(await one('[data-wing-type='+id+']').getAttribute('aria-pressed'),'true')
    await shot(id)
   }
   await hit('[data-wing-view=side]');await hit('[data-wing-view=pause]');await shot('side')
   await hit('[data-wing-view=back]');await hit('[data-wing-view=takeoff]')
   await hit('[data-wing-tone="3"]')
   await hit('[data-wing-type=elf]')
   await hit('[data-wing-tone="4"]');await hit('[data-wing-pattern="4"]')
   for(const q of ['span','sweep']){
    const pt=await control('[data-wing-value='+q+']',.83)
    if(mobile)await p.touchscreen.tap(pt.x,pt.y)
    else await p.mouse.click(pt.x,pt.y)
   }
   await shot('custom')
   await hit('[data-wing-save=equip]')
   const {wings:design,wingRack:rack}=await saved()
   assert.equal(design.id,'elf');assert.equal(design.pattern,4)
   assert.equal(design.main,'#5366ae');assert.ok(design.span>100&&design.sweep>0)
   assert.equal(rack.rocket.main,'#ffaacc')
   await lab();await hit('[data-wing-reset]');await hit('#sheet header [data-a=back]')
   assert.deepEqual((await saved()).wings,design)
   if(mobile){
    const {x,y}=await control('#stepbar [data-a=fly]')
    await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y)
   }else{
    await p.keyboard.press('Space');await p.keyboard.press('Space')
   }
   await p.waitForSelector('#flightHeight',{timeout:6500})
   await shot('double-jump')
   const h0=await altitude()
   if(mobile)await hold('fly',1430)
   else {await p.keyboard.down('Space');await p.waitForTimeout(1480);await p.keyboard.up('Space')}
   await p.waitForTimeout(650)
   const h1=await altitude()
   assert.ok(h1>h0+2,JSON.stringify({h0,h1}))
   await shot('hover')
   if(mobile){
    const center=await control('#stick')
    await touch('touchStart',center)
    await touch('touchMove',{...center,x:center.x+34,y:center.y-24})
    await p.waitForTimeout(620);await shot('bank');await touch('touchEnd')
    await hold('down',580)
   }else{
    await p.keyboard.down('w');await p.keyboard.down('Shift')
    await p.waitForTimeout(760);await p.keyboard.down('d');await shot('bank')
    await p.keyboard.up('d');await p.keyboard.up('w');await p.keyboard.up('Shift')
    await p.keyboard.down('x');await p.waitForTimeout(580);await p.keyboard.up('x')
   }
   await action('wings');await hit('[data-wing-type=rocket]');await hit('[data-wing-save=fly]')
   await shot('switch')
   assert.equal((await saved()).wings.main,'#ffaacc')
   assert.match(await p.locator('.airstrip small').innerText(),/火箭背包/)
   await action('motion/whale')
   await p.waitForSelector('.deckOptions [data-a="motion/wing"]',{timeout:65000})
   await shot('on-deck')
   await action('motion/wing');await p.waitForSelector('#flightHeight')
   if(!mobile){
    await p.keyboard.press('z');await p.waitForSelector('#pilot.seaSurvey');await shot('first-person');await p.keyboard.press('z')
   }
   await action('motion/land')
   await p.waitForSelector('#flightHeight',{state:'detached',timeout:30000})
   await shot('landed')
   await p.reload();await start();await lab()
   assert.equal(await one('[data-wing-type=rocket]').getAttribute('aria-pressed'),'true')
   await hit('[data-wing-type=elf]')
   assert.equal(await one('[data-wing-value=span]').inputValue(),String(design.span))
   assert.equal(await one('[data-wing-pattern="4"]').getAttribute('aria-pressed'),'true')
   if(mobile){
    for(const [width,height] of [[360,740],[667,375],[844,390]]){
     await p.setViewportSize({width,height});await shot('layout-'+width)
     const overflow=await p.evaluate(()=>['.wkOptions','.wkActions','.wkView','.wkDyes','.wkRange'].map(sel=>{
      const el=document.querySelector(sel);return [sel,el.scrollWidth-el.clientWidth]
     }).filter(([,excess])=>excess>1))
     assert.deepEqual(overflow,[],width+' px '+JSON.stringify(overflow))
    }
   }
   await hit('[data-wing-save=fly]');await p.waitForSelector('#flightHeight')
   await shot('reload')
   assert.deepEqual(errors,[])
   console.log(tag,'flight, landing, whale, custom wing rack and reload passed')
  }catch(error){
   console.log(tag,errors);await shot('failure').catch(()=>{});throw error
  }finally{await p.close()}
 }
}finally{await browser.close()}
