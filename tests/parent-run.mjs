// Independent paired-play simulation. Chrome gets a disposable browser
// context. No in-game state is written through JavaScript. Only UI inputs
// are used. The QA lens is read for high-level verification, never control.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const canary='亲子模拟信笺-白帆-QT72'
const words='我是随风的练习稿-XM42'
const suffix=fs.existsSync('tmp/parent-run.jsonl')?'-'+Date.now():''
const path='tmp/parent-run'+suffix+'.jsonl'
const tmp='tmp/parent-shots'+suffix
const url='http://127.0.0.1:4175/#qa'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function run(){
 fs.mkdirSync(tmp,{recursive:true})
 console.log('Writing session logs',path,tmp)
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const ctx=await browser.newContext({viewport:{width:1366,height:850},locale:'zh-CN',acceptDownloads:true})
 const p=await ctx.newPage()
 p.setDefaultTimeout(2400)
 let requests=0,leaks=0,errors=0,inputs=0,step=-1,started=Date.now()
 const elapsed=()=>+((Date.now()-started)/1000).toFixed(2)
 const log=(event,data={})=>{
  const record={at:new Date().toISOString(),t:elapsed(),step,event,...data}
  let out=JSON.stringify(record)
  for(const value of [words,canary])out=out.split(value).join('[测试留言]')
  fs.appendFileSync(path,out+'\n')
 }
 const failure=(event,e)=>log(event,{error:String(e.message||e).slice(0,210)})
 p.on('pageerror',e=>{errors++;failure('page-error',e)})
 p.on('console',m=>{if(m.type()==='error')log('console',{message:m.text().slice(0,164)})})
 p.on('crash',()=>log('crash'))
 p.on('request',r=>{
  if(!r.url().startsWith('http'))return
  requests++
  const str=r.url()+' '+(r.postData()||'')
  const matches=[canary,words,'QT72','XM42'].some(w=>str.includes(w)||str.includes(encodeURIComponent(w)))
  if(matches)leaks++
  log('request',{verb:r.method(),origin:new URL(r.url()).origin,kind:r.resourceType(),matches})
 })
 const read=()=>p.evaluate(()=>{
  const app=window.lens,s=app?.s,pt=app?.world?.p
  const lines=document.body.innerText.split('\n').map(x=>x.trim()).filter(Boolean).join(' · ')
  const active=[...document.querySelectorAll('button:enabled:not([inert] *)')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden').map(e=>Object.values(e.dataset)[0]||e.getAttribute('aria-label')||e.innerText).slice(-42)
  return {mode:app?.mode,modal:app?.modal,idle:app?.idle,scene:s?.night?'晚':'昼',travel:pt?[Math.round(pt.x),Math.round(pt.z),pt.way.length]:undefined,
    visited:s?.visited,discoveries:Object.keys(s?.found||{}).length,journal:s?.journal?.length,
    wishLength:s?.wish?.length,dye:s?.color,worldMinutes:s?.time?Math.round(s.time/6)/10:0,
    arts:Object.entries(s?.milestones||{}).map(([k,v])=>[k,v.count,v.victory,v.xp]),
    ui:lines.slice(0,450),active}
 })
 const state=async note=>{const r=await read();log('state',{note,...r});return r}
 const shot=async name=>{
  const file=String(step).padStart(3,'0')+'-'+name+'.jpg'
  await p.screenshot({path:tmp+'/'+file,quality:84,mask:[p.locator('textarea')],timeout:4400})
  log('photo',{file})
 }
 const doInput=async(name,fn)=>{
  try{const value=await fn();inputs++;log('input',{name,...(value||{})});return true}
  catch(e){log('miss',{name,why:String(e.message).split('\n').slice(0,5).join(' ').slice(0,265)});return false}
 }
 const target=(attr,name)=>p.locator('[data-'+attr+'="'+name+'"]:not([inert] *):visible').last()
 const b=(attr,name)=>doInput(attr+'='+name,async()=>{
  const btn=target(attr,name)
  const description=await btn.evaluate(e=>e.getAttribute('aria-label')||e.innerText||e.title||'',null,{timeout:1250})
  await btn.click({timeout:1650});return{description:description.slice(0,72)}
 })
 const a=k=>b('a',k),m=k=>b('muse',k),w=k=>b('wd',k),d=k=>b('d',k),arrow=k=>b('bow',k),site=i=>b('site',i)
 const exists=(attr,k)=>target(attr,k).isVisible()
 const key=(name,delay=110)=>doInput('key '+name,()=>p.keyboard.press(name,{delay}))
 const click=(x,y)=>doInput('click '+x+','+y,()=>p.mouse.click(x,y))
 const drag=(x,y,u,v,steps=26)=>doInput('drag '+[x,y,u,v],async()=>{
  await p.mouse.move(x,y);await p.mouse.down()
  try{await p.mouse.move(u,v,{steps})}finally{await p.mouse.up()}
 })
 const hold=(keys,ms)=>doInput('hold '+keys+' '+ms,async()=>{
  const list=keys.split('+')
  try{for(const key of list)await p.keyboard.down(key);await wait(ms)}
  finally{for(const key of list.reverse())await p.keyboard.up(key)}
 })
 const go=async id=>{
  const q=await read()
  if(q.modal&&q.modal!=='chart'){await key('Escape');await wait(400)}
  if(q.idle){await key('Escape');await wait(500)}
  if(q.modal!=='chart'){await a('chart');await wait(760)}
  await a('direct/'+id);await wait(1400)
 }
 const tools={p,a,b,w,m,d,site,arrow,key,hold,click,drag,exists,go,wait,read,state,shot,log,doInput,target,canary,words}
 fs.writeFileSync(path,'')
 try{
  started=Date.now();log('begin',{url,viewport:[1366,850],context:'fresh Chromium, real time, no virtual clock'})
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:40000})
  // Re-read independent sections so a tester can refine subsequent questions
  // from earlier observations without disturbing the same player session.
  for(step=0;step<=128;step++){
   if(step)await wait(Math.max(900,step*15000-(Date.now()-started)))
   const segment=await import(new URL('?part='+Math.floor(step/4),import.meta.url))
   try{await segment.turn(step,tools)}catch(e){failure('task-error',e)}
   await wait(770)
   try{await state('observation')}catch(e){failure('read-error',e)}
   if(step%4===0)console.log('minute',step/4,'elapsed',elapsed(),'inputs',inputs)
  }
  log('end',{requests,leaks,inputs,errors,elapsed:elapsed()})
 }finally{await browser.close()}
}
if(!new URL(import.meta.url).search)await run()

