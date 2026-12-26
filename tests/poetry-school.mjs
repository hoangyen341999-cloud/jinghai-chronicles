// Runs against a single offline build. The QA fragment skips the opening story.
// Only the UI changes game state. All sample text here was written for this test.
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {books,pageOf} from '../src/poetry-books.js'
const touch=process.argv.includes('--touch'),apple=process.argv.includes('--webkit')
const dir='tmp/poetry-school/'+(apple?'webkit':'chrome')+(touch?'-touch':'-desktop')
mkdirSync(dir,{recursive:true})
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:768},hasTouch:touch,offline:true,locale:'zh-CN',reducedMotion:'reduce'})
p.setDefaultTimeout(16000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
const hit=async loc=>loc.first()[touch?'tap':'click']()
const click=selector=>hit(p.locator(selector+':visible'))
const act=key=>click('[data-verse="'+key+'"]')
const text=selector=>p.locator(selector).innerText()
const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:93})
const title=()=>text('.vPage h3')
const shelf=k=>p.locator('.vBrowse select').selectOption(k)
async function open(){
 await p.waitForSelector('#start:enabled')
 await click('[data-a=trips]')
 await click('[data-a=verse]')
 await p.waitForSelector('.vPage h3')
}
async function pick(id){
 if(touch)await p.locator('.vJump').selectOption(String(id))
 else await act('pick/'+id)
 assert.equal(await title(),pageOf(id).title)
}
async function solve(id,source){
 const v=pageOf(id)
 await act(source?'source':'lineQuiz')
 const puzzle=await title()
 const ans=source?v.author:v.card?v.answers[0]:v.lines[v.lines.indexOf(puzzle)+1]
 const options=p.locator('.vTrial button')
 assert.ok((await options.allTextContents()).includes(ans))
 await hit(options.filter({hasText:ans}))
 assert.equal(await title(),v.title)
}
async function typeRecall(t){
 await p.locator('.vWrite').fill(t)
 await act('submit')
}
async function practiceCopy(){
 const seed='新灯伴小舟，鲸影过星河。'
 await p.locator('.vCopy textarea').fill(seed)
 await act('startCopy')
 assert.equal(await p.locator('[data-verse=speakLine]').count(),0)
 await act('switch')
 await typeRecall(seed)
 assert.match(await text('.vMessage'),/自测完成/)
 assert.ok(!await p.evaluate(()=>JSON.stringify([lens.s,localStorage,sessionStorage]).includes('新灯伴小舟')))
}
try{
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa')
 await open()
 for(const [i,book] of books.entries()){
  await act('grade/'+(i>>1));await act('term/'+i%2)
  assert.equal(await text('.verseFold nav strong'),book.label)
  assert.equal(await p.locator('.vList button').count(),book.rows.length)
 }
 await pick(125)
 await act('pinyin')
 assert.equal(await p.locator('.vRuby [data-tone]').count(),pageOf(125).body.length)
 await shot('pinyin')
 if(await p.locator('.tripVerse').count()){
  await click('.tripVerse')
  await p.waitForSelector('.skyTime')
  await shot('journey')
  await click('[data-nine=read]')
  assert.equal(await title(),pageOf(125).title)
 }
 await p.locator('.vFind input').fill('春眠不觉晓')
 await act('find')
 assert.equal(await title(),'春晓')
 await solve(1,true);await solve(1,false)
 assert.equal(await p.evaluate(()=>lens.s.modes.verse.v1),3)
 assert.match(await text('.vMessage'),/云纹墨/)
 await act('recite')
 await act('hint')
 assert.match(await text('.vHint'),/春/)
 for(const ch of '春眠不觉晓')await hit(p.locator('.vTiles button:enabled').filter({hasText:ch}))
 await act('submit');await act('switch')
 await typeRecall('处处听啼鸟')
 assert.match(await text('.vHint'),/第 3 个字/)
 await typeRecall('处处闻啼鸟，夜来风雨声。')
 assert.equal(await p.evaluate(()=>lens.s.modes.verse.r1),3)
 await p.reload();await open()
 assert.equal(await title(),'春晓')
 assert.match(await text('[data-verse=recite]'),/续背 3\/4/)
 await act('recite');await act('switch');await typeRecall('花落知多少')
 assert.match(await text('.vTotal'),/1 \/ 108/)
 await shot('complete')
 await act('grade/3');await act('term/1');await pick(1001)
 await shot('guide');await solve(1001,true);await solve(1001,false)
 await act('recite');await practiceCopy()
 await shelf('custom');await practiceCopy()
 for(const [key,n] of [['old',10],['su',66],['classics',75],['sky',42]]){
  await shelf(key)
  assert.equal(await p.locator('.vList button').count(),n)
 }
 assert.deepEqual(errors,[])
 console.log(dir+' · 十二册、拼音、双印、拼字、默写、恢复续背、临时自测和选读通过')
} catch(e){
 await shot('error')
 console.log(errors)
 throw e
}finally{await b.close()}
