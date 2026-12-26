// Offline tour with real keyboard, pointer, and Chromium multi-touch events.
// node tests/titan-tour.mjs [dist/沧澜书院.html] [--mobile]
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {chromium} from 'playwright'
const mobile=process.argv.includes('--mobile')
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/titan/'+(mobile?'touch':'desktop')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const viewport=mobile?{width:390,height:844}:{width:1272,height:752}
 const page=await browser.newPage({offline:true,viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message)).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const now=Date.now()
 await page.clock.install({time:new Date(now)});await page.clock.pauseAt(new Date(now+370))
 const touch=await page.context().newCDPSession(page)
 const tick=async(n=1)=>{for(let i=0;i<n;i++)await page.clock.fastForward(115)}
 const status=()=>page.evaluate(()=>lens.course)
 const shot=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 async function load(){
  await page.goto(pathToFileURL(file).href+'#qa')
  await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:80,timeout:19000})
  await page.evaluate(()=>{lens.s.started=true;lens.s.muted=true;lens.s.quality='lite';lens.start()})
  await tick(3)
 }
 const centre=async sel=>{
  const b=await page.locator(sel).first().boundingBox()
  assert.ok(b,sel+' is hidden')
  return {x:b.x+b.width*.5,y:b.y+b.height*.5}
 }
 async function tap(sel){
  const {x,y}=await centre(sel)
  if(mobile)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
 }
 const target=k=>'[data-titan="'+k+'"]'
 const click=k=>tap(target(k))
 const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
 const hold=async(...ids)=>{
  const points=await Promise.all(ids.map(async(id,i)=>({...await centre(target(id)),id:i+1})))
  await send('touchStart',points);return points
 }
 const release=()=>send('touchEnd',[])
 const exitCheck=async()=>{
  await tick(2)
  const state=await page.evaluate(()=>{
   const kit=lens.world.fieldKit
   return {idle:lens.idle,mode:lens.mode,stage:!!document.querySelector('.txBattle'),
    hero:kit.hero.group.parent===kit.home,blade:kit.blade.group.parent===kit.home,
    shadow:kit.renderer.shadowMap.enabled,active:kit.renderer.getRenderTarget()===null,
    wrist:kit.hero.limbs[1].wrist.children.length,view:lens.world.p.view}
  })
  assert.deepEqual(state,baseline)
 }
 await load()
 const baseline=await page.evaluate(()=>{
  const kit=lens.world.fieldKit
  return {idle:'',mode:'world',stage:false,hero:true,blade:true,shadow:kit.renderer.shadowMap.enabled,
   active:true,wrist:kit.hero.limbs[1].wrist.children.length,view:lens.world.p.view}
 })
 await page.evaluate(()=>lens.rest('abyss'));await tick(2)
 await tap('.azTools [data-a=titan]');await tick(3)
 assert.equal((await status()).page,'menu')
 await shot('gate');await click('help');await shot('help');await click('menu')
 await click('rank/2');await click('ground');await tick(2)
 await click('pause');const paused=await status()
 await tick(4);assert.deepEqual(await status(),paused)
 await click('resume')
 for(let i=0;i<165&&(await status()).page==='play';i++)await tick()
 assert.equal((await status()).page,'loss');await shot('defeat')
 await click('again');await tick(2);assert.equal((await status()).hp,100)
 await click('pause');await click('menu')
 await click('rank/0');await click('ground');await tick(3);await shot('ground')
 if(mobile){
  const [p]=await hold('stick');await send('touchMove',[{...p,x:p.x+29}]);await tick(6)
  await release();assert.ok((await status()).x>1)
  await hold('up','attack');await tick(16);await shot('cloud')
  await tick(13);await release();await tick(2);assert.ok((await status()).y>70)
  assert.ok((await status()).hits>=5)
  await click('craft');await tick(5);await shot('wing')
  assert.equal((await status()).craft,'wing')
  await hold('down');await tick(10);await release()
  assert.ok((await status()).y<70)
  await page.setViewportSize({width:844,height:390});await tick(3);await shot('landscape')
  await page.setViewportSize(viewport);await tick(2)
  await click('craft');await click('pause');await click('menu')
  await click('air');await tick(3);await shot('air')
 }else{
  await page.keyboard.press('3');await tick()
  assert.equal((await status()).target,2);assert.ok((await status()).manual)
  await page.keyboard.press('Tab');assert.equal((await status()).target,3)
  await page.mouse.move(770,292);await page.mouse.down({button:'right'})
  await page.mouse.move(870,240,{steps:4});await page.mouse.up({button:'right'})
  await page.mouse.wheel(0,190);await tick(2)
  assert.ok((await status()).free);assert.ok((await status()).zoom>4.94)
  await page.keyboard.press('r');await tick()
  assert.equal((await status()).free,false);assert.equal((await status()).manual,false)
 }
 async function battle(name){
  if(mobile)await hold('attack')
  else await page.keyboard.down('j')
  let seen=false,spell=false,n=0,s=await status()
  while(s.page==='play'&&n++<550){
   const dodge=s.hazard&&!s.hazard.resolved&&s.until<.18&&!s.cooldown
   if(s.hazard&&!seen){seen=true;await shot(name+'-warning')}
   if(dodge||s.chi===100){
    if(mobile){
     await release();await click(dodge?'dodge':'burst')
     await tick();await hold('attack')
    }else await page.keyboard.press(dodge?'k':'q')
    if(!dodge&&!spell){spell=true;await tick(2);await shot(name+'-nine')}
   }
   await tick();s=await status()
  }
  if(mobile)await release()
  else await page.keyboard.up('j')
  assert.equal(s.page,'drop',JSON.stringify(s))
  assert.equal(s.enemy,0);assert.ok(s.loot?.gifts?.length)
  await tick(6);await shot(name+'-drop')
  await click('finish');await shot(name+'-victory')
  assert.equal((await status()).page,'win')
  console.log(name,'elapsed',s.elapsed.toFixed(1),'hits',s.hits,'perfect',s.perfect,'highest',s.maxHeight.toFixed(1),'loot',JSON.stringify(s.loot))
  return s
 }
 const first=await battle(mobile?'touch-flight':'on-foot')
 if(mobile)assert.ok(first.maxHeight>=70)
 else assert.equal(first.maxHeight,0)
 await click('menu');await click('book');await shot('records');await click('menu')
 await click('exit');await exitCheck()
 await page.evaluate(()=>lens.enter('sword'));await tick(2)
 await tap('[data-sw=titan]');await tick(2)
 assert.equal((await status()).page,'menu')
 if(!mobile){
  await click('rank/1');await click('air');await tick(4)
  await page.keyboard.down('w');await tick(12);await page.keyboard.up('w')
  await tick(2);await shot('air')
  await page.keyboard.press('f');await tick(5);await shot('wing')
  await page.keyboard.press('f')
  const second=await battle('on-sword');assert.ok(second.maxHeight>=70)
 }
 await click('exit');await tick(3)
 const record=await page.evaluate(()=>({book:lens.s.modes.titan,coin:lens.s.modes.vault.coin,gear:lens.s.modes.vault.box,hero:lens.world.fieldKit.hero.group.parent===lens.world.fieldKit.home}))
 assert.ok(record.hero);assert.equal(record.book.wins[0],1);assert.equal(record.book.losses[2],1)
 assert.ok(record.coin>60);assert.ok(record.book.times[0]>0)
 await load()
 assert.deepEqual(await page.evaluate(()=>lens.s.modes.titan),record.book)
 assert.deepEqual(await page.evaluate(()=>lens.s.modes.vault.box),record.gear)
 assert.equal(await page.evaluate(()=>lens.s.modes.vault.coin),record.coin)
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch':'Desktop','entry, pause, defeat, retry, victory, loot, save and return passed')
}finally{await browser.close()}
