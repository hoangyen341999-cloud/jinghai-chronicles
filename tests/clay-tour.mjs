import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='tmp/clay/'
mkdirSync(out,{recursive:true})
const css=readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>readFileSync('src/'+x,'utf8')).join('\n')
const script=`
import {openClay} from './src/clay.js'
import {cleanFace} from './src/visage.js'
import {sculpt} from './src/visage-surface.js'
import * as T from 'three'
let face=cleanFace(),exit
const host=document.querySelector('.lyStudio')
const mesh=new T.Group(),artist=sculpt(mesh)
artist.setFace(face)
const plain=mesh.children[0].geometry.attributes.position.array.slice()
function open(){
 exit=openClay(host,face,{
  cancel(){exit();window.exited=true},
  apply(clay){
   face=cleanFace({...face,clay})
   artist.setFace(face)
   let num=0
   for(const [i,v] of mesh.children[0].geometry.attributes.position.array.entries())if(Math.abs(v-plain[i])>0.00005)num++
   window.result={raw:clay?.d.length,base:clay?.base,num}
   exit()
  }
 })
}
window.openWork=open;open()
`
const js=await build({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'},target:'es2020'})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const [w,h] of [[1440,850],[390,844],[568,320],[320,568],[768,1024]]){
  const errors=[]
  const phone=w<900,p=await b.newPage({viewport:{width:w,height:h},offline:true,isMobile:phone,hasTouch:phone})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>{console.log(e.stack.slice(0,820));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1500));errors.push(m.text().slice(0,145))}})
  await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="ocean"><div id="pilot" class="atRest"><div id="rest"><div class="lyStudio" style="position:absolute;inset:0"></div></div></div></div>')
  await p.addScriptTag({content:js.outputFiles[0].text})
  const click=async key=>phone?p.tap('[data-clay='+key+']'):p.click('[data-clay='+key+']')
  const snap=async k=>{await p.waitForTimeout(140);await p.screenshot({path:out+w+'-'+k+'.jpg',quality:93})}
  await snap('start')
  await click('egg');await snap('egg')
  const box=await p.locator('.cyCanvas').boundingBox()
  const cx=box.x+box.width*.5,cy=box.y+box.height*.43
  const draw=async x=>{if(phone)return p.touchscreen.tap(x,cy);await p.mouse.move(x,cy);await p.mouse.down();await p.mouse.move(x,cy+42,{steps:6});await p.mouse.up()}
  await draw(cx);await draw(cx+box.height*.053)
  await snap('stroke')
  await click('carve');await draw(cx+box.height*.088)
  await click('smooth');await draw(cx+box.height*.09)
  await click('undo');await click('redo')
  await click('pair');await click('three')
  await click('move')
  await p.mouse.move(cx,cy+28);await p.mouse.down();await p.mouse.move(cx+24,cy+5,{steps:5});await p.mouse.up()
  await p.locator('[data-clay-range=base]').evaluate(el=>{el.value=79;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})
  await snap('clay')
  await click('preview');await snap('paint')
  await click('apply')
  const result=await p.evaluate(()=>window.result)
  console.log(w,h,result)
  assert.ok(result.raw>100&&result.base===79&&result.num>2000)
  await p.evaluate(()=>openWork());await click('plus');await click('side')
  await snap('loaded')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>window.exited),true)
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await b.close()}
