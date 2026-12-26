// Browser regression on mouse and simulated touch. The fixture exposes
// projection and current board, plus legal saved-game fixtures in the
// optional forced-loss and late-game draw tests. All turns go through user input events.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {force,lines,hand} from '../src/desk-rules.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const FLAT=!!process.env.DESK_FLAT
const fixture=await build({stdin:{contents:`
 import {mount} from './src/desk.js'
 import {icon} from './src/mark.js'
 import {summary,fresh} from './src/memory.js'
 window.memory=fresh()
 window.saves={};window.notes=[];window.completed=[]
 window.puzzle=id=>{
  window.leave?.()
  window.leave=mount(id,document.querySelector('main'),{
   progress:saves[id]??={},seed:22447,id,
   save(){},exit(){leave();leave=null},toast(m){notes.push(m)},muted:false,toggleMute(){this.muted=!this.muted},sfx(){},icon,
   complete(info){completed.push(info);return summary(memory,id,info)},discover(){return true}
  })
 }
`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl','.woff2':'dataurl','.wav':'dataurl','.mp3':'dataurl','.glb':'binary'},plugins:[{
 name:'projection',setup(builder){
 builder.onLoad({filter:/desk-world\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {canvas,flat:true',`
 window.current=()=>state
 window.locateCell=i=>{
  const [x,y]=point(state.id,state.q.n,i),r=canvas.getBoundingClientRect()
  return [r.x+x*r.width/D,r.y+y*r.height/D]
 }
 window.pickCell=()=>null
 return {canvas,flat:true
 `).replace('function frame(time){',`
 window.locateCell=i=>{
  const [x,y]=point(id,state.q.n,i)
  const obj=piecesByKey.get(i)
  const p=V(world(x),id==='math'&&obj?.g.visible?faceLevel+obj.top*obj.scale:.018,world(y)).project(camera)
  return [(p.x+1)*w*.5,(1-p.y)*h*.5]
 }
 window.current=()=>state
 window.pickCell=(x,y)=>({hit:pick(x,y).index,pitch,turn,x,y})
 function frame(time){
 `)}))
 }}]})
const data=fixture.outputFiles[0].text
const css=['desk','pine','tang-room'].map(name=>readFileSync('src/'+name+'.css','utf8')).join('\n')
const browser=await chromium.launch({channel:'chrome',args:[FLAT?'--disable-webgl':'--enable-unsafe-swiftshader']})
const issues=[]
const SHOTS=!!process.env.DESK_SHOTS
const FULL=!!process.env.DESK_FULL
const STUDIO=!!process.env.DESK_STUDIO
try{
 const dimensions=[[1400,840],[390,844],[740,360],[320,568],[568,320]]
 if(process.env.DESK_TABLET)dimensions.push([768,1024],[1024,768],[844,390])
 for(let [width,height] of dimensions){
  if(process.argv[2]&&!process.argv.slice(2).includes(''+width))continue
  console.log('testing desks',width,height)
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true,reducedMotion:process.env.DESK_REDUCE?'reduce':'no-preference'})
  p.setDefaultTimeout(5400)
  await p.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1.0"><style>
  body{margin:0;overflow:hidden}main{position:absolute;inset:0;--serif:"Songti SC",serif;--brush:"Kaiti SC",serif;--sans:"PingFang SC",sans-serif}
  ${css}</style><main></main>`)
  p.on('pageerror',e=>{console.log(e.stack?.slice(0,260));issues.push(e.message)})
  p.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,200))})
  await p.addScriptTag({content:data})
  const wait=ms=>p.waitForTimeout(ms)
  async function shot(name){
   if(!SHOTS)return
   await wait(230)
   await p.screenshot({path:'tmp/desk-'+(FLAT?'flat-':'')+name+'-'+width+'.jpg',quality:92})
  }
  const tap=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const button=async code=>{
   const item=p.locator('[data-d="'+code+'"]:not([inert] *):visible').first()
   if(touch)await item.tap()
   else await item.click()
  }
  const coord=i=>p.evaluate(i=>window.locateCell(i),i)
  async function cell(i){
   const [x,y]=await coord(i)
   assert.ok(x>0&&y>0&&x<width&&y<height,'offscreen '+i)
   await tap(x,y)
  }
  const start=async id=>{
   await p.evaluate(id=>window.puzzle(id),id)
   await wait(510)
  }
  const choose=async k=>{
   await button('choose');await button('stage-'+k);await wait(390)
  }
  const inspect=async()=>p.evaluate(()=>{
   const v=window.current()
   return {id:v.id,focus:v.focus,q:v.q,analysis:v.analysis,active:v.active,moves:v.moves,values:v.values,count:v.count,paths:v.paths,over:v.over,view:v.view}
  })
  const check=async()=>{
   const errors=await p.evaluate(()=>{
    const boxes=[...document.querySelectorAll('.d-top button,.d-foot button')].filter(e=>e.getClientRects().length)
    return boxes.filter(e=>{const b=e.getBoundingClientRect();return b.x<-.3||b.y<-.3||b.right>innerWidth+.4||b.bottom>innerHeight+.4}).map(e=>e.outerHTML.slice(0,100))
   })
   assert.deepEqual(errors,[])
  }
  const win=async()=>{
   await p.waitForSelector('.d-overlay .d-report')
   const result=await p.evaluate(()=>completed.at(-1))
   assert.ok(result.won)
   await shot('award-'+(await inspect()).id)
   if((await inspect()).id==='math'){
    await button('study');await wait(940);assert.ok((await inspect()).view>=0);await shot('resolved')
    await button('bird')
   }else await button('close')
   await button('next');await wait(330)
  }
  const quit=async()=>{await button('exit');assert.equal(await p.locator('.d-academy').count(),0)}
  const inkSolution=async(before)=>{
   const q=(await inspect()).q
   for(const [j,line] of q.solution.entries())for(const i of line){
    if(before&&j>0&&i===line[0]&&process.env.DESK_REDUCE){
     const after=await coord(41)
     assert.ok(Math.hypot(before[0]-after[0],before[1]-after[1])<2,'落笔时棋盘不应随字数跳动')
    }
    const [x,y]=await coord(i)
    await tap(x,y)
    const after=await inspect()
    if(!after.paths[j].includes(i)){
     const result=await p.evaluate(([x,y])=>({hit:pickCell(x,y),front:document.elementFromPoint(x,y)?.className,text:document.querySelector('.d-tip')?.textContent}),[x,y])
     console.log('Ink input',j,i,after.paths[j],x,y,await coord(i),result)
     await shot('unlinked')
     assert.fail('笔路中断 '+i)
    }
   }
   assert.ok((await inspect()).over)
  }
  if(process.env.DESK_INK){
   await start('shu');await button('paint');await wait(450);await choose(39);await wait(680)
   await inkSolution(await coord(41))
   await p.waitForSelector('.d-report')
   await button('close');await quit();await p.close();continue
  }
  if(process.env.DESK_READER){
   const cdp=await p.context().newCDPSession(p)
   const key=k=>p.keyboard.press(k)
   const text=()=>p.locator('.d-reader [role="status"]').textContent()
   const nodes=async()=> (await cdp.send('Accessibility.getFullAXTree')).nodes.filter(x=>!x.ignored)
   async function accessible(title,count){
    const ax=await nodes(),role=r=>ax.filter(n=>n.role?.value===r)
    assert.equal(role('application').length,1)
    assert.ok(role('application')[0].name.value.includes(title))
    assert.match(role('application')[0].description.value,/R读本行，C读本列/)
    assert.equal(role('table').length,1)
    assert.equal(role('cell').length,count)
    const status=role('status')[0]?.properties
    assert.equal(status?.find(x=>x.name==='live')?.value.value,'polite')
    assert.equal(status?.find(x=>x.name==='atomic')?.value.value,true)
    assert.ok(!role('cell').some(c=>/undefined|null|NaN/.test(c.name?.value)))
   }
   await start('math');await accessible('星垣',9)
   await key('ArrowDown');assert.match(await text(),/第2行第1列。空位。边数，左3，右1，上1，下2/)
   await key('r');assert.match(await text(),/^第2行，从左到右。空位。空位。固定3层/)
   await key('c');assert.match(await text(),/^第1列，从上到下。固定3层。空位。固定2层/)
   const state=await text()
   await key('Control+c');assert.equal(await text(),state)
   await key('ArrowUp');assert.match(await text(),/^第1行第1列。固定3层/)
   await key('1');assert.equal((await inspect()).count,0)
   await shot('reader-fixed')
   await key('ArrowDown');await key('1')
   assert.match(await text(),/^填入1层。已移至第2行第2列/)
   assert.match(await p.locator('.d-reader td').nth(3).textContent(),/已填1层/)
   await key('z');assert.match(await text(),/^已撤回。第2行第1列。空位/)
   await button('notes');await key('3')
   assert.match(await text(),/试数3/)
   await button('notes')
   await button('choose')
   assert.equal((await nodes()).filter(n=>n.role?.value==='table').length,0)
   await key('Escape');await accessible('星垣',9)
   await button('sound');assert.equal(await p.locator('[data-d=sound]').getAttribute('aria-label'),'开启声音')
   await button('sound');assert.equal(await p.locator('[data-d=sound]').getAttribute('aria-label'),'关闭声音')
   await key('Tab');await key('ArrowDown')
   assert.ok(await p.evaluate(()=>document.activeElement.matches('.d-field')))
   await quit()
   await start('shu');await accessible('归字帖',9)
   await button('hint');assert.match(await text(),/虚线从第1行第1列起，向下1格，向右1格/)
   await key('ArrowRight');assert.match(await text(),/「明」的日，另一端月在第2行第2列/)
   await key('Enter');assert.match(await text(),/当前笔尖/)
   await key('ArrowDown');await key('Enter');await key('ArrowRight');await key('Enter')
   assert.match(await text(),/「明」的月，已接通/)
   await button('paint')
   assert.equal((await nodes()).filter(n=>n.role?.value==='table').length,0)
   await quit()
   await start('li');await accessible('松下弈',16)
   await button('hint');assert.match(await text(),/星标在第1行第3列/)
   await key('ArrowRight');assert.match(await text(),/白玉可落，提示位置/)
   await key('ArrowDown');assert.match(await text(),/第2行第3列。墨玉，上一手/)
   await key('ArrowUp');await key('Enter')
   await p.waitForSelector('.d-report')
   assert.equal((await inspect()).over,true)
   await key('Escape');await quit();await p.close()
   console.log('reader, keyboard and semantic board',width,height,'complete')
   continue
  }
  if(process.env.DESK_EXPERT){
   // End a saved 5x5 draw through the actual final move, then branch
   // from a replay. The saved moves are a legal test sequence.
   await p.evaluate(()=>{saves.li={at:'ai2_5',drafts:{ai2_5:{moves:[0,1,2,3,4,9,5,6,7,8,13,10,11,12,14,19,15,16,17,22,20,21,24,23],count:12}}}})
   await start('li');await cell(18);await p.waitForSelector('.d-report')
   await shot('hard-draw')
   assert.equal((await p.evaluate(()=>completed.at(-1))).hardDraw,true)
   assert.equal(await p.evaluate(()=>memory.milestones.li.firstStand),true)
   assert.match(await p.locator('.d-report').innerText(),/从这重走/)
   await button('replay');await button('nextMove');await button('nextMove');await button('branch')
   assert.equal((await inspect()).over,false)
   assert.equal((await inspect()).moves.length,2)
   assert.equal(await p.evaluate(()=>completed.length),1)
   await quit()
   await start('math');await button('choose');await shot('math-index')
   const badge=k=>p.locator('[data-d="stage-'+k+'"] .d-vacant').innerText()
   assert.equal(await badge(0),'填2格')
   assert.equal(await badge(37),'填25格')
   assert.equal(await badge(38),'填25格')
   assert.equal(await badge(39),'填24格')
   assert.equal(await p.evaluate(()=>document.querySelector('.d-page').scrollWidth<=document.querySelector('.d-page').clientWidth),true,'stage grid exceeds width')
   await button('stage-31');await wait(390)
   assert.equal((await inspect()).active,0)
   await button('hint');await shot('focus-hint');await check()
   assert.equal((await inspect()).active,3)
   assert.match(await p.locator('.d-tip').innerText(),/^已选中右上格。.*近处填 4。/)
   if(touch)await button('number-4')
   else await p.keyboard.press('4')
   assert.equal((await inspect()).values[3],4)
   await choose(39)
   for(let j=0;j<5;j++){const s=await inspect();await button('number-'+s.q.answer[s.active])}
   await button('choose')
   const selected=p.locator('.d-levels .chosen')
   await selected.scrollIntoViewIfNeeded()
   await shot('math-remaining')
   assert.equal(await badge(39),'余19格')
   assert.match(await selected.getAttribute('aria-label'),/共填 24 格，余 19 格/)
   await button('close');await quit();await p.close()
   console.log('draw and tower checks',width,height,'complete')
   continue
  }
  if(!process.env.DESK_MATH){
  if(process.env.DESK_RESCUE||FULL){
   // This legal late-game position is restored like a player returning
   // to a saved match. Both hints and the undo are ordinary UI inputs.
   await p.evaluate(()=>{saves.li={at:'ai1_4',drafts:{ai1_4:{moves:[5,6,10,9],count:2}}}})
   await start('li');await button('hint');await shot('trapped')
   assert.match(await p.locator('.d-tip').innerText(),/橙圈.*悔棋/)
   assert.equal(await p.evaluate(()=>current().hint),-1)
   assert.deepEqual(await p.evaluate(()=>current().threats.slice().sort((a,b)=>a-b)),[3,12])
   await button('undo');await button('hint');await shot('defend')
   assert.ok(await p.evaluate(()=>current().hint>=0&&!current().threats))
   await quit();await p.evaluate(()=>delete saves.li)
  }
  if(!STUDIO){
  await start('li')
  await shot('start-li');await check()
  await button('choose');await shot('chapters');await button('close')
  await button('hint')
  await cell((await inspect()).q.best)
  await win()
  await button('matches');await button('rank-3');await button('size-4');await button('duel');await wait(370)
  for(let k of [0,4,5,9,10])await cell(k)
  await p.waitForSelector('.d-report')
  assert.equal((await inspect()).analysis.turn,2)
  await button('replay');assert.equal((await inspect()).moves.length,0)
  await button('nextMove');await p.keyboard.press('ArrowRight')
  assert.equal((await inspect()).moves.length,2);await shot('duo-review');await check()
  await button('branch');assert.equal((await inspect()).over,false)
  await button('choose');await button('matches')
  await button('rank-2');await button('duel');await wait(370)
  await cell(4);await wait(790);assert.equal((await inspect()).moves.length,2)
  await button('undo');assert.equal((await inspect()).moves.length,0)
  await button('view');await wait(490);await shot('overhead')
  if(FULL){
   await choose(39)
   for(let d=5;d>0;d--){
    const {q,moves}=await inspect(),g=lines(q.n,q.k)
    let [best]=force(g,hand(g,moves),moves.at(-1),1,d)
    await cell(best);await wait(780)
   }
   assert.ok((await inspect()).over)
   await p.waitForSelector('.d-report');await button('close')
  }
  await quit()
  await start('shu');await shot('start-shu');await check()
  for(const path of (await inspect()).q.solution)for(let j of path)await cell(j)
  await win()
  await button('choose');await button('letters');await shot('letters')
  await button('trace-明');assert.equal(await p.evaluate(()=>current().copy),'明')
  await choose(39);await check();await shot('final-shu')
  if(FULL){
   await inkSolution()
   await p.waitForSelector('.d-report');await button('close');await choose(10)
  }
  }else await start('shu')
  await button('paint');await wait(430);await check()
  await button('copy');await button('grid-2');await shot('paper');await button('grid-1')
  await button('template-山');await button('pigment-2');await wait(350)
  const [cx,cy]=await coord(0),r=Math.min(width*.22,height*.169)
  const line=async points=>{
   const [[x,y],...rest]=points
   await p.mouse.move(cx+r*x,cy+r*y);await p.mouse.down()
   for(const [a,b] of rest)await p.mouse.move(cx+a*r,cy+b*r,{steps:7})
   await p.mouse.up()
  }
  await line([[0,-1.17],[0,.8]])
  await line([[-1,-.36],[-.96,.83],[.96,.77]])
  await line([[1,-.38],[.94,.95]])
  await button('sign');await shot('copy')
  const dl=p.waitForEvent('download')
  await button('export');assert.ok((await dl).suggestedFilename().includes('归字帖'))
  await quit();await start('shu')
  assert.equal(await p.evaluate(()=>window.current().strokes.length),3)
  assert.equal(await p.evaluate(()=>current().grid),1)
  if(STUDIO||FULL){
   const png=async(code,dimensions)=>{
    const down=p.waitForEvent('download')
    await button(code)
    const file=await down,buffer=readFileSync(await file.path())
    assert.deepEqual([buffer.readUInt32BE(16),buffer.readUInt32BE(20)],dimensions)
    return file.suggestedFilename()
   }
   const workCount=()=>p.evaluate(()=>saves.shu.works?.length||0)
   const library=async name=>{
    const field=p.getByRole('textbox',{name:'作品名'})
    await field.fill(name);await field.press('Enter')
    await p.waitForSelector('.d-ink-view')
   }
   await button('gallery');await shot('empty-gallery');await button('keepInk');await shot('name')
   await library('青山');assert.equal(await workCount(),1);await shot('artwork')
   await button('retrace-0');await wait(470);await shot('playback')
   await button('retrace-0');await button('editInk-0');await library('青山入画')
   assert.equal(await png('fileInk-0',[2048,2048]),'归字帖·青山入画.png')
   await png('gridInk-0',[2048,2048])
   await button('gallery');await button('keepInk');assert.equal(await workCount(),1)
   await button('close');await button('clear');await button('erase');await button('copy')
   await button('grid-0');await button('template-none');await button('pigment-1')
   await line([[-.98,.31],[-.31,.15],[0,.22],[.9,.12]])
   await line([[-.75,-.52],[-.02,-.7],[.42,-.52]])
   await button('gallery');await button('artwork-0');await button('continueInk-0')
   await p.waitForSelector('.d-keepDraft');await button('keepInk');await library('晨光')
   assert.equal(await workCount(),2)
   await button('gallery');await shot('gallery');await button('compare');await shot('compare')
   await button('layer-0');await button('layer-1');await button('layer-2')
   await p.locator('select[data-pair="0"]').selectOption('0')
   assert.equal(await p.locator('select[data-pair="1"]').inputValue(),'1')
   await button('gallery')
   await button('folio-0');await shot('folio')
   await png('saveFolio-0',[2048,2816])
   await button('gallery');await button('artwork-1');await button('continueInk-1')
   assert.equal(await p.evaluate(()=>current().signed),true)
   assert.equal(await p.evaluate(()=>current().strokes.length),3)
   await quit();await p.evaluate(()=>window.saves=JSON.parse(JSON.stringify(saves)))
   await start('shu');await button('gallery');await button('artwork-0')
   await button('forgetInk-0');await button('artwork-0');assert.equal(await workCount(),2)
   await button('forgetInk-0');await button('dropInk-0');assert.equal(await workCount(),1)
   await button('close');await check()
   if(process.env.DESK_SEVEN){
    for(let i=1;i<=6;i++){
     await button('pigment-'+(i%5))
     await line([[-.85,.82-i*.14],[-.25,.65-i*.14],[.18,.75-i*.14]])
     await button('gallery');await button('keepInk');await library('山中第'+i+'笔')
     await button('close')
    }
    assert.equal(await workCount(),7)
    await button('gallery');await shot('gallery-more');await button('compare')
    await p.locator('select[data-pair="0"]').selectOption('3')
    await p.locator('select[data-pair="1"]').selectOption('1')
    await shot('compare-selected');await button('gallery');await button('folio-0')
    await shot('six-works');await button('folio-1');await shot('seventh')
    await png('saveFolio-1',[2048,2816]);await button('close')
   }
  }
  await quit()
  if(STUDIO){console.log('gallery passed',width);await p.close();continue}
  }
  await start('math')
  await shot('start-math');await check()
  await cell(9);await wait(910);await shot('first-profile');await button('bird');await wait(910)
  await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight')
  assert.equal((await inspect()).active,4)
  await p.keyboard.press('ArrowLeft');assert.equal((await inspect()).active,3)
  await button('notes');await button('number-1');await button('number-2')
  assert.equal(await p.evaluate(()=>current().notes[current().active]),6)
  await shot('trial');await button('undo');await button('notes')
  let {q,values}=await inspect()
  for(let v of q.answer.filter((v,i)=>!values[i]))await button('number-'+v)
  await win()
  await choose(39);await check();await shot('final-math')
  const q2=(await inspect()).q
  const n=q2.n
  let clue=q2.clues.findIndex(Boolean)
  await cell(n*n+clue);await wait(900);assert.equal((await inspect()).view,clue)
  await shot('view');await check();await button('bird');await wait(890)
  if(FULL){
   for(let i=0;i<n*n;i++)if(!q2.start[i]){
    const [x,y]=await coord(i)
    const before=await p.evaluate(([x,y])=>pickCell(x,y),[x,y])
    await tap(x,y)
    if((await inspect()).active!==i){
     await shot('problem')
     console.log('Tower tap',i,before,await p.evaluate(([x,y])=>pickCell(x,y),[x,y]))
    }
    assert.equal((await inspect()).active,i)
    await button('number-'+q2.answer[i])
   }
   await p.waitForSelector('.d-report');await button('close')
  }
  await quit()
  console.log('desks',width,height,'complete')
  await p.close()
 }
 assert.deepEqual(issues,[])
}finally{await browser.close()}
