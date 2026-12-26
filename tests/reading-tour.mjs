// Navigate via the #qa portal. Inputs after entry are real mouse and touch
// events, including coalescible paint strokes on the player's own canvas.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {tang} from '../src/tang-models.js'
import {roundFor,advance} from '../src/reading-rules.js'
const mobile=process.argv.includes('--touch'),width=mobile?390:1360,height=mobile?844:850
const url=pathToFileURL('dist/沧澜书院.html').href+'#qa'
mkdirSync('review/ink',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl']})
const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',offline:true})
p.setDefaultTimeout(11500)
const errors=[]
p.on('pageerror',x=>{console.error(x.stack?.slice(0,350));errors.push(x.message)})
p.on('request',x=>{if(/^https?:/.test(x.url()))errors.push(x.url())})
const cdp=mobile?await p.context().newCDPSession(p):null
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]})
const shot=async name=>{await p.waitForTimeout(125);await p.screenshot({animations:'disabled',path:'review/ink/'+name+'-'+width+'.jpg',quality:91})}
const click=async s=>{const loc=p.locator(s+':visible').first();if(mobile)await loc.tap();else await loc.click()}
const d=n=>click('[data-d="'+n+'"]')
const pick=n=>click('[data-rg="'+n+'"]')
const copy=n=>click('[data-tang="'+n+'"]')
const enter=async()=>{
 await p.goto(url);await click('#start')
 if(await p.locator('[data-a="stop"]:visible').count())await click('[data-a="stop"]')
 await p.waitForFunction(()=>window.lens?.mode==='world')
 await p.evaluate(()=>lens.enter('shu'))
 await p.waitForSelector('.d-shu')
}
const progress=()=>p.evaluate(()=>structuredClone(lens.s.modes.shu))
async function draw(stroke,selector='.imitate'){
 const el=p.locator(selector).first()
 await el.scrollIntoViewIfNeeded()
 const r=await el.boundingBox()
 const pos=([x,y])=>[r.x+x*r.width/200,r.y+y*r.height/200]
 if(mobile){
  await touch('touchStart',...pos(stroke[0]))
  for(const pt of stroke.slice(1))await touch('touchMove',...pos(pt))
  await touch('touchEnd')
 }else{
  for(const [i,q] of stroke.entries()){
   await p.mouse.move(...pos(q),{steps:i?4:1})
   if(i===0)await p.mouse.down()
  }
  await p.mouse.up()
 }
}
async function play(mode,round=0){
 const s=roundFor(mode,round)
 const move=async n=>{await pick(n===-2?'next':n===-1?'help':'pick-'+n);assert(advance(s,n))}
 await pick(mode)
 if(mode==='pair'){
  for(let j=0;j<2;j++){
   const first=s.cards.findIndex((_,i)=>!s.matched.includes(i))
   const second=s.cards.findIndex((c,i)=>!s.matched.includes(i)&&c.id!==s.cards[first].id)
   await move(first);await move(second)
  }
  await shot(mode)
  await move(-1)
  while(!s.done){
   const a=s.cards.findIndex((_,i)=>!s.matched.includes(i))
   const b=s.cards.findIndex((c,i)=>i!==a&&c.id===s.cards[a].id)
   await move(a);await move(b);await move(-2)
  }
 }else{
  while(!s.done){
   const q=s.tasks[s.completed]
   if(!s.completed){
    const wrong=q.choices.findIndex(v=>v!==q.answer[0])
    await move(wrong)
    assert(await p.locator('.rg-controls [data-bad=true]').count())
    await shot(mode)
    if(mode==='stone'){
     await move(-1)
     const before=(await progress()).reading.stone.moves
     await p.reload();await enter();await d('copy');await click('.d-copy [data-d="literacy"]');await pick('stone')
     assert.deepEqual((await progress()).reading.stone.moves,before)
     assert((await p.locator('.rg-controls').innerText()).includes('下一格'))
    }
   }
   for(const ch of q.answer){
    const index=q.choices.findIndex((v,j)=>v===ch&&!s.used.includes(j))
    await move(index)
   }
   await move(-2)
  }
 }
 const r=(await progress()).reading[mode]
 assert.equal(r.runs,round+1)
 assert.equal(r.report.score,s.points)
 assert(r.report.xp>0)
 if(mode==='line')await shot('result')
 console.log(mode,r.report)
 await pick('retry-0')
 assert.equal((await progress()).reading[mode].book,0)
 await pick('home')
}
try{
 await enter();await shot('desk')
 await d('paint')
 await draw([[60,60],[100,80],[130,95]],'.d-field')
 const art=(await progress()).paint
 assert(art.strokes.length)
 await d('copy');await click('.d-copy [data-d="literacy"]')
 await shot('hub')
 await pick('copy')
 await shot('model')
 await draw([[91,49],[135,89],[90,134]])
 assert.equal((await progress()).rubbings[0],undefined)
 await draw(tang[0].lines[0])
 assert((await progress()).rubbings[0]?.data)
 await pick('home');await pick('copy')
 assert.equal(await p.locator('.tg-actions b').innerText(),'2 / 3 笔')
 await copy('back')
 for(const stroke of tang[0].lines)await draw(stroke)
 await copy('keep')
 assert.equal((await progress()).works.length,1)
 await copy('keep')
 assert.equal((await progress()).works.length,1)
 await shot('written')
 await copy('next')
 await shot('water')
 if(process.argv.includes('--all')){
  for(let j=1;j<tang.length;j++){
   const entry=tang[j]
   await p.locator('[data-tang-select]').selectOption(String(j))
   if(entry.glyph==='風')await shot('feng')
   for(const [k,stroke] of entry.lines.entries()){
    await draw(stroke)
    const label=await p.locator('.tg-actions b').innerText()
    assert.equal(label,k===entry.lines.length-1?'收笔':(k+2)+' / '+entry.lines.length+' 笔',entry.glyph+' #'+(k+1)+': '+await p.locator('.rg-note').innerText())
   }
   assert((await progress()).rubbings[j]?.done)
  }
  await p.locator('[data-tang-select]').selectOption('0')
  await shot('album')
 }
 await pick('home')
 for(const k of ['stone','join','line','pair'])await play(k)
 assert.deepEqual((await progress()).paint,art)
 assert.equal((await progress()).works.length,1)
 await d('close');await d('exit')
 await p.evaluate(()=>lens.open('academy','8'))
 await p.waitForSelector('.tg-sheet canvas')
 await shot('academy')
 for(const stroke of tang[0].lines)await draw(stroke)
 assert.match(await p.locator('.lessonAnswer').innerText(),/阅历/)
 assert.equal(await p.evaluate(()=>lens.s.modes.scriptSeals[8].length),3)
 await shot('academy-complete')
 await p.reload();await enter()
 const after=await progress()
 assert.deepEqual(after.paint,art);assert.equal(after.works.length,1)
 assert.equal(after.reading.pair.runs,1);assert(after.rubbings[0].done)
 assert.deepEqual(errors,[])
 console.log('PASS',width)
}catch(err){console.warn((await p.locator('body').innerText()).slice(-710));await shot('failure');throw err}
finally{await browser.close()}
