// Functional tests on fresh, disposable browser profiles only. Playwright fakes
// Date in these pages. The OS clock, game state, timers and user profile are untouched.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dateKey} from '../src/atlas.js'
import {today,fresh} from '../src/memory.js'
import {lesson} from '../src/desk-session.js'
import {createRound} from '../src/bow-rules.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const run='tmp/calendar'+(process.env.CALENDAR_TAG?'-'+process.env.CALENDAR_TAG:'')
const file=run+'.jsonl',bag=run+'-pack.json'
writeFileSync(file,'')
const url=process.env.CALENDAR_URL||'http://127.0.0.1:4175/#qa'
const A='2026-12-31',B='2027-01-01',C='2027-01-02'
const day=iso=>Number(iso.replaceAll('-','')),seed=iso=>day(iso)%4999999+1
const started=Date.now(),W=1120,H=740,failures=[],notes=[]
let profile='',simulated='',p,context
function record(type,label,detail={}){
 const item={realTime:new Date().toISOString(),sec:+((Date.now()-started)/1000).toFixed(2),profile,simulated,type,label,...detail}
 appendFileSync(file,JSON.stringify(item)+'\n')
 if(['pass','note','fail','stop'].includes(type))console.log(JSON.stringify(item).slice(0,350))
}
function check(label,f,detail={}){
 try{f();record('pass',label,detail);return true}
 catch(e){const reason=e.message.slice(0,180);failures.push(label);record('fail',label,{reason,...detail});return false}
}
function note(label,detail){notes.push(label);record('note',label,detail)}
function dateChecks(){
 const all=new Set(),seeds=new Set(),save=fresh()
 const stop=new Date(2036,0,1,12)
 let prior=null,count=0,adjacent=0
 for(let d=new Date(2024,0,1,12);d<stop;d.setDate(d.getDate()+1)){
  const v=dateKey(d),s=v%4999999+1
  assert.ok(!all.has(v)&&!seeds.has(s))
  all.add(v);seeds.add(s);count++
  assert.equal(v,10000*d.getFullYear()+100*(1+d.getMonth())+d.getDate())
  const picks=today(save,v)
  assert.equal(new Set(picks.arts).size,3)
  // Compare just the visible starting pieces, ignoring the answer.
  const q=lesson('li','today',s),sig=JSON.stringify([q.n,q.moves])
  if(prior===sig)adjacent++
  prior=sig
 }
 check('calendar keys across leap years',()=>{
  assert.ok(all.has(20240229)&&all.has(20280229)&&!all.has(20270229))
  assert.equal(all.size,count);assert.equal(seeds.size,count)
  assert.equal(Object.keys(save.days).length,28)
 },{count,from:20240101,through:20351231,adjacentSameLi:adjacent})
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const wait=ms=>p.waitForTimeout(ms)
const read=()=>p.evaluate(()=>structuredClone(lens.s))
const where=()=>p.evaluate(()=>[lens.mode,lens.modal])
const shot=async name=>{
 const path=run+'-'+name+'.jpg';await wait(310);await p.screenshot({path,quality:88});record('frame',name,{path})
}
const key=async k=>{await p.keyboard.press(k);record('key',k)}
const click=async selector=>{
 const node=p.locator(selector+':visible:not([inert] *)').last()
 await node.click({timeout:13000})
 record('click',selector)
}
const control=(attr,k)=>click('[data-'+attr+'="'+k+'"]')
const a=k=>control('a',k),d=k=>control('d',k),b=k=>control('bow',k),m=k=>control('muse',k),w=k=>control('wd',k)
async function date(iso,clock='09:00:00'){
 simulated=iso+'T'+clock+'+08:00'
 await p.clock.setFixedTime(new Date(simulated))
 const observed=await p.evaluate(()=>[new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate(),new Date().getHours()])
 assert.deepEqual(observed,[...iso.split('-').map(Number),+clock.slice(0,2)])
 record('date','Playwright fixed page Date',{observed})
}
async function launch(name,iso){
 await context?.close()
 profile=name
 context=await browser.newContext({viewport:{width:W,height:H},locale:'zh-CN',timezoneId:'Asia/Shanghai',acceptDownloads:true})
 p=await context.newPage()
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>{failures.push('page error');record('fail','page error',{reason:e.message.slice(0,200)})})
 await date(iso,'23:52:00')
 await p.goto(url)
 await p.waitForSelector('#start:enabled')
 const data=await read()
 check('new isolated profile '+name,()=>{assert.deepEqual(data.modes,{});assert.equal(data.wish,'');assert.deepEqual(data.visited,[])})
 await start()
}
async function start(){
 await click('#start')
 await p.waitForFunction(()=>lens.mode==='world')
 await wait(580)
}
async function refresh(){
 await p.reload();await p.waitForSelector('#start:enabled')
 await start()
}
async function leave(){
 for(let i=0;i<5;i++){
  const [mode,overlay]=await where()
  if(mode==='world'&&!overlay)return
  if(mode==='ward'){
   if(await p.locator('[data-wd="resume"]:visible').count())await w('back')
   else if(await p.locator('.wd-modal:visible').count())await key('Escape')
   else await w('back')
  }else if(mode==='music'&&await p.locator('[data-muse="back"]:visible').count())await m('back')
  else if(mode==='archery'&&await p.locator('.bw-over:visible').count()===0)await b('exit')
  else await key('Escape')
  await wait(250)
 }
 throw Error('Could not leave '+JSON.stringify(await where()))
}
async function enter(id){
 await leave();await key('m');await wait(440)
 await a('direct/'+id);await wait(540)
 const [mode,overlay]=await where()
 assert.equal(id==='tree'?overlay:mode,id)
}
async function attempt(label,fn){
 try{await fn()}
 catch(error){
  failures.push(label)
  record('fail',label,{reason:error.message.slice(0,220)})
  await shot('issue'+failures.length).catch(()=>{})
  await leave().catch(()=>{})
 }
}
async function wish(text){
 await enter('tree')
 await p.locator('#sheet textarea').fill(text)
 await click('#sheet [data-a="keep"]');await wait(280)
 assert.equal((await read()).wish,text)
}
async function prefs(){
 await leave()
 await click('#courthud [data-a="prefs"]')
}
async function exportBag(){
 await prefs()
 const got=p.waitForEvent('download')
 await a('export')
 const download=await got
 await download.saveAs(bag)
 const data=JSON.parse(readFileSync(bag,'utf8'))
 const actual=await read()
 check('export contains saved progress and omits device-only note',()=>{
  assert.ok(actual.wish)
  assert.equal(data.bag.wish,'')
  for(const k of ['modes','milestones','journal','days','visited','found'])assert.deepEqual(data.bag[k],actual[k])
 },{bytes:statSync(bag).size,format:data.format})
 await leave()
 return data.bag
}
async function importBag(){
 await prefs()
 const chooser=p.waitForEvent('filechooser')
 await a('import')
 await (await chooser).setFiles(bag)
 await p.waitForSelector('[data-a="confirm"]:visible')
 await shot('confirm')
 const nav=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame()})
 await a('confirm');await nav
 await p.waitForSelector('#start:enabled')
 await start()
}
function matchProgress(label,left,right){
 check(label,()=>{
  for(const k of ['modes','milestones','journal','found','days','visited','color'])assert.deepEqual(left[k],right[k],k)
 },{arts:Object.keys(left.modes),entries:left.journal.length,finds:Object.keys(left.found).length})
}
async function solve(stage,take=Infinity){
 const old=(await read()).modes.math
 const board=lesson('math',stage,old.day)
 // Use the game's generated fixture as a functional oracle, entering the
 // regular solution through the standard number keys only.
 const initial=old.drafts[stage]?.values||board.start
 let n=0
 for(let i=0;i<initial.length&&n<take;i++)if(!initial[i]){
  await key(String(board.answer[i]));n++
  await wait(85)
 }
 if(Number.isFinite(take)){
  const now=(await read()).modes.math.drafts[stage]
  assert.ok(now?.values)
  assert.equal(now.values.filter(Boolean).length,initial.filter(Boolean).length+n)
 }else{
  await p.waitForSelector('.d-report:visible')
  record('win','math',{stage,count:n,day:old.day})
  await d('close')
 }
}
async function selectMath(k){
 await d('choose');await d(k==='today'?'daily':'stage-'+k);await wait(420)
}
async function createMath(){
 await enter('math');await solve(0)
 await selectMath('today');await solve('today',3)
 const before=await read()
 await shot('mathPartial');await leave();await refresh();await enter('math')
 const after=await read()
 check('same-day reload restores unfinished daily puzzle',()=>{
  assert.equal(after.modes.math.at,'today')
  assert.deepEqual(after.modes.math.drafts.today,before.modes.math.drafts.today)
 })
 await solve('today')
 const won=await read()
 check('regular and daily records are separate',()=>{
  assert.ok(won.milestones.math.best['round/daily-'+seed(A)])
  assert.ok(won.milestones.math.best['round/puzzle-1'])
  assert.ok(won.days[day(A)].done.math)
 },{keys:Object.keys(won.milestones.math.best),day:won.modes.math.day})
 await selectMath(39);await solve(39,4);await leave()
}
async function createLi(){
 await enter('li');await d('matches');await d('rank-1');await d('size-5');await d('duel')
 await wait(590)
 await key('ArrowRight');await key('Enter');await wait(1150)
 const ai=(await read()).modes.li.drafts.ai1_5
 assert.equal(ai.moves.length,2)
 await d('choose');await d('daily');await d('hint');await wait(180);await leave()
 const saved=(await read()).modes.li
 check('ordinary board and daily hint kept independently',()=>{
  assert.equal(saved.day,seed(A));assert.ok(saved.drafts.today?.hints>0);assert.deepEqual(saved.drafts.ai1_5,ai)
 })
}
async function createInk(){
 await enter('shu');await d('paint');await wait(640)
 await p.mouse.move(495,285);await p.mouse.down();await p.mouse.move(543,371,{steps:12});await p.mouse.move(632,422,{steps:11});await p.mouse.up()
 await d('sign');await d('gallery');await d('keepInk')
 const el=p.locator('.d-nameWork input')
 await el.fill('冬日来信');await el.press('Enter');await wait(420)
 const current=(await read()).modes.shu
 assert.equal(current.works[0].name,'冬日来信')
 await shot('art');await leave()
}
async function createMusic(){
 await enter('music');await m('edit')
 for(const k of 'asdfgh'){await key(k);await wait(90)}
 await m('store')
 const item=p.locator('#play input:visible').last()
 await item.fill('过冬的小溪');await item.press('Enter');await wait(390)
 const current=(await read()).modes.music
 assert.equal(current.saved[0].name,'过冬的小溪')
 await shot('music');await leave()
}
async function createWard(){
 await enter('ward')
 await control('site',3);await w('build-frost');await w('speed');await w('speed')
 await w('launch')
 await p.waitForSelector('[data-wd="launch"]:visible',{timeout:32000})
 await w('launch');await wait(670);await w('pause');await w('back');await wait(440)
 const keep=(await read()).modes.ward
 check('ward stores running wave separately from cleared count',()=>{
  assert.equal(keep.topWave,1);assert.equal(keep.game.phase,'run');assert.equal(keep.game.wave,2);assert.ok(keep.game.elapsed>0)
 },{top:keep.topWave,wave:keep.game.wave,elapsed:keep.game.elapsed})
}
async function createBow(){
 await enter('archery')
 for(let i=0;i<3;i++){await p.mouse.click(W/2,H*.435,{delay:242});await wait(740)}
 await p.waitForSelector('.bw-over:visible')
 await b('map');await b('stage24');await wait(640)
 const data=(await read()).modes.archery
 check('ordinary archery and date seed coexist',()=>{assert.ok(data.bests[0]?.stars);assert.equal(data.day,seed(A))})
 await shot('archeryA');await leave()
}
async function liDraftText(){
 const item=p.locator('#sheet [data-a="direct/li"]')
 return (await item.innerText()).match(/(\d+) 局未完/)?.[1]
}
async function verifyOtherArts(saved,priorCount){
 await enter('li')
 let data=(await read()).modes.li
 check('new daily board removes only prior daily draft',()=>{
  assert.equal(data.day,seed(B));assert.equal(data.at,'today')
  assert.ok(!data.drafts.today)
  assert.deepEqual(data.drafts.ai1_5,saved.modes.li.drafts.ai1_5)
 })
 await d('matches');await d('rank-1');await d('size-5');await d('duel')
 await wait(680)
 data=(await read()).modes.li
 check('ordinary match reopens after midnight',()=>assert.deepEqual(data.drafts.ai1_5,saved.modes.li.drafts.ai1_5))
 await leave()
 await key('j');await wait(390)
 const shown=await liDraftText()
 await shot('secondLook')
 if(priorCount&&shown&&priorCount!==shown)note('book initially counts the prior daily draft until first re-entry',{before:priorCount,after:shown})
 await leave()
 await enter('archery');await wait(350)
 const bow=(await read()).modes.archery
 check('archery date rolls with ordinary stars retained',()=>{
  assert.equal(bow.day,seed(B));assert.deepEqual(bow.bests[0],saved.modes.archery.bests[0])
  assert.notEqual(createRound(24,seed(A)).level,createRound(24,seed(B)).level)
 },{levelA:createRound(24,seed(A)).level,levelB:createRound(24,seed(B)).level})
 await shot('archeryB');await leave()
 await enter('ward')
 const run=(await read()).modes.ward
 check('next-day defense remains paused, seed preserved',()=>{
  assert.deepEqual(run.game,saved.modes.ward.game)
  assert.deepEqual(run.checkpoint,saved.modes.ward.checkpoint)
  assert.equal(run.topWave,1)
 })
 assert.ok(await p.locator('[data-wd="resume"]:visible').count())
 await shot('wardB')
 await w('resume');await wait(520);await w('pause');await w('back')
 const resumed=(await read()).modes.ward
 check('defense resumes from the same wave',()=>{
  assert.ok(resumed.game.elapsed>run.game.elapsed)
  assert.equal(resumed.game.wave,2)
 })
 const next=await read()
 check('ink and music preserved over date boundary',()=>{
  assert.equal(next.modes.music.saved[0].name,'过冬的小溪')
  assert.deepEqual(next.modes.music.saved,saved.modes.music.saved)
  assert.equal(next.modes.shu.works[0].name,'冬日来信')
  assert.deepEqual(next.modes.shu.works,saved.modes.shu.works)
  assert.deepEqual(next.modes.shu.paint,saved.modes.shu.paint)
 })
}
async function rollMath(saved){
 await enter('math')
 const q=(await read()).modes.math
 check('new seed with unchanged regular draft and cleared daily stars',()=>{
  assert.equal(q.day,seed(B));assert.equal(q.at,39)
  assert.deepEqual(q.drafts[39],saved.modes.math.drafts[39])
  assert.equal(q.stars.today,undefined)
  assert.equal(q.stars[0],saved.modes.math.stars[0])
 })
 await selectMath('today')
 const todayBoard=lesson('math','today',q.day)
 check('daily layout differs across New Year',()=>assert.notDeepEqual(todayBoard.clues,lesson('math','today',seed(A)).clues),{size:todayBoard.n,day:q.day})
 await shot('mathTodayB');await solve('today')
 const after=await read()
 const keys=Object.keys(after.milestones.math.best)
 check('distinct wins survive two calendar days',()=>{
  assert.ok(keys.includes('round/daily-'+seed(A)));assert.ok(keys.includes('round/daily-'+seed(B)))
  assert.deepEqual(after.milestones.math.best['round/daily-'+seed(A)],saved.milestones.math.best['round/daily-'+seed(A)])
  assert.ok(after.days[day(B)].done.math)
  assert.ok(after.days[day(A)].done.math)
  assert.ok(after.journal.some(j=>j.id==='math'&&j.day===day(B)))
 },{keys})
 await selectMath('today');await solve('today',2)
 await date(C,'00:08:00')
 const partial=(await read()).modes.math
 check('open board is not overwritten at midnight',()=>assert.ok(partial.drafts.today?.values))
 await solve('today')
 const late=await read()
 record('overnight','completed prior-day puzzle after midnight',{activeSeed:late.modes.math.day,days:late.days,keys:Object.keys(late.milestones.math.best)})
 if(late.days[day(C)]?.done.math&&!late.milestones.math.best['round/daily-'+seed(C)]){
  note('after-midnight completion credited to current visit day but retained original puzzle id',{seed:late.modes.math.day})
 }
 await selectMath('today')
 const next=(await read()).modes.math
 record('overnight','selected daily within same scene',{activeSeed:next.day,expected:seed(C),stars:next.stars.today})
 if(next.day!==seed(C))note('reselecting daily without leaving the scene still uses old day',{activeSeed:next.day,expected:seed(C)})
 await shot('sameSceneC');await leave();await enter('math')
 const reopened=await read()
 check('reentering scene picks up new daily',()=>{
  assert.equal(reopened.modes.math.day,seed(C))
  assert.equal(reopened.modes.math.stars.today,undefined)
  assert.deepEqual(reopened.modes.math.drafts[39],saved.modes.math.drafts[39])
 })
 await shot('reopenedC');await solve('today')
 const received=await read()
 check('third daily history entry written',()=>{
  assert.ok(received.milestones.math.best['round/daily-'+seed(C)])
  assert.equal(Object.keys(received.milestones.math.best).filter(k=>k.startsWith('round/daily-')).length,3)
 })
 await leave()
}
async function retention(){
 const saved=await read()
 // Simulate 31 later local dates by opening the academy record on each.
 for(let i=0;i<31;i++){
  const value=new Date(Date.UTC(2027,0,i+6,12)).toISOString().slice(0,10)
  await date(value)
  await key('j');await p.waitForSelector('#sheet .studylist')
  await key('Escape')
 }
 await refresh()
 const data=await read(),days=Object.keys(data.days).sort()
 check('28-day rolling recommendations preserve history, works and regular drafts',()=>{
  assert.equal(days.length,28);assert.ok(!days.includes(String(day(A))))
  for(const k of ['milestones','journal','found'])assert.deepEqual(data[k],saved[k],k)
  assert.deepEqual(data.modes.math.drafts[39],saved.modes.math.drafts[39])
  assert.deepEqual(data.modes.shu.works,saved.modes.shu.works)
  assert.deepEqual(data.modes.music.saved,saved.modes.music.saved)
 },{days:days.length,oldest:days[0],newest:days.at(-1)})
}
async function openDaily(id){
 if(id==='archery'){await b('map');await b('stage24')}
 else {await d('choose');await d('daily')}
 await wait(390)
}
async function rollover(id,from,into){
 await date(from,'23:59:30')
 await enter(id);await openDaily(id)
 const before=(await read()).modes[id]?.day
 await date(into,'00:01:00')
 await openDaily(id)
 const inside=(await read()).modes[id]?.day
 await leave();await enter(id)
 const after=(await read()).modes[id]?.day
 check('daily seed changes after reentering '+id,()=>{
  assert.equal(before,seed(from));assert.equal(after,seed(into))
 },{before,inside,after})
 if(inside!==seed(into))note('daily selection in an open scene retains the previous seed '+id,{before,inside,after})
 await leave()
}
async function leapImport(saved){
 const leap='2028-02-29'
 await launch('leap-import',leap)
 await importBag()
 const readBack=await read()
 check('import on a later leap day preserves achievements and all regular saves',()=>{
  for(const k of ['modes','milestones','found','journal','visited'])assert.deepEqual(readBack[k],saved[k],k)
  assert.ok(readBack.days[day(leap)])
  assert.equal(readBack.wish,'')
 })
 await enter('math')
 const q=(await read()).modes.math
 check('leap day activates a new puzzle seed without losing regular work',()=>{
  assert.equal(q.day,seed(leap));assert.equal(q.stars.today,undefined)
  assert.deepEqual(q.drafts[39],saved.modes.math.drafts[39])
 },{seed:q.day})
 await leave()
 await enter('ward')
 const ward=(await read()).modes.ward
 check('defense imported on leap day preserves original wave and seed',()=>{
  assert.equal(ward.game.seed,seed(A));assert.deepEqual(ward.game,saved.modes.ward.game)
  assert.equal(ward.topWave,1)
 })
 await leave()
}
async function main(){
 dateChecks()
 await launch('source',A)
 await attempt('source device note',()=>wish('测试甲留在原设备'))
 for(const [name,create] of [['math',createMath],['li',createLi],['shu',createInk],['music',createMusic],['ward',createWard],['archery',createBow]])await attempt(name,create)
 await leave()
 const stored=await read()
 await refresh()
 const before=await read()
 matchProgress('same-day full reload',stored,before)
 check('local note survived reload',()=>assert.equal(before.wish,'测试甲留在原设备'))
 const backup=await exportBag()
 await launch('destination',A)
 await attempt('recipient device note',()=>wish('测试乙留在新设备'))
 await importBag()
 const imported=await read()
 matchProgress('UI import in another temporary browser profile',backup,imported)
 check('import preserves recipient device-only note',()=>assert.equal(imported.wish,'测试乙留在新设备'))
 await date(B,'06:32:00')
 await key('j');await shot('firstSunrise')
 const count=await liDraftText(),sunrise=await read()
 check('recommendations renewed on new local date',()=>{
  assert.ok(sunrise.days[day(B)]);assert.deepEqual(sunrise.days[day(B)].done,{})
  assert.deepEqual(sunrise.days[day(A)],backup.days[day(A)])
 },{dates:Object.keys(sunrise.days),arts:sunrise.days[day(B)]?.arts})
 await leave()
 await attempt('non-math modes',()=>verifyOtherArts(backup,count))
 await attempt('daily awards',()=>rollMath(backup))
 await attempt('open archery',()=>rollover('archery',C,'2027-01-03'))
 await attempt('open calligraphy',()=>rollover('shu','2027-01-03','2027-01-04'))
 await attempt('open board',()=>rollover('li','2027-01-04','2027-01-05'))
 await attempt('retention',retention)
 await attempt('leap year import',()=>leapImport(backup))
}
try{await main()}
catch(e){failures.push('flow');record('fail','flow',{reason:e.message.slice(0,260),at:e.stack?.split('\n').slice(0,3).join(' ')})}
finally{
 record('stop','calendar',{failures,notes})
 await context?.close()
 await browser.close()
 if(failures.length||(process.env.CALENDAR_STRICT==='1'&&notes.length))process.exitCode=1
}
