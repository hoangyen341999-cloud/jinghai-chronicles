// Runs entirely offline. Expose projection coordinates only in this ephemeral
// bundle, and exercise the real overlay with mouse, touch and keyboard input.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readFileSync,readdirSync} from 'node:fs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {phrase} from '../src/muse-orchestra.js'
import {keys,countVoice} from '../src/muse-score.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
 import {mount} from './src/muse.js'
 import {icon} from './src/mark.js'
 window.done=[]
 window.found=[]
 const progress=window.satchel={saved:[{name:'旧曲',beat:84,notes:[1,32,1<<21,...Array(13).fill(0)]}]}
 const ctx={progress,seed:39,icon,muted:false,save(){return true},complete(o){done.push(o);return {}},
 discover(k){found.push(k);return true},toggleMute(){ctx.muted=!ctx.muted},exit(){dispose()}}
 let dispose
 window.run=()=>{dispose=mount(document.getElementById('game'),ctx)}
 run()
`},bundle:true,write:false,loader:{'.webp':'dataurl'},plugins:[{name:'stage-projection',setup(builder){
 builder.onLoad({filter:/\/muse\.js$/},({path})=>({contents:readFileSync(path,'utf8')
 .replace('const stage=theater(root)','const stage=window.board=theater(root)')
 .replace('sound=player(ctx)','sound=window.player=player(ctx)')}))
}}]})
const css=readdirSync('src').filter(s=>s.endsWith('.css')).sort().map(f=>readFileSync('src/'+f,'utf8')).join('\n')
const fallback=process.env.MUSE_GL==='no'
const browser=await chromium.launch({channel:'chrome',args:[fallback?'--disable-webgl':'--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
try{
 for(const [width,height] of [[1280,800],[390,844],[568,320],[320,568]]){
  if(process.argv.length>2&&!process.argv.slice(2).includes(String(width)))continue
  const touch=width<640
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#game{position:absolute;inset:0}'+css+'</style><main id="game"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
  assert.equal(await page.evaluate(()=>board.stage),!fallback)
  await page.evaluate(()=>{
   window.trace=[]
   window.addEventListener('pointerdown',e=>{
    const {clientX:x,clientY:y,target}=e
    trace.push([target.dataset.muse||target.className?.baseVal||String(target.className),board.project(x,y).k])
    if(trace.length>14)trace.shift()
   },true)
  })
  const el=id=>page.locator('[data-muse="'+id+'"]:visible').last()
  const click=async id=>touch?el(id).tap():el(id).click()
  const mark=async (k,badge=false)=>page.evaluate(([k,badge])=>{
    const p=board.point(k,.52),q=badge&&p.badge||p
    return [q.x,q.y,board.project(q.x,q.y).k]
  },[k,badge])
  const hit=async(k,badge=false)=>{
   const [x,y,j]=await mark(k,badge)
   assert.equal(j,k)
   if(touch)await page.touchscreen.tap(x,y)
   else await page.mouse.click(x,y)
  }
  for(let v=0;v<5;v++){
   await click('part-'+v)
   assert.equal(await page.evaluate(()=>satchel.soloVoice),v)
   await click('study')
   assert.ok((await page.locator('.mu-proof').first().innerText()).length>4)
   await click('guided')
   await click('again')
   const seq=phrase(v)
   const bounds=await page.locator('.mu-phrase').boundingBox()
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width,'phrase extends off screen '+width+' '+v+' '+JSON.stringify(bounds))
   for(const k of v===4?[1,3,5]:[0,1,2,3,4,5,6]){
    for(const badge of [false,true]){
     const [x,y,j]=await mark(k,badge)
     assert.equal(k,j,'wrong projected target '+[width,v,k,badge,x,y,j])
     assert.ok(x>0&&x<width&&y>0&&y<height)
    }
   }
   for(let i=0;i<seq.length;i++)await hit(seq[i],i%2)
   if(!await el('following').isVisible()){
    const state=await page.evaluate(()=>({copy:document.querySelector('.mu-label').textContent,lessons:satchel.lessons,trace}))
    throw Error(JSON.stringify({width,v,seq,state}))
   }
   assert.equal(await page.evaluate(v=>satchel.lessons[v],v),1)
   await click('retire')
  }
  assert.equal(await page.evaluate(()=>done.length),5)
  assert.ok(await page.evaluate(()=>found.includes('music-hall')))
  await click('study');await click('listening');await click('again')
  await page.keyboard.press('j');await page.keyboard.press('j')
  assert.equal(await page.locator('.mu-now').textContent(),'左')
  for(let n of phrase(4))await page.keyboard.press(keys[n].toLowerCase())
  await el('following').waitFor()
  assert.equal(await page.evaluate(()=>satchel.lessons[4]),2)
  await click('retire')
  await page.evaluate(()=>{
   window.strikes=[]
   const before=player.strike
   player.strike=(...parts)=>{strikes.push(parts.slice(0,2));return before(...parts)}
  })
  await page.keyboard.press('4')
  const [x0,y0]=await mark(0),[x3,y3]=await mark(3)
  await page.mouse.move(x0,y0);await page.mouse.down()
  await page.mouse.move(x3,y3)
  await page.waitForTimeout(740)
  await page.mouse.up()
  assert.ok((await page.evaluate(()=>strikes.filter(([v,n])=>v===3&&n===3))).length>=2)
  await click('part-4')
  await hit(3)
  await click('capture');await click('take')
  const data=await page.evaluate(()=>satchel.draft.notes)
  assert.ok(countVoice(data,3)>=4&&countVoice(data,4)===1)
  await click('kit');await click('drum-4')
  assert.equal(countVoice(await page.evaluate(()=>satchel.draft.notes),4),1)
  assert.equal(await page.evaluate(()=>satchel.saved[0].name),'旧曲')
  await click('main');await click('back')
  await page.evaluate(()=>run())
  assert.deepEqual(await page.evaluate(()=>satchel.lessons),[1,1,1,1,2])
  console.log(width,height,'five courses, hidden cue recovery, sweep, tremolo, live percussion, legacy score, reload passed')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
