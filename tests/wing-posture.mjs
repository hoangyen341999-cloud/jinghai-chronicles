// Real offline menus, ordinary input and local save. The HUD start, touch
// flight and full reload are separate from the fixed-camera render checks.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const [file='dist/沧澜书院.html',out='tmp/wing-posture',lang='zh']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 for(const mobile of [false,true]){
  const p=await browser.newPage({offline:true,hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference',
   viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  const errors=[],prefix=mobile?'touch':'desktop'
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GLSL|GL ERROR|WebGL:/.test(m.text()))errors.push(m.text().slice(0,800))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(25000)
  const one=q=>p.locator(q).first()
  const hit=q=>mobile?one(q).tap():one(q).click()
  const action=q=>hit('[data-a="'+q+'"]:visible')
  const lab=async()=>{await action('roam');await action('wings');await one('.wkVista canvas').waitFor()}
  const start=async()=>{
   await hit('#yunSkip');await hit('[data-yun-id="16"]');await hit('#yunNext');await hit('[data-yun-mode=peace]');await hit('#yunEnter')
   await p.waitForSelector('#pilot:not([hidden])')
  }
  const shot=async id=>{
   await p.waitForTimeout(340)
   await p.screenshot({path:join(out,prefix+'-'+id+'.jpg'),quality:93})
   console.log(prefix,id)
  }
  const widthCheck=async()=>{
   const over=await p.evaluate(()=>[...document.querySelectorAll('.wkOptions,.wkPoses,.wkRange,.wkActions,.wkView,.wkDyes,.wkPoses button')].filter(el=>el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.innerText.slice(0,25),el.scrollWidth-el.clientWidth]))
   assert.deepEqual(over,[])
  }
  const value=k=>one('[data-wing-value='+k+']').inputValue()
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lingxiao-v5')))
  const slide=async(k,u)=>{
   const el=one('[data-wing-value='+k+']')
   await el.scrollIntoViewIfNeeded()
   const b=await el.boundingBox()
   const x=Math.round(b.x+b.width*u),y=Math.round(b.y+b.height/2)
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
  }
  try{
   await p.goto(pathToFileURL(file).href+'?lang='+lang)
   await start();await lab()
   assert.equal(await p.evaluate(()=>!!window.lens),false)
   assert.equal(await p.locator('[data-wing-pose]').count(),4)
   if(!mobile)await hit('[data-wing-view=pause]')
   await hit('[data-wing-view=side]')
   for(const [pose,lean] of [['spread',22],['reach',48],['dive',69],['hover',6]]){
    await hit('[data-wing-pose='+pose+']')
    assert.equal(await value('lean'),''+lean)
    assert.equal(await value('bank'),'0')
    assert.equal(await one('[data-wing-pose='+pose+']').getAttribute('aria-pressed'),'true')
    if(!mobile||pose==='dive')await shot(pose)
   }
   await widthCheck()
   await hit('[data-wing-pose=reach]')
   await slide('lean',.68);await slide('bank',.84)
   const lean=+(await value('lean')),bank=+(await value('bank'))
   assert.ok(lean>=49&&bank>=20,JSON.stringify({lean,bank}))
   await hit('[data-wing-view=back]');await shot('tuned')
   await hit('[data-wing-type=bamboo]');await hit('[data-wing-pose=hover]')
   await hit('[data-wing-type=angel]')
   assert.equal(+(await value('bank')),bank)
   await hit('[data-wing-save=fly]')
   await p.waitForSelector('#flightHeight')
   await p.waitForTimeout(850)
   await shot('flying')
   const {wings,wingRack}=await saved()
   assert.deepEqual([wings.id,wings.pose,wings.lean,wings.bank],['angel','reach',lean,bank])
   assert.equal(wingRack.bamboo.pose,'hover')
   await action('wings');await hit('[data-wing-reset]')
   assert.equal(await value('bank'),'0')
   await hit('#sheet header [data-a=back]')
   assert.deepEqual((await saved()).wings,wings)
   await p.reload();await start();await lab()
   assert.equal(await value('bank'),''+bank)
   assert.equal(await value('lean'),''+lean)
   assert.equal(await one('[data-wing-pose=reach]').getAttribute('aria-pressed'),'true')
   await hit('[data-wing-type=bamboo]')
   assert.equal(await one('[data-wing-pose=hover]').getAttribute('aria-pressed'),'true')
   if(mobile)for(const [width,height] of [[360,740],[667,375],[844,390]]){
    await p.setViewportSize({width,height})
    await one('[data-wing-pose=hover]').scrollIntoViewIfNeeded()
    await shot('layout-'+width)
    await widthCheck()
   }
   assert.deepEqual(errors,[])
   console.log('Saved and reloaded',wings)
  }catch(e){console.log(errors);await shot('failed').catch(()=>{});throw e}
  finally{await p.close()}
 }
}finally{await browser.close()}
