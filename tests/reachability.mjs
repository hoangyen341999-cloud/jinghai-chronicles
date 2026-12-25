// Offline Chrome journeys. No QA hash, state injection or direct scene jumps.
// Controls are activated by touch or Tab + Enter. DevTools observes the DOM,
// pictures, browser storage and an analyser in parallel with each audio sink.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,appendFileSync,statSync,mkdirSync,unlinkSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const builds='dist/沧澜书院.html'
const at=statSync(builds).mtime.toISOString(),data=readFileSync(builds)
// The development build may be replaced during a run. Every reload here opens
// the exact same unedited bytes from an isolated file:// URL.
const file=resolve('tmp/access-build-'+process.pid+'.html')
writeFileSync(file,data)
const url=pathToFileURL(file).href
const profiles={
 small:{w:320,h:568,flat:true,touch:true,rate:4},
 wide:{w:568,h:320,flat:true,touch:true,rate:2},
 keys:{w:1024,h:680},
 flatkeys:{w:960,h:650,flat:true},
 rotate:{w:390,h:844,touch:true,rate:2},
 denied:{w:360,h:640,flat:true,touch:true,denied:true},
 normal:{w:390,h:844,touch:true,motion:true}
}
const select=process.argv.slice(2)
const extra=!!process.env.ACCESS_EXTRA
const widgets=!!process.env.ACCESS_WIDGETS
const stamp=process.env.ACCESS_STAMP||(widgets?'widgets-':extra?'extra-':'')
const command=(name,value)=>'['+name+'="'+value+'"]'
const a=id=>command('data-a',id),d=id=>command('data-d',id),mu=id=>command('data-muse',id),bow=id=>command('data-bow',id),wd=id=>command('data-wd',id)
const title='#title .covertools ',panel='#sheet ',hub='#courthud ',go='.listings '
const round=n=>Math.round(n*1000)/1000
async function journey(name,o){
 const prefix='tmp/access-'+stamp+name,logfile=prefix+'.jsonl'
 mkdirSync(prefix,{recursive:true})
 writeFileSync(logfile,'')
 const begin=performance.now()
 let seq=0,phase='init',failures=0,nKey=0,nTap=0
 const log=(type,detail={})=>{
  const row={s:round((performance.now()-begin)/1000),phase,type,...detail}
  appendFileSync(logfile,JSON.stringify(row)+'\n')
  if(['failed','unreached','error','done','result'].includes(type))console.log(name,JSON.stringify(row).slice(0,350))
 }
 const expect=(test,what,detail={})=>{if(!test)failures++;log(test?'pass':'failed',{what,...detail})}
 const run=async(key,exercise)=>{
  phase=key
  try{await exercise();log('result',{step:'finished'})}
  catch(e){
   failures++;log('error',{message:e.message.slice(0,460),where:e.stack?.split('\n').slice(-4)})
   await shot(key+'-error').catch(()=>{})
   if(!o.denied&&key!=='init'){
    log('recovery',{via:'reload'})
    try{await titleReady(true);await act('#start');await shown(o.flat?'.sheet-in.chart':'#mountain')}catch{}
   }
  }
 }
 const args=[o.flat?'--disable-webgl':'--enable-unsafe-swiftshader']
 if(o.denied)args.push('--disable-local-storage')
 const browser=await chromium.launch({channel:'chrome',args})
 const ctx=await browser.newContext({viewport:{width:o.w,height:o.h},hasTouch:!!o.touch,isMobile:!!o.touch,reducedMotion:o.motion?'no-preference':'reduce',offline:true,acceptDownloads:true,locale:'zh-CN'})
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p)
 if(o.rate)await cdp.send('Emulation.setCPUThrottlingRate',{rate:o.rate})
 const requests=[],uncaught=[]
 p.setDefaultTimeout(8800)
 p.on('pageerror',e=>{uncaught.push(e.message.slice(0,182));log('uncaught',{msg:uncaught.at(-1)})})
 p.on('console',m=>{if(m.type()==='error')log('console',{msg:m.text().slice(0,180)})})
 p.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url().startsWith('file:')?'file':r.url().slice(0,80))})
 // No gain or routing change. Only retain numeric peak levels at the nodes
 // connected to AudioDestinationNode, never any audio samples.
 await p.addInitScript(()=>{
  const old=AudioNode.prototype.connect,taps=[]
  AudioNode.prototype.connect=function(dest,...args){
   const ret=old.call(this,dest,...args)
   if(dest instanceof AudioDestinationNode&&this.context instanceof AudioContext){
    const a=this.context.createAnalyser()
    a.fftSize=2048;old.call(this,a);taps.push(a)
   }
   return ret
  }
  window.accessPeak=()=>{
   const data=new Float32Array(2048)
   return taps.map(a=>{
    a.getFloatTimeDomainData(data)
    let max=0
    for(const n of data)max=Math.max(max,Math.abs(n))
    return max
   })
  }
 })
 if(extra)await p.addInitScript(()=>{
  // Count full clears only for the visual effect layer on the title page.
  let original=CanvasRenderingContext2D.prototype.clearRect
  window.accessClears=0
  CanvasRenderingContext2D.prototype.clearRect=function(...args){
   if(this.canvas.id==='glint')window.accessClears++
   return original.apply(this,args)
  }
 })
 const wait=n=>p.waitForTimeout(n)
 const visible=s=>p.locator(s).first().isVisible()
 const shown=s=>p.locator(s).first().waitFor({state:'visible'})
 const saved=()=>p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('canglan-v2'))}catch{return null}})
 const key=async(k,ms=0)=>{nKey++;await p.keyboard.press(k,{delay:ms})}
 async function focusState(sel){
  return p.evaluate(s=>{
   const e=document.activeElement
   return {id:e.id||Object.values(e.dataset)[0]||e.tagName,hit:e.matches(s),focusVisible:e.matches(':focus-visible'),under:!!e.closest('.bw-over'),inModal:!!e.closest('[role="dialog"]')}
  },sel)
 }
 async function reach(sel){
  await shown(sel)
  let route=[]
  for(let i=0;i<90;i++){
   const state=await focusState(sel)
   if(state.hit){log('tabs',{sel,route});return}
   route.push(state.id)
   if(i>0&&state.id==='BODY'&&route.filter(k=>k==='BODY').length>3)break
   await key('Tab')
  }
  log('unreached',{sel,route});throw Error('Tab 没有到达 '+sel)
 }
 async function scroll(x,y,dy){
  const touch=(type,a)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:a})
  await touch('touchStart',[{x,y}])
  for(let i=1;i<=9;i++){await touch('touchMove',[{x,y:y+dy*i/9}]);await wait(18)}
  await wait(84);await touch('touchEnd',[]);await wait(260)
 }
 async function tap(x,y){nTap++;await p.touchscreen.tap(Math.round(x),Math.round(y))}
 async function hit(sel){
  const loc=p.locator(sel).first()
  await loc.waitFor({state:'visible'})
  for(let i=0;i<8;i++){
   const pos=await loc.evaluate(el=>{
    const b=el.getBoundingClientRect(),x=Math.floor(b.left+b.width/2),y=Math.floor(b.top+b.height/2)
    let parent=el.parentElement
    while(parent&&(!/auto|scroll/.test(getComputedStyle(parent).overflowY)||parent.scrollHeight<=parent.clientHeight))parent=parent.parentElement
    const r=parent?.getBoundingClientRect()
    const under=document.elementFromPoint(x,y)
    return {x,y,ok:!!under&&el.contains(under)&&!el.disabled,other:under?.closest('button')?.outerHTML.slice(0,75),scroll:r&&[r.x+r.width*.68,r.top,r.height]}
   })
   if(pos.ok){await tap(pos.x,pos.y);log('tap',{sel,...pos});return}
   if(pos.scroll){
    let [x,t,h]=pos.scroll,sign=pos.y>t+h*.5?-1:1
    if(pos.y<t+4||pos.y>t+h-4){await scroll(x,t+h*(sign>0?.22:.78),h*.5*sign);continue}
   }
   if(i>=6)log('miss',{sel,pos})
   await wait(240)
  }
  log('unreached',{sel});throw Error('触摸无法命中 '+sel)
 }
 const act=async sel=>{
  if(o.touch)await hit(sel)
  else{await reach(sel);await key('Enter')}
  await wait(115)
 }
 async function audio(label,quiet=true,ms=520){
  const peaks=await p.evaluate(async duration=>{
   let a=[],end=performance.now()+duration
   do{
    accessPeak().forEach((v,i)=>a[i]=Math.max(a[i]||0,v))
    await new Promise(r=>setTimeout(r,29))
   }while(performance.now()<end)
   return a
  },ms)
  const peak=Math.max(0,...peaks)
  // Before starting sound the game can legitimately have no AudioContext. A positive-output step still has to find one.
  expect(quiet?peak<.0001:peaks.length>0&&peak>.0001,'audio '+label,{quiet,peaks,unstarted:!peaks.length})
 }
 async function shot(label,ms=280){
  await wait(ms)
  const path=prefix+'/'+String(++seq).padStart(2,'0')+'-'+label+'.jpg'
  await p.screenshot({path,quality:91})
  const info=await p.evaluate(()=>{
   const clickable=[...document.querySelectorAll('button,input,textarea')].filter(e=>e.getClientRects().length&&!e.closest('[inert]')&&!e.disabled)
   const code=e=>Object.values(e.dataset)[0]||e.id||e.className?.slice(0,24)||e.tagName
   const tiny=[],blocked=[],off=[],unnamed=[]
   for(const el of clickable){
    const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,tag=code(el)
    if(!el.textContent.trim()&&!el.getAttribute('aria-label')&&!el.title&&!el.labels?.length&&!el.getAttribute('aria-labelledby'))unnamed.push(tag)
    if(Math.min(b.width,b.height)<30)tiny.push([tag,Math.round(b.width),Math.round(b.height)])
    if(x<0||x>=innerWidth||y<0||y>=innerHeight){
     if(!el.closest('.sheet-scroll,.d-page,.bw-paper,.wd-body,.mu-layer'))off.push(tag)
    }else if(!el.contains(document.elementFromPoint(x,y)))blocked.push(tag)
   }
   const sheet=document.querySelector('[role="dialog"]:not([hidden])')
   const live=document.querySelector('#callout.show')
   const container=document.querySelector('#play:not([hidden]),#sheet:not([hidden]),#title:not([hidden]),#voyager:not([hidden])')
   return {size:[innerWidth,innerHeight],dialog:sheet?.getAttribute('aria-label'),focus:code(document.activeElement),toast:live?.innerText,buttons:clickable.length,tiny:tiny.slice(0,18),blocked:blocked.slice(0,20),off,unnamed,surface:container?.id,text:container?.innerText.trim().slice(0,142),animations:document.getAnimations().length}
  })
  log('image',{label,path,...info})
  if(['keys','flatkeys','small'].includes(name)&&['math','ward','music','show','bow-pause','tree','dye','start','travel'].includes(label)){
   const {nodes}=await cdp.send('Accessibility.getFullAXTree')
   const items=nodes.filter(n=>!n.ignored).map(n=>[n.role?.value,n.name?.value?.slice(0,56)])
   const buttons=items.filter(([r])=>r==='button')
   log('ax',{label,count:buttons.length,unnamed:buttons.filter(([,name])=>!name).length,buttons:buttons.slice(0,15).map(([,n])=>n),canvas:items.filter(([r])=>r==='Canvas'),dialogs:items.filter(([r])=>r==='dialog')})
  }
 }
 async function drift(label){
  const img=async()=>sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
  await wait(460)
  const a=await img()
  await wait(780)
  const b=await img()
  let diff=0,mean=0
  for(let j=0;j<a.length;j+=3){
   const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
   if(d>14)diff++
   mean+=d
  }
  log('motion',{label,changedPct:round(diff*300/a.length),mean:round(mean*3/a.length)})
 }
 async function chart(){
  if(await visible('.sheet-in.chart'))return
  if(await visible('#sheet'))await act(panel+a('back'))
  if(await visible('#play'))throw Error('上一项尚未退出')
  if(o.touch)await act('#stepbar '+a('chart'))
  else await key('m')
  await shown('.sheet-in.chart')
 }
 async function enter(id,selector){
  await chart();await act(go+a('direct/'+id));await shown(selector)
 }
 const close=async(sel,esc=true)=>{
  if(o.touch||!esc)await act(sel)
  else await key('Escape')
  await p.locator('#play').waitFor({state:'hidden'})
  await shown('.sheet-in.chart,#mountain')
  expect(!o.flat||await visible('.sheet-in.chart'),'return '+sel)
 }
 const titleReady=async(reload=false)=>{
  await (reload?p.reload({timeout:60000}):p.goto(url,{timeout:60000}));await shown('#start:enabled')
 }
 let backup
 log('profile',{o,build:at,size:data.length,chrome:browser.version()})
 try{
  if(widgets){
   await run('focus-only',async()=>{
    await titleReady()
    if(!o.touch){
     await key('Tab')
     await audio('Tab focus before Enter',true,1370)
     await shot('first-focus')
    }
    if(o.touch){
     const b=await p.locator(title+a('sound')).boundingBox()
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.5,y:b.y+b.height*.5}]})
     await audio('holding mute before release',true,370)
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});nTap++
    }else await act(title+a('sound'))
    await wait(700);await audio('muted title')
    if(!(await saved())?.muted)await act(title+a('sound'))
    await titleReady(true)
    if(!o.touch){await key('Tab');await audio('reloaded muted Tab',true,1120)}
    await act(title+a('prefs'))
    if(o.touch){
     const scale=()=>p.evaluate(()=>visualViewport.scale)
     const before=await scale()
     try{
      await cdp.send('Input.synthesizePinchGesture',{x:o.w/2,y:o.h/2,scaleFactor:1.6,gestureSourceType:'touch'})
      await wait(640);log('pinch',{before,after:await scale()})
     }catch(e){log('pinch-unavailable',{message:e.message})}
    }else{
     await reach('#volume');await key('ArrowLeft')
     log('volume',{value:await p.locator('#volume').inputValue(),saved:(await saved())?.volume})
    }
    await act(panel+a('back'));await act('#start')
    await shown(o.flat?'.sheet-in.chart':'#mountain')
   })
   await run('small-controls',async()=>{
    await enter('music','.mu-space');await act(mu('edit'))
    await shot('composer')
    const measure=()=>p.evaluate(()=>{
     const rect=k=>document.querySelector('[data-muse="'+k+'"]').getBoundingClientRect()
     const props={}
     for(let key of ['shelf','right','kit','duet','help']){
      let r=rect(key);props[key]=[r.x,r.y,r.width,r.height].map(Math.round)
     }
     return props
    })
    log('composer-controls',await measure())
    await act(mu('shelf'));await shot('collection')
    if(o.touch){
     const buttons=await p.locator('.mu-layer button').evaluateAll(els=>els.map(el=>el.dataset.muse))
     log('collection-controls',{buttons})
     await act('.mu-layer [data-muse]')
    }else await key('Escape')
    if(await visible(mu('main'))){if(o.touch)await act(mu('main'));else await key('Escape')}
    await close(mu('back'))
   })
   return
  }
  await run('init',async()=>{
   await titleReady()
   log('capabilities',await p.evaluate(()=>({gl:!!document.createElement('canvas').getContext('webgl2'),motion:matchMedia('(prefers-reduced-motion:reduce)').matches,viewport:document.querySelector('meta[name=viewport]').content})))
   await shot('cover')
   await drift('cover')
   if(extra){
    const sample=()=>p.evaluate(()=>[performance.now(),accessClears])
    const [t,n]=await sample();await wait(1500)
    const [tt,nn]=await sample()
    log('title-static-cost',{ms:Math.round(tt-t),frames:nn-n,fps:round((nn-n)*1000/(tt-t))})
   }
   await act(title+a('sound'))
   await wait(540);await audio('cover')
   await act(title+a('prefs'))
   await shot('settings')
   await act(panel+a('quality/lite'))
   await act(panel+a('back'))
   await act('#start')
   await shown(o.flat?'.sheet-in.chart':'#mountain')
   await shot('start',520)
   if(extra&&o.flat)log('toast-overlap',await p.evaluate(()=>{
    const b=document.querySelector('#callout').getBoundingClientRect()
    return {targets:[...document.querySelectorAll('.listings button')].slice(0,6).map(el=>{
      const r=el.getBoundingClientRect()
      return [el.dataset.a,Math.round(100*Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))*Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top))/(r.height*r.width))]
     })}
   }))
   await audio('start')
   expect(o.denied?!(await saved()):(await saved())?.muted&&(await saved()).quality==='lite','mute + quality persisted')
   if(!o.flat)await drift('world')
  })

  if(extra){
   if(!o.flat)await run('sky',async()=>{
    await enter('tower','#rest '+a('sky'));await act('#rest '+a('sky'))
    await shot('sky-menu')
    const item=x=>command('data-sky',x)
    await act(item('track0'));await shot('sky-fly')
    if(o.touch){
     await tap(o.w*.6,o.h*.44)
     await act(item('pause'))
    }else{
     await key('ArrowRight',380);await key('Space',410);await key('Escape')
    }
    await shot('sky-pause');await audio('sky paused')
    await act(item('back'));await shown('#rest '+a('resume'))
    if(o.touch)await act('#rest '+a('resume'));else await key('Escape')
    expect(await visible('#stepbar '+a('chart')),'back after sky')
   })
   await run('no-mute',async()=>{
    await chart();await act(panel+a('prefs'));await act(panel+a('sound'))
    await wait(450);await audio('prefs enabled',false,840)
    await act(panel+a('chart'))
    for(let id of ['archery','show',...(!o.flat?['rest']:[])]){
     await enter(id,id==='archery'?'.cy-bow':id==='show'?'.wh-show':'#rest nav')
     if(id==='archery')await act(bow('pause'))
     await shot('loud-'+id)
     const names=await p.evaluate(()=>[...document.querySelectorAll('#play button,#rest button')].filter(e=>!!e.getClientRects().length).map(e=>e.getAttribute('aria-label')||e.innerText))
     log('sound-actions',{id,names})
     await wait(510);await audio(id+' enabled',false,1340)
     if(id==='rest')await act('#rest '+a('resume'))
     else if(id==='archery')await close('.bw-over '+bow('exit'),false)
     else await close('.wh-show '+a('return'))
    }
    await chart();await act(panel+a('prefs'));await act(panel+a('sound'))
    await wait(510);await audio('settings muted')
   })
   await run('shortcuts',async()=>{
    await chart()
    if(!o.touch){
     await key('Tab');await shot('map-first-tab')
     await key('Shift+Tab');await key('Shift+Tab')
     log('backwards',{focus:await focusState(panel+a('prefs'))})
    }
    await act(panel+a('prefs'));await act(panel+a('view'));await shot('hidden')
    if(!o.flat){
     if(o.touch)await act('#rest '+a('resume'));else await key('Escape')
    }
    await chart();await act(panel+a('back'));await shot('hud')
    if(o.flat){
     if(o.touch)await act('#stepbar '+a('fly'));else await key('Space')
     await shot('flat-after-jump')
    }
    await chart();await act(panel+a('prefs'));await act(panel+a('home'))
   })
   return
  }
  await run('numbers',async()=>{
   await enter('math','.d-math')
   await shot('math')
   await drift('math')
   if(o.touch)await act(d('number-1'));else await key('1')
   await wait(310)
   await shot('math-partial')
   if(!o.denied)expect((await saved())?.modes.math.drafts[0]?.values[3]===1,'partial math save')
   await close(d('exit'))
  })
  await run('export',async()=>{
   await chart();await act(panel+a('prefs'))
   const download=p.waitForEvent('download',{timeout:18000})
   await act(panel+a('export'))
   const f=await download
   backup=prefix+'/backup.json'
   await f.saveAs(backup)
   const text=readFileSync(backup,'utf8')
   log('backup',{bytes:text.length,start:text.slice(0,110)})
   expect(text.includes('drafts')&&text.includes('muted'),'export with progress')
   await act(panel+a('back'))
  })
  if(!o.denied){
   await run('resume',async()=>{
    await titleReady(true)
    await shot('resume-title')
    expect(await p.locator('#start').innerText()==='续游山海','resume title')
    await act('#start')
    await shown(o.flat?'.sheet-in.chart':'#mountain')
    await wait(430);await audio('reload')
    await enter('math','.d-math')
    await shot('resume-math')
    if(o.touch)await act(d('number-2'));else await key('2')
    await shown('.d-report');await shot('math-win')
    expect((await saved())?.modes.math.stars[0]===3,'resume and solve with 2')
    await act('.d-report '+d('close'));await close(d('exit'))
   })
  }
  if(o.denied||name==='small'||name==='keys'){
   await run('import',async()=>{
    await chart();await act(panel+a('prefs'))
    await act(panel+a('sound'))
    await wait(400);await audio('turned on',false,1150)
    const choose=p.waitForEvent('filechooser',{timeout:18000})
    await act(panel+a('import'))
    const file=await choose
    await file.setFiles(backup)
    await shown(panel+a('confirm'));await shot('confirm')
    await act(panel+a('confirm'))
    if(o.denied){
     await shot('no-storage')
     expect((await p.locator('#callout').innerText()).includes('无法写入存档')&&!(await saved()),'rejected unsaved import')
     await act(panel+a('back'))
    }else{
     await shown('#start:enabled')
     await act('#start');await shown(o.flat?'.sheet-in.chart':'#mountain')
     await wait(560);await audio('import')
     expect((await saved())?.modes.math.drafts[0]?.values[3]===1,'backup restored previous draft')
    }
   })
  }
  if(!o.denied){
   for(const id of ['li','shu'])await run(id,async()=>{
    await enter(id,'.d-'+id);await shot(id)
    if(o.touch&&o.flat){
     const b=await p.locator('.d-field').boundingBox()
     const n=id==='li'?4:3,step=(id==='li'?1126:1068)/(n*1280)
     const route=id==='li'?[2]:[0,3,4,1,2,5,8,7,6]
     for(let j of route){
      await tap(b.x+b.width*(.5+(j%n+.5-n/2)*step),b.y+b.height*(.5+(Math.floor(j/n)+.5-n/2)*step))
      await wait(70)
     }
    }else if(!o.touch){
     const route=id==='li'?['ArrowRight','Enter']:['ArrowRight','Enter','ArrowDown','Enter','ArrowRight','Enter','ArrowUp','Enter','ArrowRight','Enter','ArrowDown','Enter','ArrowDown','Enter','ArrowLeft','Enter','ArrowLeft','Enter']
     for(let k of route)await key(k)
    }else{
     await act(d('hint'));await shot(id+'-hint')
     await act(d('sound'));await wait(460);await audio(id+' on',false,880)
     await act(d('sound'));await wait(650);await audio(id+' off')
    }
    if(o.flat||!o.touch){
     await wait(1330)
     const won=await visible('.d-report')
     expect(won,'first puzzle '+id)
     await shot(id+'-end')
     if(won)await act('.d-report '+d('close'))
    }
    await close(d('exit'))
   })
  }
  if(!o.denied){
   await run('music',async()=>{
    await enter('music','.mu-space')
    await shot('music')
    const play=async()=>{
     if(!o.touch){for(const k of ['a','s','d','f'])await key(k,42)}
     else{
      const {width:w,height:h}=p.viewportSize()
      for(let k=0;k<4;k++){await tap(w*(.39+.064*k),h*(.49+.043*k));await wait(130)}
     }
    }
    await play();await audio('music strings')
    await shot('music-take')
    expect(await visible(mu('capture')),'four string input')
    await act(mu('audio'));await play()
    await audio('music on',false,670)
    await act(mu('audio'));await wait(640);await audio('music off')
    await act(mu('edit'))
    if(name==='rotate')await p.setViewportSize({width:740,height:360})
    await shot('music-edit')
    if(o.touch)await play()
    else{await key('a');await key('ArrowRight');await key('g')}
    await shot('music-notes')
    expect((await saved())?.modes.music.draft.notes.some(Boolean),'music draft written')
    if(o.touch)await act(mu('main'));else await key('Escape')
    await close(mu('back'))
   })
   await run('archery',async()=>{
    await enter('archery','.cy-bow')
    await shot('bow')
    if(o.touch){
     const {width:w,height:h}=p.viewportSize()
     await tap(w*.5,h*.433)
    }else await key('Space',510)
    await wait(1000)
    await shot('bow-shot')
    const score=await p.locator('.bw-score').innerText()
    expect(/余箭 8/.test(score),'first arrow',{score})
    await audio('bow')
    if(o.touch)await act(bow('pause'));else await key('Escape')
    await shown('.bw-over');await shot('bow-pause')
    if(!o.touch){
     const steps=[]
     for(let j=0;j<3;j++){await key('Tab');steps.push(await focusState('.bw-over button'))}
     expect(steps.every(s=>s.hit),'pause dialog traps focus',{steps})
     await shot('bow-pause-tabs')
     if(name==='flatkeys'&&!steps[2].hit&&steps[2].id==='map'){
      await key('Enter');await wait(180)
      log('background-activation',{title:await p.locator('.bw-over h3').innerText()})
      await shot('bow-behind')
      await key('Escape');await key('Escape')
     }
    }
    await close('.bw-over '+bow('exit'),false)
   })
   await run('ward',async()=>{
    await enter('ward','.wd-root')
    await shot('ward')
    if(o.touch)await act('[data-site="0"]')
    else await key('1')
    await shown('.wd-cards')
    await shot('ward-build')
    const build=await p.locator('[data-wd^="build-"]').first().getAttribute('data-wd')
    await act(wd(build))
    await wait(300)
    expect(!!(await saved())?.modes.ward.game.towers[0],'built tower')
    await act(wd('launch'));await wait(990)
    await shot('ward-run');await audio('ward')
    if(o.touch)await act('.wd-top '+wd('pause'));else await key('Space')
    await shown('.wd-cover');await shot('ward-pause')
    await act(wd('mute'));await wait(480);await audio('ward on',false,760)
    await act(wd('mute'));await wait(640);await audio('ward off')
    await close('.wd-cover '+wd('back'),false)
    expect((await saved())?.modes.ward.game.phase==='run','mid-wave save')
    await enter('ward','.wd-root')
    await shot('ward-return')
    expect(await visible('.wd-bottom '+wd('pause'))||await visible('.wd-cover'),'paused on return')
    if(await visible('.wd-cover'))await close('.wd-cover '+wd('back'),false)
    else await close('.wd-top '+wd('back'))
   })
   await run('show',async()=>{
    await enter('show','.wh-show')
    await shot('show')
    await audio('show')
    await drift('fireworks')
    await act('.wh-show '+a('jump3'))
    await act('.wh-show '+a('brush2'))
    if(o.touch){
     const {width:w,height:h}=p.viewportSize()
     await tap(w*.52,h*.38)
     expect((await saved())?.show.score.length===1,'firework touch')
    }else{
     const targets=await p.evaluate(()=>[...document.querySelectorAll('.wh-show button,.wh-show [tabindex]')].map(e=>e.dataset.a||e.tagName))
     log('keyboard-fireworks',{targets})
    }
    await shot('show-edited')
    await close('.wh-show '+a('return'))
   })
   await run('tree',async()=>{
    await enter('tree','.oakwrite')
    await shot('tree')
    if(o.touch)await act('.oakwrite textarea');else await reach('.oakwrite textarea')
    await p.keyboard.insertText('离线测试小纸条')
    if(o.touch)await p.setViewportSize({width:p.viewportSize().width,height:Math.min(322,p.viewportSize().height)})
    await shot('tree-short')
    await act('.oakwrite '+a('keep'))
    expect((await saved())?.wish==='离线测试小纸条','keyboard-height tree save')
    if(o.touch)await p.setViewportSize({width:o.w,height:o.h})
    await enter('tree','.oakwrite')
    await act('.oakwrite '+a('drift'))
    if(await visible('.oakwrite [data-confirm="1"]'))await act('.oakwrite '+a('drift'))
    await wait(1660)
    expect(!(await saved()).wish,'message released')
   })
   await run('dye',async()=>{
    await enter('dye','.tintBox')
    await shot('dye')
    await act('.tintBox '+a('apply'))
    expect(await visible('#mountain'),'dye return')
   })
   for(const place of ['rest','tower'])await run(place,async()=>{
    await chart()
    if(o.flat&&place==='tower'){
     expect(!await visible(go+a('direct/tower'))&&!(await saved())?.visited.includes('tower'),'3D flight omitted and never recorded')
     expect(await visible('.flatNote'),'plain map explains limitations')
     await act(panel+a('pin/east'))
     await act('.chartFocus '+a('hop/east'))
     await shown('.storyBox')
     expect(!!(await saved())?.found.east,'visited island in 2D')
     await act(panel+a('back'))
    }else{
     await act(go+a('direct/'+place))
     await shown('#rest '+a('resume'))
     if(place==='rest')await act('#rest '+a('breathe'))
     await shot(place)
     await drift(place)
     await audio(place)
     if(o.touch)await act('#rest '+a('resume'));else await key('Escape')
     expect(await visible('#stepbar '+a('chart')),'leave '+place)
    }
   })
   await run('map',async()=>{
    await chart();await act(panel+a('pin/li'));await shot('pin')
    if(o.flat){
     await act('.chartFocus '+a('direct/li'));await shown('.d-li')
     await shot('travel');await close(d('exit'))
    }else{
     await act('.chartFocus '+a('hop/li'));await shot('travel')
    }
    if(!o.touch&&!o.flat){
     await key('h');await shot('no-hud');await key('Escape')
     expect(await visible('#stepbar '+a('chart')),'restore HUD')
     await key('w',660);await key('Space',190);await shot('world-walk')
    }
    await chart();await act(panel+a('learn'));await shot('achievements')
    await act(panel+a('prefs'));await act(panel+a('home'));await shot('home')
    expect(await visible('#start'),'return to cover')
    await audio('home')
   })
  }
 }finally{
  log('done',{failures,nTap,nKey,uncaught,requests,shots:seq})
  await ctx.close();await browser.close()
 }
}
try{
 for(const name of select.length?select:Object.keys(profiles)){
  if(!profiles[name])throw Error('Unknown profile '+name)
  await journey(name,profiles[name])
 }
}finally{unlinkSync(file)}
