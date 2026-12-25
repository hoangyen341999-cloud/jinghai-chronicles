/*
 * Interactive creative-journey QA. Use the visible game and a fresh browser.
 * Start with "node tests/keepsake.mjs". Type e.g. "see start", "click 480 705",
 * "key w 2100", "size 920 720", "text 入海", "mark what happened" or "end".
 * A real-time replay can use "node tests/keepsake.mjs --replay tmp/keepsake.jsonl".
 * The #qa lens is read only for logging. Run in its own browser context.
 */
import {chromium} from 'playwright'
import {createInterface} from 'node:readline'
import {appendFileSync,readFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const replay=process.argv[2]==='--replay'?process.argv[3]:''
const tour=replay?readFileSync(replay,'utf8').trim().split('\n').map(JSON.parse).filter(e=>e.kind==='action'):[]
const tag=replay?'keepsake-replay':'keepsake'
const file='tmp/'+tag+'.jsonl',dir='tmp/'+tag
mkdirSync(dir,{recursive:true})
const path=process.env.KEEPSAKE_URL||'http://127.0.0.1:4175/#qa'
const options={viewport:{width:1200,height:750},deviceScaleFactor:1,locale:'zh-CN'}
let b,p,start,clock,ph=0,timer,monitoring=false,failures=0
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
    possessions:s?Object.fromEntries(Object.entries(s).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,Object.keys(v).length])):{},
    found:s?Object.keys(s.found||{}).length:0,night:s?.night,colour:s?.color,location:w?[rnd(w.x),rnd(w.z)]:undefined,
    rank:lens?.mastery()?.rank,width:innerWidth,height:innerHeight,
    text:document.body.innerText.replace(/\s+/g,' ').trim().slice(0,want?1000:360),ui}
 },verbose)
}
function print(status,full){
 if(!status)return
 const {mode,modal,idle,location,found,sec,ui,text,rank,visited}=status
 console.log('t+'+(elapsed()/1000).toFixed(1)+'s',mode,modal,idle,'game',sec,'s',location||'','found',found,'rank',rank)
 console.log(text)
 if(full){
  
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
async function pointer(coords,ms=450,hold=0){
 if(coords.length%2||coords.length<4||!coords.every(Number.isFinite))throw Error('Pointer coords')
 await p.mouse.move(coords[0],coords[1])
 await p.mouse.down()
 try{
  const n=Math.max(3,Math.round(ms/(coords.length/2-1)/30))
  for(let j=2;j<coords.length;j+=2){
   for(let k=1;k<=n;k++){
    await sleep(ms/((coords.length-2)/2*n))
    await p.mouse.move(coords[j-2]+(coords[j]-coords[j-2])*k/n,coords[j-1]+(coords[j+1]-coords[j-1])*k/n)
   }
  }
  if(hold)await sleep(hold)
 }finally{await p.mouse.up()}
}
async function go(line){
 if(!line)return
 const [op,...a]=line.trim().split(/\s+/),arg=a.join(' '),nums=a.map(Number)
 record('action',{line})
 try{
  switch(op){
   case 'click':await p.mouse.click(nums[0],nums[1],{delay:nums[2]||67});break
   case 'move':await p.mouse.move(nums[0],nums[1]);break
   case 'wheel':await p.mouse.wheel(nums[0],nums[1]);break
   case 'name':await p.getByRole('button',{name:arg,exact:true}).first().click();break
   case 'text':await p.getByText(arg,{exact:true}).first().click();break
   case 'drag':await pointer(nums.slice(0,4),nums[4],nums[5]);break
   case 'trail':await pointer(nums,nums.length*90);break
   case 'key':{
    const keys=a[0].split('+')
    for(let k of keys)await p.keyboard.down(k)
    if(nums[1])await sleep(nums[1])
    for(let k of keys.reverse())await p.keyboard.up(k)
    break
   }
   case 'series':{
    const origin=performance.now()
    for(let j=0;j<nums.length;j+=3){
     await sleep(Math.max(0,origin+nums[j]-performance.now()))
     await p.mouse.click(nums[j+1],nums[j+2],{delay:55})
    }
    break
   }
   case 'keys':{
    const origin=performance.now()
    for(let j=0;j<a.length;j+=2){
     await sleep(Math.max(0,origin+nums[j]-performance.now()))
     await p.keyboard.press(a[j+1],{delay:65})
    }
    break
   }
   case 'size':await p.setViewportSize({width:nums[0],height:nums[1]});break
   case 'reload':await p.reload({waitUntil:'load',timeout:25000});break
   case 'type':await p.keyboard.insertText(arg);break
   case 'enter':await p.keyboard.press('Enter');break
   case 'wait':await sleep(nums[0]);return
   case 'see':await capture(arg);break
   case 'check':break
   case 'mark':record('mark',{note:arg});return
   case 'end':return 'end'
   default:throw Error('Unknown command')
  }
  if(!['see','check','mark'].includes(op))await sleep(224)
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
 p.on('download',async d=>{const f=dir+'/'+Date.now()+'-'+d.suggestedFilename();try{await d.saveAs(f);record('download',{file:f})}catch(e){record('issue',{line:'download',error:e.message})}})
 p.setDefaultTimeout(3450)
 if(existsSync(file)){const t=Date.now();copyFileSync(file,file+'.'+t+'.bak');await (await import('node:fs/promises')).rename(dir,dir+'-'+t);mkdirSync(dir,{recursive:true})}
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

