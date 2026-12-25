import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const dir='tmp/asc/'
fs.mkdirSync(dir,{recursive:true})
try{
 const p=await b.newPage({offline:true,viewport:{width:856,height:492},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message)).on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,145))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const now=Date.now()
 await p.clock.install({time:new Date(now)});await p.clock.pauseAt(new Date(now+420))
 p.setDefaultTimeout(20000)
 async function load(){
  await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
  await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70})
  await p.evaluate(()=>{lens.s.started=true;lens.s.quality='lite';lens.s.muted=true;document.querySelector('#ascend [data-a="abyss"]').click()})
  await p.clock.fastForward(100)
  assert.equal((await status()).page,'menu')
 }
 const status=()=>p.evaluate(()=>lens.course)
 const click=async command=>p.evaluate(x=>{
  const b=document.querySelector('[data-abyss="'+x+'"]')
  if(!b||b.disabled)throw Error(x+' not enabled on '+lens.course.page)
  b.click()
 },command)
 const shot=name=>p.screenshot({path:dir+'audit-'+name+'.jpg',quality:94})
 await load()
 await click('pick/3');await click('sky');await click('start')
 await p.clock.fastForward(120);await click('pause')
 const paused=await status()
 await p.clock.fastForward(480)
 assert.deepEqual(await status(),paused)
 await click('resume')
 for(let j=0;j<200&&(await status()).page==='play';j++)await p.clock.fastForward(120)
 assert.equal((await status()).page,'loss')
 await shot('loss');await click('menu')
 await click('calm');await click('relay');await click('relayStart')
 for(let boss=0;boss<4;boss++){
  await p.keyboard.down('j')
  let frame=0,s=await status()
  assert.equal(s.boss,boss);assert.ok(s.relay)
  while(s.page==='play'&&frame++<420){
   if(s.chi===100)await p.keyboard.press('q')
   const h=s.hazard,q=h?.shapes?.[0]
   if(h&&!h.resolved){
    const fire=h.kind==='sun'?h.wind+(Math.hypot(s.x,s.z+6)-.44)/7.72:h.kind==='ice'?h.wind+(7.7-Math.hypot(s.x,s.z)-.44)/6.05:h.wind
    if(h.age>fire-.112&&!s.reload)await p.keyboard.press('Space')
   }
   await p.clock.fastForward(119)
   s=await status()
  }
  await p.keyboard.up('j')
  console.log(s.boss,s.page,s.hp,s.parries,s.loot)
  assert.equal(s.page,'drop')
  assert.equal(s.wins,boss+1)
  for(let j=0;j<10;j++)await p.clock.fastForward(118)
  await shot('burst'+boss)
  if(boss%2===0)await click('finish')
  else for(let j=0;j<15;j++)await p.clock.fastForward(118)
  assert.equal((await status()).page,'win')
  await shot('win'+boss)
  if(boss<3)await click('continue')
 }
 await click('menu');await click('vault')
 await shot('vault')
 await click('wear/3')
 const book=await p.evaluate(()=>lens.s.modes.abyss)
 assert.equal(book.slot,3)
 assert.equal(book.wins,4)
 assert.ok(book.jewels>=7&&book.chains[0]>0)
 await click('exit')
 await p.reload()
 await load()
 assert.deepEqual(await p.evaluate(()=>lens.s.modes.abyss),book)
 assert.deepEqual(errors,[])
 console.log('Defeat, pause, four real battles, drops, tally, gear selection, reload passed')
}finally{await b.close()}
