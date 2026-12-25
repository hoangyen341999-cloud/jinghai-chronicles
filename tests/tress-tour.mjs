import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='tmp/tress/'
fs.mkdirSync(dir,{recursive:true})
const code=`import {openTress} from './src/tress.js'
import {facePresets} from './src/visage.js'
const host=document.querySelector('.lyStudio')
window.cancelled=0
window.start=(i=6)=>window.cleanup=openTress(host,window.saved||facePresets[i].face,{
 apply(f){window.saved=f;window.cleanup()},cancel(){window.cancelled++;window.cleanup()}
})
window.start()
`
const css=fs.readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>fs.readFileSync('src/'+x,'utf8')).join('\n')
const bundle=(await build({stdin:{contents:code,resolveDir:process.cwd()},write:false,loader:{'.webp':'dataurl'},bundle:true,target:'es2020'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1380,height:856},hasTouch:true,deviceScaleFactor:1,offline:true})
 p.setDefaultTimeout(5000)
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,550))}})
 p.on('pageerror',e=>{console.log(e.stack.slice(0,450));errors.push(e.message)})
 await p.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style><main id="ocean"><div id="pilot" class="atRest"><div id="rest"><section class="lyStudio"></section></div></div></main>`)
 await p.addScriptTag({content:bundle})
 const wait=ms=>p.waitForTimeout(ms)
 const snap=async id=>{await wait(440);await p.screenshot({path:dir+id+'.jpg',quality:94})}
 const click=id=>p.click('[data-tr="'+id+'"]')
 const slide=(key,x)=>p.evaluate(([k,v])=>{
  const a=document.querySelector('input[data-range='+k+']')
  a.value=v;a.dispatchEvent(new Event('input',{bubbles:true}));a.dispatchEvent(new Event('change',{bubbles:true}))
 },[key,x])
 await p.waitForSelector('.tr-room')
 await snap('start')
 await click('dye/6')
 await slide('length',91)
 await slide('density',80)
 await slide('stiff',12)
 await click('angle/2');await wait(300);await snap('back')
 for(let i=0;i<5;i++){await click('style/'+i);await snap('style'+i)}
 await click('style/0')
 await click('angle/2')
 await click('cut')
 await wait(520)
 await snap('scissors')
 const box=await p.locator('.tr-sky canvas').boundingBox()
 await p.mouse.move(box.width*.37,box.height*.545)
 await p.mouse.down()
 await p.mouse.move(box.width*.63,box.height*.545,{steps:28})
 await p.mouse.up()
 await snap('cut')
 const done=()=>p.textContent('.tr-done')
 console.log('Scissors',await done())
 assert.match(await done(),/已修剪/)
 await click('undo')
 assert.doesNotMatch(await done(),/已修剪/)
 await click('redo')
 assert.match(await done(),/已修剪/)
 await click('restore')
 await click('zone/0');await click('sym');await click('snip')
 assert.match(await done(),/12 \/ 30/)
 await click('apply')
 const saved=await p.evaluate(()=>window.saved)
 assert.equal(saved.tress.trim[11],84)
 await p.evaluate(()=>window.start())
 const check=async(w,h)=>{
  await p.setViewportSize({width:w,height:h});await snap('screen'+w)
  const report=await p.evaluate(()=>[...document.querySelectorAll('.tr-room,.tr-paper,.tr-scroll,.tr-styles,.tr-hues,.tr-tools,button')].filter(n=>n.scrollWidth>n.clientWidth+2).map(e=>[e.className,e.dataset.tr,e.clientWidth,e.scrollWidth]))
  console.log(w,report)
 }
 for(const [w,h] of [[390,844],[320,636],[568,320],[844,390],[960,650]])await check(w,h)
 await p.setViewportSize({width:390,height:844})
 await p.tap('[data-tr="zone/3"]');await p.tap('[data-tr="snip"]')
 await p.tap('[data-tr="apply"]')
 assert.equal(await p.evaluate(()=>window.saved.tress.trim[18]),84)
 await p.evaluate(()=>window.start());await p.keyboard.press('Escape')
 assert.equal(await p.evaluate(()=>window.cancelled),1)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
