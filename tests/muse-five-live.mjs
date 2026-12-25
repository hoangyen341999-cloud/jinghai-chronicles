// Black-box acceptance test of the shipping single file. No source injection,
// clock control, generated answers in storage, or dependency on a live server.
import {chromium} from 'playwright'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {phrase,course} from '../src/muse-orchestra.js'
import {keys,countVoice} from '../src/muse-score.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const href=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const errors=[]
 const p=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await p.goto(href)
 const enter=async()=>{
  await p.waitForSelector('#start:enabled')
  await p.evaluate(()=>lens.enter('music'))
  await p.waitForSelector('.mu-overlay')
  assert.ok(await p.evaluate(()=>document.querySelector('.mu-stage').getContext('webgl2')))
 }
 const el=id=>p.locator('[data-muse="'+id+'"]:visible').last()
 const click=id=>el(id).click()
 const progress=()=>p.evaluate(()=>lens.s.modes.music)
 const play=async i=>{
  for(const k of phrase(i))await p.keyboard.press(keys[k].toLowerCase())
  await el('following').waitFor()
 }
 await enter()
 const images=new Set()
 if(process.env.MUSE_SHOTS)mkdirSync('tmp',{recursive:true})
 for(let i=0;i<5;i++){
  await click('part-'+i)
  await p.waitForFunction(i=>document.querySelector('.mu-space')?.dataset.instrument===String(i),i)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  assert.ok((await el('part-'+i).innerText()).includes(course[i].name))
  assert.equal(await el('part-'+i).getAttribute('aria-pressed'),'true')
  const image=await p.screenshot({clip:{x:230,y:275,width:940,height:449}})
  images.add(image.toString('base64'))
  if(process.env.MUSE_SHOTS)await p.screenshot({path:'tmp/muse-full-'+i+'.jpg',quality:94})
  await click('study')
  assert.ok((await p.locator('.mu-body').innerText()).includes(course[i].source))
  await click('guided')
  await play(i)
  assert.equal((await progress()).lessons[i],1)
  await click('retire')
 }
 assert.equal(images.size,5)
 await click('study');await click('listening')
 await p.waitForFunction(()=>document.querySelector('.mu-phrase')?.textContent.includes('凭耳朵接奏'))
 assert.equal(await p.locator('.mu-phrase b').first().textContent(),'·')
 await p.keyboard.press('j');await p.keyboard.press('j')
 assert.equal(await p.locator('.mu-now').textContent(),'左')
 await play(4)
 await click('retire')
 assert.deepEqual((await progress()).lessons,[1,1,1,1,2])
 // Touch the actual body of each illustrated instrument, then collect a mixed take.
 for(const [v,x,y] of [[0,731,682],[1,326,550],[2,1011,443],[3,323,575],[4,721,488]]){
  await click('part-'+v)
  await p.mouse.click(x,y)
 }
 await click('capture');await click('spaced');await click('take')
 const take=(await progress()).draft
 assert.deepEqual(course.map((_,i)=>countVoice(take.notes,i)),[1,1,1,1,1])
 await click('loop');await click('loop')
 await click('store')
 await p.locator('.mu-body input').fill('合奏五器')
 await p.locator('.mu-body button[type=submit]').click()
 await click('shelf')
 const [download]=await Promise.all([p.waitForEvent('download'),click('wave-0')])
 const wav=readFileSync(await download.path())
 assert.match(download.suggestedFilename(),/合奏五器\.wav$/)
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.readUInt16LE(22),2)
 assert.equal(wav.readUInt32LE(24),44100)
 assert.ok(wav.length>200000&&wav.subarray(44).some(v=>v!==0))
 await p.reload()
 await enter()
 const again=await progress()
 assert.deepEqual(again.lessons,[1,1,1,1,2])
 assert.deepEqual(again.saved[0].notes,take.notes)
 assert.deepEqual(errors,[])
 console.log('通过单文件验收 · 五器跟奏、听记提示、逐件鼠标演奏、合奏、WAV 导出与刷新后读档',wav.length,'bytes')
} finally {await browser.close()}
