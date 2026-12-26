import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const out='tmp/check/';fs.mkdirSync(out,{recursive:true})
try{
 const mobile=process.argv.includes('--mobile')
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:864},isMobile:mobile,hasTouch:mobile,offline:true,deviceScaleFactor:1})
 const errors=[],clock=p.clock
 p.on('pageerror',e=>{console.log(e.stack.slice(0,420));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));errors.push(m.text().slice(0,175))}})
 const cdp=await p.context().newCDPSession(p)
 const now=Date.now()
 await clock.install({time:new Date(now)});await clock.pauseAt(new Date(now+521))
 await p.goto(pathToFileURL('dist/剑气长城-v'+JSON.parse(fs.readFileSync('package.json')).version+'.html').href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70,timeout:15000})
 await p.evaluate(()=>{Object.assign(lens.s,{quality:'lite',muted:true,started:true})})
 const tick=async(n=1,ms=67)=>{for(let i=0;i<n;i++)await clock.fastForward(ms)}
 const click=async(id,key='watch')=>{await p.evaluate(([k,v])=>{
  const a=[...document.querySelectorAll('[data-'+k+'="'+v+'"]')].find(b=>b.offsetWidth&&!b.disabled)
  if(!a)throw Error('missing '+k+' '+v+' '+JSON.stringify(lens.siege))
  a.click()
 },[key,id]);await tick(2)}
 const see=async id=>{
  await tick(3)
  const buf=Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,fromSurface:true})).data,'base64')
  fs.writeFileSync(out+(mobile?'m-':'')+id+'.jpg',buf)
  console.log(id,await p.evaluate(()=>JSON.stringify([lens.siege?.phase,lens.siege?.line,lens.idle,lens.siege?.clock,lens.s.modes.siege.known])))
 }
 const set=async a=>{await p.evaluate(x=>lens.s.modes.siege.elapsed=x,a);await tick(2)}
 const war=()=>p.evaluate(()=>lens.s.modes.fronts)
 const reload=async()=>{
  await p.reload();await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:60,timeout:19000})
  await click('start','a')
 }
 await click('fronts','a');await click('relic')
 for(const k of '鲸月潮')await click('seal/'+k)
 await click('receive');await click('look/forge');await click('deploy')
 await p.keyboard.press('e');await p.keyboard.down('j')
 for(let i=0;i<16;i++){
  await p.keyboard.press('q');await tick(29,118)
  if(await p.evaluate(()=>lens.course.result))break
 }
 await p.keyboard.up('j');await see('fieldwin')
 let f=(await war()).sites[3]
 assert.equal(f.result,'saved')
 assert.equal(f.breach+f.allied+f.kills,144)
 console.log('Saved',f.kills,f.guards.length)
 await click('exit','ft')
 await tick(1,430000);await see('fallenlines')
 assert.ok((await war()).sites.filter(q=>q.result==='lost').length>1)
 await click('look/star');assert.ok(await p.locator('[data-watch=deploy]').isDisabled())
 await click('scout/rift');await click('scout/star');await see('void')
 await click('fronts');await click('back')
 await p.evaluate(()=>lens.world.go('star',true));await tick(4)
 assert.ok(await p.evaluate(()=>Math.abs(lens.world.p.x)<3))
 await p.evaluate(()=>lens.save());await reload()
 assert.equal((await war()).sites[3].result,'saved')
 assert.equal((await war()).sites[8].result,'lost')
 await tick(1,1200000);await tick(1,18000);await click('restart')
 await p.keyboard.press('g');await tick(2);await click('look/sword');await click('deploy')
 await p.keyboard.down('j')
 for(let k=0;k<10;k++){
  await tick(27,115)
  if(await p.evaluate(()=>lens.siege.fallen))break
 }
 await p.keyboard.up('j')
 assert.equal(await p.evaluate(()=>lens.siege.fallen),true)
 await tick(3,900);await see('wounded')
 await reload()
 assert.ok(await p.evaluate(()=>lens.siege.fallen))
 assert.equal((await war()).hp,0)
 await click('wait','soul');await click('skip','soul');await tick(4)
 assert.equal((await war()).sites.filter(g=>g.result==='lost').length,10)
 await see('daybreak')
 await tick(1,153000);await tick(1,17500)
 assert.equal(await p.locator('[data-watch=echo]').count(),0)
 await click('restart')
 assert.equal((await war()).hp,100)
 assert.deepEqual(errors,[])
 console.log('Battle, ward loss, time skip, post-mortem reload, and new day passed')
}finally{await browser.close()}
