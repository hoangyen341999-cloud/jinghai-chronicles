// Simulated strategy-player QA via real Chrome UI. Never writes to the game state,
// changes time, injects a solver into the page or uses lens.enter(). The entry
// point with #qa exposes read-only observations of the player's saves here.
// The browser receives only mouse/keyboard input. Tests use scripted decisions.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {writeFileSync,appendFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {lesson} from '../src/desk-session.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const URL_QA=process.env.EXPERT_URL||'http://127.0.0.1:4175/#qa'
const brief=process.env.EXPERT_BRIEF||''
const prefix='tmp/expert-'+(brief?'brief':'run')
const log=prefix+'.jsonl'
writeFileSync(log,'')
const began=Date.now(),elapsed=()=>(Date.now()-began)*.001
const W=1040,H=684,range=n=>Array.from({length:n},(_,i)=>i)
const record=(type,info={})=>{
 const item={time:new Date().toISOString(),elapsed:+elapsed().toFixed(2),type,...info}
 appendFileSync(log,JSON.stringify(item)+'\n')
 if(['start','finish','warning','segment','result','error','failure'].includes(type))console.log(JSON.stringify(item).slice(0,470))
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await browser.newPage({viewport:{width:W,height:H},locale:'zh-CN'})
p.setDefaultTimeout(10500)
p.on('pageerror',e=>record('error',{source:'page',message:e.message.slice(0,260)}))
p.on('console',e=>{if(e.type()==='error')record('error',{source:'console',message:e.text().slice(0,200)})})
const wait=ms=>p.waitForTimeout(ms)
const reflect=ms=>wait(brief?Math.min(350,ms):ms)
const image=async label=>{
 const path=prefix+'-'+label+(brief?'.png':'.jpg')
 await p.screenshot(brief?{path}:{path,quality:84})
 record('image',{path})
}
const click=async selector=>{
 const el=p.locator(selector+':visible:not([inert] *)').last()
 const text=await el.textContent({timeout:3400})
 await el.click({timeout:20000,noWaitAfter:true})
 record('click',{selector,text:text?.trim().slice(0,48)})
}
const key=async k=>{await p.keyboard.press(k);record('key',{k})}
const arrow=async (k,n)=>{for(let j=0;j<n;j++)await p.keyboard.press(k)}
const a=k=>click('[data-a="'+k+'"]'),d=k=>click('[data-d="'+k+'"]'),b=k=>click('[data-bow="'+k+'"]')
const mode=()=>p.evaluate(()=>({mode:lens.mode,modal:lens.modal,idle:lens.idle}))
const status=()=>p.evaluate(()=>({
 mode:lens.mode,rank:lens.mastery().rank,
 experience:Object.fromEntries(Object.entries(lens.s.milestones).map(([k,v])=>[k,[v.xp,v.count,v.victory]])),
 visited:lens.s.visited,finds:Object.keys(lens.s.found).length,rewards:lens.s.awards?.length,
 selected:Object.fromEntries(Object.entries(lens.s.modes).map(([k,v])=>[k,v.at??v.selected]))
}))
async function open(){
 await p.goto(URL_QA)
 await p.waitForSelector('#start:enabled')
 record('start',await status())
 await image('cover')
 await reflect(3200)
 await click('#start')
 await wait(950)
 await image('shore')
 if((await mode()).mode!=='world')throw Error('World failed to start')
}
async function backWorld(){
 for(let i=0;i<5;i++){
  const q=await mode()
  if(q.mode==='world'&&!q.modal&&!q.idle)return
  if(q.mode==='title'){await click('#start');await wait(700);continue}
  if(q.mode==='archery'){
   if(await p.locator('.bw-over [data-bow="exit"]:visible').count())await b('exit')
   else if(await p.locator('.bw-over:visible').count())await key('Escape')
   else await b('exit')
  }else await key('Escape')
  await wait(380)
 }
 throw Error('Could not return to the world')
}
async function enter(id){
 await backWorld()
 await key('m');await wait(405)
 await a('direct/'+id)
 await wait(700)
 const q=await mode()
 if(q.mode!==id)throw Error('Could not enter '+id+' '+q.mode)
 record('segment',{id,...await status()})
}
// Detect concentric red / blue / pale / red rings by sampling 12 radii on
// the visible PNG. No access to the simulation's unit positions is available.
const axes=range(12).map(i=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
const probes=range(19).map(j=>{
 const r=20+2*j
 return [0.322,0.53,0.706,0.907].map(a=>axes.map(([dx,dy])=>(Math.round(dy*r*a)*W+Math.round(dx*r*a))*3))
})
async function observe(){
 const started=elapsed()
 const bytes=await p.screenshot()
 const pixels=await sharp(bytes).removeAlpha().raw().toBuffer()
 const candidates=[]
 let danger=0
 for(let y=116;y<H-112;y+=2)for(let x=58;x<W-58;x+=2){
  const k=3*(y*W+x),r=pixels[k],g=pixels[k+1],b=pixels[k+2]
  if(r>219&&g<126&&b<83&&Math.abs(x-W*.5)<96&&Math.abs(y-H*.52)<80)danger++
  if(b>g+2||r<61||g<56||r>b*2.25||g>b*2.05)continue
  let best=0,rad=0
  for(let j=0;j<probes.length;j++){
   const [inner,dark,pale,outer]=probes[j]
   let n=0
   for(const delta of dark){const a=delta+k;if(pixels[a+2]>pixels[a]*1.14&&pixels[a+2]>pixels[a+1]*.98)n++}
   if(n<6)continue
   for(const delta of inner){const a=delta+k;if(pixels[a]>pixels[a+1]*1.22&&pixels[a]>pixels[a+2]*1.17)n++}
   if(n<13)continue
   for(const delta of outer){const a=delta+k;if(pixels[a]>pixels[a+1]*1.22&&pixels[a]>pixels[a+2]*1.09)n++}
   if(n<21)continue
   for(const delta of pale){const a=delta+k;if(Math.min(pixels[a],pixels[a+1])>76&&pixels[a+2]<pixels[a+1]*1.16)n++}
   if(n>best){best=n;rad=j*2+20}
  }
  if(best>33)candidates.push({x,y,r:rad,score:best})
 }
 const out=[]
 for(const v of candidates.sort((a,b)=>b.score-a.score)){
  if(out.every(b=>Math.hypot(b.x-v.x,b.y-v.y)>77))out.push(v)
  if(out.length>=3)break
 }
 return {t:(started+elapsed())/2,targets:out,danger}
}
async function roundInfo(){
 return p.evaluate(()=>({
  guard:document.querySelector('[data-bow="guard"]')?.disabled===false,
  focus:document.querySelector('[data-bow="focus"]')?.disabled===false,
  slowing:document.querySelector('[data-bow="focus"]')?.dataset.num==='慢',
  detail:document.querySelector('.bw-score')?.textContent,
  name:document.querySelector('.bw-head strong')?.textContent,
  end:document.querySelector('.bw-over:not([hidden]) .bw-paper')?.innerText
 }))
}
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
async function shoot(id,style,cutoff,suffix=''){
 if(id!==0||suffix){
  await b('map')
  await reflect(1600)
  await b('stage'+id)
 }
 await wait(880)
 const info=await roundInfo(),first=await observe()
 const label='range'+id+suffix
 record('range',{id,style,...info,first})
 await image(label)
 let misses=0,count=0
 while(elapsed()<cutoff&&count<(brief?7:62)){
  const data=await roundInfo()
  if(data.end)break
  let slow=data.slowing
  if(id>=6&&style==='lead'&&data.focus){await key('q');slow=true;await wait(120)}
  const u=await observe()
  if(id>=12&&data.guard&&(u.danger>=114||style==='parry'&&count%3===2))await key('f')
  let v=u.targets[0]
  if(style==='parry'&&id>=12&&count%3!==2&&u.targets.length){
   v=u.targets.sort((x,y)=>x.x-y.x)[0]
  }
  if(!v){
   misses++
   if(misses===2)await image(label+'-lost')
   await wait(430)
   if(misses<4)continue
   // Human fallback when particles or the bow hide the rings. Aim at a lane.
   v={x:Math.round(W*[.5,.245,.756][count%3]),y:Math.round(H*[.38,.45,.52][count%3]),score:0}
  }else misses=0
  await p.mouse.move(v.x,id===0?v.y:Math.min(H-101,v.y+78))
  await p.mouse.down()
  await wait(id===0?220:405)
  const q=await observe(),dt=Math.max(.1,q.t-u.t)
  const b=q.targets.filter(x=>Math.abs(x.x-v.x)<148).sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y))[0]||v
  const lead=style==='simple'?.062:limit((slow?.675:.237)+elapsed()-q.t,.17,.86)
  const x=Math.round(b.x+limit((b.x-v.x)*lead/dt,-48,48)),y=Math.round(b.y+limit((b.y-v.y)*lead/dt,-26,26)-(id===0?0:16))
  await p.mouse.move(x,y)
  await p.mouse.up()
  count++
  record('arrow',{id,count,slow,from:[v.x,id===0?v.y:Math.min(H-101,v.y+78)],to:[x,y],samples:u.targets.length,confidence:v.score,before:data.detail,guard:q.danger})
  if(count===3)await image(label+'-live')
  if(id>=12&&q.danger>110&&data.guard)await key('f')
  await wait(brief?395:style==='parry'?540:370)
 }
 await wait(650)
 const out=await roundInfo()
 record('result',{id:'archery',stage:id,count,name:info.name,style,score:out.detail,report:out.end?.slice(0,220)||'in progress'})
 await image(label+'-result')
 await reflect(3000)
 return out
}
async function rangeStage(end){
 await enter('archery')
 await b('help');await reflect(4200);await b('close')
 const order=brief?[[0,'simple'],[21,'lead']]:[[0,'simple'],[7,'simple'],[12,'lead'],[18,'parry'],[21,'lead'],[23,'simple'],[23,'lead'],[24,'lead'],[17,'parry'],[22,'lead'],[23,'parry'],[24,'parry']]
 for(let j=0;(brief?j<order.length:elapsed()<end-15);j++){
  const [id,style]=order[j<order.length?j:4+(j-4)%(order.length-4)]
  await shoot(id,style,end+31,j===0?'':'-'+j)
 }
}
// The two strategy routines receive only printed constraints. lesson() reconstructs
// the visible starting layout for the selected board. Hidden best moves / solutions
// are never queried. New moves always come from the keyboard.
function permutations(input){
 return input.length?input.flatMap(n=>permutations(input.filter(m=>n!==m)).map(t=>[n,...t])):[[]]
}
function seen(line){
 let h=0,n=0
 for(const v of line)if(v>h){h=v;n++}
 return n
}
function towerSearch(n,clues,given){
 const perm=permutations(range(n).map(i=>i+1))
 const rows=range(n),pool=range(2*n).map(k=>perm.filter(line=>{
  if(clues[k]&&clues[k]!==seen(line))return false
  if(clues[k+2*n]&&clues[k+2*n]!==seen([...line].reverse()))return false
  return line.every((v,i)=>{
   const fixed=given[k<n?k*n+i:i*n+k-n]
   return !fixed||fixed===v
  })
 }))
 let calls=0,grid=range(n).map(()=>null)
 function search(rest,columns){
  calls++
  if(!rest.length)return grid.flat()
  const eligible=rest.map(y=>({y,options:pool[y].filter(row=>row.every((v,x)=>columns[x].some(col=>col[y]===v)))})).sort((a,b)=>a.options.length-b.options.length)
  const {y,options}=eligible[0]
  for(const row of options){
   grid[y]=row
   const cells=columns.map((possible,x)=>possible.filter(col=>col[y]===row[x]))
   const found=search(rest.filter(v=>v!==y),cells)
   if(found)return found
  }
  return null
 }
 const fill=search(rows,pool.slice(n))
 if(!fill)throw Error('No assignment follows visible constraints')
 return {fill,calls,pool:pool.map(v=>v.length)}
}
const dialog=()=>p.evaluate(()=>document.querySelector('.d-overlay .d-report')?.innerText)
const draft=id=>p.evaluate(id=>{
 const q=lens.s.modes[id]
 return {seed:q.day,stage:q.at,moves:q.drafts[q.at]?.moves,values:q.drafts[q.at]?.values,stars:q.stars[q.at],tip:document.querySelector('.d-tip')?.textContent}
},id)
async function choose(id){
 await d('choose');await reflect(1750)
 await d(id==='today'?'daily':'stage-'+id)
 await wait(570)
}
async function towerPuzzle(id,style,deadline){
 await choose(id)
 const {seed,stage,values}=await draft('math')
 const {n,start,clues}=lesson('math',stage,seed)
 const visible=(values||start).slice()
 const {fill,calls,pool}=towerSearch(n,clues,visible)
 record('puzzle',{id:'math',stage,n,style,clues,given:visible,pool,calls})
 await image('tower'+id)
 await reflect(1700+900*n+Math.min(7500,calls*90))
 if(style==='notes'){
  await d('notes');await key('1');await reflect(1300);await key('3');await reflect(1900)
  await image('noted');await d('notes')
 }
 if(style==='repair'){
  const i=visible.indexOf(0),wrong=fill[i]===1?2:1
  await key(String(wrong));await reflect(1400)
  record('repair',{id,wrong,before:await draft('math')})
  await key('z');await reflect(950)
 }
 let moves=0
 if(style==='hint'){
  await d('hint');await reflect(3650);await image('hint'+id)
  // The hint can move the highlighted cell. The initial long run caught a
  // mistaken first-cell assumption. Follow the printed hint, then revisit
  // the first remaining gap from the top left with the arrow keys.
  const tip=(await draft('math')).tip||''
  const answer=tip.match(/近处填\s*([1-5])/)
  if(answer){
   await key(answer[1]);await wait(550)
   const {values:input}=await draft('math')
   const changed=input?.findIndex((x,j)=>x!==visible[j])
   if(!(changed>=0)||input[changed]!==fill[changed])throw Error('Printed hint did not fit the highlighted cell')
   visible[changed]=input[changed];moves++
   record('hintFollowed',{id,tip,changed})
  }
  const first=visible.indexOf(0)
  if(first>=0){
   for(let j=0;j<=n;j++)await key('ArrowLeft')
   for(let j=0;j<n;j++)await key('ArrowUp')
   for(let j=0;j<first%n;j++)await key('ArrowRight')
   for(let j=0;j<Math.floor(first/n);j++)await key('ArrowDown')
  }
 }
 for(let i=0;i<visible.length;i++){
  if(visible[i])continue
  if(elapsed()>=deadline)break
  if(moves===5&&style==='resume'){
   const before=await draft('math')
   await image('towerPartial');await backWorld()
   await reflect(3500);await enter('math')
   const after=await draft('math')
   const same=JSON.stringify(before.values)===JSON.stringify(after.values)&&before.stage===after.stage
   record('resumed',{id:'math',same,stage,count:moves})
   if(!same)throw Error('Partial tower board changed after returning')
  }
  await key(String(fill[i]))
  moves++
  await reflect(720+165*n+Math.min(1500,pool[Math.floor(i/n)]*66))
  const progress=await draft('math')
  if(progress.values&&progress.values[i]!==fill[i]){
   record('warning',{id:'math',expected:i,actual:progress.values})
   break
  }
 }
 await wait(960)
 const report=await dialog(),v=await draft('math')
 record('result',{id:'math',stage,style,n,moves,stars:v.stars,report:report||v.tip})
 await image('towerResult'+id)
 if(report){
  await reflect(3600)
  if(stage===39||style==='notes'){
   await d('study');await wait(1300)
   await image('view'+id);await reflect(2700);await d('bird')
  }else await d('close')
 }
}
async function mathStage(deadline){
 await enter('math')
 const stages=brief?[[39,'resume']]:[[0,'repair'],[19,'notes'],[39,'resume'],[35,'clean'],['today','daily'],[31,'hint'],[33,'clean'],[38,'clean'],[37,'clean'],[32,'clean'],[36,'clean'],[34,'clean'],[22,'clean'],[30,'clean']]
 for(let [id,style] of stages){
  if(elapsed()>deadline-17)break
  await towerPuzzle(id,style,deadline+42)
 }
}
// Independent depth-limited adversarial search for replying in a row or column.
// Never imports the opponent code. Both skill ceilings and retry paths matter.
function findReply(n,k,moves,style='search'){
 const cells=range(n*n),board=cells.map(()=>0)
 moves.forEach((m,i)=>board[m]=i%2+1)
 const rows=[]
 for(let i of cells){
  const x=i%n,y=Math.floor(i/n)
  for(let [a,b] of [[1,0],[0,1],[1,1],[1,-1]]){
   if(x+a*(k-1)>=n||y+b*(k-1)>=n||y+b*(k-1)<0)continue
   rows.push(range(k).map(t=>i+t*(a+n*b)))
  }
 }
 const touches=cells.map(i=>rows.filter(a=>a.includes(i)))
 const legal=last=>{
  const available=cells.filter(i=>!board[i])
  const response=available.filter(i=>i%n===last%n||Math.floor(i/n)===Math.floor(last/n))
  return response.length?response:available
 }
 const potential=(line,who)=>{
  let count=0
  for(let i of line)if(board[i]&&board[i]!==who)return 0
  else if(board[i]===who)count++
  return [0,3,18,132,980][count]
 }
 const evaluate=()=>rows.reduce((score,r)=>score+potential(r,1)-potential(r,2)*1.12,0)
 const priority=(i,who)=>touches[i].reduce((acc,row)=>acc+potential(row,who)+potential(row,3-who),0)
 const order=(a,who)=>a.map(i=>[i,priority(i,who)]).sort((a,b)=>b[1]-a[1]).map(p=>p[0])
 const last=moves.at(-1),choices=legal(last),ordered=order(choices,1)
 let nodes=0
 const maxNodes=74000
 function search(last,who,left,lo,hi){
  nodes++
  const sign=who===1?1:-1
  if(touches[last].some(row=>row.every(i=>board[i]===3-who)))return -sign*(99990+left)
  if(!left||nodes>=maxNodes)return evaluate()
  const options=order(legal(last),who)
  if(!options.length)return 0
  let best=-Infinity*sign
  for(const i of options){
   board[i]=who
   let v=search(i,3-who,left-1,lo,hi)
   board[i]=0
   if(who===1){best=Math.max(v,best);lo=Math.max(lo,best)}
   else {best=Math.min(v,best);hi=Math.min(hi,best)}
   if(hi<=lo)break
  }
  return best
 }
 let evaluations=[],depth=0
 const maxDepth=style==='casual'?1:style==='study'?9:n===4?8:n===5?5:4
 for(let k=1;k<=maxDepth;k++){
  const out=[]
  let alpha=-Infinity
  for(const i of ordered){
   board[i]=1;const value=search(i,2,k-1,alpha,Infinity);board[i]=0
   out.push([i,value]);alpha=Math.max(alpha,value)
  }
  if(nodes>=maxNodes&&k>1)break
  evaluations=out.sort((a,b)=>b[1]-a[1]);depth=k
  if(evaluations[0]?.[1]>50000)break
 }
 return {i:evaluations[0]?.[0],alternate:evaluations[1]?.[0],origin:choices[0],depth,nodes,options:choices.length,score:evaluations[0]?.[1]}
}
async function reply(n,choice){
 const {origin,i}=choice
 if(!Number.isInteger(i))throw Error('No legal reply')
 const dx=i%n-origin%n,dy=Math.floor(i/n)-Math.floor(origin/n)
 await p.keyboard.press('ArrowRight')
 await arrow(dx<0?'ArrowLeft':'ArrowRight',Math.abs(dx))
 await arrow(dy<0?'ArrowUp':'ArrowDown',Math.abs(dy))
 await p.keyboard.press('Enter')
 record('reply',{...choice,keys:['ArrowRight',dx,dy,'Enter']})
}
async function duel(code,style,deadline,sequence){
 if(typeof code==='string'&&code.startsWith('ai')){
  if(!await p.locator('[data-d="matches"]:visible').count())await d('choose')
  await d('matches');await d('rank-'+code[2]);await d('size-'+code[4]);await reflect(1900);await d('duel')
  await wait(760)
 }else await choose(code)
 const entry=await draft('li')
 const {n,k,moves,target}=lesson('li',entry.stage,entry.seed)
 record('puzzle',{id:'li',stage:code,n,k,target,style,initial:moves})
 const label='board'+code+'-'+sequence
 await image(label)
 let turn=0,previous=-1
 while(turn<=n*n&&elapsed()<deadline){
  if(await dialog())break
  let q=await draft('li')
  if(q.moves?.length%2){await wait(850);q=await draft('li')}
  const layout=q.moves||moves
  if(layout.length<=previous){
   if(await dialog())break
   record('warning',{id:'li',error:'Board did not advance',turn,layout,previous,tip:q.tip})
   break
  }
  const choice=findReply(n,k,layout,style)
  if(choice.i==null)break
  if(turn===0)await reflect(2500)
  await reflect(650+Math.min(3100,choice.nodes*.14+choice.depth*255))
  await reply(n,choice)
  previous=layout.length
  await wait(850)
  turn++
  const read=await draft('li')
  if(turn===3)await image(label+'mid')
  if(!read.moves){await wait(980);if(await dialog())break}
  if(style==='testUndo'&&turn===2&&read.moves){
   await key('z');await wait(680)
   record('undo',{stage:code,before:read.moves,after:(await draft('li')).moves})
   previous=-1
  }
 }
 await wait(480)
 const out=await dialog(),q=await draft('li')
 record('result',{id:'li',stage:code,style,turn,stars:q.stars,report:out||q.tip})
 await image(label+'out')
 if(!out)return
 await reflect(3200)
 if(sequence%2===0){
  const before=(await status()).experience.li
  await d('replay');await reflect(1250)
  for(let i=0;i<Math.min(6,turn*2-1);i++){
   await key('ArrowRight');await reflect(720)
  }
  await key('ArrowLeft');await reflect(1700)
  await image(label+'replay')
  if(sequence===1000){
   if(!await p.locator('[data-d="branch"]:enabled:visible').count())await key('ArrowLeft')
   if(await p.locator('[data-d="branch"]:enabled:visible').count()){
    await d('branch');await reflect(1600)
    const current=await draft('li'),position=current.moves||moves
    const line=findReply(n,k,position,'study')
    if(line.alternate!==undefined)line.i=line.alternate
    await reply(n,line);await wait(2000)
    await image('alternate')
    record('branch',{id:'li',stage:code,position,alternative:line.i,after:(await draft('li')).moves})
   }else await key('Escape')
  }else await key('Escape')
  await reflect(750)
  record('replay',{stage:code,before,after:(await status()).experience.li})
 }else await d('close')
}
async function liStage(deadline){
 await enter('li')
 const tasks=brief?[[39,'study'],['ai2_4','search']]:[[1,'casual'],[39,'study'],['ai2_4','casual'],['ai2_4','search'],['ai2_6','testUndo'],['ai2_5','search'],[35,'study'],[31,'study'],['ai2_6','search'],[37,'study'],['ai2_5','casual'],[32,'study'],[30,'study'],[34,'study'],['ai1_5','search']]
 let j=0
 while(elapsed()<deadline-14&&(j<tasks.length||!brief)){
  const [code,style]=tasks[j%tasks.length]
  await duel(code,style,deadline+58,j++)
 }
}
async function journal(tag){
 await backWorld()
 await key('j');await wait(620)
 const view=await p.locator('#sheet').innerText()
 record('journal',{tag,view:view.slice(0,780),...await status()})
 await image('record'+tag)
 await reflect(4100)
 await key('Escape')
 await wait(440)
}
async function walk(tag){
 await backWorld()
 for(const [k,t] of [['w',710],['d',470],['w',920]]){
  await p.keyboard.down(k)
  if(k==='w')await key('Space')
  await wait(t);await p.keyboard.up(k)
  record('walk',{k,t})
 }
 await image('field'+tag)
 await reflect(2500)
}
async function checkpoint(label,fn){
 try{await fn()}
 catch(e){
  record('warning',{label,message:e.message.slice(0,380),where:await mode().catch(()=>null)})
  await image('warning'+label).catch(()=>{})
  try{await backWorld()}
  catch{await p.reload();await p.waitForSelector('#start:enabled');await click('#start');await wait(980)}
 }
}
async function visit(){
 const launch=elapsed(),until=sec=>launch+sec
 await checkpoint('intro',async()=>{await walk('first');await journal('first')})
 await checkpoint('target',()=>rangeStage(until(500)))
 await checkpoint('tower',()=>mathStage(until(1090)))
 await checkpoint('board',()=>liStage(until(1698)))
 let i=0
 while(elapsed()<until(1810)){
  const id=[24,23,17,22,18][i%5]
  await checkpoint('return'+i,async()=>{
   await enter('archery')
   await shoot(id,'lead',until(1854),'-return'+i)
  })
  i++
 }
 record('elapsed30',{...await status()})
 await checkpoint('late',async()=>{
  await journal('late')
  await a('night');await wait(1900)
  await walk('late')
 })
 await checkpoint('lateDaily',async()=>{
  await enter('li')
  await duel('today','study',until(1945),1000)
 })
 let k=0
 while(elapsed()<until(1880)){
  await checkpoint('overtime'+k,async()=>{
   await enter('archery')
   await shoot(k%2?23:24,'lead',until(1930),'-extra'+k)
  })
  k++
 }
 await backWorld()
 const before=await status()
 await p.reload()
 await p.waitForSelector('#start:enabled')
 await wait(620)
 const after=await status()
 record('reload',{before,after,sameProgress:JSON.stringify(before.experience)===JSON.stringify(after.experience)})
 await image('reload')
 await click('#start');await wait(900)
 await journal('afterReload')
 await image('final')
 await checkpoint('restoreDaily',async()=>{await enter('li');await image('afterDaily');record('restoredDaily',{...await draft('li')});await backWorld()})
}
async function smoke(){
 await walk('first');await journal('first')
 await rangeStage(elapsed()+115)
 await mathStage(elapsed()+112)
 await liStage(elapsed()+111)
 await journal('after')
}
async function probe(){
 await enter('archery')
 await image('bow0')
 await b('map');await b('stage21');await wait(850)
 await image('bow21')
 await enter('li')
 await image('li')
 await d('matches');await d('rank-2');await d('size-6');await d('duel');await wait(720)
 await key('ArrowRight');await key('ArrowRight');await key('ArrowDown');await key('Enter')
 await wait(1150)
 record('result',{moves:await p.evaluate(()=>lens.s.modes.li.drafts),focus:await p.evaluate(()=>document.activeElement.tagName)})
 await image('liAI')
 await enter('math');await d('choose');await d('stage-39');await wait(720)
 await image('math39')
 await key('5');await wait(300)
 record('result',{tower:await p.evaluate(()=>lens.s.modes.math.drafts[39]?.values)})
}

try{
 await open()
 if(!brief)await visit()
 else if(brief==='smoke')await smoke()
 else if(brief==='probe')await probe()
 else if(brief==='li')await liStage(elapsed()+120)
 else if(brief==='hint'){await enter('math');await towerPuzzle(31,'hint',elapsed()+95)}
 else if(brief==='math')await mathStage(elapsed()+100)
 else await rangeStage(elapsed()+110)
 record('finish',await status())
}catch(e){record('failure',{message:e.message.slice(0,430),stack:e.stack?.slice(0,480)});await image('error');process.exitCode=1}
finally{await browser.close()}

