// Black-box, disconnected, default playback speed. No QA API or stored fixture.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const variant=process.env.VARIANT||''
const begin=Date.now(),file='tmp/from-flight'+variant+'.jsonl'
fs.writeFileSync(file,'')
const report=(event,detail)=>fs.appendFileSync(file,JSON.stringify({event,at:(Date.now()-begin)*.001,when:new Date().toISOString(),detail})+'\n')
try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(11000)
 const errors=[],unplanned=[]
 p.on('pageerror',e=>{report('fault',e.message.slice(0,100));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))unplanned.push(r.url())})
 await p.context().setOffline(true)
 const act=k=>p.locator('[data-a="'+k+'"]:visible').last().click()
 const fly=k=>p.click('[data-sky="'+k+'"]')
 const wait=t=>p.waitForTimeout(t)
 const shot=async n=>p.screenshot({path:'tmp/from-flight'+variant+'-'+n+'.jpg',quality:95})
 const enter=async k=>{await p.keyboard.press('m');await act('direct/'+k)}
 await p.goto(new URL('../dist/沧澜书院.html',import.meta.url).href)
 report('title',await p.title())
 await act('start')
 await wait(5600)
 await p.keyboard.press('m')
 await act('pin/east');await act('hop/east')
 await p.waitForSelector('#wayfinding [data-a="meet/east"]')
 await p.keyboard.press('f')
 await act('take/0')
 await act('direct/tower')
 for(const [n,[width,height]] of [[1440,900],[390,844],[844,390],[1280,800]].entries()){
   await p.setViewportSize({width,height})
   if(n)await enter('tower')
   await act('sky')
   await fly('track'+n)
   let down=false
   const start=Date.now()
   while(Date.now()-start<115000){
    const r=await p.evaluate(()=>{
     if(document.querySelector('[data-sky="save"]'))return {end:true}
     const a=document.querySelector('.skyNeedle b')
     if(a&&a.style.left)return {x:(parseFloat(a.style.left)-50)/5.33,y:(parseFloat(a.style.top)-50)/7.41}
    })
    if(r?.end)break
    if(r){
     const x=width*.5+r.x*Math.min(width*.39,height*.57)/7.3,y=height*.52+r.y*height*.33/5.2
     await p.mouse.move(x,y)
     if(!down){await p.mouse.down();down=true}
    }
    await wait(182)
   }
   await p.mouse.up()
   await shot(n+'-result')
   report('flight',await p.locator('.skySheet').innerText())
   await fly('save')
   assert.equal(await p.innerText('[data-sky=save]'),'已入曲册')
   await fly('back')
   if(!n){
    await act('resume')
    await p.keyboard.press('m');await act('notes');await act('meet/east')
    await act('deliver')
    await wait(800);await shot('east-reply')
   }
   await act('choir')
   await wait(650)
   const title=await p.locator('.echoPage option:checked').innerText()
   assert.ok(title.includes('御风'))
   await act('choir-'+n%3)
   await p.locator('[data-row="1"]').click()
   await act('choir-hear')
   await wait(3720)
   await shot(n+'-answer')
   await p.waitForFunction(()=>document.querySelector('.echoSign b').textContent.includes('一支歌'))
   report('response',title)
   await act('choir-write');await act('choir-feast');await wait(3800)
   const name=await p.locator('.wh-choose').innerText()
   assert.ok(name.includes(['回澜','倒影','逐浪'][n%3]))
   await shot(n+'-fireworks')
   await p.reload();await act('start')
   await enter('show')
   assert.equal(await p.locator('.wh-choose').innerText(),name)
   report('reloaded',name)
   await p.keyboard.press('Escape')
 }
 await enter('music')
 await p.click('[data-muse=shelf]')
 const songs=await p.locator('.mu-saved').count()
 assert.equal(songs,8)
 await shot('shelf')
 assert.deepEqual(errors,[]);assert.deepEqual(unplanned,[])
 report('done',{songs,errors,unplanned})
}catch(e){report('issue',e.message.slice(0,240));throw e}finally{await b.close()}
