import {chromium} from 'playwright'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const works=JSON.parse(fs.readFileSync('gallery/纸鸢笔迹.json'))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(let [w,h] of [[1372,812],[390,844],[740,360]]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<900})
  const e=[]
  p.on('pageerror',err=>e.push(err.stack.slice(0,210))).on('console',m=>{if(m.type()==='error')e.push(m.text().slice(0,120))})
  p.setDefaultTimeout(11000)
  const shot=async(name,ms=575)=>{await delay(ms);await p.screenshot({path:'tmp/kite-'+w+'-'+name+'.jpg',quality:94})}
  await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
  const a=k=>p.locator('[data-a="'+k+'"]:visible').last()[w<900?'tap':'click'](),d=k=>p.locator('[data-d="'+k+'"]:visible').last()[w<900?'tap':'click']()
  await p.waitForSelector('#start:enabled')
  await p.evaluate(works=>lens.s.modes.shu={works},works)
  await p.click('#start')
  const select=async n=>{
   await p.keyboard.press('m')
   await a('direct/shu')
   if(!await p.locator('[data-d=gallery]:visible').count())await d('paint')
   await d('gallery');await d('artwork-'+n)
  }
  await select(0);await shot('shelf')
  await d('kite-0')
  await p.waitForFunction(()=>lens.mode==='world')
  await shot('start')
  await p.keyboard.press('m');await a('hop/gate')
  await shot('gate',1850)
  await p.keyboard.down('w');await shot('bridge',2230);await p.keyboard.up('w')
  await a('night');await shot('night',2200)
  await p.reload()
  await p.click('#start')
  const active=()=>p.evaluate(()=>lens.s.modes.shu.works.map(k=>!!k.flying))
  assert.deepEqual(await active(),[true,false])
  await shot('restored')
  await select(1);await d('kite-1')
  assert.deepEqual(await active(),[false,true])
  await p.evaluate(()=>lens.go('east',true))
  await shot('east',800)
  await select(1);await d('kite-1')
  assert.deepEqual(await active(),[false,false])
  assert.deepEqual(await p.evaluate(()=>lens.s.modes.shu.works),works)
  assert.deepEqual(e,[])
  console.log('round trip',w)
  await p.close()
 }
}finally{await b.close()}
