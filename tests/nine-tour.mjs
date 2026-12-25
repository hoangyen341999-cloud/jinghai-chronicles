// Public UI only. All interactions run on the standalone file with the
// network disabled, without loading the QA entry point.
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const phone=process.argv.includes('--touch'),apple=process.argv.includes('--webkit')
const url=pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1320,height:780},hasTouch:phone,offline:true,locale:'zh-CN',reducedMotion:phone?'reduce':'no-preference'})
const errors=[]
const out='tmp/nine/'+(apple?'webkit':'chrome')+(phone?'touch':'d')
fs.mkdirSync(out,{recursive:true})
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
p.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
p.setDefaultTimeout(18000)
const hit=sel=>p.locator(sel+':visible').first()[phone?'tap':'click']()
const act=(v,a='a')=>hit('[data-'+a+'="'+v+'"]'),sky=v=>act(v,'nine'),pit=v=>act(v,'abyss')
const shot=async name=>{await p.waitForTimeout(260);await p.screenshot({path:out+'/'+name+'.jpg',quality:94})}
try{
 await p.goto(url);await hit('#start:enabled')
 await act('roam');await shot('menu');await act('nine')
 await p.waitForSelector('.skyTabs')
 await shot('nine');assert.equal(await p.locator('.skyTabs button').count(),9)
 for(const i of [0,1,2,3,4,5,6,7,8]){
  await sky('land/'+i)
  await hit('.skyPick')
  await p.waitForSelector('.skyTime input')
  if(i===2){
   await sky('pause');await sky('next');await shot('snow')
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(320);await p.keyboard.up('ArrowRight')
   await sky('reset');await sky('clean');await hit('.skyPoem canvas')
   await sky('pause')
  }
  await p.locator('.skyTime input').evaluate(el=>{el.value=1000;el.dispatchEvent(new Event('input',{bubbles:true}))})
  await p.waitForSelector('.skyEarn')
  if(i===8){assert.match(await p.locator('.skyEarn').innerText(),/九天行者/);await shot('seals')}
  await sky('atlas')
 }
 await sky('leave');await act('roam');await act('verse')
 await p.locator('.vFind input').fill('枯藤老树昏鸦')
 await act('find','verse');assert.match(await p.locator('.vPage h3').innerText(),/天净沙/)
 await shot('poems');await hit('.tripVerse');await p.waitForSelector('.skyTime')
 await sky('read');assert.match(await p.locator('.vPage h3').innerText(),/天净沙/)
 await act('back');await act('roam');await act('abyss');await shot('menuAbyss')
 await pit('start');await p.waitForSelector('.azBoss');await pit('pause');await pit('exit')
 await act('roam');await act('direct/show');await p.waitForSelector('.wh-show')
 await act('borrow');await act('jump5');await shot('lights');await act('return')
 await p.reload();await hit('#start:enabled');await act('roam');await act('nine')
 await p.waitForSelector('.skyTabs');assert.match(await p.locator('.skyBadge').innerText(),/9 \/ 9/)
 assert.deepEqual(errors,[])
 console.log('PASS',out,'offline 9 skies, saved seals, poetry, volcano and lanterns')
}catch(e){console.log(errors);await shot('error');throw e}finally{await b.close()}

