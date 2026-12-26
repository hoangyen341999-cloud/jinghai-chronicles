// Exercise the file a player downloads. No hash, automation interface or clock mocks.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const v=JSON.parse(fs.readFileSync('package.json')).version
const input=process.argv[2]||'dist/剑气长城-v'+v+'.html'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 for(const phone of [false,true]){
  const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1334,height:752},offline:true,hasTouch:phone,isMobile:phone})
  p.setDefaultTimeout(17000)
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,200)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(input).href)
  assert.equal(await p.evaluate(()=>window.lens),undefined)
  const press=async k=>phone?p.tap(k):p.click(k)
  const use=id=>press('[data-watch="'+id+'"]:visible')
  await p.evaluate(()=>{localStorage.setItem('shouque-v3','untouched')})
  await press('#yunSkip')
  await press('#yunNext')
  await press('[data-yun-mode="siege"]')
  await press('#yunEnter')
  const clock=p.locator('.sqDial:visible strong')
  await clock.waitFor()
  const toSeconds=v=>v.split(':').reduce((a,b)=>60*a+Number(b),0)
  const start=toSeconds(await clock.textContent())
  await p.waitForTimeout(2600)
  const after=toSeconds(await clock.textContent())
  assert.ok(start-after>=1&&start-after<=5)
  await use('book');await use('talk/0');await use('ask')
  await use('reply/1');await use('talk/1')
  await use('book');await use('battle')
  await press('[data-rp=watch]');await press('[data-rp=menu]');await press('[data-rp=start]')
  await press('[data-rp=pause]');await press('[data-rp=exit]')
  await use('book');await use('back')
  await p.reload()
  await press('#yunSkip')
  await press('#yunNext')
  await press('[data-yun-mode="siege"]')
  await press('#yunEnter')
  assert.equal(await p.evaluate(()=>localStorage.getItem('shouque-v3')),'untouched')
  await use('book')
  assert.equal(await p.locator('.sqCard.lit').count(),1)
  console.log(phone?'Touch':'Mouse','clock',start,after,'save and restore, talk, watch, enter and leave combat passed')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
