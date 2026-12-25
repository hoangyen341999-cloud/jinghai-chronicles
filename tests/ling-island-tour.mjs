import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const version=JSON.parse(fs.readFileSync('package.json')).version
const mobile=process.argv.includes('--mobile')
const file=process.env.LING_HTML||'dist/剑气长城-v'+version+'.html'
const out='tmp/ling-tests/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:816},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,370))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,180));console.log(m.text().slice(0,180))}})
 const cdp=await page.context().newCDPSession(page)
 const t=Date.now()
 await page.clock.install({time:new Date(t)})
 await page.clock.pauseAt(new Date(t+510))
 const tick=async(n=1,ms=115)=>{while(n-->0)await page.clock.fastForward(ms)}
 const click=async (action,key='a')=>{
  await page.evaluate(([action,key])=>{
   const buttons=Array.from(document.querySelectorAll('[data-'+key+']'))
   const button=buttons.find(a=>a.getAttribute('data-'+key)===action&&a.offsetWidth&&!a.disabled&&!a.closest('[inert]'))
   if(!button)throw Error('Missing '+key+' '+action+' in '+[lens.mode,lens.modal,lens.idle].join(','))
   button.click()
  },[action,key])
  await tick()
 }
 const shot=async name=>{
  await tick(2)
  await page.evaluate(()=>document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).forEach(a=>a.finish()))
  const buf=Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,fromSurface:true})).data,'base64')
  fs.writeFileSync(out+(mobile?'m-':'')+name+'.jpg',buf)
  console.log(name,await page.evaluate(()=>[lens.modal,lens.idle,lens.mode]))
 }
 await page.goto(pathToFileURL(file).href+'#qa')
 await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:75,timeout:22000})
 await page.evaluate(()=>Object.assign(lens.s,{quality:'lite',muted:true}))

 await click('ling-start');await tick(4);await shot('island')
 assert(await page.evaluate(()=>!!lens.world))
 await click('ling-gate');await shot('gate')
 await click('ling-take');await shot('stone')
 await click('ling-pick');await shot('egg')
 await click('ling-lift/1')
 await click('ling-altar');await shot('altar')
 await click('ling-hatch')
 await tick(23);await shot('hatch')
 const who=await page.evaluate(()=>lens.s.modes.ling.following)
 await click('ling-ride/'+who);await shot('ride')
 assert.equal(await page.evaluate(()=>lens.world.trek.mode),who)
 await click('motion/pulse')
 assert(await page.evaluate(()=>lens.world.trek.cooldown>0))
 await page.keyboard.press('k');await tick();await shot('book')
 await click('ling-wild/fox');await shot('fox')
 await click('ling-gate');await click('ling-take')
 await click('ling-book');await click('ling-wild/fox')
 for(let i=0;i<3;i++){
  await click('ling-bind/fox')
  if(await page.evaluate(()=>lens.s.modes.ling.following==='fox'))break
  await click('ling-gate');await click('ling-take');await click('ling-wild/fox')
 }
 assert.equal(await page.evaluate(()=>lens.s.modes.ling.following),'fox')
 await click('back');await tick();await shot('company')
 assert(await page.evaluate(()=>lens.world.ling.party.visible))
 await page.keyboard.press('k');await tick();await click('audience/ling');await shot('mentor')
 await click('back')
 for(const id of ['dragon','rabbit','pegasus','qilin','crane']){
  await page.keyboard.press('k');await tick();await click('ling-wild/'+id);await shot(id);await click('back')
 }
 await click('chart');await click('pin/ling');await shot('chart')
 await click('hop/gate');await tick(3)
 assert(await page.evaluate(()=>lens.world.ling.party.visible&&lens.world.p.x>-60))
 const saved=await page.evaluate(()=>lens.s.modes.ling)
 assert(saved.allies[who]>0&&saved.allies.fox>0&&saved.hatches===1)
 await page.reload()
 await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:75,timeout:32000})
 await click('start');await tick(3)
 assert.deepEqual(await page.evaluate(()=>lens.s.modes.ling),saved)
 assert(await page.evaluate(()=>lens.world.ling.party.visible))
 await page.keyboard.press('k');await tick()
 await click('ling-follow/rest')
 assert(!(await page.evaluate(()=>lens.world.ling.party.visible)))
 await page.keyboard.press('k');await tick()
 await click('ling-follow/fox');await tick()
 assert(await page.evaluate(()=>lens.world.ling.party.visible))
 await shot('reloaded')
 assert.deepEqual(errors,[])
 console.log('Offline tour passed.')
}finally{await browser.close()}
