// Run a full day at wall speed with an empty browser profile, and count the
// resulting collapse stages from the public save. Intentionally no fake timers.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {day,phase} from '../src/siege-rules.js'
const file=process.env.DAY_FILE||'dist/剑气长城-v'+JSON.parse(fs.readFileSync('package.json')).version+'.html'
const out='tmp/soak/'+(process.env.PASS_NAME||'actual')+'/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:812,height:507},deviceScaleFactor:1})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(20000)
 await p.goto(pathToFileURL(file).href)
 const click=s=>p.locator(s).first().click()
 await click('#yunSkip');await click('[data-yun-id="28"]');await click('#yunNext');await click('[data-yun-mode=siege]');await click('#yunEnter')
 await p.waitForSelector('.sqDial:visible')
 const at=Date.now(),log=[],seen=new Set(),read=()=>p.evaluate(()=>{
   const g=JSON.parse(localStorage.getItem('lingxiao-v5'))
   const {elapsed,outcome,last}=g.modes.siege
   return {elapsed,outcome,last,active:g.road,visible:!document.hidden,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),dom:document.getElementsByTagName('*').length}
 })
 console.log('Day begins',new Date(at).toISOString(),file)
 while(Date.now()-at<1700*1000){
  let state=await read()
  const t=(Date.now()-at)/1000,n=phase(state)
  const entry={t:Math.round(t*10)/10,...state,n}
  if(!seen.has(n)||log.length%15===0){
   console.log(JSON.stringify(entry))
   if(!seen.has(n))await p.screenshot({path:out+'stage'+n+'.jpg',quality:90})
   seen.add(n)
  }
  log.push(entry)
  fs.appendFileSync(out+'history.jsonl',JSON.stringify(entry)+'\n')
  assert.equal(state.active,'siege')
  assert(state.visible)
  if(state.outcome==='lost'){
   assert.equal(state.elapsed,day+150)
   assert(Math.abs(t-state.elapsed)<15,'elapsed '+t)
   break
  }
  // Let the siege progress with the notebook open, as during reading.
  if(t>15&&t<35&&!await p.locator('[data-watch="talk/0"]:visible').count())await click('.sqDial')
  if(t>day-50&&t<day-15&&await p.locator('[data-watch="talk/0"]:visible').count())await p.keyboard.press('Escape')
  await new Promise(done=>setTimeout(done,4000))
 }
 assert.equal(log.at(-1).outcome,'lost')
 assert.deepEqual([...seen],[0,1,2,3,4,5,6])
 await p.reload();await click('#yunSkip');await click('#yunNext');await click('[data-yun-mode=siege]');await click('#yunEnter')
 await p.waitForTimeout(1700)
 assert.equal((await read()).outcome,'lost')
 assert.deepEqual(errors,[])
 console.log('Whole day at real speed, all six transitions and restored loss confirmed.')
}finally{await browser.close()}
