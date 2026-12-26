// Real mouse/touch input. #qa only skips the prologue and lets us measure
// the rendered NPC in screen pixels. No injected progress or simulated time.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {castByCode} from '../src/cast.js'
import {person,tutors} from '../src/mentors.js'
import {residents} from '../src/siege-rules.js'

const version=JSON.parse(fs.readFileSync('package.json')).version
const file=process.env.DIALOGUE_HTML||'dist/剑气长城-v'+version+'.html'
const out='tmp/dialogue/verified/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const measurements=[]
try{
 for(const [device,width,height] of [['desktop',1440,900],['touch',390,844],['wide',844,390],['narrow',320,568]]){
  const touch=device!=='desktop',errors=[]
  const p=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:{width,height},
   reducedMotion:device==='narrow'?'reduce':'no-preference',deviceScaleFactor:1})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const hit=selector=>touch?p.locator(selector).first().tap():p.locator(selector).first().click()
  const a=value=>hit('[data-a="'+value+'"]:visible')
  const watch=value=>hit('[data-watch="'+value+'"]:visible')
  const close=()=>hit('.talkScene header [data-a=back]')
  const shot=label=>p.screenshot({path:out+device+'-'+label+'.jpg',quality:92})
  const check=async (id,label,letter=false)=>{
   const {name,code}=castByCode(person(id).code)
   const photo=p.locator('.talkPhoto img')
   await photo.waitFor()
   await photo.evaluate(el=>el.decode())
   if(!letter)await p.waitForFunction(id=>lens.world.fieldKit.home.getObjectByName('resident/'+id)?.visible,id)
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const state=await p.evaluate(({id,letter})=>{
    const pick=sel=>document.querySelector('.talkScene '+sel)
    const img=pick('img'),r=img.getBoundingClientRect(),pane=pick('.talkCopy')
    const inspect=pick('.mInspect')?.getBoundingClientRect()
    const head=pick('header').getBoundingClientRect()
    const name=pick('h2').getBoundingClientRect()
    const intersects=inspect&&inspect.left<name.right&&inspect.top<name.bottom
    let actor=0,x=0,y=0
    if(!letter){
     const w=lens.world,q=w.fieldKit.home.getObjectByName('resident/'+id).position
     const point=h=>w.projection(q.x,q.y+h,q.z)
     actor=Math.round(point(0).y-point(1.92).y)
     const mid=point(.98);x=Math.round(mid.x);y=Math.round(mid.y)
    }
    return {who:img.alt,name:pick('h2').textContent,natural:img.naturalWidth,
     photo:Math.round(r.width),actor,x,y,intersects:!!intersects,overflow:pane.scrollWidth-pane.clientWidth,
     left:head.left,right:head.right,scroll:pane.scrollHeight-pane.clientHeight,
     photoData:img.src.slice(img.src.indexOf(',')+1)}
   },{id,letter})
   const {photoData,...stats}=state
   measurements.push({device,label,id,...stats})
   assert.equal(state.name,name);assert.equal(state.who,name)
   assert(Buffer.from(photoData,'base64').equals(fs.readFileSync('cast/'+code+'.webp')),name+' wrong photo')
   assert(state.natural>=1000&&state.photo>=Math.min(width*.35,height*.65))
   assert(!state.overflow&&!state.intersects&&state.left>=0&&state.right<=width,JSON.stringify(stats))
   if(!letter){
    assert(state.actor>height*.09&&state.actor<height*.26,name+' dialogue framing')
    assert(state.x>0&&state.x<width&&state.y>0&&state.y<height)
   }
   await shot(label)
   return stats
  }
  try{
   await p.goto(pathToFileURL(file).href+'#qa')
   await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled)
   await p.evaluate(()=>Object.assign(lens.s,{quality:'lite',muted:true,started:true}))
   await a('start');await a('mentors')
   await a('audience/li');await check('li','teacher')
   await hit('[data-m-inspect]');await p.locator('#qyTheatre[open]').waitFor()
   await hit('[data-qy=back]');await p.locator('#qyTheatre').waitFor({state:'detached'})
   await hit('.mAudience header .mHome');await a('audience/music')
   const first=await check('music','music')
   if(!touch){
    await p.waitForTimeout(2600)
    const last=await check('music','steady')
    assert.equal(first.actor,last.actor);assert.equal(first.x,last.x);assert.equal(first.y,last.y)
   }
   await hit('[data-m-note="0"]');await hit('[data-m-note="1"]')
   await check('music','instruction')
   await a('audience/music-aide');await check('music-aide','pupil')
   await hit('[data-m-answer="1"]');await p.locator('.mHint').waitFor()
   for(const q of tutors.find(t=>t.id==='music').questions){
    await hit('[data-m-answer="'+q[2]+'"]')
    await hit('[data-m-next]')
   }
   await hit('[data-m-replay]');await close()
   await hit('.sqDial:visible')
   for(const [i,id] of ['plaza','music','forge','sword'].entries()){
    await watch('talk/'+i);await check(id,i===1?'seal':'seal-'+i)
    await watch('more');await check(id,i===0?'question':'question-'+i)
    await watch('reply/'+((residents[i].right+1)%3))
    await watch('reply/'+residents[i].right)
    await p.locator('.whaleReward:not(.wrBrief)').waitFor({state:'detached'})
    assert.equal(await p.evaluate(()=>lens.s.modes.siege.known),i+1)
    await watch(i===3?'back':'book')
   }
   for(const id of ['east','south','west','north','star']){
    await a('mentors');await a('mentors/isles');await a('audience/'+id)
    await check(id,'host-'+id)
    await a('meet/'+id);await check(id,id==='east'?'letter':'letter-'+id,true)
    await a('take/0');await a('revise');await a('take/1');await close()
   }
   assert.deepEqual(errors,[])
   console.log('PASS',device)
  }catch(e){await shot('problem');console.error(errors);throw e}
  finally{await p.close();fs.writeFileSync(out+'measurements.json',JSON.stringify(measurements,null,1))}
 }
}finally{await browser.close()}
