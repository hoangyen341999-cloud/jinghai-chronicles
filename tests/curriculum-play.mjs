// Exercises the actual six pages and 180 scene transitions in an isolated
// browser profile. The normal #qa entry selects each art; the answers below
// drive regular buttons, arrow keys and pointer strokes without modifying saves.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {artIds,range,banquet,tune,courier,route,abacus,volleys,aimPoint,chapters,courseProgress} from '../src/curriculum-rules.js'
import {guidance} from '../src/mentor-notes.js'
import {letters} from '../src/curriculum-brush.js'
import {picture} from '../src/desk-works.js'
const dir='tmp/lessons/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await b.newPage({viewport:{width:1280,height:830},reducedMotion:'reduce',hasTouch:true,offline:true})
const error=[]
p.on('pageerror',e=>error.push(e.message)).on('request',r=>{if(/^https?:/.test(r.url()))error.push(r.url())})
p.setDefaultTimeout(14000)
const capture=async name=>{await p.screenshot({path:dir+'play-'+name+'.jpg',quality:94})}
const click=selector=>p.locator(selector).first().click()
const dispatch=sequence=>p.evaluate(commands=>{
 for(const cmd of commands){
  const [kind,i]=cmd
  if(kind==='key'){
   window.dispatchEvent(new KeyboardEvent('keydown',{key:i,cancelable:true}))
   continue
  }
  const target=document.querySelector('[data-'+kind+'="'+i+'"]')
  if(!target||target.disabled)throw Error('Missing control '+kind+' '+i)
  target.click()
 }
},sequence)
const header=async()=>p.locator('.cu-game>header>div').textContent()
const shown=async x=>p.locator(x).isVisible()
const draw=async stroke=>{
 const canvas=await p.locator('.cu-paper canvas').boundingBox()
 for(const [i,[x,y]] of stroke.entries()){
  await p.mouse.move(canvas.x+canvas.width*x/100,canvas.y+canvas.height*y/100,{steps:i?3:1})
  if(!i)await p.mouse.down()
 }
 await p.mouse.up()
}
function moves(id,n,phase){
 const cmds=[]
 const tap=(key,i)=>cmds.push([key,i])
 if(id==='li'){
  const b=banquet(n)
  if(!phase)b.priority.forEach(k=>tap('person',k))
  if(phase===1){
   const row=b.initial.slice()
   b.answer.forEach((k,i)=>{
    if(row[i]===k)return
    const j=row.indexOf(k);tap('person',k);tap('person',row[i])
    ;[row[i],row[j]]=[row[j],row[i]]
   })
  }
  if(phase===2)b.presents.forEach((present,k)=>{tap('person',k);tap('present',present)})
 }
 if(id==='music'){
  tune(n,phase).goal.forEach(k=>tap('note',k))
  if(phase===2){tap('note',3);tap('note',0)}
 }
 if(id==='ward'){
  const map=courier(n,phase)
  let pos=map.start
  for(const to of [...map.points,map.finish]){
   for(const j of route(map,pos,to).path)tap('road',j)
   pos=to
  }
 }
 if(id==='shu'){
  for(const line of letters[chapters.shu[n-1][phase]])for(let i=1;i<line.length;i++){
   const dx=line[i][0]-line[i-1][0],dy=line[i][1]-line[i-1][1]
   tap('key',Math.abs(dx)>Math.abs(dy)?dx>0?'ArrowRight':'ArrowLeft':dy>0?'ArrowDown':'ArrowUp')
  }
 }
 if(id==='math'){
  const {initial,answer}=abacus(n,phase)
  answer.forEach((value,k)=>{
   if(initial[k]===value)return
   const j=initial.indexOf(value);tap('counter',j);tap('counter',k)
   ;[initial[j],initial[k]]=[initial[k],initial[j]]
  })
 }
 return cmds
}
async function shoot(n,phase){
 const canvas=p.locator('.cu-shoot canvas')
 for(const [i,q] of volleys(n,phase).entries()){
  const bounds=await canvas.boundingBox()
  const point=aimPoint({...q,span:0,tilt:0},0)
  await p.mouse.click(bounds.x+bounds.width*point.x/720,bounds.y+bounds.height*point.y/440)
  await p.waitForFunction(count=>document.querySelector('.cu-finale')||document.querySelector('.cu-readout b').textContent.startsWith('命中 '+count+' /'),i+1)
 }
}
try{
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.click('#start')
 if(await shown('[data-a=stop]'))await click('[data-a=stop]')
 for(const id of ['li','music','ward','shu','math','archery']){
  await p.evaluate(key=>lens.enter(key,true),id)
  await p.waitForSelector('.cu-game')
  await capture(id+'-map')
  await click('[data-lesson="1"]')
  for(const n of range(10).map(i=>i+1)){
   for(const phase of range(3)){
    if(!phase){
     await dispatch([['cu','teacher']])
     assert.ok((await p.locator('.cu-tell').textContent()).includes(guidance[id][n-1]))
     assert.match(await p.locator('.cu-stat').innerText(),/0 次提示/)
    }
    if(n===10){
     const size=[{width:1440,height:900},{width:390,height:844},{width:568,height:320}][phase]
     await p.setViewportSize(size);await p.waitForTimeout(110);await capture(id+'-'+phase)
    }
    if(id==='archery')await shoot(n,phase)
    else if(id==='shu'&&n===4){
     for(const stroke of letters[chapters.shu[n-1][phase]])await draw(stroke)
    }else await dispatch(moves(id,n,phase))
    if(id==='music'&&phase===2)await click('[data-demonstrate]')
    await p.waitForSelector('.cu-finale')
    if((id==='shu'||id==='music')&&n===10&&phase===2){
     await click('[data-cu=collect]')
     await p.waitForSelector('.cu-kept:not(:empty)')
     await capture(id+'-collected')
    }
    if(id==='li'&&n===1&&phase===0){
     await click('[data-cu=map]')
     assert.equal(await p.locator('[data-lesson="1"] small').innerText(),'续第二幕')
     await click('[data-cu=suggest]')
    }else await dispatch([['cu','next']])
   }
  }
  assert.equal(await p.evaluate(()=>lens.mode),'world')
  const state=await p.evaluate(()=>lens.s)
  const overview=courseProgress(state,id)
  assert.equal(overview.cleared,10,id)
  assert.equal(overview.stars,30,id)
  console.log(id,overview.cleared,'chapters,',overview.stars,'stars')
  await p.setViewportSize({width:1280,height:830})
 }
 await p.reload();await p.waitForSelector('#start:enabled')
 const state=await p.evaluate(()=>lens.s)
 assert.deepEqual(courseProgress(state),{cleared:60,stars:180,total:60,next:1})
 assert.ok(picture(state.modes.shu.works[0])?.strokes.length>5)
 assert.ok(state.modes.music.saved[0]?.notes.filter(Boolean).length>4)
 assert.deepEqual(error,[])
 console.log('All six arts, 60 chapters, 180 scenes, reload and offline checks passed.')
}catch(e){
 console.error(error,await header().catch(()=>''),await p.locator('.cu-tell').textContent({timeout:350}).catch(()=>''))
 await capture('problem');throw e
}finally{await b.close()}
