// Exercise the real game offline. Include the sixty existing chapters as entry
// points, and make sure the new encounters leave the four-seal quest playable.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {tutors,hosts} from '../src/mentors.js'
const version=JSON.parse(fs.readFileSync('package.json')).version
const mobile=process.argv.includes('--mobile')
const file=process.env.MENTOR_HTML||'dist/剑气长城-v'+version+'.html'
const out='tmp/mentor-tests/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:816},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,370))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,180));console.log(m.text().slice(0,180))}})
 const cdp=await page.context().newCDPSession(page)
 const t=Date.now()
 await page.clock.install({time:new Date(t)})
 await page.clock.pauseAt(new Date(t+510))
 const tick=async(n=1,ms=115)=>{while(n-->0)await page.clock.fastForward(ms)}
 const click=async (action,key='a')=>{
  await page.evaluate(([action,key])=>{
   const buttons=Array.from(document.querySelectorAll('[data-'+key+']'))
   const button=buttons.find(a=>a.getAttribute('data-'+key)===action&&a.offsetWidth&&!a.disabled&&!a.closest('[inert]'))
   if(!button)throw Error('Missing '+key+' '+action+' in '+[lens.mode,lens.modal,lens.idle].join(','))
   button.click()
  },[action,key])
  await tick()
 }
 const shot=async name=>{
  await tick(2)
  await page.evaluate(()=>document.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).forEach(a=>a.finish()))
  const buf=Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,fromSurface:true})).data,'base64')
  fs.writeFileSync(out+(mobile?'m-':'')+name+'.jpg',buf)
  console.log(name,await page.evaluate(()=>[lens.modal,lens.idle,lens.mode]))
 }
 await page.goto(pathToFileURL(file).href+'#qa')
 await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:75,timeout:22000})
 await page.evaluate(()=>Object.assign(lens.s,{quality:'lite',muted:true,started:true}))
 await click('start');await tick(3);await shot('hud')
 assert(await page.evaluate(()=>!!lens.world))
 await click('mentors');await shot('directory')
 assert.equal(await page.locator('.mSchools .mVisit').count(),12)
 await click('audience/music');await shot('music')
 await click('0','m-note')
 assert.match(await page.locator('.mLeaf small').textContent(),/第一关/)
 await click('1','m-note')
 assert.match(await page.locator('.mLeaf small').textContent(),/第二关/)
 await shot('instruction')
 await click('-1','m-note')
 await click('','m-inspect')
 assert(await page.evaluate(()=>document.querySelector('#qyTheatre')?.open))
 await click('back','qy')
 assert.equal(await page.evaluate(()=>lens.modal),'audience')
 await click('audience/music-aide');await shot('pupil')
 await click('1','m-answer')
 assert.equal(await page.locator('.mHint').count(),1)
 for(const q of tutors[1].questions){
  await click(''+q[2],'m-answer')
  await click('','m-next')
 }
 await shot('correct')
 assert.equal(await page.evaluate(()=>lens.s.modes.mentors.answers.music),7)
 await click('audience/music');await click('seal/1')
 assert.equal(await page.evaluate(()=>lens.siege.person),1)
 await page.keyboard.press('Escape');await tick()
 assert.equal(await page.evaluate(()=>lens.siege.person),-1)
 await page.keyboard.press('u');await tick()
 await click('mentors/isles');await shot('hosts')
 assert.equal(await page.locator('.mOutposts .mVisit').count(),hosts.length)
 await click('audience/east');await shot('east');await click('meet/east')
 assert.equal(await page.evaluate(()=>lens.modal),'meet')
 await click('back');await tick();await shot('island')
 await click('mentors');await click('audience/ward');await shot('teacher')
 await click('back');await tick();await shot('campus')
 await click('mentors');await click('audience/ward');await click('chapters/ward')
 assert.equal(await page.evaluate(()=>lens.mode),'ward')
 await shot('chapters')
 if(!mobile){
  await page.evaluate(()=>lens.exit())
  await tick(2)
  for(const q of [...hosts,...tutors.map(q=>({id:q.id+'-aide'}))]){
   await page.evaluate(id=>lens.open('audience',id),q.id)
   await page.waitForFunction(()=>!lens.world.defense.academy.loading,null,{polling:40,timeout:10000})
   await tick()
   const stat=await page.evaluate(id=>{
    const w=lens.world
    return {vis:w.fieldKit.home.getObjectByName('resident/'+id)?.visible,
     active:w.fieldKit.home.children.filter(a=>a.name.startsWith('resident/')).length,
     floor:w.p.y}
   },q.id)
   assert(stat.vis&&stat.active<=2&&stat.floor>.3,q.id+': '+JSON.stringify(stat))
   if(['plaza','sword','forge','ski','shu','cloud','tower','he','rest','tree','show','math-aide'].includes(q.id))await shot(q.id)
  }
  assert.equal(await page.evaluate(()=>Object.keys(lens.s.modes.mentors.seen).length),hosts.length+tutors.length)
  assert(await page.evaluate(()=>!!lens.s.found['mentors/hosts']&&!!lens.s.found['mentors/masters']))
 }
 await page.reload()
 await page.waitForFunction(()=>!!window.lens,null,{polling:70})
 assert.equal(await page.evaluate(()=>lens.s.modes.mentors.answers.music),7)
 assert.deepEqual(errors,[])
 console.log('PASS',mobile?'mobile':'desktop')
}finally{await browser.close()}
