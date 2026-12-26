import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const out='tmp/tour/';fs.mkdirSync(out,{recursive:true})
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
 await see('start')
 await click('start','a');await tick(6);await see('hud')
 await click('book');await see('book')
 for(let i=0;i<4;i++){
  await click('talk/'+i)
  await see('npc'+i)
  await click('more')
  if(!i){await click('reply/0');await see('wrong')}
  await click('reply/'+[1,2,0,1][i])
  assert.equal(await p.evaluate(()=>lens.s.modes.siege.known),i+1)
  assert.equal(await p.locator('.whaleReward[data-kind=seal]').count(),1)
  if(i===3){
   await tick(1,1200);await see('four-seals')
   await p.locator('.whaleReward .wrSkip').evaluate(el=>el.click())
   assert.equal(await p.locator('.whaleReward').count(),0)
  }
 }
 await click('book');await see('complete')
 await click('go/forge');await set(1439);await see('warning')
 await tick(1,1010);await set(1445);await see('day')
 await set(1462);await see('ruins1')
 await set(1474);await see('ruins2')
 await click('go/forge');await see('stand')
 await set(1508);await see('choice')
 assert.equal(await p.evaluate(()=>lens.s.modes.siege.last),'forge')
 await set(1530);await see('last')
 await set(1579);await see('ashes')
 await set(1585);await see('ash2')
 await set(1590);await see('loss')
 assert.equal(await p.evaluate(()=>lens.s.modes.siege.outcome),'lost')
 if(!process.argv.includes('--skip')){
  await tick(9,2000);await click('echo');await see('back')
  assert.equal(await p.evaluate(()=>lens.idle),'rampart')
  await set(1590);assert.equal(await p.locator('[data-watch=echo]').count(),0)
 }
 await tick(9,2000);await click('restart');await tick(3)
 await click('book');await click('go/sword');await set(1509);await see('sword')
 assert.equal(await p.evaluate(()=>lens.s.modes.siege.last),'sword')
 await set(1535);await see('sword2')
 await p.evaluate(()=>lens.save())
 await p.reload()
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70,timeout:15000})
 await p.evaluate(()=>lens.start());await tick(3)
 assert.equal(await p.evaluate(()=>lens.s.modes.siege.last),'sword')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
