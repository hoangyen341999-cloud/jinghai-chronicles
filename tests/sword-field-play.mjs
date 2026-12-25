// Exercise the mounted scene with real Chromium time and external input.
// The driver only reads what an actual player sees in the HUD.
import {html} from './sword-fixture.mjs'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
fs.mkdirSync('tmp',{recursive:true})
async function run(touch,flat=false){
 const viewport=touch?{width:390,height:844}:{width:1320,height:792}
 const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch})
 p.setDefaultTimeout(9500)
 p.on('pageerror',e=>errors.push(e.stack.slice(0,530))).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))})
 const label=flat?'flat':touch?'touch':'desk'
 const shot=k=>p.screenshot({path:'tmp/sword-field-'+label+'-'+k+'.jpg',quality:94})
 const click=k=>p.locator('[data-sw="'+k+'"]')[touch?'tap':'click']()
 const prompt=async n=>p.waitForFunction(no=>document.querySelector('.swCoach b')?.textContent.includes(no+' / 5'),n)
 const skill=k=>p.locator('[data-skill="'+k+'"]')
 const cue=async text=>p.waitForFunction(txt=>document.querySelector('.swCoach span')?.textContent.includes(txt),text)
 await p.setContent(html)
 if(flat)await p.evaluate(()=>{const old=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(k,...args){if(k==='webgl2')return null;return old.call(this,k,...args)}})
 await p.evaluate(disable=>main({hangArt:!disable,reduced:disable}),flat)
 try{
  await shot('menu')
  await click('field');await click('coach')
  await prompt(1);await shot('walk')
  const session=touch?await p.context().newCDPSession(p):null
  const press=async(selector,x=.5,z=.5)=>{
   const r=await selector.boundingBox()
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+x*r.width,y:r.y+z*r.height,id:0}]})
  }
  const release=()=>session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  if(touch)await press(p.locator('[data-pad]'),.72,.18)
  else{await p.keyboard.down('d');await p.keyboard.down('w')}
  await prompt(2)
  if(touch)await release()
  else{await p.keyboard.up('d');await p.keyboard.up('w')}
  if(touch)await press(skill('cut'))
  else{await p.mouse.move(530,385);await p.mouse.down()}
  await prompt(3)
  if(touch)await release()
  else await p.mouse.up()
  await cue('松开连斩')
  await p.waitForTimeout(1203)
  await shot('line')
  if(touch)await press(skill('guard'))
  else await p.keyboard.down('j')
  await prompt(4)
  if(touch)await release()
  else await p.keyboard.up('j')
  await cue('地上起金圈')
  if(touch)await click('pause')
  else await p.keyboard.press('Escape')
  await p.waitForSelector('[data-page=fightpause]')
  await shot('pause')
  await click('resume')
  await p.waitForTimeout(1480)
  await shot('wave')
  if(touch)await skill('dash').tap()
  else await p.keyboard.press('Space')
  await prompt(5)
  if(touch)await skill('moon').tap()
  else await p.keyboard.press('q')
  await p.waitForTimeout(542);await shot('spell')
  await p.waitForSelector('[data-page=fightend]');await shot('success')
  const check=await p.evaluate(()=>({progress:qa.progress,sounds:qa.sounds}))
  assert.ok(check.progress.fieldCoach)
  assert.ok(check.sounds.includes('slash')&&check.sounds.includes('dodge')&&check.sounds.includes('clash'))
  assert.equal(check.progress.qualified,undefined,'Free sparring must not award a flight mark')
  console.log(label,check.progress)
  await click('menu')
  if(!touch&&!flat){
   await click('field')
   await click('pace')
   await click('live0')
   const keys=new Set()
   const hold=async k=>{
    if(k&&!keys.has(k)){keys.add(k);await p.keyboard.down(k)}
    for(const key of [...keys])if(key!==k){await p.keyboard.up(key);keys.delete(key)}
   }
   const challenge=async (seat=-1)=>{
    const start=Date.now()
    let last='',hits=0,spellSeen=false
    await p.keyboard.down('d');await p.keyboard.down('w')
    await p.waitForTimeout(925)
    await p.keyboard.up('w');await p.keyboard.up('d')
    while(Date.now()-start<58000){
     const {result,text,ready}=await p.evaluate(()=>({result:!!document.querySelector('[data-page=fightend]'),text:document.querySelector('.swCoach b')?.textContent,ready:!!document.querySelector('[data-skill=moon].swReady')}))
     if(result)break
     if(ready)await p.keyboard.press('q')
     if(text==='穿云'||text==='拂柳'){
      await hold('j')
      if(text==='拂柳'&&last!==text&&seat<0)await shot('fan')
     }else if(text==='涌潮'||text==='飞霜'){
      await hold('')
      if(last!==text){
       const stamp=Date.now()
       if(!spellSeen&&seat>=0){await shot('seat'+seat+'-spell');spellSeen=true}
       await p.waitForTimeout(Math.max(0,([1390,1010,850][seat]??1330)-(Date.now()-stamp)))
       await p.keyboard.press('l')
      }
     }else{
      await hold('k')
      if(++hits===8)await shot(seat<0?'strike':'seat'+seat+'-strike')
     }
     last=text
     await p.waitForTimeout(89)
    }
    await hold('')
    await p.waitForSelector('[data-page=fightend]')
    await shot(seat<0?'battle-end':'seat'+seat+'-end')
   }
   await challenge()
   assert.equal(await p.evaluate(()=>qa.progress.fieldWin0),1)
   console.log('Real-time match won with HUD-based input')
   await click('field')
   await shot('meeting')
   await click('meeting');await click('meetStart')
   await p.waitForFunction(()=>document.querySelector('.swCoach b')?.textContent.includes('第一席'))
   if(process.argv.includes('--meeting')){
    for(let seat=0;seat<3;seat++){
     await challenge(seat)
     if(seat<2)await click(seat===0?'tide':'tea')
    }
    assert.equal(await p.evaluate(()=>qa.progress.meetingWins),1)
    console.log('Three consecutive seats won in the same run')
   }else{
    await click('pause');await click('field')
   }
   await click('menu')
  }
  await click('exit')
  assert.equal(await p.locator('.swordHall').count(),0)
 }catch(err){
  await shot('error')
  console.log(label,(await p.locator('body').innerText()).slice(0,500))
  throw err
 }finally{await p.close()}
}
try{
 await run(false)
 await run(true)
 await run(false,true)
 assert.deepEqual(errors,[])
}finally{
 if(errors.length)console.log(errors)
 await browser.close()
}
