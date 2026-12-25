/*
 * Interactive, first-time-player simulation with real mobile emulation.
 * Run "node tests/young-run.mjs", enter real touch commands, then "end".
 * A replay can use "node tests/young-run.mjs --replay tmp/young-run.jsonl".
 * All actions target the visible UI. The QA lens is read for logging only.
 */
import {chromium} from 'playwright'
import {createInterface} from 'node:readline'
import {appendFileSync,readFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const replay=process.argv[2]==='--replay'?process.argv[3]:''
// Previous charts predate the four new destinations. Replay recorded taps
// on named chart entries by their visible destination, without moving any
// in-world points, writing game state or changing the session clock.
const recording=replay?readFileSync(replay,'utf8').trim().split('\n').map(JSON.parse):[]
let prior
const tour=[]
for(const e of recording){
 if(e.kind==='action'){
  let action=e
  if(e.line.startsWith('tap ')&&prior?.ui){
   const [,x,y]=e.line.split(' ')
   const hit=prior.ui?.find(v=>Math.abs(v.x-x)<=v.w/2+4&&Math.abs(v.y-y)<=v.h/2+3)
   if(prior.modal==='chart'){
    const name=hit?.name?.split(' ')[1]
    if(name&&name.length>=2)action={...e,line:'destination '+name}
   }else if(hit&&!hit.blocked&&!hit.disabled){
    // Toolbars now include 墨册 and a longer settings panel. Only translate
    // named shortcuts. Preserve every canvas stroke, turn and timed input.
    if(['存图','高清','无界面','设置与玩法','舆图','游记','随风放走','留在树下','清除留言'].includes(hit.name))action={...e,line:'name '+hit.name}
    if(prior.modal==='dye'&&/^(底色 |叠色 |去灯会$)/.test(hit.name))action={...e,line:'name '+hit.name}
    if(prior.mode==='world'&&!prior.modal&&hit.name==='返回')action={...e,line:'name 返回'}
    if(prior.mode==='show'&&hit.name==='存为明信片')action={...e,line:'name 存为明信片'}
    if(prior.modal==='learn'&&hit.name==='设置')action={...e,line:'name 设置'}
    if(prior.mode==='archery'&&hit.name==='回书院')action={...e,line:'name 回书院'}
    if(prior.modal==='learn'&&hit.name.includes('听潮阁'))action={...e,line:'lesson 听潮阁'}
    if(prior.modal==='notes'){
     const ticket={星滩:'star',东海:'east',南渡:'south',潮生旧渡:'south',西岭:'west',调色:'dye'}[hit.name]
     if(ticket)action={...e,line:'island '+ticket}
    }
    if(prior.mode==='music'){
     if(hit.name.startsWith('01 江月初升'))action={...e,line:'tune 江月初升'}
     if(hit.name.startsWith('换琴'))action={...e,line:'instrument zheng'}
     if(hit.name.startsWith('游鳞 '))action={...e,line:'instrument finish'}
     if(['闯曲','谱曲','合写','交棒','收藏','听记','重听本句'].includes(hit.name))action={...e,line:'name '+hit.name}
    }
    if(prior.mode==='music'&&['我的藏曲','关闭','回到听潮阁','返回海上'].includes(hit.name))action={...e,line:'name '+hit.name}
    if(['回封面','续游山海','回到书院','返回书院'].includes(hit.name))action={...e,line:'name '+hit.name}
    if(hit.name==='给海风的信')action={...e,line:'letter'}
   }
  }
  tour.push(action)
  if(action.line==='name 清除留言')tour.push({...e,ms:e.ms+500,line:'name 确认清除本机留言'})
 }
 if(e.status)prior=e.status
}
const tag=replay?'young-replay':'young-run'
const file='tmp/'+tag+'.jsonl',dir='tmp/'+tag
mkdirSync(dir,{recursive:true})
const path=process.env.YOUNG_URL||'http://127.0.0.1:4175/#qa'
const options={viewport:{width:412,height:880},hasTouch:true,isMobile:true,deviceScaleFactor:1.5,locale:'zh-CN'}
let b,p,cdp,start,clock,ph=0,timer,monitoring=false,failures=0
const elapsed=()=>Math.round(performance.now()-clock)
function record(kind,data={}){
 appendFileSync(file,JSON.stringify({kind,at:new Date().toISOString(),ms:elapsed(),...data})+'\n')
}
async function observe(verbose=false){
 if(!p||p.isClosed())return
 return p.evaluate(want=>{
  const lens=window.lens
  const s=lens?.s,w=lens?.world?.p
  const rnd=x=>Math.round(x*10)/10
  const ui=[...document.querySelectorAll('button,input,textarea,select')].filter(el=>{
    const r=el.getBoundingClientRect()
    return r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.left<innerWidth&&r.right>0&&!el.closest('[inert]')&&getComputedStyle(el).visibility!=='hidden'
  }).map(el=>{
    const r=el.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
    const name=(el.innerText||el.getAttribute('aria-label')||el.title||el.placeholder||el.name||el.id||el.className||'?').replace(/\s+/g,' ').trim().slice(0,58)
    const blocked=!el.contains(document.elementFromPoint(x,y))
    return {name,x,y,w:Math.round(r.width),h:Math.round(r.height),disabled:el.disabled,blocked}
  })
  return {mode:lens?.mode,modal:lens?.modal,idle:lens?.idle,sec:rnd(s?.time||0),visited:s?.visited,
    found:s?Object.keys(s.found||{}).length:0,night:s?.night,colour:s?.color,location:w?[rnd(w.x),rnd(w.z)]:undefined,
    rank:lens?.mastery()?.rank,width:innerWidth,height:innerHeight,
    text:document.body.innerText.replace(/\s+/g,' ').trim().slice(0,want?560:215),ui}
 },verbose)
}
function print(status,full){
 if(!status)return
 const {mode,modal,idle,location,found,sec,ui,text,rank,visited}=status
 console.log('t+'+(elapsed()/1000).toFixed(1)+'s',mode,modal,idle,'game',sec,'s',location||'','found',found,'rank',rank)
 console.log(text)
 if(full){
  console.log('visited',visited)
  console.log(ui.map(a=>a.name+'@'+a.x+','+a.y+(a.disabled?'~':a.blocked?'!':'')).join(' | '))
 }
}
async function capture(name=''){
 const path=dir+'/'+String(++ph).padStart(3,'0')+'-'+(name||'screen').replace(/[^a-zA-Z0-9一-龥_-]/g,'-')+'.jpg'
 await p.screenshot({path,quality:91,scale:'css',timeout:7000})
 copyFileSync(path,dir+'/last.jpg')
 record('photo',{path,status:await observe()})
 console.log(path)
}
async function touch(type,x,y){
 await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,radiusX:3,radiusY:3,force:.57,id:0}]})
}
async function gesture(nums){
 // x1 y1 x2 y2 [travel ms] [hold ms] or a series of coordinate pairs.
 const [x,y,x2,y2,ms=343,hold=0]=nums
 if(![x,y,x2,y2,ms,hold].every(Number.isFinite))throw Error('Drag coords')
 await touch('Start',x,y)
 const steps=Math.max(2,Math.ceil(ms/35))
 for(let i=1;i<=steps;i++){
  await sleep(ms/steps)
  await touch('Move',x+(x2-x)*i/steps,y+(y2-y)*i/steps)
 }
 if(hold)await sleep(hold)
 await touch('End',0,0)
}
async function trail(nums){
 if(nums.length%2||nums.length<4)throw Error('Path must be in x y pairs')
 await touch('Start',nums[0],nums[1])
 for(let i=2;i<nums.length;i+=2){
  const n=6
  for(let step=1;step<=n;step++){
   await sleep(16)
   await touch('Move',nums[i-2]+(nums[i]-nums[i-2])*step/n,nums[i-1]+(nums[i+1]-nums[i-1])*step/n)
  }
 }
 await touch('End',0,0)
}
async function go(line){
 if(!line)return
 const [op,...a]=line.trim().split(/\s+/),arg=a.join(' '),nums=a.map(Number)
 record('action',{line})
 try{
  switch(op){
   case 'tune':await p.locator('.mu-tile').filter({hasText:arg}).first().tap();break
   case 'instrument':
    if(arg==='zheng'){
     await p.getByRole('button',{name:'筝',exact:true}).tap()
     await p.locator('[data-muse="models"]').tap()
    }else await p.locator('[data-muse="coat-1"]').tap()
    break
   case 'lesson':await p.locator('.learn button').filter({hasText:arg}).first().tap();break
   case 'island':await p.locator('.notes [data-a="'+(arg==='dye'?'direct/dye':'walk/'+arg)+'"]').first().tap();break
   case 'letter':await p.locator('textarea:visible').tap();break
   case 'destination':await p.locator('.listings button').filter({hasText:arg}).first().tap();break
   case 'tap':await p.touchscreen.tap(nums[0],nums[1]);break
   case 'name':await p.getByRole('button',{name:arg,exact:true}).first().tap();break
   case 'text':await p.getByText(arg,{exact:true}).first().tap();break
   case 'drag':await gesture(nums);break
   case 'trail':await trail(nums);break
   case 'hold':await touch('Start',nums[0],nums[1]);await sleep(nums[2]);await touch('End',0,0);break
   case 'series':{
    // A series of taps timed in browser time without changing the page clock.
    const origin=performance.now()
    for(let j=0;j<nums.length;j+=3){
     await sleep(Math.max(0,origin+nums[j]-performance.now()))
     await p.touchscreen.tap(nums[j+1],nums[j+2])
    }
    break
   }
   case 'type':await p.keyboard.insertText(arg);break
   case 'enter':await p.keyboard.press('Enter');break
   case 'wait':await sleep(nums[0]);return
   case 'see':await capture(arg);break
   case 'check':break
   case 'comment':record('comment',{note:arg});return
   case 'end':return 'end'
   default:throw Error('Unknown command')
  }
  if(!['see','check','comment'].includes(op))await sleep(224)
  const full=['see','check'].includes(op),status=await observe(full)
  record('outcome',{line,status})
  if(full)print(status,true)
 }catch(e){
   record('issue',{line,error:e.message.slice(0,500)})
   console.error('issue',e.message.slice(0,200))
 }
}
async function run(){
 b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader'],timeout:17000})
 p=await b.newPage(options)
 cdp=await p.context().newCDPSession(p)
 p.setDefaultTimeout(3450)
 if(existsSync(file))copyFileSync(file,file+'.'+Date.now()+'.bak')
 start=Date.now();clock=performance.now()
 if(existsSync(file))await (await import('node:fs/promises')).truncate(file,0)
 record('boot',{path,options,browser:b.version()})
 p.on('pageerror',e=>{record('error',{message:e.message.slice(0,500)});failures++;console.error('error',e.message.slice(0,180))})
 p.on('crash',()=>{record('error',{message:'crash'});failures++})
 p.on('console',e=>{
   if(e.type()==='error'||e.type()==='warning')record('console',{level:e.type(),message:e.text().slice(0,320)})
 })
 await p.goto(path,{waitUntil:'load',timeout:25000})
 await p.locator('#start:enabled').waitFor({timeout:16000})
 record('ready',{status:await observe(true)})
 timer=setInterval(async()=>{
  if(monitoring)return
  monitoring=true
  try{record('watch',{status:await observe()})}catch{}
  finally{monitoring=false}
 },15000)
 console.log('READY',file)
 if(replay){
  for(let entry of tour){
   await sleep(Math.max(0,entry.ms-elapsed()))
   if(await go(entry.line)==='end')break
  }
 }else{
  const input=createInterface({input:process.stdin,crlfDelay:Infinity})
  for await(let lines of input){
   for(let line of lines.split(' | ')){
    if(await go(line.trim())==='end'){input.close();return}
   }
   console.log('OK',Math.floor(elapsed()/1000))
  }
 }
}
try{await run()}finally{
 clearInterval(timer)
 const final=p&&!p.isClosed()?await observe().catch(()=>null):null
 if(start)record('finish',{duration:Date.now()-start,status:final,failures})
 console.log('END',elapsed(),failures)
 await b?.close()
}
