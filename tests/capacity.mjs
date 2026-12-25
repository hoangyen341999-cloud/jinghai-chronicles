// Offline save compatibility. All documents, downloads, browser profiles
// and quota padding are isolated fixtures. No live profile, QA state or server.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync,appendFileSync,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {dateKey,sites} from '../src/atlas.js'
import {KEY,fresh,found,summary} from '../src/memory.js'
import {blank} from '../src/muse-score.js'
import {readBook} from '../src/haven.js'
import {capture,picture,pointLimit,workLimit} from '../src/desk-works.js'
import {session,store,trail,raise,yourMove} from '../src/desk-session.js'
import {start as defense,snapshot as keepBattle} from '../src/ward-model.js'
import {newWalker,snap} from '../src/journey.js'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const here=resolve('tmp/capacity-'+(process.env.CAPACITY_RUN||'current'))
mkdirSync(here,{recursive:true})
const out=name=>resolve(here,name)
const logfile=out('results.jsonl')
writeFileSync(logfile,'')
const log=(kind,data={})=>{
 const entry={t:new Date().toISOString(),kind,...data}
 appendFileSync(logfile,JSON.stringify(entry)+'\n')
 console.log(kind,JSON.stringify(data).slice(0,430))
}
const names=process.argv.slice(2)
const wants=mode=>names.length?names.includes(mode):mode!=='world'&&mode!=='boundary'
const read=f=>readFileSync(f,'utf8')
const toText=o=>JSON.stringify(o)
const serial=bag=>toText({format:'沧澜书院 2',bag:{...bag,wish:''}})
const bytes=value=>Buffer.byteLength(typeof value==='string'?value:toText(value))
const title='山海 <3 · 风 > 雨 & 光'
const paintingTitle='月<3 · 林 & "云" · 轻舟'
const privateText='临时测试信 42'
const start=()=>({...fresh(),started:true,muted:true,quality:'lite'})
const seed=dateKey()%4999999+1
function ink(index,total=750){
 let saved=[]
 // Point count, widths, pigments and coordinates stay inside brush limits.
 for(let p=0;p<total;p+=75){
  const path=[]
  const a=(p/75+index)%12
  for(let k=0;k<Math.min(total-p,75);k++)path.push(57+k*15,Math.round(120+a*91+50*Math.sin(k*.13+index*.46)),14+(k+index)%55)
  saved.push([(a+index)%5,path])
 }
 return {copy:'海',grid:index%3,ink:index%5,width:24,signed:index%2===0,strokes:saved}
}
const mark=i=>'海风手记 · 第'+String(i+1).padStart(2,'0')+'页'
function tune(i,withName=false){
 const notes=Array.from({length:64},(_,j)=>1<<((i+j)%7+(j%3)*7))
 return {...blank(),name:withName&&i===0?title:mark(i),color:'#cc4334',notes}
}
function library(withName=false){
 const s=start()
 s.visited=['li','shu','math','ward','music','show']
 s.weather='rain';s.last=snap(newWalker(sites[1]))
 for(const id of ['li','shu','math']){
  const c={progress:s.modes[id]={},seed,save(){return true}}
  for(let level=0;level<40;level++){
   const game=session(id,c,level)
   if(id==='shu'){
    for(const path of game.q.solution){
     for(const i of path){if(i!==game.q.solution.at(-1).at(-1))trail(game,i,true)}
    }
   }else if(id==='math'){
    while(game.values.filter(v=>!v).length>1)raise(game,game.q.answer[game.active])
   }else{
    const choice=game.analysis.legal.find(i=>i!==game.q.best)
    if(choice!==undefined)yourMove(game,choice)
    if(game.analysis.done)continue
   }
   store(game,c)
  }
  if(id==='shu'){
   const draft=session(id,c,'art')
   Object.assign(draft,ink(42,pointLimit))
   store(draft,c)
   for(let i=0;i<workLimit;i++)assert.deepEqual(capture(c,ink(i),withName&&i===23?paintingTitle:mark(i)),{existing:false,index:0})
   assert.ok(capture(c,ink(33),'第 25 件').error)
   assert.equal(c.progress.works.length,24)
  }
 }
 const songs=Array.from({length:24},(_,i)=>tune(i,withName))
 s.modes.music={saved:songs,records:{},draft:structuredClone(songs[0]),duetDraft:{...blank(),duet:true,duetVoice:0},track:0,tier:0,soloVoice:0,model:0,scribed:true}
 s.show={score:Array.from({length:48},(_,i)=>({x:.23+i*.01,y:.23+(i%4)*.08,i:i%12,b:i%4,c:i%5})),song:1,track:toText([songs[0].name,songs[0].beat,songs[0].notes])}
 s.air={count:2,bests:{}}
 s.modes.ward={records:{},game:keepBattle(defense({seed})),unlocked:[],speed:1}
 for(let k=0;k<200;k++){
  const id=['li','shu','math'][k%3]
  summary(s,id,{key:'daily-'+(seed-k),title:'今日一题',desc:'在棋盘上留下一段走法。',stars:2,won:true,difficulty:2,score:1950})
 }
 found(s,'music/music-writer','自作清歌','你的作品「'+songs[0].name+'」收进了曲册，可以带去鲸海灯会。','music')
 return s
}
function inventory(s){
 return {bytes:bytes(s),chars:toText(s).length,works:s.modes.shu?.works?.length||0,music:s.modes.music?.saved?.length||0,worksChars:toText(s.modes.shu?.works||[]).length,writingChars:toText(s.modes.shu||{}).length,show:s.show?.score.length??null,air:s.air?.count??null}
}
function verify(s,expected){
 assert.deepEqual(inventory(s).works,24)
 assert.deepEqual(inventory(s).music,24)
 for(let i=0;i<24;i++){
  assert.equal(s.modes.shu.works[i].name,expected.modes.shu.works[i].name)
  assert.deepEqual(picture(s.modes.shu.works[i]).strokes,ink(23-i).strokes)
  assert.deepEqual(s.modes.music.saved[i],expected.modes.music.saved[i])
 }
 assert.deepEqual(s.modes.shu.paint.strokes,ink(42,pointLimit).strokes)
 assert.deepEqual(s.show,expected.show)
 assert.deepEqual(s.modes.ward.game,expected.modes.ward.game)
 assert.deepEqual(s.modes.math.drafts,expected.modes.math.drafts)
 assert.deepEqual(s.modes.li.drafts,expected.modes.li.drafts)
 assert.deepEqual(s.modes.shu.drafts,expected.modes.shu.drafts)
 assert.deepEqual(s.found['music/music-writer'],expected.found['music/music-writer'])
}
const basic=library(),full=library(true)
// Synthetic long-lived history using the shape of real daily records.
// This exercises the different UTF-8 byte count and UTF-16 storage count.
// Construct directly to avoid quadratically re-counting thousands of medals.
function longHistory(count=8500){
 const data=structuredClone(full)
 const pages=[
  ['li','松下弈','在 4 手里连成 3 子。落子也决定了下一手的范围。'],
  ['shu','归字帖','山不在高，有仙则名。水不在深，有龙则灵。'],
  ['math','星垣','从一侧只能看见先前没有被更高塔挡住的塔。']
 ]
 for(let i=0;i<count;i++){
  const day=dateKey(new Date(2026,11,22-i)),key='round/daily-'+(day%4999999+1)
  for(const [id,label,desc] of pages){
   const b=data.milestones[id]
   if(b.best[key])continue
   b.best[key]={title:label+' · 今日一题',desc,stars:2,score:1950,difficulty:2}
   b.count++;b.victory++;b.xp+=48
  }
 }
 return data
}
const cases=[]
async function check(name,exercise){
 try{await exercise();log('pass',{name})}
 catch(err){cases.push(name);log('failed',{name,msg:String(err.message).slice(0,480),trace:err.stack?.split('\n').filter(x=>x.includes('capacity.mjs')).slice(0,2)})}
}
if(wants('model')){
 await check('24 ink + 24 music',()=>{
  const result=readBook(serial(basic))
  log('ordinary',inventory(result))
  verify(result,basic)
 })
 await check('punctuation preserved',()=>verify(readBook(serial(full)),full))
 await check('work count vs stroke budget',()=>{
  const p={progress:{},save(){return true}}
  const a=capture(p,ink(1,pointLimit),'行云')
  const b=capture(p,ink(2,pointLimit),'流水')
  log('long-pages',{first:a,second:b,size:toText(p.progress.works).length})
  assert.ok(b.error)
  assert.deepEqual(picture(p.progress.works[0]).strokes,ink(1,pointLimit).strokes)
 })
}
const browsers=resolve('tmp/capacity-browsers')
if(existsSync(browsers))process.env.PLAYWRIGHT_BROWSERS_PATH=browsers
const {chromium,webkit}=await import('playwright')
const artifact=out('isolated-'+process.pid+'.html')
const fileURL=pathToFileURL(artifact).href
async function bundle(){
 // This build runs independently. Existing source, generated asset index
 // and distribution are never written by the fixture.
 const js=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,target:'es2020',loader:{'.webp':'dataurl','.png':'dataurl'},legalComments:'inline'})
 const css=readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>read('src/'+x)).join('\n')
 const html=read('src/index.html').replace('/*STYLE*/',()=>css).replace('/*GAME*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
 writeFileSync(artifact,html);log('build',{size:bytes(html)})
}
const a=k=>'[data-a="'+k+'"]',m=k=>'[data-muse="'+k+'"]'
async function browserCase(engine,run,gl=false,disabled=false){
 const chrome=engine==='chrome'
 const args=[...(gl?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl','--disable-gpu']),...(disabled?['--disable-local-storage']:[])]
 const b=chrome?await chromium.launch({channel:'chrome',args}):await webkit.launch()
 const context=await b.newContext({offline:true,acceptDownloads:true,reducedMotion:'reduce',viewport:{width:720,height:500}})
 if(!chrome)await context.addInitScript(()=>{
  const context=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(String(type).startsWith('webgl'))return null
   return context.call(this,type,...args)
  }
 })
 log('engine',{engine,version:b.version(),gl,disabled})
 const errors=[]
 async function open(){
  const page=await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror',err=>errors.push(err.message.slice(0,130)))
  const show=selector=>page.locator(selector).first().waitFor({state:'visible'})
  const click=selector=>page.locator(selector).first().click()
  const wait=ms=>page.waitForTimeout(ms)
  const live=async selector=>page.locator(selector).first().isVisible()
  const storage=()=>page.evaluate(key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}},KEY)
  const shot=async name=>page.screenshot({path:out(engine+'-'+name+'.jpg'),quality:86})
  async function prefs(){
   if(await live('#sheet .settinglist'))return
   if(await live('#sheet'))await click('#sheet '+a('prefs'))
   else if(await live('#title'))await click('#title '+a('prefs'))
   else await click('#courthud '+a('prefs'))
   await show('#sheet '+a('export'))
  }
  const payload=bag=>({name:'行囊.json',mimeType:'application/json',buffer:Buffer.from(serial(bag))})
  async function upload(input,decision='accept'){
   await prefs()
   await page.locator('#upload').setInputFiles(typeof input==='string'?input:payload(input))
   await page.waitForSelector('#sheet [data-a="confirm"],#callout.show')
   if(!await live('#sheet '+a('confirm'))){log('rejected',{engine,message:await page.locator('#callout').innerText()});return false}
   if(decision==='review')return true
   if(decision==='denied'){
    await click('#sheet '+a('confirm'));await wait(270);return false
   }
   const again=page.waitForEvent('domcontentloaded',{timeout:19000})
   await click('#sheet '+a('confirm'))
   await again;await show('#start:enabled')
   return true
  }
  async function download(name){
   await prefs()
   const next=page.waitForEvent('download')
   await click('#sheet '+a('export'))
   const result=await next
   const target=out(engine+'-'+name+'.json')
   await result.saveAs(target)
   const pack=JSON.parse(read(target))
   assert.equal(pack.format,'沧澜书院 2')
   assert.equal(pack.bag.wish,'')
   return {bag:pack.bag,target}
  }
  async function enter(id){
   if(await live('#sheet')&&!await live('.sheet-in.chart'))await click('#sheet '+a('back'))
   if(await live('#start'))await click('#start')
   if(!await live('.sheet-in.chart'))await click('#stepbar '+a('chart'))
   await click('.listings '+a('direct/'+id))
  }
  async function song(){
   await enter('music')
   await click(m('edit'))
   for(const k of ['a','s','d','f']){
    await page.keyboard.press(k)
    await page.keyboard.press('ArrowRight')
   }
   await click(m('store'));await show('input[name=name]')
   await page.locator('input[name=name]').fill(title)
  }
  async function submit(){
   await click('.mu-layer [type=submit]');await wait(120)
   return page.locator('.mu-flash').innerText()
  }
  async function leaveSong(){
   await click(m('main'));await click(m('back'))
  }
  // Reserve space only in this new browser profile. The game key is never
  // written or deleted by this harness. Real quota errors come from Chrome.
  const quota=async free=>page.evaluate(remaining=>{
   const limit='容量模拟占位'
   localStorage.removeItem(limit)
   let low=0,high=6000000
   while(low+1<high){
    const n=(low+high)>>1
    try{localStorage.setItem(limit,'空'.repeat(n));low=n}
    catch{high=n}
   }
   localStorage.setItem(limit,'空'.repeat(Math.max(1,low-remaining)))
   return {low,remaining}
  },free)
  const release=()=>page.evaluate(()=>localStorage.removeItem('容量模拟占位'))
  await page.goto(fileURL,{timeout:45000});await show('#start:enabled')
  return {page,wait,show,click,live,shot,prefs,storage,upload,download,enter,song,submit,leaveSong,quota,release}
 }
 try{await run(open);assert.deepEqual(errors,[])}
 finally{if(errors.length)log('pageerror',{errors});await context.close();await b.close()}
}
try{
 if(['music','migration','quota','tabs','world','denied','ink','history','delete','boundary'].some(wants))await bundle()
 if(wants('music'))await check('music punctuation through the real editor',()=>browserCase('chrome',async open=>{
  const x=await open()
  await x.song();const flash=await x.submit()
  await x.click(m('shelf'))
  assert.equal(await x.page.locator('.mu-saved span').first().innerText(),title)
  await x.shot('music')
  await x.page.keyboard.press('Escape');await x.leaveSong()
  const {bag,target}=await x.download('song')
  assert.equal(bag.modes.music.saved[0].name,title)
  assert.ok(bag.found['music/music-writer'].desc.includes(title))
  log('editor',{name:bag.modes.music.saved[0].name,flash})
  assert.equal(await x.upload(target),true)
  const result=await x.storage()
  assert.equal(result.modes.music.saved[0].name,title)
  await x.enter('show');await x.click('.wh-show '+a('music'))
  await x.wait(260)
  assert.equal(await x.page.locator('.wh-show '+a('music')).innerText(),title)
  await x.click('.wh-show '+a('return'))
  await x.click('#sheet '+a('notes'))
  assert.ok((await x.page.locator('.shelf').innerText()).includes(title))
 }))
 if(wants('migration')){
  let transfer
  for(const engine of ['chrome','webkit','chrome']){
   if(engine==='webkit'&&!existsSync(webkit.executablePath())){
    log('skip',{engine,hint:'Install WebKit in tmp/capacity-browsers using the Playwright CLI.'})
    continue
   }
   const step=transfer?'receive':'send'
   await check(engine+' '+step,()=>browserCase(engine,async open=>{
    const x=await open()
    assert.equal(await x.upload(transfer||full),true)
    const restored=await x.storage();verify(restored,full)
    await x.enter('shu')
    await x.click('[data-d=gallery]')
    await x.show('.d-ink-cabinet')
    assert.equal(await x.page.locator('.d-ink-item').count(),24)
    assert.equal(await x.page.locator('.d-ink-item strong').first().innerText(),paintingTitle)
    await x.shot('ink-shelf')
    await x.click('[data-d=artwork-23]')
    assert.ok((await x.page.locator('.d-ink-view').innerText()).includes(mark(0)))
    await x.click('.d-overlay [data-d=close]')
    await x.click('[data-d=exit]')
    await x.enter('music');await x.click(m('shelf'))
    assert.equal(await x.page.locator('.mu-saved').count(),24)
    assert.equal(await x.page.locator('.mu-saved span').first().innerText(),title)
    await x.shot('tunes')
    await x.page.keyboard.press('Escape');await x.click(m('back'))
    const {bag,target}=await x.download('bundle-'+step)
    verify(bag,full);transfer=target
    log('transferred',{engine,step,...inventory(bag)})
   }))
  }
 }
 if(wants('quota')){
  await check('quota during music save and retry',()=>browserCase('chrome',async open=>{
   const x=await open()
   await x.song()
   const padded=await x.quota(10)
   const before=await x.storage()
   const flash=await x.submit()
   await x.shot('music-quota')
   const existing=await x.storage()
   await x.leaveSong()
   const {bag}=await x.download('emergency')
   await x.shot('emergency')
   assert.equal(await x.live('#sheet '+a('retrySave')),true)
   log('quota-music',{padded,flash,before:inventory(before),committed:inventory(existing),backup:inventory(bag)})
   assert.equal(existing.modes.music.saved.length,0)
   assert.equal(bag.modes.music.saved[0].name,title)
   await x.release()
   if(await x.live('#sheet '+a('retrySave')))await x.click('#sheet '+a('retrySave'))
   assert.match(flash,/本页|临时|暂存|导出/)
   assert.equal(await x.live('#sheet '+a('retrySave')),false)
   assert.equal((await x.storage()).modes.music.saved[0].name,title)
  }))
  await check('import failure never changes prior state or optional fields',()=>browserCase('chrome',async open=>{
   const x=await open()
   const tiny=start()
   assert.ok(await x.upload(tiny))
   await x.quota(42)
   const prior=await x.storage()
   await x.upload(basic,'denied');await x.shot('reject-full')
   assert.match(await x.page.locator('#callout').innerText(),/无法写入存档.*未替换/)
   const now=await x.storage()
   await x.click('#sheet '+a('back'))
   const {bag}=await x.download('after-rejected-import')
   log('quota-import',{before:inventory(prior),after:inventory(now),session:inventory(bag)})
   assert.deepEqual(now,prior)
   assert.equal(bag.air,undefined);assert.equal(bag.show,undefined)
   await x.release();assert.ok(await x.upload(basic))
   verify(await x.storage(),basic)
  }))
  await check('clean replacement plus local tree note',()=>browserCase('chrome',async open=>{
   const x=await open()
   assert.ok(await x.upload(basic))
   await x.enter('tree')
   await x.page.locator('.oakwrite textarea').fill(privateText)
   await x.click('.oakwrite '+a('keep'))
   const before=await x.storage()
   assert.equal(before.wish,privateText)
   const {target}=await x.download('no-private-text')
   assert.ok(!read(target).includes(privateText))
   const next=start()
   next.last=snap(newWalker(sites[4]))
   assert.equal(await x.upload(next),true)
   const now=await x.storage()
   log('replacement',{show:!!now.show,air:!!now.air,weather:!!now.weather,note:now.wish===privateText})
   assert.equal(now.wish,privateText)
   assert.equal(now.show,undefined);assert.equal(now.air,undefined);assert.equal(now.weather,undefined)
   assert.deepEqual(now.last,next.last)
  }))
 }
 if(wants('tabs'))await check('old window cannot overwrite another window',()=>browserCase('chrome',async open=>{
  const x=await open()
  await x.click('#title '+a('sound'))
  const y=await open()
  assert.ok(await y.upload(basic))
  await x.wait(270)
  assert.equal((await x.storage()).modes.shu.works.length,24)
  await x.prefs();await x.click('#sheet '+a('quality/lite'));await x.wait(160)
  const incoming=await x.storage()
  await x.shot('older-window')
  log('second-window',{persisted:inventory(incoming),warning:await x.page.locator('#callout').innerText()})
  assert.match(await x.page.locator('#sheet [role=alert]').innerText(),/另一页/)
  assert.equal(inventory(incoming).works,24)
  verify(incoming,basic)
  await x.page.close()
  verify(await y.storage(),basic)
 }))
 if(wants('denied'))await check('storage disabled still exports the in-memory score',()=>browserCase('chrome',async open=>{
  const x=await open()
  await x.song();const flash=await x.submit()
  await x.leaveSong()
  const {bag}=await x.download('denied')
  log('denied',{flash,backup:inventory(bag)})
  assert.match(await x.page.locator('#sheet [role=alert]').innerText(),/请先导出行囊/)
  await x.click('#sheet '+a('retrySave'))
  assert.match(await x.page.locator('#callout').innerText(),/无法写入/)
  assert.equal(await x.live('#sheet '+a('retrySave')),true)
  assert.equal(bag.modes.music.saved[0].name,title)
  assert.match(flash,/本页|临时|暂存|导出/)
 },false,true))
 if(wants('ink'))await check('quota rollback then rename, export and reopen the same drawing',()=>browserCase('chrome',async open=>{
  const x=await open()
  assert.ok(await x.upload(basic))
  await x.enter('shu')
  await x.click('[data-d=gallery]')
  assert.match(await x.page.locator('.d-work-response').innerText(),/已满/)
  assert.match(await x.page.locator('.d-art-note').innerText(),/97%/)
  const png=x.page.waitForEvent('download')
  await x.click('[data-d=saveDraft]')
  const file=await png
  const content=readFileSync(await file.path())
  const dimensions=[content.readUInt32BE(16),content.readUInt32BE(20)]
  assert.deepEqual(dimensions,[2048,2048])
  log('draft-file',{bytes:content.length,dimensions})
  await x.click('[data-d=artwork-0]');await x.click('[data-d=editInk-0]')
  const field=x.page.locator('.d-nameWork input')
  const before=await x.storage(),padded=await x.quota(0)
  await field.fill(paintingTitle)
  await x.click('[data-d=saveInk-0]')
  const message=await x.page.locator('.d-work-response').innerText()
  const now=await x.storage()
  await x.shot('ink-quota')
  log('quota-ink',{padded,message,prior:before.modes.shu.works[0].name,unchanged:now.modes.shu.works[0].name})
  assert.match(message,/写入|本机/);assert.deepEqual(now,before)
  assert.equal(await field.inputValue(),paintingTitle)
  await x.release()
  await x.click('[data-d=saveInk-0]')
  assert.equal(await x.page.locator('.d-ink-view h4').innerText(),paintingTitle)
  await x.click('.d-overlay [data-d=close]');await x.click('[data-d=exit]')
  const {bag,target}=await x.download('recovered-ink')
  const expected=structuredClone(basic)
  expected.modes.shu.works[0].name=paintingTitle
  verify(bag,expected)
  assert.ok(await x.upload(target))
  verify(await x.storage(),expected)
 }))
 if(wants('delete'))await check('stale song removal preserves both copies',()=>browserCase('chrome',async open=>{
  const x=await open()
  assert.ok(await x.upload(full))
  await x.enter('music');await x.click(m('shelf'));await x.click(m('remove-0'))
  const y=await open()
  assert.ok(await y.upload(basic))
  await x.wait(250);await x.click(m('delete'))
  const flash=await x.page.locator('.mu-flash').innerText()
  log('stale-song-removal',{flash})
  assert.equal(await x.page.locator('.mu-saved').count(),24)
  assert.equal(await x.page.locator('.mu-saved span').first().innerText(),title)
  assert.match(flash,/原曲/)
  await x.page.keyboard.press('Escape');await x.click(m('back'))
  const {bag}=await x.download('recovered-old-window')
  verify(bag,full)
  await x.page.close()
  verify(await y.storage(),basic)
 }))
 if(wants('history'))await check('UTF-8 daily history larger than both former limits',()=>browserCase('chrome',async open=>{
  const x=await open()
  const history=longHistory()
  const source=serial(history)
  const count=o=>['shu','li','math'].map(id=>Object.keys(o.milestones[id].best).length)
  log('history',{chars:source.length,bytes:bytes(source),records:count(history)})
  assert.ok(source.length>2800000&&bytes(source)>3500000)
  assert.ok(await x.upload(history))
  const {bag,target}=await x.download('history')
  try{
   verify(bag,history)
   assert.deepEqual(count(bag),count(history))
   assert.deepEqual(bag.milestones,history.milestones)
   assert.ok(await x.upload(target))
   assert.deepEqual(count(await x.storage()),count(history))
  }finally{unlinkSync(target)}
 }))
 if(wants('boundary'))await check('near-quota history survives an even larger replacement',()=>browserCase('chrome',async open=>{
  const x=await open(),near=longHistory(14250),over=longHistory(14900)
  x.page.setDefaultTimeout(20000)
  const sizes=d=>({units:toText(d).length,bytes:bytes(serial(d))})
  log('boundary-sizes',{near:sizes(near),over:sizes(over)})
  assert.ok(sizes(near).units>5100000&&sizes(near).units<5242880)
  assert.ok(sizes(over).units>5242880)
  assert.ok(await x.upload(near))
  const fingerprint=()=>x.page.evaluate(key=>{
   const text=localStorage.getItem(key),b=JSON.parse(text)
   return {units:text.length,records:Object.keys(b.milestones.shu.best).length,art:b.modes.shu.works.length,music:b.modes.music.saved.length}
  },KEY)
  const before=await fingerprint()
  await x.upload(over,'denied')
  const message=await x.page.locator('#callout').innerText()
  const after=await fingerprint()
  log('boundary-replace',{before,after,message})
  assert.match(message,/无法写入存档.*未替换/)
  assert.deepEqual(after,before)
  await x.click('#sheet '+a('back'))
  const {bag,target}=await x.download('survivor')
  try{
   verify(bag,near)
   assert.deepEqual(bag.milestones,near.milestones)
  }finally{unlinkSync(target)}
 }))
 if(wants('world'))await check('loading over a running world keeps imported location',()=>browserCase('chrome',async open=>{
  const x=await open()
  await x.click('#title '+a('sound'));await x.click('#start')
  await x.show('#courthud')
  assert.equal(await x.live('.sheet-in.chart'),false,'requires SwiftShader')
  const bag=start();bag.last=snap(newWalker(sites[4]))
  assert.ok(await x.upload(bag))
  const now=await x.storage()
  log('location',{source:bag.last,restored:now.last})
  assert.deepEqual(now.last,bag.last)
 },true))
}finally{if(existsSync(artifact))unlinkSync(artifact)}
log('end',{failed:cases})
if(cases.length)process.exitCode=1
