import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir='tmp/grove/',output=dir+(process.env.PREFIX||'run')+'-'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await browser.newPage({viewport:{width:+process.env.W||1380,height:+process.env.H||830},hasTouch:!!process.env.TOUCH,offline:true})
const error=[]
p.on('pageerror',e=>{error.push(e.message);console.log(e.message.slice(0,175))}).on('request',r=>{if(/^https?:/.test(r.url()))error.push(r.url())}).on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));error.push(m.text().slice(0,80))}})
p.setDefaultTimeout(17000)
const status=()=>p.evaluate(()=>lens.course)
const shot=async id=>{await p.screenshot({path:output+id+'.jpg',quality:95})}
const tap=s=>p.locator(s+':visible:not([inert] *)').first()[process.env.TOUCH?'tap':'click']()
const act=id=>tap('[data-a="'+id+'"]')
const cmd=id=>tap('[data-wood="'+id+'"]')
const wait=ms=>p.waitForTimeout(ms)
const loaded=kind=>p.waitForFunction(k=>lens.course?.kind===k,kind)
const fly=async i=>{
 await cmd('book');await cmd('lead/'+i)
 await p.waitForFunction(()=>!lens.course.travelling,null,{timeout:48000})
 await wait(400)
 const a=await status()
 console.log(i,JSON.stringify(a))
 if(a.near!==i){await shot('miss'+i);throw Error('wrong point '+i)}
 await cmd('see/'+i)
 await p.waitForSelector('.glade-screen:not([hidden])')
 if(i===6){
  await wait(380);await shot(a.kind+'-box')
  for(const side of ['outside','inside']){
   await tap('[data-vault="'+side+'"]')
   await wait(230);await shot(a.kind+'-'+side)
  }
 }
 await cmd('close')
}
try{
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.evaluate(quality=>{lens.s.quality=quality;lens.s.muted=true;lens.s.started=true;lens.start()},process.env.QUALITY||'auto')
 await act('roam');await p.waitForSelector('[data-a="forest/tree"]');await wait(420);await shot('menu')
 const start=process.env.START||'tree'
 await act('forest/'+start);await loaded(start)
 for(let kind of [start,start==='tree'?'mushroom':'tree']){
  await loaded(kind);await wait(600)
  console.log(await status())
  await shot(kind)
  if(process.env.SHORT){
   await p.keyboard.press('h');await wait(180);await shot(kind+'-clean');await p.keyboard.press('h')
   await cmd('night');await wait(2300);await shot(kind+'-alt');await cmd('night')
  }
  await cmd('book');await shot(kind+'-book');await cmd('close')
  await cmd('guide');await wait(240);await shot(kind+'-guide');await cmd('cancel')
  if(!process.env.SHORT){
   for(const i of (process.env.ORDER||'012345678').split('').map(Number))await fly(i)
   if(!process.env.ORDER)assert.equal((await status()).visits,9)
  }
  if(kind===start)await cmd('next')
 }
 await cmd('exit');await wait(400)
 await shot('back')
 assert.equal(await p.evaluate(()=>lens.idle),'')
 if(!process.env.SHORT){
  await p.reload();await p.waitForSelector('#start:enabled');await tap('#start')
  await act('chart');await act('forest/'+start);await loaded(start)
  if(!process.env.ORDER)assert.equal((await status()).visits,9)
  await cmd('exit')
 }
 assert.deepEqual(error,[])
 console.log('OK')
}catch(e){
 console.error(e.message.slice(0,500));await shot('error');process.exitCode=1
}finally{await browser.close()}
