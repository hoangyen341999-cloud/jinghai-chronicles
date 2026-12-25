// A sustained interaction run. Uses the local file and real wall time. Restores
// from localStorage only, including during a device-size change.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const tag=process.argv[2]||'soak',minutes=Number(process.argv[3]||54)
const start=Date.now(),date=()=>Math.floor((Date.now()-start)*.001)
const file='tmp/'+tag+'.jsonl'
fs.writeFileSync(file,'')
const log=(kind,a={})=>fs.appendFileSync(file,JSON.stringify({when:new Date().toISOString(),s:date(),kind,...a})+'\n')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
const p=await browser.newPage({viewport:{width:1024,height:620}})
const path=new URL('../dist/沧澜书院.html#qa',import.meta.url)
p.setDefaultTimeout(8300)
p.on('pageerror',e=>log('exception',{text:e.stack?.slice(0,365)}))
p.on('console',m=>{if(m.type()==='error'||m.text().includes('Too many active WebGL'))log(m.type(),{text:m.text().slice(0,220)})})
p.on('crash',()=>log('crash'))
p.on('request',r=>{if(/^https?:/.test(r.url()))log('external',{url:r.url().slice(0,120)})})
const ctx=await p.context().newCDPSession(p)
await ctx.send('Performance.enable')
await p.goto(path.href)
const mode=()=>p.evaluate(()=>lens.mode)
const shot=n=>p.screenshot({path:'tmp/'+tag+'-'+n+'.jpg',quality:73})
const act=q=>p.locator(q+':visible').last().click({timeout:5400})
const a=k=>act('[data-a="'+k+'"]'),bow=k=>act('[data-bow="'+k+'"]'),esc=()=>p.keyboard.press('Escape')
const delay=async(ms)=>{await wait(ms)}
const state=()=>p.evaluate(()=>({mode:lens.mode,modal:lens.modal,idle:lens.idle,rank:lens.mastery().rank,achievements:Object.keys(lens.s.found).length,played:Math.round(lens.s.time),journals:lens.s.journal.length,visited:lens.s.visited.length,marks:lens.s.milestones.archery?.count||0,arts:lens.mastery().sum,saveLength:localStorage.getItem('canglan-v2')?.length,cam:lens.s.last,night:lens.s.night,star:lens.s.constellation}))
async function sample(n,id,entry=0){
 let {metrics}=await ctx.send('Performance.getMetrics')
 let data=Object.fromEntries(metrics.map(m=>[m.name,m.value]))
 const details=await p.evaluate(()=>({canvases:document.querySelectorAll('canvas').length,ui:document.getElementsByTagName('*').length,mb:+(performance.memory.usedJSHeapSize/1e6).toFixed(1),...lens.world.renderer.info.memory,textures:lens.world.renderer.info.memory.textures,programs:lens.world.renderer.info.programs.length}))
 log('sample',{n,id,entry,...await state(),...details,nodes:data.Nodes,listeners:data.JSEventListeners,taskSeconds:+data.TaskDuration.toFixed(2)})
}
async function enter(id){
 const t=Date.now()
 await p.keyboard.press('m')
 await a('direct/'+id)
 await p.waitForFunction(id=>lens.mode===id||lens.idle!==''||lens.modal===id,id)
 return Date.now()-t
}
async function exit(){
 for(let i=0;i<5;i++){
  let st=await state()
  if(st.mode==='world'&&!st.modal&&!st.idle)return
  if(st.mode==='ward'){
   const out=p.locator('[data-wd=back]:visible')
   if(await out.count()&&await out.first().isEnabled()){
    try{await out.first().click({timeout:800})}catch{await esc()}
   }else await esc()
  }else if(['li','math','shu'].includes(st.mode)){
   try{await act('[data-d=exit]')}catch{await esc()}
  }else if(st.mode==='archery'){
   const back=p.locator('[data-bow=exit]:visible')
   if(await back.count())await back.last().click({timeout:1200})
   else await esc()
  }else await esc()
  await delay(390)
 }
 throw Error('could not exit '+JSON.stringify(await state()))
}
async function restore(n){
 await delay(500)
 let before=await state()
 await p.reload()
 await p.waitForSelector('#start:enabled')
 assert.equal(await p.locator('#start').innerText(),'续游山海')
 let again=await state()
 log('restore',{n,old:[before.rank,before.achievements,before.journals,before.marks,before.arts],next:[again.rank,again.achievements,again.journals,again.marks,again.arts]})
 for(let key of ['rank','achievements','journals','marks','arts','night','star'])assert.equal(before[key],again[key])
 await a('start')
 await delay(1050)
}
await a('start')
await p.waitForFunction(()=>lens.world?.renderer.info.render.calls>0)
await delay(4700)
await a('sound')
const cross=process.env.CROSS==='1'
if(cross){
 await a('walk/plaza')
 await p.waitForFunction(()=>lens.s.found.ink0)
 await delay(1600)
 await a('notes');await a('stars/first')
 await a('clue')
 let [_,dir,num]=(await p.locator('.astralTip').innerText()).match(/往([左右])(\d+) 步/)
 for(let k=0;k<Number(num);k++){await p.keyboard.press(dir==='左'?'ArrowLeft':'ArrowRight');await delay(184)}
 await a('overhead/0')
 await delay(5400);await shot('sky')
 await esc()
 assert.equal((await state()).star,0)
}
let views=[[1024,620],[390,844],[768,465],[1152,688]]
const set=['archery','li','music','rest','ward','show','shu','tower','math','dye','tree','map']
let n=0,leg=0
while(date()<minutes*60){
 let id=set[n%set.length]
 const [width,height]=views[Math.floor(n/12)%4]
 if(n%12===0){
  await p.setViewportSize({width,height})
  await delay(780)
  log('view',{n,width,height})
 }
 try{
  if(n%12===11){
   await a('night')
   await p.keyboard.press('m')
   const target=['north','south','west','east','star'][leg%5]
   await a('pin/'+target);await a('walk/'+target)
   await p.waitForFunction(()=>lens.world.p.way.length===0,null,{timeout:54000})
   await delay(1000)
   let pos=await p.evaluate(()=>lens.world.near?.id)
   log('visit',{n,target,pos})
   if(pos===target){
    await p.keyboard.press('f');await delay(850)
    if(await p.locator('.storyPaths').count())await a('take/'+(leg%2))
    await delay(690)
    if(await p.locator('[data-a=deliver]:visible').count())await a('deliver')
    await delay(1000)
    await exit()
   }
   await p.keyboard.press('j');await delay(950);await a('notes');await delay(1500);await esc()
   if(cross&&leg%3===2){
    await a('notes');await a('stars/0');await delay(2000)
    await a('overhead/0');await delay(4250)
    await esc();await delay(700)
    log('star',{n,index:(await state()).star})
   }
   if(leg%4===3)await restore(n)
   leg++
   await sample(n,id)
  }else{
   let entry=await enter(id)
   await delay(860)
   if(id==='archery'){
    await bow('map')
    await bow('oath'+(leg%3))
    await bow('stage0')
    await delay(710)
    for(let shot=0;shot<3;shot++){
     await p.mouse.click(width*.5,height*.435)
     await delay(1090)
    }
    let result=await p.locator('.bw-score').innerText()
    log('arrow',{n,result})
    await delay(1370)
   }
   if(id==='music'){
    for(let v of 'asdfhjhfds'){
     await p.keyboard.press(v);await delay((leg%2?135:230))
    }
    await delay(1190)
   }
   if(id==='ward'){
    let settings=p.locator('[data-wd="pause"]:visible')
    if(await settings.count())await settings.first().click()
    await delay(1840);await esc();await delay(910)
   }
   if(id==='li'||id==='math'||id==='shu'){
    await p.keyboard.press('ArrowRight')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
    if(id==='math')await p.keyboard.press('2')
    await delay(960)
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('Enter')
    await delay(1280)
   }
   if(id==='show'){
    for(let x of [.22,.44,.68,.52]){await p.mouse.click(width*x,height*.28);await delay(610)}
    await delay(1310)
   }
   if(id==='tower'){
    await a('sky')
    await delay(1280)
    await act('[data-sky="track0"]')
    await delay(3120)
    await p.keyboard.down('ArrowRight')
    await delay(590)
    await p.keyboard.up('ArrowRight')
    await delay(3140)
    await esc()
    await delay(640)
    await act('[data-sky=back]')
   }
   if(id==='tree'){
    if(cross){
     await p.fill('textarea','海风吹过山门 · '+leg)
     if(leg%2===0)await a('keep')
     else {await a('drift');if(await p.locator('[data-a=drift]:visible').count())await a('drift')}
    }
    await delay(1500)
   }
   if(id==='dye'){
    await act('.dab[data-a="1"]');await act('.dab[data-b="2"]')
    await delay(1600)
    await a('apply')
   }
   if(id==='rest'){
    await a('weather/'+['rain','sea','flute'][leg%3]);await delay(9120)
    await a('breathe')
    await delay(3110)
   }
   if(leg===0||n%29===0)await shot(n)
   await exit();await delay(800)
   if(n%4===0){await p.keyboard.down('w');await delay(720);await p.keyboard.up('w');await p.keyboard.press('Space');await delay(1040)}
   await sample(n,id,entry)
  }
 }catch(e){
  log('warning',{n,id,err:String(e).slice(0,320),st:await state()})
  if(n%12<4)await shot('warning'+n)
  try{await exit()}catch{await restore(n)}
 }
 n++
 await delay(2700)
}
await restore(n)
log('finished',{n,leg,...await state()})
}finally{await browser.close()}
