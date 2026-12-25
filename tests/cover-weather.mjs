// Start with a blank profile. Switching the weather must not start the game.
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const file=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href
const b=process.argv.includes('--webkit')?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[412,880],[568,320],[1280,800]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(17000)
  const el=id=>p.locator('[data-a="'+id+'"]:visible').first()
  const tap=key=>el(key).tap()
  await p.goto(file);await p.waitForSelector('#start:enabled')
  await tap('prefs')
  assert.match(await el('rain').innerText(),/晴朗/)
  await tap('rain');await p.waitForTimeout(480)
  assert.deepEqual(errors,[])
  assert.ok(await el('rain').isVisible(),'weather menu was unexpectedly closed')
  assert.match(await el('rain').innerText(),/微雨/)
  await tap('quality/lite');await tap('guide');await tap('back')
  assert.equal((await el('start').innerText()).trim(),'步入书院')
  await p.reload();await p.waitForSelector('#start:enabled')
  await tap('prefs')
  assert.match(await el('rain').innerText(),/微雨/)
  await tap('rain');assert.match(await el('rain').innerText(),/晴朗/)
  await tap('back');await tap('trips')
  await tap('hop/gate');await tap('prefs')
  await tap('rain');assert.match(await el('rain').innerText(),/微雨/)
  await tap('back');await tap('chart');await tap('hop/gate')
  await p.close();assert.deepEqual(errors,[])
  console.log(width,'passed, weather stayed in settings before and after entering')
 }
}finally{await b.close()}
