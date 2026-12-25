// Local, headless browser exercise for 御. Add WARD_SHOTS=1 to save key frames.
import {chromium} from 'playwright'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const script=buildSync({stdin:{contents:`
import {mount} from './src/ward.js'
import {icon} from './src/mark.js'
let last
window.reports=[];window.discovered=[];window.progress={}
window.runAgain=()=>{
 const ctx={
   progress:window.progress,icon,seed:74163,level:1,muted:false,color:'#ff3e14',
   save(){},toggleMute(){this.muted=!this.muted},exit(){last?.();last=null},sfx(){},toast(){},
   discover(k){discovered.push(k);return true},
   complete(r){reports.push(r);return {xp:72,level:2,up:true}}
 }
 last=mount(document.getElementById('host'),ctx)
}
window.runAgain()
`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,target:'es2020'}).outputFiles[0].text
const css=readFileSync('src/ward.css','utf8')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
async function test(width,height,phone=false,mode=''){
 const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
 p.setDefaultTimeout(4000)
 p.on('pageerror',e=>{errors.push(e);console.log(e.message,e.stack.slice(0,200))})
 await p.setContent('<!doctype html><html lang=zh-CN><meta name=viewport content="width=device-width,initial-scale=1"><style>body,#host{position:absolute;inset:0;margin:0;overflow:hidden}:root{--serif:"Songti SC","STSong",serif;--sans:"PingFang SC",sans-serif}'+css+'</style><div id=host></div></html>')
 if(mode==='cpu')await p.evaluate(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...rest){if(kind==='webgl2')return null;return old.call(this,kind,...rest)}})
 await p.addScriptTag({content:script})
 const wait=n=>p.waitForTimeout(n)
 const shot=async name=>{
  await wait(240)
  if(process.env.WARD_SHOTS)await p.screenshot({path:'tmp/ward-'+mode+name+width+'.jpg',quality:93})
 }
 const target=async key=>{
  let el=p.locator(Number.isInteger(key)?'[data-site="'+key+'"]':'[data-wd="'+key+'"]').first()
  if(phone)await el.tap();else await el.click()
 }
 const action=async fn=>p.evaluate(fn)
 const check=async()=>{const issues=await p.evaluate(()=>[...document.querySelectorAll('.wd-top button,.wd-bottom button,.wd-status,.wd-slot,.wd-modal button')].filter(el=>el.getClientRects().length).map(el=>[el,el.getBoundingClientRect()]).filter(([el,r])=>r.left<-.1||r.right>innerWidth+.1||r.width>0&&el.scrollWidth>el.clientWidth+8).map(([el])=>[el.textContent,el.tagName,el.className]));if(issues.length)console.log('Overflow',width,issues)}
 await shot('open')
 await check()
 await target(3);await shot('pad');await check()
 await target('build-frost')
 assert.equal(await action(()=>progress.game.gold),64)
 await target(3);await shot('upgrade');await check()
 await target('sell');await target('sell')
 assert.equal(await action(()=>progress.game.gold),116)
 await target(3);await target('build-fire');await target('maps');await shot('menu');await check()
 await target('map-1');await target('mode-1');await target('shuffle');await target('new');await target('yes')
 await shot('autumn');await check()
 await target('maps');await target('map-2');await target('mode-2');await target('new')
 await shot('night');await check()
 await target('intel');await target('numbers')
 assert.equal(await p.locator('.wd-slot em:visible').count(),10)
 if(!phone&&mode!=='cpu'){
  const coords=()=>p.locator('[data-site="7"]').boundingBox()
  const old=await coords()
  await p.mouse.move(width*.5,height*.5);await p.mouse.down()
  await p.mouse.move(width*.63,height*.39,{steps:7});await p.mouse.up()
  await shot('orbit')
  const adjusted=await coords()
  assert.ok(Math.hypot(old.x-adjusted.x,old.y-adjusted.y)>10,'camera rotation')
  await target('pause');await target('center')
  const again=await coords()
  assert.ok(Math.hypot(old.x-again.x,old.y-again.y)<.3,'camera recenter')
 }
 await target(3);await target('build-frost')
 await target('speed')
 await target('launch');await wait(780);await target('cast');await shot('aim')
 if(phone)await p.touchscreen.tap(width*.5,height*.46)
 else await p.mouse.click(width*.5,height*.46)
 await shot('empty')
 assert.match(await p.locator('.wd-brief').innerText(),/没打中.*重试/)
 assert.match(await p.locator('[data-wd="cast"]').innerText(),/取消落雷/)
 assert.equal(await action(()=>progress.game.charge),1)
 assert.equal(await action(()=>progress.topWave),0)
 await p.keyboard.press('r')
 await wait(100)
 assert.match(await p.locator('[data-wd="cast"]').innerText(),/蓄力/)
 await wait(420)
 await target('pause');await shot('pause')
 await target('resume');await wait(290)
 await target('back')
 await action(()=>runAgain())
 assert.ok(await action(()=>document.querySelector('[data-wd=resume]')))
 await target('resume')
 await target('back')
 await p.close();console.log('ward controls and save',width,height,mode,'OK')
}
try{
 const sizes=process.env.WARD_SIZES||'1440x900 390x844 812x375 320x568'
 for(const item of sizes.split(' ')){
  const [width,height]=item.split('x').map(Number);await test(width,height,width<950,process.env.WARD_MODE||'')
 }
 assert.equal(errors.length,0)
}finally{await browser.close()}
