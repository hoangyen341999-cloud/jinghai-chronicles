// Long integrated playtest, real elapsed time and a single new temporary Chrome profile.
// Strategy uses visible controls, HUD labels, elapsed time and screenshot colors only.
// #qa is read for audit records, never written to and never used for targeting.
// A normal reload tests page persistence. No setup patch, timer or storage injection.
import { chromium } from 'playwright'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {mkdirSync,appendFileSync,writeFileSync} from 'node:fs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const URL_GAME=process.env.LATE_URL||'http://127.0.0.1:4175/#qa'
const targetMinutes=Math.max(31,Number(process.env.LATE_MINUTES)||31)
const path='tmp/late-ward'+(process.env.LATE_TAG?'-'+process.env.LATE_TAG:'')
const log=path+'.jsonl'
writeFileSync(log,'')
const began=Date.now(),sec=()=>+((Date.now()-began)/1000).toFixed(2)
let start,index=-1,phase=0,issueCount=0,task={},shifted=false,slots,original
function record(type,data={}){
 const item={at:new Date().toISOString(),sec:sec(),index,wave:phase,type,...data}
 appendFileSync(log,JSON.stringify(item)+'\n')
 if(['start','open','result','error','problem','stop','rotate','resume','recovery'].includes(type))console.log(JSON.stringify(item).slice(0,330))
}
function check(label,ok,values={}){
 if(!ok)issueCount++
 record(ok?'pass':'problem',{label,...values})
 return ok
}
const W=1140,H=740
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const context=await browser.newContext({viewport:{width:W,height:H},locale:'zh-CN'})
const p=await context.newPage()
p.setDefaultTimeout(6000)
p.on('pageerror',e=>{issueCount++;record('error',{message:e.message.slice(0,245)})})
p.on('console',e=>{if(e.type()==='error')record('console',{message:e.text().slice(0,180)})})
const wait=ms=>p.waitForTimeout(ms)
const shot=async label=>{
 const file=path+'-'+index+'-'+label+'.jpg'
 await p.screenshot({path:file,quality:86})
 record('image',{label,file})
}
async function click(action,settle=270){
 const q=action.startsWith('#')?action:'[data-wd="'+action+'"]'
 const control=p.locator(q+':visible:not([inert] *)').last()
 await control.click({timeout:11500})
 record('click',{action})
 if(settle>0)await wait(settle)
}
async function key(key,settle=170){
 await p.keyboard.press(key)
 record('key',{key})
 if(settle>0)await wait(settle)
}
async function site(i,byKey=false){
 if(byKey){await key(String(i%10));return}
 await p.locator('[data-site="'+(i-1)+'"]:visible:not([inert] *)').click()
 record('site',{i});await wait(260)
}
const ui=()=>p.evaluate(()=>{
 const root=document.querySelector('.wd-root')
 if(!root)return {left:true,actions:[]}
 const one=q=>root.querySelector(q)
 const all=q=>Array.from(root.querySelectorAll(q))
 const active=el=>el.getClientRects().length&&!el.closest('[inert]')
 const labels=all('.wd-status > span').map(x=>x.textContent.trim())
 const cards=all('[data-wd]').filter(active)
 return {
  actions:cards.map(b=>b.dataset.wd),title:one('.wd-modal h2')?.textContent||'',
  summary:one('.wd-result')?.innerText,review:one('.wd-reviewmap')?one('.wd-body')?.innerText:undefined,
  wave:parseInt(labels[0]),life:Number(labels[1]),sand:Number(labels[2]),
  spell:one('.wd-spell')?.innerText.trim(),clock:one('.wd-speed')?.innerText,
  caption:one('.wd-brief')?.innerText,notice:one('.wd-toast:not([hidden])')?.innerText,
  labels:all('.wd-slot em').filter(e=>e.getClientRects().length).length,
  towers:all('[data-site]').map(node=>{
   const t=node.getAttribute('aria-label'),j=t.match(/(云弩|焰塔|霜钟) (\d+)阶/),b=node.getBoundingClientRect()
   return {i:+node.dataset.site+1,name:j?j[1]:'',tier:j?Number(j[2]):0,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}
  }),
  options:Object.fromEntries(cards.map(b=>[b.dataset.wd,{label:b.innerText.trim().slice(0,92),locked:b.classList.contains('wd-locked'),picked:b.classList.contains('wd-picked'),cost:Number(b.querySelector('.wd-price')?.innerText||0)}]))
 }
})
// Read the same snapshot that the game stores after player actions. No simulation
// objects, unpublished enemy routes or internal controls are read.
async function audit(){
 return p.evaluate(()=>{
  const s=window.lens?.s,progress=s?.modes.ward||{},g=progress.game||{},stats=s?.milestones.ward||{}
  return {
   map:g.map,mode:g.mode,seed:g.seed,weather:g.weather,cap:g.cap,at:g.wave,state:g.phase,step:g.step,
   hp:g.hp,sand:g.gold,score:g.score,highest:progress.topWave||0,cleared:g.summary?.filter(v=>v.hp>0).length,
   bonus:g.blessing,runes:g.marks,choices:g.options,unlocked:progress.unlocked,achievements:progress.challenges,
   calls:g.cast,blasts:g.blast,shifts:g.shifts,interceptions:g.savedByShift,leaks:g.leaks,win:g.won,
   top:progress.records?.[g.map+'_'+g.mode],xp:stats.xp||0,rounds:stats.count||0,won:stats.victory||0,
   rewind:g.echoUsed,pre:progress.checkpoint?.wave,
   layout:g.towers?.map(v=>v&&[v.kind,v.tier,v.branch,v.priority,Math.round(v.damage)]),
   outcomes:g.summary?.map(o=>[o.wave,o.hp,o.lost,o.slain])
  }
 })
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
async function book(label){
 const v=await audit();record('audit',{label,data:v});return v
}
async function entry(reload=false){
 if(reload)await p.reload()
 await p.waitForSelector('#start:enabled',{timeout:22000})
 await click('#start',930)
 await enterWard()
}
async function enterWard(){
 await key('m',500)
 await click('#sheet [data-a="direct/ward"]',830)
 await p.waitForSelector('.wd-root')
}
async function throughReload(kind){
 const before=await book(kind+'-before')
 await shot(kind+'-before')
 await entry(true)
 const after=await book(kind+'-after'),q=await ui()
 await shot(kind+'-after')
 const exact=same(before,after)
 if(kind==='active'){
  check('running reload restores a paused current tide',before.at===after.at&&after.state==='run'&&after.step>=before.step&&q.actions.includes('resume')&&same(before.runes,after.runes),{steps:[before.step,after.step]})
 }else check(kind+' reload identical',exact,{steps:[before.step,after.step]})
 record('resume',{kind,exact,dialog:q.title})
 if(q.actions.includes('resume'))await click('resume')
}
const sets={
 // Each number denotes a visible one-based site. Repetition means another level.
 four:{args:{3:'b1',4:'i0',7:'f1',8:'b1'},order:[4,7,3,8,4,7,3,8,8,7,4]},
 broad:{args:{1:'b0',2:'f0',3:'b0',4:'i0',5:'b0',6:'i1',7:'f0',8:'b0',9:'b0',10:'f1'},order:[4,7,8,1,5,10,9,6,2,3,4,7,8,10,9,1,5,6,2,3,4,7,8,10,9,1,5,6,2]},
 winter:{args:{1:'b1',2:'i0',3:'b1',4:'i0',5:'f1',6:'f1',7:'i0',8:'b1',9:'b1',10:'b1'},order:[4,4,3,3,7,8,4,8,7,8,7,5,5,6,5,6,6,1,1,1,9,10,9,10,9,10,2,2,2]},
 relay:{args:{1:'f1',2:'b0',3:'b0',4:'i1',5:'f0',6:'i0',7:'i0',8:'b1',9:'b1',10:'b1'},order:[4,3,4,8,7,3,4,7,8,7,8,5,5,5,1,6,1,6,1,6,9,10,9,10,9,10,2,2,2]},
 arc:{args:{1:'b1',2:'i0',3:'b1',4:'i0',5:'f0',6:'i0',7:'f1',8:'b1',9:'b1',10:'b1'},order:[4,7,3,8,4,7,3,5,8,6,8,7,5,4,5,6,6,1,1,1,9,10,9,9,10,10,2,2,2]},
 charge:{args:{1:'i1',2:'f1',3:'b1',4:'i0',5:'b1',6:'b1',7:'i1',8:'b1',9:'f1',10:'f1'},order:[4,3,3,7,8,4,7,8,8,4,7,5,6,5,6,5,6,9,10,9,10,9,10,2,1,2,1,2,1]}
}
const defs={b:['bow','云弩',50],i:['frost','霜钟',52],f:['fire','焰塔',70]}
const slate=[
 {mode:0,form:'four',cast:true,shift:true,guard:true},
 {mode:1,form:'broad',cast:true,practice:true},
 {mode:1,form:'winter',cast:true,shift:true,retry:true,reload:true},
 {mode:1,form:'relay',cast:true,shift:true,retry:true,portrait:true},
 {mode:1,form:'arc',cast:true,shift:true,bless:3,shuffle:1},
 {mode:1,form:'charge',cast:true,shift:true,bless:2,shuffle:2},
 {mode:2,form:'winter',cast:true,shift:true,bless:2},
 {mode:2,form:'arc',cast:true,shift:true,bless:2,retry:true},
 {mode:2,form:'charge',cast:true,shift:true,bless:3,shuffle:1},
 {mode:0,form:'winter',cast:false,shift:true},
 {mode:1,form:'winter',cast:true,shift:true,bless:3,shuffle:2}
]
function policy(n){
 return slate[n<slate.length?n:4+(n-4)%(slate.length-4)]
}
async function chooseRun(){
 if(task.portrait)await p.setViewportSize({width:430,height:844})
 else if(p.viewportSize().width!==W)await p.setViewportSize({width:W,height:H})
 await wait(720)
 if(task.retry){
  await click('retry',800)
 }else{
  await click('maps')
  await click('map-2');await click('mode-'+task.mode)
  if(task.guard){
   await click('bless-3');const q=await ui()
   check('locked blessing remains unselected',!q.options['bless-3']?.picked&&!!q.notice,{notice:q.notice})
   await shot('lock')
  }
  let pick=task.bless||0
  if((await ui()).options['bless-'+pick]?.locked)pick=0
  await click('bless-'+pick)
  for(let i=0;i<(task.shuffle||0);i++)await click('shuffle')
  await shot('entry')
  await click('new',790)
  if((await ui()).actions.includes('yes'))await click('yes',700)
 }
 const initial=await audit(),panel=await ui()
 record('open',{task,opening:initial,dialog:panel.title,clock:panel.clock})
 check('chosen destination and basic speed',initial.map===2&&initial.mode===task.mode&&panel.clock==='1×')
}
async function earlyChecks(){
 const baseline=await audit()
 await site(1);await click('build-bow')
 await site(1);await click('sell')
 check('first recycle tap only prompts',!!(await ui()).options.sell?.label.includes('确认'))
 await click('deselect');await site(1);await click('sell');await click('sell')
 const after=await audit()
 check('pre-wave sale full refund',baseline.sand===after.sand&&same(baseline.layout,after.layout))
 await click('intel');await click('numbers')
 check('numbers visible',(await ui()).labels===10)
}
async function build(){
 const spec=sets[task.form]
 let hits={3:1}
 let q=await ui()
 for(const home of spec.order){
  const at=slots[home]
  const expected=hits[home]=(hits[home]||0)+1
  const old=q.towers[at-1]
  if(old?.tier>=expected)continue
  const code=spec.args[home],[kind,name,cost]=defs[code[0]]
  if(!old||old.name&&old.name!==name){
   check('placement consistent with planned rotation',false,{home,at,want:name,actual:old?.name})
   break
  }
  const price=Math.ceil(cost*[0,1,1.32,2][expected])
  if(q.sand<price){
   if(task.guard&&phase===1){
    await site(at);await click(old.name?'raise-'+code[1]:'build-'+kind)
    const outcome=await ui()
    check('insufficient funds leave balance intact',/灵砂不足/.test(outcome.notice||'')&&outcome.sand===q.sand,{notice:outcome.notice})
    await shot('cost')
    if(outcome.actions.includes('deselect'))await click('deselect')
   }
   break
  }
  await site(at)
  const cmd=old.name?'raise-'+code[1]:'build-'+kind
  await click(cmd)
  q=await ui()
  const next=q.towers[at-1]
  if(!next||next.name!==name||next.tier!==expected)throw Error('placement did not take '+home+' '+cmd+' '+expected)
 }
 if(phase===5&&task.form!=='broad'&&q.towers[slots[8]-1]?.name==='云弩'){
  await site(slots[8])
  if((await ui()).options.target?.label.includes('靠前'))await click('target')
  record('focus',{slot:slots[8],priority:(await ui()).options.target?.label})
  await click('deselect')
 }
}
async function rune(q){
 const candidates=q.actions.filter(s=>s.startsWith('rune-'))
 let rank=task.form==='relay'?[0,6,1,7,2,4,3,5]:task.form==='charge'?[1,0,6,7,3,4,5,2]:[6,0,1,2,4,7,3,5]
 if(q.life<=4)rank=[5,...rank]
 const chosen='rune-'+rank.find(n=>candidates.includes('rune-'+n))
 record('offer',{choices:candidates.map(x=>q.options[x].label),chosen})
 await wait(1130)
 if(task.reload&&phase===2){
  const old=candidates
  await throughReload('runes')
  q=await ui()
  check('same three choices after reload',same(old,q.actions.filter(x=>x.startsWith('rune-'))))
 }
 await click(chosen)
 const snap=await audit()
 check('one rune applied',snap.state==='ready'&&snap.runes.includes(Number(chosen.slice(5))))
}
async function review(label,inside=false){
 const before=await audit()
 if(inside)await click('intel')
 await click('review',550)
 const info=await ui()
 record('review',{label,text:info.review?.slice(0,410)})
 await shot(label)
 await click('close')
 const after=await audit()
 check('review leaves save and experience intact',same(before,after),{labelAt:label})
}


async function dragon(){
 const image=await p.screenshot()
 const {data,info:{width:w,height:h}}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
 let winner=null,longest=11
 for(let y=Math.round(h*.16);y<h*.84;y++){
  let n=0
  for(let x=0;x<w;x++){
   const at=3*(y*w+x),r=data[at],g=data[at+1],b=data[at+2]
   if((r>247&&Math.abs(g-217)<5&&Math.abs(b-101)<5)||(Math.abs(r-140)<5&&Math.abs(g-232)<5&&b>247)){
    n++
    if(n>longest){winner={x:Math.round(x-n/2),y,length:n};longest=n}
   }else n=0
  }
 }
 return winner
}
const short=t=>[t.name,t.tier]
async function rotate(from,to,bar,cancel=false){
 if(from===to||shifted)return
 const initial=await ui()
 if(!initial.towers[from-1]?.tier||!initial.actions.includes('cast'))return
 await site(from,true)
 let menu=await ui()
 if(!menu.actions.includes('move')){
  if(menu.actions.includes('deselect'))await click('deselect')
  return
 }
 const baseline=await audit()
 await click('move')
 if(index<3&&!cancel)await shot(phase+'-shift')
 if(cancel)await click('deselect')
 else await site(to,true)
 const after=await audit(),next=await ui()
 const before=initial.towers.map(short),now=next.towers.map(short)
 const aim=before.slice()
 if(!cancel)[aim[from-1],aim[to-1]]=[aim[to-1],aim[from-1]]
 const moved=same(now,aim)&&(after.shifts||0)===(baseline.shifts||0)+(cancel?0:1)
 check(cancel?'cancel move preserves position and quota':'tower change once',moved,{from,to})
 record(cancel?'cancel':'rotate',{from,to,bar,before,now,moved,notice:next.notice})
 if(cancel||!moved)return
 const a=slots.indexOf(from),b=slots.indexOf(to)
 ;[slots[a],slots[b]]=[slots[b],slots[a]]
 shifted=true
 if(next.actions.includes('cast')){
  await site(to,true);const afterMenu=await ui()
  if(afterMenu.actions.includes('deselect')){
   check('move unavailable after use',!afterMenu.actions.includes('move'))
   await click('deselect')
  }
 }
}
async function campaign(n){
 index=n;phase=0;task=policy(n);slots=Array.from({length:11},(_,i)=>i)
 original=slots.slice();shifted=false
 await chooseRun()
 if(index===0){start=Date.now();await earlyChecks()}
 let launched=0,lastCast=0,lastScan=0,missed=false,cooldown=false,seen=false,menuTest=false,marker=false
 let reloaded=false,manual=false,echoed=false,cancelled=false
 const beginning=Date.now()
 while(Date.now()-beginning<17*60000){
  const q=await ui()
  const has=key=>q.actions.includes(key)
  if(has('echo')){
   record('rewind',{status:await audit()})
   await review('failure')
   if(!echoed&&(task.practice||task.guard||task.reload)){
    await click('echo',900)
    slots=original.slice();echoed=true
    const now=await audit()
    check('reorganize restores build stage',now.at===phase-1&&now.state==='ready'&&now.rewind,{step:now.step,hp:now.hp})
   }else await click('accept')
   continue
  }
  if(has('retry')){
   const result=await audit()
   record('result',{task,echoed,summary:q.summary,data:result,duration:+((Date.now()-beginning)/1000).toFixed(1)})
   await shot('result');await review('post')
   if(task.reload)await throughReload('result')
   check('one award per finished run',result.rounds===index+1,{rounds:result.rounds})
   return
  }
  if(q.actions.some(a=>a.startsWith('rune-'))){await rune(q);continue}
  if(has('launch')){
   phase=q.wave
   if(task.practice&&!menuTest&&phase===3){
    const before=await audit()
    await click('maps');await click('map-0');await click('new')
    check('warn when changing active board',(await ui()).actions.includes('yes'))
    await click('close')
    check('cancel change keeps save',same(before,await audit()));menuTest=true
   }
   if(phase===4&&!echoed)await review('mid',true)
   await build()
   if(phase===6&&!echoed){await shot('paths');await click('intel');await shot('intel');await click('close')}
   const snap=await audit()
   record('plan',{hp:q.life,sand:snap.sand,layout:snap.layout,runes:snap.runes,priority:slots,echoed})
   original=slots.slice()
   await click('launch',80)
   launched=Date.now();lastCast=0;lastScan=0;shifted=false;seen=false;marker=false
   continue
  }
  if(has('cast')){
   const t=(Date.now()-launched)/1000
   if(task.guard&&phase===1&&!missed&&t>=1.1){
    await click('cast')
    await p.mouse.click(Math.floor(W*.50),Math.round(H*.46))
    record('tap',{x:Math.floor(W*.5),y:Math.round(H*.46)})
    await wait(275)
    const qa=await ui()
    check('empty tap keeps lightning',qa.spell?.includes('取消')&&qa.caption?.includes('没打中'),{spell:qa.spell,text:qa.caption})
    await shot('miss')
    if(qa.spell?.includes('取消'))await click('cast')
    check('cancel keeps charge',(await ui()).spell==='引雷')
    missed=true;continue
   }
   if(task.reload&&phase===3&&!reloaded&&t>=5.3){
    const at=Date.now();await throughReload('active');launched+=Date.now()-at;reloaded=true;continue
   }
   if(task.reload&&phase===5&&!manual&&t>=6.7){
    const at=Date.now()
    await click('pause');await click('back',1200)
    await throughReload('manual')
    launched+=Date.now()-at;manual=true;continue
   }
   if(task.practice&&phase===4&&!cancelled&&t>=2){
    await rotate(slots[3],slots[9],null,true)
    cancelled=true;continue
   }
   if(task.guard&&[4,5].includes(phase)&&t>=5&&!shifted){
    await rotate(slots[7],slots[8],null);continue
   }
   if(task.cast&&q.spell==='引雷'&&t>=(echoed?6.3:3.8)&&Date.now()-lastCast>=2350){
    lastCast=Date.now();await key('r',160)
    const qa=await ui()
    record('storm',{elapsed:+t.toFixed(2),spell:qa.spell,notice:qa.notice})
    if(task.guard&&!cooldown&&qa.spell?.includes('蓄力')&&qa.actions.includes('cast')){
     await click('cast');const cold=await ui()
     check('premature lightning gives feedback',cold.notice?.includes('积蓄'),{notice:cold.notice})
     cooldown=true
    }
    continue
   }
   if(phase>=6&&!seen&&t>=9){await shot(phase+'-live');seen=true}
   if(task.shift&&!shifted&&phase>=(task.mode?8:6)&&t>=14&&Date.now()-lastScan>870){
    lastScan=Date.now()
    const bar=await dragon()
    if(bar)record('bar',{elapsed:+t.toFixed(1),bar})
    if((bar&&(task.portrait?bar.y<=430:bar.x>W*.48))||t>21){
     const src=slots[3]
     const aims=q.towers.filter(o=>o.i>=7&&o.i!==src)
     if(bar)aims.sort((a,b)=>Math.hypot(a.x-bar.x,a.y-bar.y)-Math.hypot(b.x-bar.x,b.y-bar.y))
     else aims.sort((a,b)=>a.tier-b.tier||b.i-a.i)
     const to=aims.find(o=>!o.tier)?.i??aims[0]?.i
     if(!marker){await shot(phase+'-before');marker=true}
     if(to)await rotate(src,to,bar)
     continue
    }
   }
   await wait(480)
   continue
  }
  if(has('resume')){record('recovery',{dialog:q.title});await click('resume');continue}
  if(has('deselect')){record('recovery',{control:'deselect'});await click('deselect');continue}
  throw Error('unexpected screen '+JSON.stringify(q).slice(0,600))
 }
 throw Error('run longer than a quarter hour')
}
try{
 record('start',{URL_GAME,targetMinutes,chrome:browser.version(),viewport:p.viewportSize()})
 await p.goto(URL_GAME)
 await entry()
 do{await campaign(index+1)}while(Date.now()-start<targetMinutes*60000)
 const final=await book('final')
 record('stop',{minutes:+((Date.now()-start)/60000).toFixed(3),issueCount,final})
 await click('back',1200)
 await key('j',430);await shot('journal')
}catch(error){
 const pane=await ui().catch(()=>null)
 record('error',{error:String(error.stack||error).slice(0,1300),screen:pane})
 await shot('error').catch(()=>{})
 process.exitCode=1
}finally{
 await context.close()
 await browser.close()
}
