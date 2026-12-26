// A real offline Chrome tab. No board state, clocks or camera data are injected.
// The test drives normal UI and projects intended cell centres in Node from the
// public desk geometry. #qa only supplies read-only progress after each input.
import {chromium} from 'playwright'
import {PerspectiveCamera,Vector3} from 'three'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {games,source,target} from '../src/pine-rules.js'
import {point,D} from '../src/desk-paper.js'

const touch=process.argv.includes('--touch'),flat=process.argv.includes('--flat'),side=process.argv.includes('--landscape')
const [width,height]=side?[568,320]:process.argv.includes('--small')?[320,568]:touch?[390,844]:[1366,768]
const folder=process.env.PINE_SHOTS||'review/pine'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio',flat?'--disable-webgl':'--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width,height},hasTouch:touch||side,isMobile:touch||side,offline:true,reducedMotion:flat?'reduce':'no-preference',locale:'zh-CN'})
p.setDefaultTimeout(15000)
const errors=[]
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
p.on('pageerror',e=>{console.error(e.stack?.slice(0,540));errors.push(e.message)})
p.on('console',e=>{if(e.type()==='error'&&!(flat&&/WebGL context/.test(e.text())))errors.push(e.text().slice(0,160))})
const loc=sel=>p.locator(sel+':visible:not([inert] *)').first()
const click=sel=>loc(sel)[touch||side?'tap':'click']()
const d=k=>click('[data-d="'+k+'"]')
const read=()=>p.evaluate(()=>({li:lens.s.modes.li,history:lens.s.milestones.li,seal:lens.s.found['li/pine-five']}))
const shot=async name=>{
 await p.waitForTimeout(430)
 await p.screenshot({path:folder+'/'+name+'-'+width+(flat?'-flat':'')+'.jpg',quality:92})
}
async function open(){
 await click('#start');await p.waitForTimeout(750)
 if(await loc('[data-a="stop"]').count())await click('[data-a="stop"]')
 if(!await loc('[data-a="direct/li"]').count())await click('[data-a="learn"]')
 await click('[data-a="direct/li"]')
 await p.waitForSelector('.d-li canvas.d-field');await p.waitForTimeout(710)
}
async function bounds(){
 const misplaced=await p.evaluate(()=>Array.from(document.querySelectorAll('.d-top button,.d-foot button')).filter(b=>{
  if(!b.getClientRects().length)return false
  const r=b.getBoundingClientRect()
  return r.x<-.4||r.y<-.4||r.right>innerWidth+.4||r.bottom>innerHeight+.4
 }).map(b=>b.dataset.d))
 assert.deepEqual(misplaced,[])
}
async function project(n,index){
 const [u,v]=point('li',n,index)
 if(flat){
  const r=await loc('.d-li canvas.d-field').boundingBox()
  return [r.x+r.width*u/D,r.y+r.height*v/D]
 }
 const {w,h,t,b,bar}=await p.evaluate(()=>{
  const box=sel=>document.querySelector(sel).getBoundingClientRect()
  const {width:w,height:h}=box('.d-li'),tip=box('.d-tip')
  if(getComputedStyle(document.querySelector('.d-foot')).flexDirection==='row')return {w,h,t:8,b:h-8,bar:box('.d-nav').left-tip.right-14}
  const t=box('.d-top').bottom+(h>w?12:6),style=getComputedStyle(document.querySelector('.d-tip'))
  let b=box('.d-foot').top-(w<665?3:6)
  if(h>w&&w<665)b-=Math.max(0,2*parseFloat(style.lineHeight)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)-tip.height)
  return {w,h,t,b,bar:w}
 })
 const camera=new PerspectiveCamera(24,w/h,.3,122),turn=w<605?-.024:-.055,pitch=1.019
 camera.position.set(30*Math.sin(turn)*Math.cos(pitch),30*Math.sin(pitch),30*Math.cos(turn)*Math.cos(pitch))
 camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const corners=[]
 for(const x of [-4.869,4.869])for(const y of [-.149,.086])for(const z of [-4.869,4.869])corners.push(new Vector3(x,y,z).project(camera))
 const xs=corners.map(q=>q.x),ys=corners.map(q=>q.y)
 const zoom=Math.min(bar/w*(w<610?.987:.953)/Math.max(...xs.map(Math.abs)),(b-t)*2/h/(Math.max(...ys)-Math.min(...ys)))
 const dx=(Math.max(...xs)+Math.min(...xs))*.5,dy=(Math.max(...ys)+Math.min(...ys))*.5
 const q=new Vector3(9.256*(u/D-.5),.018,9.256*(v/D-.5)).project(camera)
 return [w/2+w*zoom*(q.x-dx)/2,(t+b)/2-h*zoom*(q.y-dy)/2]
}
async function cell(n,i){
 const [x,y]=await project(n,i)
 assert(x>0&&y>0&&x<width&&y<height)
 if(touch||side)await p.touchscreen.tap(x,y)
 else await p.mouse.click(x,y)
}
async function move(kind,m){
 const n=games[kind].n
 if(kind==='jump')await cell(n,source(m))
 // Drop high in a column even if the target cell is on the bottom.
 await cell(n,kind==='drop'?m%n:target(m))
}
const lines={
 drop:[32,30,31,25,34,35,33],
 flip:[26,25,19,27,22,16,30,18,28,23,9,2,12,10,24,32,4,33,31,5,11,29,34,17,13,3],
 bridge:[4,0,8,1,12,2,16,3,20],
 trail:[23,0,24,20,4,21,3,11,18,6,17,7,12],
 jump:[2722,813,2217,308,1703]
}
async function start(kind,rank){
 await d('pine');await d('ptable-'+kind);await d('prank-'+kind+rank)
 if(kind==='jump'&&rank===3)await shot('opponents')
 await d('pstart-'+kind+rank);await bounds()
}
async function duo(kind,seq){
 const key=kind+'3',before=(await read()).history?.count||0
 await start(kind,3)
 await d('help');await d('close')
 await d('hint')
 assert.match(await loc('.d-tip').innerText(),/第/)
 if(kind==='jump')await shot('hint')
 await p.keyboard.press('Enter')
 assert.equal((await read()).li.pine.slots[key].moves.length,1)
 await d('undo')
 assert.equal((await read()).li.pine.slots[key].moves.length,0)
 await d('reset');await d('pretry')
 for(const [i,m] of seq.entries()){
  await move(kind,m)
  const book=(await read()).li.pine
  assert.deepEqual((book.slots[key]||book.books[key])?.moves,seq.slice(0,i+1),kind+' move '+(i+1))
  if(i===Math.floor(seq.length*.67))await shot(kind)
  if(kind==='drop'&&i===2){
   await p.reload();await open()
   assert.deepEqual((await read()).li.pine.slots[key].moves,seq.slice(0,i+1))
  }
 }
 await p.waitForSelector('.d-report')
 await p.waitForSelector('.whaleReward',{state:'hidden'})
 const state=await read()
 assert.equal(state.history.count,before+1)
 assert.equal(state.li.pine.scores[key].best,3)
 if(kind==='jump')await shot('result')
 await d('replay');await bounds()
 if(kind==='trail'){
  await d('ptry')
  for(const m of [20,0,5])await move(kind,m)
  await p.waitForSelector('.d-report')
  assert.match(await loc('.d-report').innerText(),/试招/)
  await shot('practice');await d('poriginal')
  assert.deepEqual((await read()).li.pine.books[key].moves,seq)
 }
 await p.keyboard.press('ArrowRight')
 assert.match(await loc('.d-tip').innerText(),/复盘 1 /)
 await d('terminal');await d('pine');await d('ptable-'+kind)
 await d('pbook-'+key);await d('nextMove');await d('terminal')
 assert.equal((await read()).history.count,before+1)
 console.log(kind,seq.length,'moves, replay and archived replay ok')
}
async function ai(kind,rank){
 const key=kind+rank
 await start(kind,rank)
 await move(kind,lines[kind][0])
 if(kind==='drop'&&!flat){
  await d('help');await p.waitForTimeout(810)
  assert.equal((await read()).li.pine.slots[key].moves.length,1)
  await d('close')
 }
 await p.waitForFunction(k=>lens.s.modes.li.pine.slots[k].moves.length===2,key)
 await p.keyboard.press('z')
 assert.equal((await read()).li.pine.slots[key].moves.length,0)
 if(process.argv.includes('--full-ai')){
  const before=(await read()).history.count
  for(let j=0;j<60;j++){
   if((await read()).history.count>before)break
   await p.waitForFunction(k=>lens.s.modes.li.pine.books[k]||document.querySelector('[data-d="hint"]:enabled'),key)
   if((await read()).history.count>before)break
   await d('hint');await p.keyboard.press('Enter')
  }
  await p.waitForSelector('.d-report')
  await p.waitForSelector('.whaleReward',{state:'hidden'})
  const after=await read()
  assert.equal(after.history.count,before+1)
  console.log(kind,'AI full game',rank,after.li.pine.books[key].moves.length,'moves')
  await d('close')
 }
 console.log(kind,'AI response and undo ok')
}
try{
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa')
 await open();await bounds()
 await d('choose');assert.equal(await p.locator('.d-level').count(),40);await d('close')
 await d('matches');await d('rank-3');await d('size-4');await d('duel')
 await cell(4,5)
 const legacy=(await read()).li.drafts.duo_4
 assert.deepEqual(legacy.moves,[5])
 await d('pine');await shot('hall');await d('close')
 for(const [kind,seq] of Object.entries(lines))await duo(kind,seq)
 assert.equal((await read()).seal.title,'松下五印')
 for(const [i,kind] of Object.keys(games).entries())await ai(kind,i%3)
 await d('pine');await shot('seals');await d('pclassic')
 assert.deepEqual((await read()).li.drafts.duo_4,legacy)
 await d('choose');await d('stage-0')
 await d('hint');await p.keyboard.press('ArrowRight')
 await d('hint')
 // The unchanged old puzzle has two legal cells. The reader announces
 // the winning hint, so we can hit that cell with a real pointer.
 const hint=await p.locator('.d-reader [role="status"]').innerText()
 const parts=hint.match(/第(\d+)行第(\d+)列/)
 assert(parts,hint)
 await cell(4,(Number(parts[1])-1)*4+Number(parts[2])-1)
 await p.waitForSelector('.d-report')
 assert((await read()).li.stars[0]>0)
 await p.waitForSelector('.whaleReward',{state:'hidden'})
 await d('close');await d('exit')
 assert.equal(await p.locator('.d-li').count(),0)
 assert.deepEqual(errors,[])
 console.log(width,height,'Chrome offline, 5 guest games, 5 AI replies, legacy draft, original puzzle, 5 seals, clean exit')
}catch(error){
 await shot('failure')
 console.error('Visible:',await p.locator('.d-li').innerText().catch(()=>''),errors)
 throw error
}finally{await browser.close()}
