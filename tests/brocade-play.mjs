// Usage: node tests/brocade-play.mjs [path/to/offline-build.html]
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {readBook} from '../src/haven.js'
import {school,pigment,islands} from '../src/atlas.js'
const address=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa'
const dir='tmp/cloth/'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 for(const [width,height] of [[1440,960],[390,844],[320,568],[568,320]]){
  const mobile=width<1000
  const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:true})
  p.setDefaultTimeout(16000)
  p.on('pageerror',e=>errors.push(e.stack.slice(0,300)))
  const el=(id,k='a')=>p.locator('[data-'+k+'="'+id+'"]:visible:not([inert] *)').first()
  const hit=(id,k)=>mobile?el(id,k).tap():el(id,k).click()
  const tab=id=>hit(id,'tab'),option=id=>hit(id,'option')
  const shot=async name=>{
   await p.waitForTimeout(340)
   await p.screenshot({path:dir+width+'-'+name+'.jpg',quality:94})
   assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.bro-tools,.bro-right,.bro-foot')].some(n=>n.scrollWidth>n.clientWidth+1)),false)
  }
  const current=()=>p.evaluate(()=>({cape:lens.s.cape,color:lens.s.color}))
  const enter=async()=>{await hit('chart');await hit('direct/dye')}
  const color=async value=>{
   await p.locator('.bro-hue input[type=color]').evaluate((n,v)=>{n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))},value)
  }
  // Mobile paths use touch events, the desktop case exercises pointer capture with a mouse.
  const cdp=await p.context().newCDPSession(p)
  const drag=async (selector,points)=>{
   const target=p.locator(selector)
   await target.scrollIntoViewIfNeeded()
   const rect=await target.boundingBox()
   for(const [i,[u,v]] of points.entries()){
    const x=rect.x+rect.width*u,y=rect.y+rect.height*v
    if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]})
    else{await p.mouse.move(x,y);if(!i)await p.mouse.down()}
   }
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await p.mouse.up()
  }
  try{
   await p.goto(address);await hit('start');await hit('stop')
   await enter();await shot('welcome')
   await hit('1');await hit('2','b')
   await p.locator('#proportion').press('ArrowRight')
   assert.equal(await p.locator('#proportion').inputValue(),'41')
   await drag('.bro-spectrum',[[.26,.38],[.54,.8]])
   const base=await p.locator('.bro-hue input[type=color]').inputValue()
   await tab('mark');await option('peaks');await hit('#ffda82','silk')
   assert.equal(await p.locator('.bro-hue input[type=color]').inputValue(),'#ffda82')
   await color('#ffd370');await shot('peaks')
   await option('free')
   const pad='.bro-draw canvas'
   await drag(pad,[[.14,.85],[.5,.08],[.85,.85]])
   await drag(pad,[[.08,.55],[.91,.55]])
   await hit('clear','ink')
   await hit('redo','ink');await hit('redo','ink')
   await hit('undo','ink');await hit('redo','ink');await shot('logo')
   await tab('hem');await option('key');await color('#68f6da')
   await option('free')
   await drag(pad,[[.08,.55],[.38,.09],[.62,.78],[.91,.3]])
   await shot('border')
   await tab('cut');await option('split');await option('free')
   await drag('.bro-tailor',[[.5,.9],[.5,.34]])
   await shot('tailor')
   await hit('apply')
   const design=await current()
   assert.equal(design.color,base)
   assert.equal(design.cape.thread,'#ffd370')
   assert.equal(design.cape.trim,'#68f6da')
   assert.equal(design.cape.mark,'free')
   assert.equal(design.cape.badge.length,2)
   assert.equal(design.cape.edge.length,1)
   assert.ok(Math.abs(design.cape.lengths[4]-74)<3)
   const exported=await p.evaluate(()=>JSON.stringify({format:'沧澜书院 2',bag:lens.s}))
   assert.deepEqual(readBook(exported).cape,design.cape)
   await p.reload()
   await p.waitForFunction(()=>!!window.lens?.s)
   assert.deepEqual(await current(),design)
   await hit('start')
   if(await el('stop').isVisible())await hit('stop')
   await enter()
   await tab('cut');await option('short')
   await p.locator('.bro-foot [data-reset]').click()
   assert.equal(await el('free','option').getAttribute('aria-pressed'),'true')
   await tab('mark');await option('plum')
   await p.locator('.dye header button').click()
   assert.deepEqual(await current(),design)
   if(!mobile){
    await hit('portrait');await hit('pcolor/1')
    await p.waitForTimeout(1900);await shot('avatar-free');await hit('resume')
    await p.evaluate(([places,studies])=>{
     for(const id of places)lens.s.found[id]={}
     for(const id of studies)lens.s.milestones[id]={xp:1300,best:{}}
    },[[...pigment,...islands].map(p=>p.id),school.map(q=>q.id)])
    await enter()
    await hit('0','set');await shot('master')
    await tab('mark')
    for(const k of ['whale','sword','plum','lotus','peaks','none','lotus'])await option(k)
    await tab('hem')
    for(const k of ['wave','petal','scale','star','none','key'])await option(k)
    await tab('cut')
    for(const k of ['round','cloud','fang','split'])await option(k)
    await shot('lotus')
    await hit('apply')
    await hit('portrait');await hit('pcolor/2')
    await p.waitForTimeout(1800);await shot('avatar-lotus');await hit('resume')
    await enter()
    await p.getByRole('button',{name:'底色 鲸蓝'}).click()
    await p.getByRole('button',{name:'叠色 霜白'}).click()
   }else await enter()
   await hit('showcase')
   await p.waitForFunction(()=>lens.mode==='show')
   if(!mobile)await shot('festival')
   console.log(width+' × '+height+' • drawing, fitting, cancel, reload, festival passed')
  }catch(e){
   await p.screenshot({path:dir+width+'-error.png'})
   console.error(errors)
   throw e
  }finally{await p.close()}
 }
}finally{await b.close()}
assert.deepEqual(errors,[])
