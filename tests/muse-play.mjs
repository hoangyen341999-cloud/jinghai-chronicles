import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {scoreFor,repertoire} from '../src/muse-score.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const mount=buildSync({stdin:{contents:`
 import {mount} from './src/muse.js'
 import {icon} from './src/mark.js'
 let destroy
 const ctx=window.test={progress:{},seed:991,color:'#ff7195',muted:false,icon,saved:0,
  complete(o){done.push(o);return {xp:3}},discover(k){found.push(k);return true},toggleMute(){ctx.muted=!ctx.muted},
  save(){ctx.saved++},exit(){destroy()}}
 window.done=[];window.found=[]
 window.run=()=>{destroy=mount(document.getElementById('test'),ctx)}
 window.run()
`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'}}).outputFiles[0].text
const css=readdirSync('src').filter(f=>f.endsWith('.css')).sort().map(f=>readFileSync('src/'+f,'utf8')).join('\n')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
try{
 const windows=[[1440,900],[412,880],[390,844],[812,375],[320,568],[1024,768],[667,375],[900,475]]
 for(const [w,h] of windows){
  if(process.argv.length>2&&!process.argv.slice(2).includes(String(w)))continue
  const mobile=w<=820
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(4000)
  p.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,500));errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error'||e.type()==='warning'&&e.text().includes('听潮'))console.log(e.text().slice(0,210))})
  await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{--sans:"PingFang SC",sans-serif;--serif:"Songti SC",serif}body{margin:0}#test{position:absolute;inset:0}'+css+'</style><main id=test></main>')
  // Step only simulation time. All user decisions are unmodified UI events.
  await p.evaluate(()=>{
   let clock=1,seq=0,anim=new Map()
   performance.now=()=>clock
   window.requestAnimationFrame=cb=>{anim.set(++seq,cb);return seq}
   window.cancelAnimationFrame=id=>anim.delete(id)
   window.advance=ms=>{clock+=ms;const current=anim;anim=new Map();for(let cb of current.values())cb(clock)}
  })
  await p.addScriptTag({content:mount})
  const tick=ms=>p.evaluate(n=>advance(n),ms)
  const shot=async name=>{
   await tick(18)
   if(!process.env.MUSE_SHOTS)return
   await p.waitForTimeout(315)
   await p.screenshot({path:'tmp/muse-'+name+w+'.jpg',quality:92})
  }
  const snap=()=>p.evaluate(()=>JSON.parse(JSON.stringify({progress:test.progress,saves:test.saved,muted:test.muted,done,found})))
  const click=async id=>{
   const el=p.locator('[data-muse="'+id+'"]:visible').last()
   if(mobile)await el.tap()
   else await el.click()
  }
  const screen=async label=>{
   const problems=await p.evaluate(()=>{
    const errors=[]
    for(let pane of document.querySelectorAll('.mu-header,.mu-footer,.mu-label,.mu-body,.mu-choice')){
     const b=pane.getBoundingClientRect()
     if(!b.width)continue
     if(pane.scrollWidth>pane.clientWidth+4||b.x<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)errors.push([pane.className,Math.round(b.x),Math.round(b.width),Math.round(b.right),pane.scrollWidth])
    }
    return errors
   })
   if(problems.length){console.warn(w,label,problems);errors.push([w,label,problems])}
  }
  await p.waitForTimeout(430)
  await tick(135)
  await shot('intro');await screen('intro')
  await click('audio');assert.equal((await snap()).muted,true);await click('audio')
  if(!mobile)for(let key of 'asdfghj')await p.keyboard.press(key)
  if(!mobile)assert.equal((await snap()).progress.strings,127)
  await click('models')
  assert.equal(await p.locator('[data-muse="coat-1"]').isDisabled(),true)
  await click('close')
  if(!mobile){
   await click('capture');await click('spaced');await click('take')
   assert.deepEqual((await snap()).progress.draft.notes.slice(0,7),[1,2,4,8,16,32,64])
   await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight')
   await p.keyboard.press('a')
   assert.equal((await snap()).progress.draft.notes[1],3)
   await click('kit');await click('clearAll');await click('blank')
   await click('main')
  }
  await click('select')
  await shot('list');await screen('list')
  await click('demo-0');await tick(650);await click('demo-0')
  await click('grade-1');await click('try-0');await tick(430)
  await shot('play');await screen('play')
  await click('rest')
  await tick(6100);assert.equal((await snap()).done.length,0)
  await click('redo')
  const tap=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const lanes=()=>p.evaluate(()=>{
   const w=innerWidth,h=innerHeight,mode=document.querySelector('.mu-space').dataset.mode
   const top=document.querySelector('.mu-header').offsetHeight+(mode==='edit'?document.querySelector('.mu-label').offsetHeight:0)
   const bottom=h-document.querySelector('.mu-footer').offsetHeight
   const available=bottom-top
   const span=Math.min(available*(mode==='edit'?.659:mode==='trial'?.633:.545),h*(w<680?.41:h<500?.445:mode==='edit'?.408:mode==='trial'?.385:.352))
   const tilt=w<680?.95:.734
   const f=h*2.34
   const mid=top+(available-span)*(w>=680&&h>=500?.694:.62)+span*.5-span*span/(4*f*Math.tan(tilt))
   const unit=Math.min(w*(w<680?.0668:.0588),h*.133)
   return Array.from({length:7},(_,k)=>{
    const s=(3-k)*span/6
    const zoom=1/(1-s/(f*Math.tan(tilt)))
    return {y:mid+s*zoom,half:6.03*unit*zoom}
   })
  })
  const bars=await lanes()
  const course=scoreFor(repertoire(991)[0],1)
  let now=0
  for(const note of course.notes){
   const aim=note.at*1000+92
   await tick(aim-now);now=aim
   if(mobile)await tap(w*.61,bars[note.k].y)
   else await p.keyboard.press('asdfghj'[note.k])
  }
  await tick(1000)
  const run=await snap()
  assert.equal(run.done.length,1)
  assert.ok(run.done[0].won,JSON.stringify(run.done[0]))
  assert.equal(run.done[0].score,10000)
  await shot('win')
  await click('transcribe')
  assert.ok((await snap()).progress.draft.notes.some(Boolean))
  await click('kit');await click('clearAll');await click('blank')
  await click('main')
  await click('select');await click('grade-3');await click('try-0')
  const echo=scoreFor(repertoire(991)[0],3)
  for(let phrase of echo.rounds){
   await tick(710);await shot('echo')
   await tick(phrase.length*echo.unit*1000)
   for(let n of phrase){await tap(w*.59,bars[n].y);await tick(150)}
  }
  assert.equal((await snap()).done[1].score,10000)
  await click('select')
  assert.match(await p.locator('[data-muse="try-0"]').innerText(),/最佳/)
  await click('close')
  await click('edit');await shot('edit');await screen('edit')
  const position=async(j,k)=>{
   const b=(await lanes())[k],n=w<655?8:16
   const start=w<680?.116:.102,frac=start+(.963-start)*(j+.5)/n
   await tap(w*.5+b.half*(frac*2-1),b.y)
  }
  await position(0,0);await position(2,2);await position(3,4);await position(5,6)
  await click('part-1');await position(4,5);await position(6,3)
  await click('part-2');await position(1,2);await position(7,0)
  await click('loop');await tick(780);await shot('compose')
  assert.ok((await snap()).progress.draft.notes.filter(Boolean).length>=7)
  await click('loop')
  await click('kit');await shot('kit');await screen('kit')
  await click('tempo-120');await click('grow-double')
  assert.equal((await snap()).progress.draft.notes.length,32)
  await click('undo');assert.equal((await snap()).progress.draft.notes.length,16)
  const save=async name=>{
   await click('store');const input=p.locator('input:visible')
   await input.fill(name);await input.press('Enter')
   assert.equal((await snap()).progress.saved[0].name,name)
  }
  await save('灯火与月光')
  await click('duet')
  const counts=()=>p.locator('.mu-parts b').allTextContents()
  if(!mobile){
   for(let key of 'asdfg')await p.keyboard.press(key)
   await click('swap')
   for(let key of 'asdfghj')await p.keyboard.press(key)
  }else{
   for(let k=0;k<5;k++)await position(0,k)
   await click('swap')
   for(let k=0;k<7;k++)await position(0,k)
  }
  assert.deepEqual(await counts(),['1','1'])
  await click('store')
  assert.match(await p.locator('.mu-flash').innerText(),/甲 1 格，乙 1 格/)
  await shot('unstack');await screen('duet-warning')
  if(!mobile){
   await p.keyboard.press('ArrowRight');await p.keyboard.press('d')
   await click('swap')
   await p.keyboard.press('ArrowRight');await p.keyboard.press('s')
  }else{
   await position(1,2);await click('swap');await position(1,1)
  }
  assert.deepEqual(await counts(),['2','2'])
  await click('store')
  assert.equal(await p.locator('.mu-layer input:visible').count(),1)
  await click('close')
  await click('kit');await click('clearAll');await click('blank')
  await position(0,4);await position(1,3);await position(4,5)
  await click('swap');await position(2,2);await position(4,1);await position(6,0)
  const both=(await snap()).progress.duetDraft.notes
  await click('swap');await click('undo')
  const restored=(await snap()).progress.duetDraft.notes
  assert.equal(restored[4],1<<8);assert.ok(both[4]&(1<<5))
  await shot('duet')
  await save('一弦一管')
  assert.equal((await snap()).progress.saved[0].duet,true)
  await click('shelf');await shot('vault');await screen('vault')
  if(w===1440){
   const event=p.waitForEvent('download');await click('wave-1')
   const result=await event
   assert.equal(result.suggestedFilename(),'灯火与月光.wav')
   assert.ok(readFileSync(await result.path()).length>130000)
  }
  await click('open-1');await click('load')
  assert.equal((await snap()).progress.duetActive,false)
  await click('main')
  await click('models');await click('coat-1')
  assert.equal((await snap()).progress.model,1)
  await shot('carp')
  await click('select');await click('grade-0');await click('try-0')
  const starter=scoreFor(repertoire(991)[0],0)
  now=0
  for(const note of starter.notes){
   const aim=note.at*1000+92
   await tick(aim-now);now=aim
   await tap(w*.61,bars[note.k].y)
  }
  await tick(1100);await click('close')
  await click('models');await shot('models');await screen('models')
  await click('coat-2');await shot('crane')
  assert.equal((await snap()).progress.model,2)
  await click('select');await click('grade-0');await click('try-0')
  now=0
  // Capture three notes (only one perfect), then strike repeatedly in the
  // long gap before the fourth. Those three notes must still count for points.
  for(let [j,note] of starter.notes.slice(0,3).entries()){
   const aim=note.at*1000+92+(j?141:0)
   await tick(aim-now);now=aim
   await tap(w*.54,bars[note.k].y)
  }
  for(let j=0;j<10;j++){await tick(100);await tap(w*.51,bars[1].y)}
  await tick(10100)
  const last=(await snap()).done.at(-1)
  assert.ok(!last.won&&last.score>0,JSON.stringify(last))
  const outcome=await p.locator('.mu-results').innerText()
  assert.match(outcome,/接住 3 \/ 7 拍/)
  assert.match(outcome,/多拨 10 次，扣/)
  await shot('partial');await screen('partial')
  await click('close')
  await click('back')
  assert.equal(await p.locator('.mu-space').count(),0)
  await p.close()
  console.log('听潮阁',w,h,'passed')
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
