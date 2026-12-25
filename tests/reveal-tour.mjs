import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {letters,turns} from '../src/curriculum-brush.js'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1340,height:840},offline:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12500)
 fs.mkdirSync('tmp/grove',{recursive:true})
 const shot=name=>p.screenshot({path:'tmp/grove/'+name+'.jpg',quality:91})
 const start=async()=>{
  await p.waitForSelector('#start:enabled')
  await p.evaluate(()=>{lens.s.muted=true;lens.s.started=true;lens.start()})
  await p.waitForFunction(()=>lens.mode==='world')
 }
 const see=async(shown)=>{
  for(const where of ['chart','learn','jie','he','prefs']){
   await p.evaluate(where=>lens.open(where),where)
   const text=await p.locator('#sheet').innerText()
   assert.equal(/太极|八卦|五行|卦|乾礼|艮为山|兑为泽|坎数|听八方/.test(text),shown,where+text.slice(0,50))
   if(where==='chart'){await p.waitForTimeout(250);await shot(shown?'awake':'bud')}
   await p.evaluate(()=>lens.back())
  }
  await p.evaluate(()=>lens.world.overview());await p.waitForTimeout(1100)
  await shot(shown?'dial-after':'dial-before')
 }
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await start()
 await p.evaluate(()=>{
  lens.s.modes.li={curriculum:Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,{stars:2,runs:4}]))}
  lens.s.found['garden/jie']={};lens.s.found['garden/he']={}
  lens.world.refreshDial()
 })
 await see(false)
 await p.evaluate(()=>lens.enter('shu',true))
 assert.equal(await p.locator('.cu-gua').count(),0)
 await p.click('[data-lesson="1"]')
 for(const g of '一二三'){
  for(const l of letters[g])for(const key of turns(l))await p.keyboard.press(key)
  if(g!=='三')await p.click('[data-cu=next]')
 }
 await p.waitForSelector('.cu-finale')
 assert.match(await p.locator('.cu-finale').innerText(),/八关已过/)
 await p.click('[data-cu=map]')
 assert.ok(await p.locator('.cu-gua').count())
 await p.click('[data-cu=back]')
 await see(true)
 await p.reload();await start()
 await p.evaluate(()=>lens.open('learn'))
 assert.match(await p.locator('#sheet').innerText(),/太极台/)
 assert.deepEqual(errors,[])
 console.log('7 unique wins, two auxiliary visits, 8th chapter, live art swap and reload passed')
}finally{await b.close()}
