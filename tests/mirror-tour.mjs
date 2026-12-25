// Isolate the editor from game progression. Use real shaders and costume controls.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const out='tmp/mirror/'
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
 await p.waitForFunction(()=>editor.status().portraits>=4)
 await shot('initial');await fit()
 await hit('pack/0');await hit('preset/9');await hit('pack/2')
 await p.waitForFunction(()=>[...document.querySelectorAll('.mr-grid img')].every(im=>im.naturalWidth))
 await hit('animal/5');assert.equal((await status()).face.animal,5)
 await shot('dragon')
 await hit('pack/3');await hit('animal/17')
 await shot('panda');assert.equal((await status()).face.animal,17)
 await hit('undo');assert.equal((await status()).face.animal,5)
 await hit('animal/0');assert.equal((await status()).face.beard,3)
 assert.equal((await status()).face.animal,0)
 await hit('pack/1');await hit('preset/1');await hit('tab/2');await shot('eye')
 const iris=await status()
 await hit('pick/iris/4')
 await p.locator('[data-face=eyeHeight]').focus()
 await p.keyboard.press('ArrowLeft')
 assert.equal((await status()).face.eyeHeight,iris.face.eyeHeight-1)
 await hit('undo');assert.equal((await status()).face.eyeHeight,iris.face.eyeHeight)
 await hit('redo');assert.equal((await status()).face.eyeHeight,iris.face.eyeHeight-1)
 await hit('tab/3');await hit('angle/2');await shot('side')
 await hit('tab/5');await hit('pick/mark/4');await hit('light/2');await shot('paint')
 await hit('tab/6');await hit('light/1');await hit('pick/coif/3');await shot('hair')
 await hit('tab/7');await hit('store/0')
 const store=p.locator('.mr-confirm input')
 await store.fill('初夏 <b>')
 await hit('write/0');await shot('album')
 assert.equal((await status()).slots[0],'初夏 <b>')
 const save=await status()
 await hit('tab/0');await hit('random');await hit('tab/7');await hit('load/0')
 assert.deepEqual((await status()).face,save.face)
 await hit('tab/0');await hit('pack/1');await hit('preset/2');await hit('light/0')
 const compare=await at('compare').boundingBox()
 await p.mouse.move(compare.x+5,compare.y+5)
 await p.mouse.down();assert.equal((await status()).compare,true)
 await p.mouse.up();assert.equal((await status()).compare,false)
 const [file]=await Promise.all([p.waitForEvent('download'),hit('photo')])
 assert.match(file.suggestedFilename(),/\.png$/)
 await file.saveAs(out+'photo.png')
 await hit('exit');await hit('cancel')
 await p.evaluate(()=>window.fail=true)
 await hit('save');assert.ok(await status())
 assert.equal(await p.evaluate(()=>window.s.modes.visage),undefined)
 await p.evaluate(()=>window.fail=false)
 const final=await status()
 await hit('save')
 assert.equal(await status(),undefined)
 assert.deepEqual(await p.evaluate(()=>s.modes.visage.face),final.face)
 console.log('Editing, named slot, restore, undo/redo, comparison, photo and failed save OK')
 await p.waitForTimeout(120)
 await p.evaluate(()=>openPortrait())
 assert.deepEqual((await status()).face,final.face)
 for(const [w,h] of [[390,844],[568,320],[1024,768],[320,568],[768,1024],[844,390]]){
  await p.setViewportSize({width:w,height:h})
  await at('tab/0').tap();await shot(w+'-initial');await fit()
  await at('tab/6').tap();await shot(w+'-hair');await fit()
  await at('tab/2').tap();await shot(w+'-eye');await fit()
  console.log(w,h,'OK')
 }
 await hit('random');await p.keyboard.press('Escape');await hit('leave')
 assert.deepEqual(await p.evaluate(()=>s.modes.visage.face),final.face)
 assert.deepEqual(error,[])
 console.log('Touch, exit discard, reload OK')
}finally{await b.close()}