export async function turn(k,t){
 const {p,a,b,w,m,d,site,arrow,key,hold,click,drag,exists,go,wait,read,state,shot,log,doInput,target,canary,words}=t
 const shoot=(x,y,ms=580)=>doInput('aim '+x+','+y+' '+ms,async()=>{
  await p.mouse.move(x,y,{steps:8});await p.mouse.down()
  try{await wait(ms)}finally{await p.mouse.up()}
 })
 const stage=async id=>{await arrow('map');await wait(1280);await arrow('stage'+id);await wait(650)}
 const buttonByChoice=async(attr,prefix,choice=0)=>{
  const list=await p.locator('[data-'+attr+'^="'+prefix+'"]:visible').evaluateAll((nodes,attr)=>nodes.filter(n=>!n.disabled).map(n=>n.getAttribute('data-'+attr)),attr)
  if(!list.length)return false
  return b(attr,list[choice%list.length])
 }
 const clearWard=async()=>{if(await exists('wd','deselect')){await w('deselect');await wait(780)}}
 const build=async(i,type)=>{
  await site(i);await wait(1100)
  if(await exists('wd','build-'+type))await w('build-'+type)
  else if(await exists('wd','raise-0'))await w('raise-0')
  else log('build-choice-absent',{i,type})
  await wait(810);await clearWard()
 }
 const wave=async(i,type)=>{
  if(await exists('wd','resume'))await w('resume')
  if(await exists('wd','echo')){
   await shot('ward-second-chance')
   if(await exists('wd','review')){await w('review');await wait(1310);await shot('ward-review');await w('close')}
   await wait(620);await w('echo')
  }
  if(await p.locator('.wd-rune:visible').count()){
   await shot('rune-choice');await wait(1180)
   await buttonByChoice('wd','rune-',k%3);await wait(840)
  }
  if(await exists('wd','retry')){await shot('ward-finished');return}
  if(await exists('wd','launch')){
   if(i!=null)await build(i,type)
   await w('launch');await wait(2900)
  }
  if(await exists('wd','cast')){
   const stop=await target('wd','cast').innerText()
   if(k<40||!stop.includes('取消'))await w('cast')
   await wait(710);if(k<40)await click(632,436);else await click(324,383)
   await wait(900);await clearWard()
  }
 }
 const play=async(sequence,interval=380)=>{
  for(const symbol of sequence){
   if(symbol!=='-')await key(symbol,88)
   await wait(interval)
  }
 }
 const saveSong=async name=>{
  await m('store');await wait(1200)
  for(const who of [0,1]){
   if(await exists('muse','spread-'+who)){await m('spread-'+who);await wait(620)}
  }
  if(!await exists('muse','close')&&await exists('muse','store'))await m('store')
  const box=p.getByRole('textbox',{name:'乐曲名'})
  await box.fill(name);await wait(920);await box.press('Enter')
  log('song-title',{name})
 }
 const grab=async(attr,k)=>{
  const file=p.waitForEvent('download',{timeout:6000}).catch(()=>null)
  if(!await b(attr,k))return
  const dl=await file
  if(!dl){log('download-absent',{k});return}
  const data=fs.readFileSync(await dl.path())
  log('download',{file:dl.suggestedFilename(),bytes:data.length})
  return data
 }
 const upload=async buffer=>{
  const picker=p.waitForEvent('filechooser',{timeout:4000}).catch(()=>null)
  await a('import')
  const f=await picker
  if(!f){log('no-file-picker');return}
  await f.setFiles({name:'亲子试玩行囊.json',mimeType:'application/json',buffer})
  log('import-attempt',{bytes:buffer.length});await wait(1500)
 }
 const tree=async value=>{
  await p.getByRole('textbox',{name:'给海风的信'}).fill(value)
  log('tree-draft',{length:value.length})
 }
 const compareTree=async(label,value)=>{
  const real=await p.locator('textarea').inputValue()
  log('tree-state',{label,match:real===value,length:real.length})
 }
 const saveSnapshot=async label=>{
  const data=await grab('a','export')
  if(data){
   const text=data.toString('utf8'),q=JSON.parse(text),s=q.bag||{}
   const scores=(s.modes?.music?.saved||[]).map(song=>({name:song.name,duet:!!song.duet,frames:song.notes?.length,occupied:song.notes?.filter(Boolean).length}))
   log('bag',{label,format:q.format,scores,lettersIncluded:!!s.wish||text.includes('QT72')||text.includes('XM42'),
    duet:text.includes('山海对答'),solo:text.includes('一问潮声'),worldMinutes:Math.round((s.time||0)/6)/10,
    arts:Object.keys(s.milestones||{}),visited:s.visited,scene:s.night?'晚':'昼',journal:s.journal?.length})
   return data
  }
 }
 switch(k){
  // First visit. Read the cover, look at settings and navigate without
  // assisted travel. Parent and child share a single screen.
  case 0:await shot('cover');await wait(2600);await state('first impression');await a('prefs');await wait(1250);await shot('cover-preferences');break
  case 1:await a('sound');await wait(1800);await a('sound');await wait(1400);await key('Escape');await wait(900);await a('start');await wait(2900);await shot('arrival');break
  case 2:await hold('w',1800);await wait(800);await key('Space');await wait(440);await key('Space');await wait(900);await drag(851,532,481,488);await wait(1200);await shot('walk');break
  case 3:await hold('Shift+w',2500);await wait(1200);await hold('e',1250);await wait(900);await click(570,449);await wait(2900);await state('can a new player navigate?');break
  case 4:await a('learn');await wait(1700);await shot('growth');await p.mouse.wheel(0,395);await wait(1600);await key('Escape');await wait(1050);await a('notes');await wait(1100);await shot('notes');break
  case 5:await key('Escape');await wait(800);await a('chart');await wait(1100);await shot('atlas-first');await a('pin/east');await wait(1650);await shot('east-island');await a('walk/east');break
  case 6:await state('arriving by boat');await wait(1400);await shot('sea');await a('night');await wait(4200);await shot('night');break
  case 7:await key('h');await wait(2400);await shot('quiet-view');await drag(527,456,865,456);await wait(1900);await key('Escape');await wait(1600);await a('notes');break
  case 8:await key('Escape');await wait(970);await key('m');await wait(810);await a('pin/west');await wait(1280);await a('hop/west');await wait(2300);await shot('west');break
  case 9:await a('night');await wait(1000);await hold('w',1550);await wait(1100);await a('prefs');await wait(1300);await a('quality/lite');await wait(1100);await key('Escape');break
  case 10:await go('tower');await wait(3700);await shot('above');break
  case 11:await state('aerial view');await key('Escape');await wait(980);await go('rest');await wait(2200);await shot('rest');break
  case 12:await state('rest breathing');await wait(2400);await shot('breath');await key('Escape');await wait(1500);await a('learn');break
  case 13:await key('Escape');await wait(1200);await go('tree');await wait(1200);await shot('tree');await p.locator('textarea').fill(words);await wait(1200);await key('Escape');break
  case 14:await go('tree');log('unsaved-reopened',{empty:await p.locator('textarea').inputValue()===''});await p.locator('textarea').fill(words);await wait(1500);await a('drift');await wait(1200);await shot('drift');break
  case 15:await go('tree');log('drift-reopened',{empty:await p.locator('textarea').inputValue()===''});await key('Escape');await wait(1200);await a('chart');await wait(1400);await shot('choose-art');break
  // Archery. Try first, read the projected landing clue afterwards. No
  // access to target locations beyond the visible screen.
  case 16:await go('archery');await shot('first-arena');await key('Space',510);await wait(1200);await state('space shot');await click(648,323);await wait(1000);await arrow('help');await wait(1100);await shot('bow-help');break
  case 17:await arrow('close');await wait(1300);await key('q');await wait(1100);await shoot(412,320);await wait(1260);await shoot(896,311);await wait(1300);await shot('archery-attempt');break
  case 18:await shot('archery-outcome');await arrow('map');await wait(1300);await shot('archery-map');await arrow('stage0');await wait(850);await key('Space',680);await wait(1310);await shot('review-targets');break
  case 19:await shoot(466,364);await wait(1080);await shoot(806,313);await wait(1340);await key('ArrowUp');await key('Space',450);await wait(1200);await shot('second-attempt');break
  case 20:await stage(25);await shot('practice');await wait(1000);await shoot(420,335);await wait(1430);await shoot(630,392);await wait(1260);await shoot(833,398);break
  case 21:await key('q');await wait(1400);await shoot(499,369,80);await wait(1050);await shoot(512,321,680);await wait(1850);await shot('practice-game');await arrow('pause');break
  case 22:await state('pause versus progress');await arrow('map');await wait(970);await arrow('stage12');await wait(2200);await shot('shadow-waits');break
  case 23:await key('Space',550);await wait(680);await key('q');await shoot(818,360);await wait(1550);await key('f');await wait(1100);await shot('deflect');await shoot(511,325);await wait(1500);await key('f');break
  case 24:await shot('duel-after');await state('consequence of missed defense');await stage(24);await wait(950);await shot('daily-archery');await key('Space',570);await wait(1950);await key('f');break
  case 25:await shot('daily-recovery');await stage(3);await key('Space',660);await wait(1100);await key('ArrowRight');await key('ArrowUp');await key('Space',300);await shot('bow-four');break
  case 26:await stage(0);await wait(1200);await key('Space',760);await wait(1000);await state('first level before aimed second trial');await shot('last-aim');break
  case 27:await shoot(683,363);await wait(1650);await shoot(682,365);await wait(1700);await shot('last-outcome');await wait(1900);await arrow('exit');break
  case 28:await a('learn');await wait(950);await shot('after-archery');await wait(2100);await key('Escape');await wait(1550);await a('chart');await wait(1100);await a('pin/ward');break
  case 29:await a('walk/ward');await wait(3250);await shot('walk-ward');await wait(3700);await state('can family recognise a destination?');break
  // Parent reads the wave types. The child chooses a fire or frost
  // tower. Pause during combat, leave and resume, then review the result.
  case 30:await key('f');await wait(1950);if((await read()).mode!=='ward')await go('ward');await wait(1300);await shot('ward-start');await state('first tower explanation');break
  case 31:await site(3);await wait(1200);await shot('tower-choices');await w('build-fire');await wait(1800);await clearWard();await w('intel');await wait(1200);await shot('wave-info');break
  case 32:if(await exists('wd','close'))await w('close');await wait(1180);await build(1,'frost');await shot('before-wave');await w('launch');await wait(3500);await shot('wave-start');break
  case 33:await state('first wave before pause');await w('pause');await wait(935);await shot('ward-paused');await wait(1800);await w('back');await wait(1700);await state('interruption');break
  case 34:await go('ward');await shot('return-to-ward');if(await exists('wd','resume'))await w('resume');await wait(1180);await w('speed');await wait(1100);await wave(5,'bow');break
  case 35:await shot('wave-two');await wave(3,'fire');await state('reading enemy wave');break
  case 36:await wave(4,'frost');await wait(1100);await shot('wave-three');break
  case 37:await wave(6,'fire');await wait(1100);await state('decisions after first loss or success');break
  case 38:await wave(1,'frost');await wait(990);await shot('wave-five');break
  case 39:await wave(3,'fire');await wait(1400);await shot('wave-six');break
  case 40:await state('result and cause');await shot('ward-review-before');if(await exists('wd','review')){await w('review');await wait(1450);await shot('ward-history');await wait(1800);await w('close')}else await wave(2,'bow');break
  case 41:await state('what did the child learn?');await shot('ward-review-after');if(await exists('wd','accept'))await w('accept');else if(!await exists('wd','retry'))await wave(5,'fire');break
  case 42:await clearWard();await w('maps');await wait(1820);await shot('ward-maps');await w('map-1');await wait(1220);await w('mode-1');await wait(1300);await shot('ward-new-rules');break
  case 43:await w('shuffle');await wait(1550);await w('new');await wait(1000);if(await exists('wd','yes'))await w('yes');await wait(2100);await shot('new-map');break
  case 44:await build(3,'frost');await site(3);await wait(1100);await shot('second-map-cost');if(await exists('wd','move')){await w('move');await wait(1360);await site(4);await wait(960)}await clearWard();break
  case 45:await build(2,'bow');await wait(1400);await wave();await shot('second-map-running');break
  case 46:await wave(4,'fire');await wait(1760);await shot('tower-late');break
  case 47:await clearWard();await w('back');await wait(2100);await state('outside tower defense');if((await read()).mode==='ward'){await w('pause');await wait(980);await w('back')}break
  case 48:await a('notes');await wait(1460);await shot('entries-after-defense');await p.mouse.wheel(0,560);await wait(2250);await key('Escape');await wait(1120);await a('chart');break
  // Music. The first attempt is improvised. Repeat a pattern, catch the
  // phrase, alternate a short answer at the keyboard, export and reuse it.
  case 49:await go('music');await shot('first-music');await wait(1040);await play('asdfghj',410);await wait(950);await shot('first-motif');break
  case 50:await m('backing');await wait(1310);await play('adsf-dfsad',270);await wait(1300);await m('backing');await state('can we save each phrase?');break
  case 51:await m('capture');await wait(1390);await shot('capture');await m('spaced');await wait(870);await m('take');await wait(860);await shot('inline-editor');break
  case 52:await m('loop');await wait(4620);await shot('first-composition');await m('loop');await wait(900);await m('kit');await wait(1250);await shot('instrument-toolkit');break
  case 53:if(await exists('muse','tempo-120'))await m('tempo-120');await wait(1000);if(await exists('muse','close'))await m('close');await wait(1250);await saveSong('一问潮声');await wait(1120);await shot('first-song-saved');break
  case 54:await m('duet');await wait(1400);await shot('duet-begin');await play('jhgfd',470);await wait(900);await shot('role-one');break
  case 55:await m('swap');await wait(1230);await play('asdfdsa',390);await key('ArrowRight');await key('d');await wait(1370);await shot('role-two');break
  case 56:await m('loop');await wait(5720);await shot('duet-score');await m('loop');await wait(1300);await saveSong('山海对答');break
  case 57:await m('shelf');await wait(1300);await shot('music-shelf');await state('can both keep a copy?');const data=await grab('muse','wave-0')
   if(data){
    let peak=0,total=0,frames=0
    for(let i=44;i<data.length-1;i+=12){
     const sample=data.readInt16LE(i)/32768
     peak=Math.max(peak,Math.abs(sample));total+=sample*sample;frames++
    }
    log('wave',{header:data.toString('ascii',0,4),channels:data.readUInt16LE(22),sampleRate:data.readUInt32LE(24),bits:data.readUInt16LE(34),peak,rms:Math.sqrt(total/frames)})
   }break
  case 58:if(await exists('muse','close'))await m('close');await wait(920);if(await exists('muse','main'))await m('main');await wait(1070);await m('select');await wait(1500);await shot('track-picker');await m('demo-0');await wait(3820);break
  case 59:await m('grade-0');await wait(1120);await m('try-0');await wait(1280);await shot('listen');await play('asdfgdsafgha',425);await wait(1100);await shot('listen-outcome');break
  case 60:await state('first rhythm result');await shot('rhythm-result');if(await exists('muse','close'))await m('close');await wait(1040);if(await exists('muse','select'))await m('select');await wait(1240);await m('grade-3');await wait(1300);await shot('memory-picker');break
  case 61:await m('try-0');await wait(1210);await shot('echo-listen');await wait(2300);await play('adfgadsa',380);await wait(1350);await shot('echo-repeat');break
  case 62:await state('error explanation');await shot('echo-result')
   if(await exists('muse','close'))await m('close');else await key('Escape')
   await wait(820);if(await exists('muse','main'))await m('main')
   await wait(700);if(await exists('muse','edit'))await m('edit')
   await wait(760);if(await exists('muse','duet'))await m('duet')
   await wait(700);await shot('duet-recovery');break
  case 63:if(await exists('muse','swap')){
    for(let who=0;who<2;who++){
     for(const tone of (who?'afd':'hfg')){await key('ArrowRight');await key('ArrowRight');await key(tone)}
     if(!who){await m('swap');await wait(410)}
    }
    await shot('duet-spaced');await saveSong('山海对答')
   }
   await wait(700);if(await exists('muse','main'))await m('main');await wait(720)
   if(await exists('muse','back'))await m('back');else await key('Escape');await wait(810);await state('can we return to the festival?');break
  // Colour and lantern festival. Use the same family work in the sky.
  case 64:if(await exists('muse','close'))await m('close')
   await wait(880);if(await exists('muse','main'))await m('main')
   await wait(670);if(await exists('muse','edit'))await m('edit')
   await wait(620);if(await exists('muse','duet'))await m('duet')
   if(await exists('muse','swap')){
    for(let i=0;i<2;i++){
     for(let tone of (i?'afd':'hfg')){await key('ArrowRight');await key('ArrowRight');await key(tone)}
     if(!i)await m('swap')
    }
    await shot('second-duet');await saveSong('山海对答')
   }break
  case 65:if(await exists('muse','main'))await m('main');await wait(600)
   if(await exists('muse','back'))await m('back');await wait(830)
   await go('dye');await shot('tint-palette');await a('3');await wait(1260);await b('b','1');await wait(1350);await a('showcase');await wait(1400);await shot('festival-open');break
  case 66:await a('why');await wait(680);await state('how to bring the duet to the festival');await wait(1860);await a('music');await wait(1170);await state('heard selection');await shot('lantern-song');break
  case 67:await a('jump1');await wait(870);await click(370,301);await wait(1130);await a('jump4');await wait(720);await click(775,322);await wait(1100);await a('jump8');await wait(600);await click(1043,233);await shot('fireworks');break
  case 68:await a('brush1');await wait(710);await click(520,240);await click(630,322);await wait(1260);await a('undo');await wait(1200);await a('run');await wait(2400);await shot('custom-show');break
  case 69:await grab('a','photo');await wait(1180);await a('music');await wait(1100);await state('second track');await wait(2260);await a('return');await wait(1360);await shot('after-show');break
  // Only test strings enter the wish tree. Check the actual downloaded
  // bag, an invalid selection, cancellation, and a real restoration.
  case 70:await go('tree');await compareTree('after drift', '');await tree(canary);await wait(1420);await a('keep');await wait(1460);await state('local save');break
  case 71:await go('tree');await compareTree('saved here',canary);await wait(1400);await key('Escape');await wait(1250);await a('prefs');await wait(1400);await shot('backup-explainer');break
  case 72:t.backup=await saveSnapshot('first');await wait(1120);await upload(Buffer.from(JSON.stringify({说明:'这是一段正常文字，没有行囊数据。'})));await state('invalid file leaves family work alone');await shot('invalid-backup');break
  case 73:await key('Escape');await wait(1160);await a('night');await wait(870);await go('tree');await compareTree('after invalid import',canary);await tree(words);await wait(1350);await a('keep');await wait(820);await state('different local message after backup');break
  case 74:await a('prefs');await wait(950);if(t.backup)await upload(t.backup);await shot('before-import');await state('before import');await wait(1400);await key('Escape');await wait(1000);await state('cancel import');break
  case 75:if((await read()).modal!=='prefs')await a('prefs');await wait(1000);if(t.backup)await upload(t.backup)
   if(await exists('a','confirm')){
    await a('confirm');await wait(3600);await state('restored page');await shot('restored')
   }break
  case 76:if((await read()).mode==='title'){await a('start');await wait(2800)}
   await go('tree');await compareTree('retains later local message',words);await wait(950);await key('Escape');await wait(900);await a('prefs');break
  case 77:await saveSnapshot('round trip');await wait(1200);await key('Escape');await wait(910);await go('tree');await compareTree('before explicit local deletion',words);await a('erase');await wait(580)
   if(await p.isVisible('.treeConfirm [data-a=erase]'))await a('erase')
   await wait(1200);await state('clear stored message');break
  case 78:await go('tree');await compareTree('empty after deletion','');await tree(canary);await wait(900);await a('keep');await wait(1000);await go('tree');await tree(words);await wait(1200);await a('drift')
   await wait(540);if(await p.isVisible('.treeConfirm [data-a=drift]'))await a('drift')
   break
  case 79:await go('tree');await compareTree('drifting an edited note also removes the prior local copy','');if(await exists('a','erase'))await a('erase');else await key('Escape')
   await wait(1100);await a('learn');await wait(1500);await shot('after-recovery');break
  // Return to shared tabletop play. Alternate the same physical controls
  // and check how easily a parent can demonstrate another line.
  case 80:await go('li');await wait(920);await shot('first-stone');await click(750,185);await wait(1900);await shot('stone-feedback');break
  case 81:if(await exists('d','replay')){await d('replay');await wait(1310);await d('nextMove');await wait(1360);await d('terminal')}
   if(await exists('d','close'))await d('close');await wait(1060);await d('choose');await wait(850);await d('matches');await wait(1120);await shot('invite');break
  case 82:await d('rank-3');await wait(1080);await d('size-4');await wait(1190);await d('duel');await wait(1100);await shot('paired-table');await click(453,182);await wait(1110);await click(463,295);break
  case 83:await shot('after-two');await click(611,299);await wait(1760);await click(600,421);await wait(1660);await click(750,418);await wait(2310);await shot('paired-result');break
  case 84:if(await exists('d','replay')){await d('replay');await wait(990);await key('ArrowRight');await key('ArrowRight');await wait(1470);await shot('back-two');await d('branch');await wait(1500);await shot('try-another-way')}else{await d('hint');await shot('turn-question')}break
  case 85:if(await exists('d','close'))await d('close');await d('exit');await wait(1320);await go('shu');await shot('how-to-ink');break
  case 86:await d('hint');await wait(1480);await shot('follow-ink');await click(482,180);await wait(1410);await click(470,391);await wait(1160);await click(684,395);await wait(1300);await shot('ink-started');break
  case 87:await d('paint');await wait(1380);await d('copy');await wait(1160);await d('template-山');await wait(1000);await drag(682,191,683,549);await shot('underlay');break
  case 88:await drag(518,363,519,558);await wait(660);await drag(519,558,843,560);await wait(1070);await drag(844,368,844,565);await wait(1020);await d('sign');await wait(1250);await shot('signed-work');await grab('d','export');break
  case 89:await d('exit');await wait(1240);await go('math');await wait(1230);await shot('math-clue');await key('1');await wait(1310);await key('2');await wait(1680);await shot('math-result');break
  case 90:if(await exists('d','study')){await d('study');await wait(2360);await shot('different-angles');await wait(1570);await d('bird')}else if(await exists('d','close'))await d('close')
   await wait(1180);await d('choose');await wait(1200);await d('daily');await wait(1430);await shot('todays-math');break
  case 91:await d('notes');await wait(1210);await key('1');await wait(1140);await key('3');await wait(1350);await d('notes');await wait(870);await d('hint');await wait(1430);await shot('math-hint');break
  case 92:await d('exit');await wait(960);await go('math');await wait(1240);await shot('resume-math');await d('exit');await wait(1170);await a('learn');await wait(1220);await shot('progress-review');break
  // Same player resizes the window. This checks responsive layouts,
  // not the physical accuracy of a phone or a touch screen.
  case 93:await p.setViewportSize({width:390,height:844});log('viewport',{size:'390x844'});await wait(1900);await shot('narrow-progress');await p.mouse.move(180,549);await p.mouse.wheel(0,524);await wait(1260);await shot('narrow-late');await key('Escape');break
  case 94:await shot('narrow-world');await a('chart');await wait(1210);await shot('narrow-chart');await a('pin/music');await wait(1060);await shot('narrow-choose');break
  case 95:await go('music');await shot('narrow-music');await m('shelf');await wait(1260);await state('do both recordings survive restore?');await shot('narrow-songs');break
  case 96:if(await exists('muse','open-0')){await m('open-0');await wait(1240);if(await exists('muse','load'))await m('load');await wait(1240);await m('loop');await wait(3760);await shot('song-again');await m('loop')}
   else{if(await exists('muse','close'))await m('close');await play('jfdasga',540)}break
  case 97:if(await exists('muse','main'))await m('main');await wait(1140);if(await exists('muse','back'))await m('back');else await key('Escape');await wait(1900);await shot('narrow-return');break
  case 98:await go('ward');await shot('narrow-defense');if(await exists('wd','resume'))await w('resume');await wait(1380);await state('can we still change this tower?');break
  case 99:if(await exists('wd','launch')){await site(3);await wait(1400);await shot('narrow-tower');await clearWard()}else await wave(4,'frost')
   await wait(1140);await w('back');await wait(1410);await shot('narrow-world-after');break
  case 100:if((await read()).mode==='ward'){await key('Escape');await wait(910);await w('back')}
   await p.setViewportSize({width:844,height:390});log('viewport',{size:'844x390'});await wait(1700);await shot('short-world');await a('prefs');await wait(1200);await shot('short-preferences');break
  case 101:await go('archery');await shot('short-archery');await stage(0);await wait(930);await shoot(270,141,180);await wait(820);await shoot(320,125,170);await wait(1040);await shot('new-bow-guidance');await state('updated advice on fixed target');await key('Space',640);await wait(1290);await shoot(420,165);await wait(1290);await shoot(424,162);await wait(1670);await shot('short-archery-result');break
  case 102:await arrow('exit');await wait(1430);await go('show');await wait(1200);await shot('short-night');await a('music');await wait(1150);await state('show in landscape');await click(532,118);await wait(1150);await shot('short-lights');break
  case 103:await a('return');await wait(1120);await p.setViewportSize({width:1366,height:850});log('viewport',{size:'1366x850'});await wait(1760);await a('notes');await wait(1600);await shot('island-checklist');break
  // Parent follows story fragments. Assess path travel and recovery.
  case 104:if((await read()).modal!=='notes')await a('notes');await wait(1120);await a('walk/star');await wait(3610);await shot('route-to-star');break
  case 105:await state('far island');await shot('stars');await hold('q',1350);await wait(1840);await a('night');await wait(2500);await shot('star-horizon');break
  case 106:await a('notes');await wait(1720);await shot('islands-progress');await a('walk/north');await wait(2910);await shot('sailing');break
  case 107:await state('crossing terrain');await wait(1200);await shot('north-isle');await key('m');await wait(1240);await a('pin/south');await wait(1100);await a('hop/south');await wait(2140);await shot('south-isle');break
  case 108:await a('notes');await wait(1350);await state('completion of island discoveries');await shot('islands-found');await wait(1710);await key('Escape');await wait(1240);await a('learn');await wait(1100);await shot('map-benefit');break
  case 109:await go('li');await wait(1250);await d('choose');await wait(1300);await d('daily');await wait(1190);await shot('daily-board');break
  case 110:await d('hint');await wait(1710);await shot('board-reason');await key('ArrowRight');await wait(890);await key('Enter');await wait(2030);await shot('board-reply');break
  case 111:if(await exists('d','replay')){await d('replay');await key('ArrowRight');await wait(1280);await d('terminal')}
   if(await exists('d','undo'))await key('z');await wait(1220);await d('exit');await wait(1540);await a('learn');await wait(1550);await shot('daily-reward');break
  // What remains after half an hour? Go home, resume and choose freely.
  case 112:await go('tree');await compareTree('no local letter after several scene changes','');await key('Escape');await wait(1090);await a('prefs');await wait(1140);await a('home');await wait(1740);await shot('second-cover');break
  case 113:await a('start');await wait(2150);await shot('second-arrival');await a('notes');await wait(1500);await shot('journal-return');await p.mouse.move(883,534);await p.mouse.wheel(0,560);await wait(1200);await shot('journal-later');break
  case 114:await go('shu');await wait(1230);await shot('drawing-survives');if(await exists('d','export'))await grab('d','export');await wait(1300);await d('choose');await wait(1180);await d('letters');await wait(1200);await shot('own-album');break
  case 115:if(await exists('d','close'))await d('close');await d('choose');await wait(1270);await d('stage-0');await wait(1400);await shot('second-ink');await d('hint');await wait(1220);await shot('return-to-letter');break
  case 116:await key('ArrowRight');await key('Enter');await wait(1100);await key('ArrowDown');await key('Enter');await wait(1000);await key('ArrowRight');await key('Enter');await wait(1420);await shot('ink-by-key')
   for(const direction of ['Up','Right','Down','Down','Left','Left']){
    await key('Arrow'+direction);await wait(220);await key('Enter');await wait(350)
   }
   await wait(1370);await shot('finished-by-key');break
  case 117:if(await exists('d','close'))await d('close');await wait(720);await d('exit');await wait(1150);await go('rest');await wait(2490);await shot('break-near-end');await wait(2080);await state('time without a target');break
  case 118:await key('Escape');await wait(1250)
   const breeze=p.getByRole('button',{name:'前往风信',exact:true})
   if(await breeze.isVisible()){
    await doInput('走向听雨石边的风信',()=>breeze.click())
    await wait(3210);await shot('leaf-poem');await state('did the near clue lead us to a verse?')
   }
   await a('chart');await wait(1320);await shot('end-map');await wait(1080);await a('hop/gate');break
  case 119:await hold('Shift+w',1770);await wait(830);await key('Space');await wait(1650);await shot('world-again');await a('learn');await wait(1410);await shot('reasons-to-return');break
  case 120:await state('real thirty minute checkpoint');await shot('half-hour');await wait(1480);await go('music');await wait(1500);await m('select');await wait(1250);await shot('more-music');break
  case 121:await m('demo-1');await wait(4730);await state('listen after thirty minutes');await wait(1190);await m('try-1');await wait(1490);await shot('new-song');break
  case 122:await play('asdgfdsa',380);await state('new rhythm attempt');await shot('new-result');await wait(1100);await key('Escape');break
  case 123:if(await exists('muse','close'))await m('close');await wait(1010);if(await exists('muse','main'))await m('main');await wait(1100);if(await exists('muse','back'))await m('back');else await key('Escape')
   await wait(1540);await a('prefs');await wait(1210);await shot('last-export');break
  case 124:if((await read()).modal!=='prefs')await a('prefs');await wait(1100);await saveSnapshot('final associated works');await wait(1190);await key('Escape');await wait(1100);await a('notes');await wait(1110);await shot('final-journal');break
  case 125:await go('show');await wait(1240);await a('music');await wait(1520);await state('return to family concert');await shot('late-show');break
  case 126:await a('brush2');await wait(800);await click(731,219);await wait(1400);await click(496,246);await wait(1300);await shot('last-fireworks');await grab('a','photo');break
  case 127:await a('return');await wait(1190);await a('learn');await wait(1200);await state('what is visible the next time?');await shot('end-progress');break
  case 128:await key('Escape');await wait(1140);await a('prefs');await wait(980);await a('home');await wait(1700);await shot('end-cover');break
  // SCENES
  default:await state('observation and reading')
 }
}
