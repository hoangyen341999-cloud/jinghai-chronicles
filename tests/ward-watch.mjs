// Real-clock campaign. No simulation actions bypass the DOM, keyboard or pointer.
// Chrome runs one tab. A presentation-rate cap limits background GPU load, and
// performance.now(), frame timestamps and setTimeout are never replaced.
import {chromium} from 'playwright'
import {buildSync} from 'esbuild'
import {readFileSync,mkdirSync,appendFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const branch=!!process.env.WARD_BRANCH
const minute=branch?0:Math.max(0,Number(process.env.WARD_MINUTES||31))
const file='tmp/ward-watch'+(process.env.WARD_TAG||'')+'.jsonl'
const start=Date.now()
const record=(type,payload={})=>{
 const item={time:new Date().toISOString(),sec:Math.round((Date.now()-start)/100)/10,type,...payload}
 appendFileSync(file,JSON.stringify(item)+'\n')
 if(['run','end','rewind','error','stop'].includes(type))console.log(item.sec,type,payload)
}
writeFileSync(file,'')
const code=buildSync({stdin:{contents:`
import {mount} from './src/ward.js'
import {icon} from './src/mark.js'
const native=window.requestAnimationFrame.bind(window)
window.requestAnimationFrame=callback=>setTimeout(()=>native(callback),69)
window.cancelAnimationFrame=clearTimeout
window.reports=[];window.events=[];window.progress={}
const ctx={progress:window.progress,seed:3333,icon,muted:true,level:1,color:'#cc413d',
 save(){},toggleMute(){this.muted=!this.muted},exit(){stop()},toast(){},sfx(){},
 discover(k){events.push(k);return true},
 complete(report){reports.push(report);return {xp:72}}
}
const stop=mount(document.getElementById('host'),ctx)
`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,target:'es2020'}).outputFiles[0].text
const css=readFileSync('src/ward.css','utf8')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await browser.newPage({viewport:{width:1060,height:680}})
p.setDefaultTimeout(6400)
p.on('pageerror',e=>record('error',{message:e.message}))
const slots=[[4,3,6,7,0,9,1,8,2,5],[3,4,7,5,6,8,0,2,1,9],[2,3,6,7,4,5,0,1,8,9]]
const routes=branch?[[2,0,'twin roads',0,true]]:[
 [0,0,'none',0,false],[0,0,'equal bows',0,false],[0,0,'bow frost fire',0,true],[1,0,'bow frost fire',0,true],
 [1,1,'twin roads',2,true],[2,0,'twin roads',1,false],[2,1,'twin roads',3,true],[2,2,'twin roads',2,true],
 [0,2,'bell relay',3,true],[1,2,'twin roads',2,true],[0,1,'all frost',0,false],[2,1,'bell relay',2,true]
]
const normal=[1,2,3,4,5,6,7,8,9,0,1,2,3,4,5,6,7,8,9,0,1,2,3,4,5,6,7,8,9]
const smart=[1,2,0,3,1,2,0,4,3,5,3,2,4,1,5,6,7,5,6,7,8,9,4,6,7,8,9,8,9]
const wait=ms=>p.waitForTimeout(ms)
const state=()=>p.evaluate(()=>({
 g:window.progress.game,unlocked:window.progress.unlocked,events:window.events,
 report:window.reports.at(-1),n:window.reports.length,
 controls:[...document.querySelectorAll('[data-wd]')].filter(b=>b.getClientRects().length&&!b.closest('[inert]')).map(b=>b.dataset.wd),
 modal:document.querySelector('.wd-modal h2')?.textContent
}))
const click=async id=>{
 const q=Number.isInteger(id)?'[data-site="'+id+'"]':'[data-wd="'+id+'"]'
 await p.locator(q+':not([inert] *)').last().click()
 record('click',{id})
 await wait(340)
}
const shot=async name=>p.screenshot({path:'tmp/ward-watch'+(process.env.WARD_TAG||'')+name+'.jpg',quality:91})
const loadout=(name,c)=>{
 const types=['bow','frost','fire','bow','frost','fire','bow','fire','frost','bow']
 const kinds=name==='equal bows'?types.map(()=>'bow'):name==='all frost'?types.map(()=> 'frost'):types
 const order=name==='none'&&!c?[]:name==='equal bows'||name==='all frost'?normal:smart
 const branch=j=>name==='bell relay'?kinds[j]==='frost'||j===3?1:0:kinds[j]==='frost'?0:1
 return {kinds,order,branch}
}
async function build(map,name,echo){
 const {order,kinds,branch}=loadout(name,echo)
 let levels={},v=(await state()).g
 for(let index of order){
  const id=slots[map][index],tier=levels[id]=(levels[id]??(index===0?1:0))+1
  if(tier>3||v.towers[id]?.tier>=tier)continue
  const cost={bow:50,fire:70,frost:52}[kinds[index]]
  if(v.gold<Math.ceil(cost*(tier===1?1:tier===2?1.32:2)))break
  await click(id)
  await click(tier===1?'build-'+kinds[index]:'raise-'+branch(index))
  v=(await state()).g
  if(v.towers[id]?.tier!==tier)throw Error('build mismatch '+id+' '+tier)
 }
}
async function run(index){
 const [map,mode,name,preferred,cast]=routes[index%routes.length]
 let v=await state()
 if(index>0||branch){
  await click('maps')
  await click('map-'+map);await click('mode-'+mode)
  if(mode&&index%3!==1)await click('shuffle')
  await click('bless-'+(v.unlocked.includes(preferred)?preferred:0))
  await click('new')
 }
 const initial=await state()
 record('run',{index,map,mode,name,cast,blessing:initial.g.blessing,seed:initial.g.seed})
 let echoed=false,triggeredAt=0,wave=0,rotated=false
 let guard=Date.now()
 while(Date.now()-guard<1800000){
  v=await state()
  const {g,controls,modal}=v
  if(g.phase==='done'&&controls.includes('echo')){
   record('rewind',{index,wave:g.wave,leaks:g.leaks,hp:g.hp})
   await wait(1200)
   if(echoed)await click('accept')
   else {echoed=true;await click('echo')}
   continue
  }
  if(g.phase==='done'){
   record('end',{index,wave:g.wave,hp:g.hp,score:g.score,report:v.report,unlocked:v.unlocked,marks:g.marks,casts:g.cast,leaks:g.leaks,chain:g.blast,echoed})
   await shot('-'+index+'-result')
   if(branch){
    await click('review');await shot('-audit');await click('close')
    if((await state()).n!==1)throw Error('Review issued duplicate reward')
   }
   return
  }
  if(g.phase==='choose'){
   const wanted=[6,0,1,2,4,7,3,5]
   const choice=wanted.find(i=>controls.includes('rune-'+i))
   record('offer',{index,options:g.options,choice})
   await wait(1350)
   await click('rune-'+choice)
   continue
  }
  if(g.phase==='ready'){
   if(!wave&&index===0){await click('help');await wait(3500);await click('close')}
   await build(map,name,echoed)
   const {g:go}=await state()
   record('plan',{index,wave:go.wave+1,hp:go.hp,gold:go.gold,sites:go.towers.map(t=>t&&[t.kind,t.tier,t.branch,Math.round(t.damage)])})
   if(branch&&go.wave===5){
    await shot('-paths')
    await click('intel');await shot('-intel')
    await click('review');await shot('-before');await click('close')
   }
   await click('launch');wave=go.wave+1;triggeredAt=0
   continue
  }
  if(g.phase==='run'){
   if(branch&&!rotated&&g.wave===6&&g.foes.some(e=>e.kind==='dragon'&&e.remaining<12)){
    await click(2)
    if((await state()).controls.includes('move')){
     await click('move');await shot('-rotate')
     const boss=g.foes.find(e=>e.kind==='dragon'&&e.remaining<12)
     const target=boss?.route===0?9:8
     await click(target)
     const {g:m}=await state()
     if(m.shifts!==1||m.towers[2]||!m.towers[target])throw Error('Rotation mismatch')
     record('rotate',{from:2,to:target,elapsed:g.elapsed,hp:m.hp,wave:g.wave})
     rotated=true
    }
   }
   if(g.elapsed>=8&&g.elapsed<=9.35&&[3,6,8,10,12].includes(g.wave))await shot('-'+index+'-wave'+g.wave)
   if((cast||echoed)&&g.foes.length&&g.charge>=1&&Date.now()-triggeredAt>5500){
    const boss=g.foes.some(o=>o.kind==='dragon'),danger=g.foes.some(o=>o.remaining<3)
    if(g.foes.length>=4||danger||boss){
     await p.keyboard.press('r');record('key',{key:'r',index,wave,elapsed:g.elapsed,boss,danger});triggeredAt=Date.now()
    }
   }
   await wait(1000);continue
  }
  throw Error('Unexpected '+g.phase+','+modal+' '+controls.join(','))
 }
 throw Error('run timeout')
}
try{
 await p.setContent('<!doctype html><html lang=zh-CN><meta name=viewport content="width=device-width,initial-scale=1"><style>body,#host{position:absolute;inset:0;margin:0;overflow:hidden}:root{--serif:"Songti SC","STSong",serif;--sans:"PingFang SC",sans-serif}'+css+'</style><div id=host></div></html>')
 await p.addScriptTag({content:code})
 record('start',{minute})
 let i=0
 do{await run(i++)}while(Date.now()-start<60000*minute)
 const {n,events}=await state()
 record('stop',{runs:i,reports:n,events})
 if(n!==i)throw Error('Report count '+n+' vs '+i)
}catch(err){record('error',{message:err.message});await shot('-error');throw err}
finally{await browser.close()}
