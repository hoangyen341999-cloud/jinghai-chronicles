// Isolate the editor from game progression. Use real shaders and costume controls.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const out='tmp/reg/'
mkdirSync(out,{recursive:true})
const script=await build({
 stdin:{contents:`import {mirror} from './src/mirror.js'
 import {fresh} from './src/memory.js'
 window.s=fresh()
 window.openPortrait=()=>{
  const t=performance.now()
  let stamp=t
  window.editor=mirror(document.querySelector('#rest'),s,{
   save(){return !window.fail},exit(){window.editor.stop();window.editor=null},sfx(){}
  })
  function frame(time){
   if(!window.editor)return
   window.editor(Math.max(0,(time-stamp)/1000))
   stamp=time
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }`,resolveDir:process.cwd()},
 bundle:true,write:false,target:'es2020',minify:true,loader:{'.webp':'dataurl'}
})
const css=readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>readFileSync('src/'+x,'utf8')).join('\n')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:1390,height:852},locale:'zh-CN',offline:true,hasTouch:true})
 // Keep the head and eyelids still for side-by-side comparisons of the rigs.
 await p.emulateMedia({reducedMotion:'reduce'})
 const error=[]
 p.on('pageerror',e=>{error.push(e.message);console.error(e.message.slice(0,180))})
 p.on('console',e=>{if(e.type()==='error'){error.push(e.text().slice(0,260));console.error(error.at(-1))}})
 const shot=async name=>{await p.waitForTimeout(510);await p.screenshot({path:out+name+'.jpg',quality:93})}
 const at=id=>p.locator('[data-mr="'+id+'"]')
 const hit=id=>at(id).click()
 const status=()=>p.evaluate(()=>editor?.status())
 const fit=async()=>{
  const dims=await p.evaluate(()=>[...document.querySelectorAll('.mr-work,.mr-stage,.mr-paper,.mr-nav,.mr-content,.mr-tabs,.mr-head,.mr-footer')].map(el=>{
   const {x,width}=el.getBoundingClientRect(),r=el.closest('.mr-stage,.mr-paper,.mr-work').getBoundingClientRect()
   return {id:el.className,left:Math.round(x-r.x),right:Math.round(r.right-x-width),overflow:el.scrollWidth-el.clientWidth}
  }))
  for(const {id,left,right,overflow} of dims)assert.ok(Math.min(left,right)>=(id==='mr-content'?-7:-1)&&overflow<=2,JSON.stringify({id,left,right,overflow}))
 }
 p.setDefaultTimeout(14000)
 await p.setContent('<body><div id="ocean"><div id="pilot" class="atRest"><div id="rest"></div></div></div></body>')
 await p.addStyleTag({content:css})
 await p.addScriptTag({content:script.outputFiles[0].text})
 await p.evaluate(()=>openPortrait())
 const wait=()=>p.waitForFunction(()=>[...document.querySelectorAll('.mr-grid img')].every(im=>im.naturalWidth))
 await wait();await shot('men');await fit()
 await hit('pack/5');await wait();await shot('women')
 for(const i of [8,9,10,11,12,13,14,15,0,1,2,3,4,5,6,7]){
  if(i===0)await hit('pack/4')
  await hit('region/'+i)
  const q=await status();assert.equal(q.face.body.gender,+(i>7))
  await p.waitForTimeout(240)
  await p.screenshot({path:out+i+'.jpg',quality:94,clip:{x:167,y:70,width:550,height:711}})
 }
 await hit('region/0')
 const daylight=(await status()).face
 await hit('angle/1');await shot('manAngle')
 await hit('angle/2');await shot('manProfile')
 await hit('angle/0')
 for(const [i,label] of [[1,'sunset'],[2,'moonlight'],[0,'daylight']]){
  await hit('light/'+i)
  await shot(label)
  assert.deepEqual((await status()).face,daylight)
 }
 await hit('pack/5');await hit('region/9')
 await hit('angle/1');await shot('girlAngle')
 await hit('angle/2');await shot('girlProfile')
 await hit('angle/0');await hit('pack/2');await hit('animal/5');assert.equal((await status()).face.animal,5)
 await hit('animal/0');assert.equal((await status()).pack,5)
 await hit('tab/7');await hit('store/1');await hit('write/1')
 await hit('tab/0');await hit('pack/4');await hit('region/6')
 await hit('undo');assert.equal((await status()).pack,5)
 await hit('redo');assert.equal((await status()).pack,4)
 await hit('tab/7');await hit('load/1')
 const saved=await status()
 await hit('save');await p.evaluate(()=>openPortrait())
 assert.deepEqual((await status()).face,saved.face)
 await wait()
 for(const [w,h] of [[390,844],[320,568],[568,320],[844,390],[768,1024]]){
  await p.setViewportSize({width:w,height:h})
  await at('pack/4').tap();await at('region/0').tap()
  await at('pack/5').tap();await at('region/11').tap()
  await wait();await shot('size'+w);await fit()
  assert.equal((await status()).face.body.gender,1)
 }
 assert.deepEqual(error,[])
 console.log('Regional portraits · 16 templates, role gender, album, save, undo/redo, animal restore and mobile sizes OK')
}finally{await b.close()}
