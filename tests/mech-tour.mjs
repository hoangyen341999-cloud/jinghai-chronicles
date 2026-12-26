// Offline smoke test of the packaged game. #qa skips the prologue and exposes
// save state for inspection. Combat uses public controls and real input events.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const version=JSON.parse(fs.readFileSync('package.json')).version
const file=process.env.LING_HTML||'dist/剑气长城-v'+version+'.html'
const dir='tmp/mech-tour'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
for(const mobile of process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true]){
 const label=mobile?'mobile':'desktop'
 const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
 const p=await browser.newPage({offline:true,viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1})
 const cdp=await p.context().newCDPSession(p),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+300))
 const tick=async(n=1,dt=84)=>{while(n-->0)await p.clock.fastForward(dt)}
 const page=()=>p.evaluate(()=>document.querySelector('.mcArena')?.dataset.page)
 const hint=()=>p.evaluate(()=>document.querySelector('.mcTip b')?.textContent)
 const wait=async(cond,n=60)=>{
  for(let i=0;i<n;i++){
   if(await cond())return
   await tick()
  }
  throw Error('等待超时 '+JSON.stringify([await page(),await hint(),errors]))
 }
 const read=()=>p.evaluate(()=>({mode:lens.mode,stats:lens.s.modes.mech,vault:lens.s.modes.vault}))
 const shot=async name=>{
  await p.evaluate(()=>document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).forEach(a=>a.finish()))
  const data=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true})
  fs.writeFileSync(dir+'/'+label+'-'+name+'.jpg',Buffer.from(data.data,'base64'))
  console.log(label,name,await page(),await hint())
 }
 const point=async selector=>{
  const point=await p.evaluate(selector=>{
   const el=[...document.querySelectorAll(selector)].find(e=>e.offsetWidth&&!e.disabled&&!e.closest('[inert]'))
   if(!el)throw Error('找不到 '+selector+'，当前画面 '+document.body.innerText.slice(0,220))
   el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
   const r=el.getBoundingClientRect()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
  },selector)
  return point
 }
 const press=async(selector)=>{
  const {x,y}=await point(selector)
  if(mobile)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
 }
 const hit=async k=>{await press('[data-mech="'+k+'"]');await tick()}
 const keymap={guard:'l',dodge:'Space',kick:'k',punch:'j',up:'w',right:'d',left:'a',down:'s'}
 const move=async k=>mobile?press('[data-mech="'+k+'"]'):p.keyboard.press(keymap[k])
 const hold=async(k,on)=>{
  if(!mobile)return on?p.keyboard.down(keymap[k]):p.keyboard.up(keymap[k])
  if(on)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,...await point('[data-mech="'+k+'"]')}]})
  else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 const open=async()=>{
  if(p.url()==='about:blank')await p.goto(pathToFileURL(file).href+'#qa')
  else await p.reload()
  await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:75,timeout:22000})
  await tick(2)
  await press((await read()).mode==='world'?'[data-a=roam]':'[data-a=trips]');await tick(6)
 }
 try{
  await open()
  await press('[data-a="direct/sword"]');await tick(5)
  await shot('island')
  await press('[data-sw=mech]');await wait(async()=>await page()==='menu')
  await tick(6);await shot('menu')
  await hit('rules');assert.equal(await page(),'rules');await hit('closeRules')
  await hit('start0');await tick(3)
  await shot('ready')
  await move('punch');await tick(2);await shot('punch')
  assert.match(await hint(),/踢腿/)
  await tick(2);await move('kick');await tick(3);await shot('kick')
  await wait(async()=>/直拳将至/.test(await hint()))
  await tick(2);await shot('wind')
  await hold('guard',true)
  await wait(async()=>/反击/.test(await hint()))
  await shot('block');await hold('guard',false)
  await move('punch');await tick(3);await shot('counter')
  await wait(async()=>await page()==='result')
  assert.equal((await read()).stats.trained,true)
  await shot('lesson')
  const prior=(await read()).vault?.box?.wind??2
  await hit('start1')
  await hold('up',true);await tick(3);await hold('up',false)
  await move('dodge');await tick(2);await shot('step')
  await hit('pause');assert.equal(await page(),'pause')
  await hit('rules');await hit('closeRules');assert.equal(await page(),'pause')
  await tick(3);await hit('resume');assert.equal(await page(),'fight')
  if(mobile){
   await p.setViewportSize({width:844,height:390});await tick(2);await shot('landscape')
   await p.setViewportSize(viewport);await tick(2)
  }
  for(let i=0;i<50&&await page()==='fight';i++){
   await move(i%2?'kick':'punch')
   await tick(4)
  }
  assert.equal(await page(),'result')
  await shot('win')
  const state=await read()
  assert.equal(state.stats.wins[1],1)
  assert.equal(state.vault.box.wind,prior+1)
  await hit('menu');await hit('start3')
  await wait(async()=>await page()==='result',135)
  await shot('loss')
  assert.equal((await read()).vault.coin,state.vault.coin)
  assert.match(await p.locator('.mcPaper h2').innerText(),/惜败/)
  await hit('retry');await tick(2);assert.equal(await page(),'fight')
  await hit('pause');await hit('menu');await hit('sword');await tick(5)
  assert.equal((await read()).mode,'sword')
  await press('[data-sw=mech]');await wait(async()=>await page()==='menu')
  await hit('exit');await tick(3);assert.equal((await read()).mode,'world')
  assert.equal(await p.locator('.mcArena').count(),0)
  await open()
  const direct=await p.locator('[data-a="mech"]:visible').count()
  if(direct){
   await press('[data-a=mech]');await wait(async()=>await page()==='menu')
   await tick(2);await shot('return')
   await hit('exit')
  }
  assert.equal((await read()).stats.wins[1],1)
  assert.equal((await read()).vault.box.wind,prior+1)
  assert.deepEqual(errors,[])
  fs.writeFileSync(dir+'/'+label+'.json',JSON.stringify({version,viewport,stats:state.stats,reward:state.vault.history[0],direct,errors},null,2))
 }catch(e){await shot('failed');console.log(errors);throw e}
 finally{await p.close()}
}
}finally{await browser.close()}
