// Accelerated UI regression only. For the uninterrupted wall-clock run see ward-watch.mjs.
import {chromium} from 'playwright'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const source=buildSync({stdin:{contents:`
import {mount} from './src/ward.js'
import {icon} from './src/mark.js'
const original=HTMLCanvasElement.prototype.getContext
HTMLCanvasElement.prototype.getContext=function(type,...argv){
 return type==='webgl2'?null:original.call(this,type,...argv)
}
let now=performance.now(),id=-1024,next=new Map()
const nativeRAF=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window)
window.requestAnimationFrame=fn=>{if(fn.name!=='frame')return nativeRAF(fn);const i=id--;next.set(i,fn);return i}
window.cancelAnimationFrame=n=>{if(n>=0)nativeCancel(n);else next.delete(n)}
window.framesFor=count=>{
 while(count-->0){
  const actions=[...next.values()]
  next.clear()
  now+=125
  for(const fn of actions)fn(now)
 }
}
window.reports=[];window.trace=[];window.runeLocks=[]
new MutationObserver(list=>{
 for(const m of list)for(const node of m.addedNodes){
  const first=node.querySelector?.('.wd-rune')
  if(first)window.runeLocks.push(first.disabled)
 }
}).observe(document.getElementById('host'),{childList:true,subtree:true})
window.reenter=()=>{
 let stop=mount(document.getElementById('host'),{
  progress:window.progress??={},seed:3333,muted:true,level:1,color:'#cc414d',icon,
  save(){},toggleMute(){this.muted=!this.muted},exit(){stop();window.progress=structuredClone(window.progress)},
  sfx(){},toast(){},discover(k){trace.push(k);return true},complete(r){reports.push(r);return {xp:39}}
 })
}
reenter()
`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,target:'es2020'}).outputFiles[0].text
const css=readFileSync('src/ward.css','utf8')
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const errors=[]
async function exercise(width,height,phone){
 const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
 p.setDefaultTimeout(5500)
 p.on('pageerror',e=>errors.push(e.message))
 const step=count=>p.evaluate(n=>framesFor(n),count)
 const state=()=>p.evaluate(()=>({
  topWave:progress.topWave,g:progress.game,records:progress.records,awards:progress.challenges,
  reports,trace,
  actions:[...document.querySelectorAll('button[data-wd]')].filter(b=>!b.closest('[inert]')&&b.getClientRects().length).map(b=>b.dataset.wd),
  title:document.querySelector('.wd-modal h2')?.textContent,
  chapter:document.querySelector('.wd-body')?.textContent,
  spill:[...document.querySelectorAll('.wd-bottom button,.wd-body button,.wd-impact,.wd-surges,.wd-reviewmap,.wd-tiptext,.wd-body')].filter(el=>el.scrollWidth>el.clientWidth+5).map(el=>el.className)
 }))
 const click=async id=>{
  const selector=(Number.isInteger(id)?'[data-site="'+id+'"]':'[data-wd="'+id+'"]')+':not([inert] *)'
  let item=p.locator(selector).last()
  if(phone)await item.tap();else await item.click()
  await step(1)
 }
 const shot=async name=>{
  if(process.env.WARD_SHOTS){
   await p.waitForTimeout(300)
   await p.screenshot({path:'tmp/ward-final-'+name+width+'.jpg',quality:93})
  }
 }
 const choose=async g=>{
  const n=[6,0,1,2,4,7,3,5].find(k=>g.options.includes(k))
  await click('rune-'+n)
 }
 const play=async (fn,afterLaunch)=>{
  for(let w=0;w<15;w++){
   const {g}=await state()
   if(g.phase==='done')return
   if(g.phase==='choose'){await choose(g);continue}
   assert.equal(g.phase,'ready')
   await fn?.()
   await click('launch')
   await afterLaunch?.(g.wave+1)
   await step(310)
  }
  throw Error('Reached 15 UI actions')
 }
 async function inspect(ordinal,prevTitle){
  await click('review')
  let v=await state()
  assert.equal(v.title,'潮痕复盘')
  assert.deepEqual(v.spill,[],'review overflow at '+width)
  assert.match(v.chapter,/阵位/)
  assert.equal(v.reports.length,ordinal)
  await shot(prevTitle+'回看')
  await click('close')
  v=await state()
  assert.equal(v.title,prevTitle)
  assert.equal(v.reports.length,ordinal)
 }
 await p.setContent('<!doctype html><html lang=zh-CN><meta name=viewport content="width=device-width,initial-scale=1"><style>body,#host{position:absolute;inset:0;margin:0;overflow:hidden}:root{--serif:"Songti SC","STSong",serif;--sans:"PingFang SC",sans-serif}'+css+'</style><div id=host></div></html>')
 await p.addScriptTag({content:source})
 await step(1)
 await click('speed');await click('speed')
 await play()
 let v=await state()
 assert.equal(v.title,'山门将暗')
 assert.equal(v.reports.length,0)
 assert.deepEqual(v.spill,[])
 const lost=v.g.wave
 assert.equal(v.topWave,lost-1)
 await inspect(0,'山门将暗')
 await click('echo')
 v=await state()
 assert.equal(v.g.wave,lost-1)
 assert.ok(v.g.echoUsed)
 await play()
 v=await state()
 assert.equal(v.reports.length,1)
 assert.equal(v.title,'听潮复盘')
 assert.ok(!v.g.won)
 await inspect(1,'听潮复盘')
 await click('retry')
 assert.equal((await state()).topWave,lost-1)
 const moves=[
  [3,'build-frost',52],[6,'build-fire',70],[4,'raise-1',66],[7,'build-bow',50],
  [3,'raise-0',69],[6,'raise-1',93],[4,'raise-1',100],[7,'raise-1',66],[7,'raise-1',100],
  [6,'raise-1',140],[3,'raise-0',104]
 ]
 let inspected=false
 await play(async()=>{
  if(!inspected&&(await state()).g.wave>0){
   await click('intel')
   await click('review')
   assert.equal((await state()).title,'潮痕复盘')
   assert.equal(await p.locator('.wd-vertical').count(),height>width?1:0)
   await click('numbers')
   assert.equal(await p.locator('.wd-slot em:visible').count(),10)
   await shot('numbered')
   inspected=true
  }
  while(moves.length&&(await state()).g.gold>=moves[0][2]){
   const [i,action]=moves.shift();await click(i);await click(action)
  }
 },async wave=>{
  if(wave!==4)return
  assert.equal((await state()).topWave,3)
  await click(4)
  assert.ok((await state()).actions.includes('move'))
  assert.deepEqual((await state()).spill,[])
  await shot('swap')
  await click('move')
  await shot('targets')
  await click('deselect')
  await click(7)
  await click('move')
  await click(9)
  let mid=await state()
  assert.equal(mid.g.shifts,1)
  assert.equal(mid.g.towers[7],null)
  assert.equal(mid.g.towers[9].kind,'bow')
  for(const a of moves)if(a[0]===7)a[0]=9
  await click(9)
  assert.ok(!(await state()).actions.includes('move'))
  await click('deselect')
 })
 v=await state()
 assert.equal(v.reports.length,2)
 assert.equal(v.title,'山门长明')
 assert.equal(v.g.peak,4)
 assert.ok(v.awards[0])
 assert.ok(v.trace.includes('ward-goal-0'))
 assert.equal(v.records['0_0'].best,6)
 assert.equal(v.topWave,6)
 assert.deepEqual(v.spill,[],'results overflow at '+width)
 await shot('win')
 await inspect(2,'山门长明')
 await click('back')
 await p.evaluate(()=>reenter())
 await step(1)
 v=await state()
 assert.equal(await p.locator('.wd-slot em:visible').count(),10)
 const lock=await p.evaluate(()=>runeLocks)
 assert.ok(lock.length>0&&lock.every(Boolean),'all rune cards must initially guard against accidental taps')
 assert.equal(v.reports.length,2,'remount should never reissue completion')
 assert.equal(v.title,'山门长明')
 await click('maps')
 v=await state()
 assert.match(v.chapter,/已达成 · 四隅/)
 await click('map-1')
 await click('new')
 v=await state()
 assert.equal(v.g.map,1)
 assert.equal(v.topWave,6)
 assert.equal(v.g.wave,0)
 assert.equal(v.g.phase,'ready')
 await click('back')
 console.log('Ward: defeat, review, rewind, retry, challenge, remount, enter next map',width,height,'OK')
 await p.close()
}
try{
 await exercise(1180,730,false)
 await exercise(390,844,true)
 await exercise(320,568,true)
 assert.deepEqual(errors,[])
}finally{await browser.close()}

