// Exercise the public file, starting with empty storage. No debug controls or
// injected saves. Use the same solved lessons as the curriculum regression.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {moves} from './lesson-inputs.mjs'
const v=JSON.parse(fs.readFileSync('package.json')).version
const game=pathToFileURL('dist/剑气长城-v'+v+'.html').href
const dir='tmp/yunqi-test/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
for(const mobile of [false,true]){
 const p=await b.newPage({offline:true,hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
 const errors=[]
 const shot=name=>p.screenshot({path:dir+(mobile?'mobile-':'')+name+'.jpg',quality:94})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.setDefaultTimeout(13500)
 const hit=selector=>mobile?p.locator(selector).first().tap():p.locator(selector).first().click()
 const a=k=>hit('[data-a="'+k+'"]:visible')
 const snap=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lingxiao-v5')))
 const back=()=>hit('#sheet header [data-a=back]')
 const reward=async kind=>{
   const sel='.whaleReward[data-kind="'+kind+'"]:not(.wrBrief)'
   await p.locator(sel).waitFor({timeout:2500})
   if(kind!=='journey'){await p.waitForTimeout(900);await shot('victory-'+kind)}
   if(await p.locator(sel).count())await hit(sel)
   await p.locator(sel).waitFor({state:'detached'})
 }
 const lesson=async id=>{
  await a('learn');await a('chapters/'+id);await hit('[data-lesson="1"]')
  for(let phase=0;phase<3;phase++){
   for(const [kind,value] of moves(id,1,phase)){
    if(kind==='key'){await p.keyboard.press(value);continue}
    await hit('[data-'+kind+'="'+value+'"]:visible')
   }
   if(phase===2&&id==='music')await hit('[data-demonstrate]')
   await p.waitForSelector('.cu-finale')
   if(phase<2)await hit('[data-cu=next]')
  }
  await reward(id)
  await hit('[data-cu=map]');await hit('[data-cu=back]')
 }
 try{
  await p.goto(game)
  assert.equal(await p.evaluate(()=>!!window.lens),false)
  if(!mobile){
   await p.waitForSelector('[data-shot="0"]');await p.waitForTimeout(1440);await shot('whale')
   await p.waitForSelector('[data-shot="1"]');await p.waitForTimeout(2800);await shot('lantern')
   await p.waitForSelector('[data-shot="2"]');await p.waitForTimeout(1400);await shot('siege')
  }else await hit('#yunSkip')
  await p.waitForSelector('#yunIntro[data-step=cast]')
  assert.equal(await p.locator('[data-yun-id]').count(),20)
  await hit('[data-yun-id="28"]')
  await p.waitForTimeout(770);await shot('cast')
  assert.equal(await p.locator('[data-yun-id][aria-pressed=true]').getAttribute('data-yun-id'),'28')
  await hit('#yunNext');await hit('[data-yun-mode=peace]');await p.waitForTimeout(500);await shot('mode')
  await hit('#yunEnter')
  await p.waitForSelector('[data-a=story]')
  if(await p.locator('[data-a=stop]:visible').count())await a('stop')
  const s=await snap()
  assert.equal(s.road,'peace');assert.equal(s.modes.visage.face.likeness,28);assert.equal(s.modes.siege,undefined)
  await p.waitForTimeout(500);await shot('world')
  for(const [isle,n,id] of [['east',1,'music'],['south',1,'dye'],['west',1,'math'],['north',0,'shu'],['star',1,'']]){
   await a('story')
   if(isle==='east')await shot('story')
   await a('storyVisit/'+isle);await a('take/'+n)
   if(id){
    if(id==='dye'){await a('direct/dye');await a('1');await hit('[data-b="2"]');await a('apply')}
    else{await back();await lesson(id)}
    await a('story');await a('storyVisit/'+isle)
   }
   await a('deliver');await reward('journey');await back()
   assert((await snap()).trip[isle].done)
   console.log(mobile?'touch':'mouse',isle,'delivered')
  }
  await a('story');await a('storyEnd');await shot('relit');await back()
  await p.waitForTimeout(500);await shot('bridge')
  const final=await snap()
  assert(final.found['yunqi/lamp']);assert(!final.modes.siege)
  await p.reload()
  await hit('#yunSkip');await hit('#yunKeep');await hit('#yunNext');await hit('[data-yun-mode=siege]');await hit('#yunEnter')
  await p.waitForSelector('.sqDial:visible')
  await hit('.sqDial');await hit('[data-watch="talk/0"]');await hit('[data-watch="ask"]');await hit('[data-watch="reply/1"]')
  await hit('.sqTalk [data-watch="back"]')
  await a('prefs');await a('home');await a('yunMode')
  await hit('[data-yun-mode=peace]');await hit('#yunEnter')
  await p.waitForSelector('[data-a=story]')
  const peace=await snap()
  assert.equal(peace.modes.invasion.siege.known,1)
  assert.equal(peace.modes.visage.face.likeness,28)
  assert.equal(peace.modes.siege,undefined)
  assert.deepEqual(peace.trip,final.trip)
  await p.keyboard.press('t')
  assert.equal(await p.locator('#sqWatch:visible').count(),0)
  await p.reload();await hit('#yunSkip');await hit('#yunNext');await hit('[data-yun-mode=siege]');await hit('#yunEnter')
  await p.waitForSelector('.sqDial:visible')
  const restored=await snap()
  assert.equal(restored.modes.siege.known,1)
  assert(restored.modes.siege.elapsed>=peace.modes.invasion.siege.elapsed)
  assert.equal(restored.modes.visage.face.likeness,28)
  assert(restored.found['yunqi/lamp'])
  assert.deepEqual(errors,[])
  console.log('Intro, character, five letters, lamp, switching, recovery verified',mobile)
 }catch(e){console.error(errors);await shot('problem');throw e}
 finally{await p.close()}
}

// Check the focused option, highlighted choice and saved value separately.
// A previous shortcut treated Enter as "continue" even on a different option.
const keys=await b.newPage({offline:true,viewport:{width:1024,height:700}})
keys.setDefaultTimeout(10000)
try{
 await keys.goto(game)
 await keys.waitForSelector('#yunIntro[data-step=intro]')
 await keys.keyboard.press('Escape')
 const press=()=>keys.keyboard.press('Enter')
 async function choose(selector){
  const option=keys.locator(selector)
  for(let i=0;i<32;i++){
   if(await option.evaluate(e=>document.activeElement===e))break
   await keys.keyboard.press('Tab')
  }
  assert(await option.evaluate(e=>document.activeElement===e),'tab order '+selector)
  assert.equal(await option.getAttribute('aria-pressed'),'false')
  await press()
  assert.equal(await option.getAttribute('aria-pressed'),'true')
  await press()
 }
 await keys.waitForSelector('#yunIntro[data-step=cast]')
 await choose('[data-yun-id="17"]')
 await keys.waitForSelector('#yunIntro[data-step=mode]')
 await choose('[data-yun-mode="siege"]')
 await keys.waitForSelector('.sqDial:visible')
 const s=await keys.evaluate(()=>JSON.parse(localStorage.getItem('lingxiao-v5')))
 assert.equal(s.modes.visage.face.likeness,17)
 assert.equal(s.road,'siege')
 assert(s.modes.siege)
 console.log('Keyboard-only selection and confirmation verified')
}finally{await keys.close()}
}finally{await b.close()}
