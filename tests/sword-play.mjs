import fs from 'node:fs'
import {chromium} from 'playwright'
import {html} from './sword-fixture.mjs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
import assert from 'node:assert/strict'
fs.mkdirSync('tmp',{recursive:true})
try{
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:touch?{width:375,height:667}:{width:1400,height:840},isMobile:touch,hasTouch:touch})
  p.on('pageerror',e=>errors.push(e.stack.slice(0,400))).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  p.setDefaultTimeout(6500)
  await p.setContent(html)
  await p.evaluate(()=>main())
  const click=k=>p.locator('[data-sw="'+k+'"]')[touch?'tap':'click']()
  const shot=async k=>p.screenshot({path:'tmp/sword-'+(touch?'touch-':'desktop-')+k+'.jpg',quality:96})
  const act=async(exercise)=>{
   const seen=[]
   for(let i=0;i<42;i++){
    await p.waitForFunction(()=>document.querySelector('[data-page=result],.swActions button[aria-disabled=false]'))
    if(await p.locator('[data-page=result]').count())return seen
    const prompt=await p.locator('.swPrompt strong').innerText()
    const action={直刺:0,蓄势:1,横扫:2,追击:1}[prompt]
    assert.notEqual(action,undefined,prompt)
    if(exercise==='lesson'&&i===0){
     await click('key1')
     await p.waitForFunction(()=>document.querySelector('.swPrompt strong')?.textContent==='换一招试试')
     continue
    }
    if(exercise==='lesson'&&i===1)await shot('learn')
    if(exercise==='duel'&&i===2)await shot('battle')
    if(exercise==='exam'&&i===0)await shot('exam')
    seen.push(prompt)
    if(touch)await click('key'+action)
    else await p.keyboard.press('jkl'[action])
    await p.waitForFunction(()=>!document.querySelector('.swActions button[aria-disabled=false]'))
   }
   assert.fail('No result')
  }
  await shot('entry')
  await click('story');await click('menu')
  if(!touch){
   await click('drill');await click('drillAll')
   await p.waitForFunction(()=>document.querySelector('.swActions button[aria-disabled=false]'))
   await p.keyboard.press('Escape')
   await p.waitForTimeout(400)
   await click('resume')
   await click('pause')
   await click('menu')
   await click('lesson');console.log('learn',await act('lesson'))
   await click('menu');await click('duel');await click('foe2')
   console.log('battle',await act('duel'))
   assert.equal(await p.evaluate(()=>qa.progress.win2),1)
   await click('menu')
  }
  await click('exam')
  if(touch)await click('pace')
  await click('test')
  console.log('exam',touch,await act('exam'))
  await shot('success')
  assert.equal(await p.evaluate(()=>passed&&qa.progress.qualified),true)
  await click('fly')
  assert.equal(await p.evaluate(()=>reason),'fly')
  assert.equal(await p.locator('.swordHall').count(),0)
  await p.close()
 }
 const p=await browser.newPage()
 await p.setContent(html)
 await p.evaluate(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){if(k==='webgl2')return null;return old.call(this,k,...args)};return main()})
 await p.click('[data-sw=lesson]')
 await p.waitForSelector('.swLit')
 await p.screenshot({path:'tmp/sword-flat.jpg',quality:96})
 await p.keyboard.press('j')
 await p.waitForFunction(()=>document.querySelector('.swPrompt strong').textContent==='追击')
 await p.evaluate(()=>cleanup())
 assert.deepEqual(errors,[])
 console.log('3D, touch, keyboard and fallback checks passed')
}finally{
 if(errors.length)console.log(errors)
 await browser.close()
}
