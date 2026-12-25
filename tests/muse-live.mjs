import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {scoreFor,repertoire,keys} from '../src/muse-score.js'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
const fx=buildSync({stdin:{contents:`
 import {mount} from './src/muse.js'
 import {icon} from './src/mark.js'
 let destroy
 const ctx=window.ctx={progress:{},seed:82,color:'#f49780',muted:false,icon,
  complete(o){window.done=o;return {xp:8}},discover(k){seen.add(k);return true},toggleMute(){ctx.muted=!ctx.muted},
  save(){},exit(){destroy()}}
 window.seen=new Set()
 window.run=()=>{destroy=mount(document.getElementById('play'),ctx)}
 window.run()
`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'}}).outputFiles[0].text
const css=['base.css','muse.css'].map(f=>readFileSync('src/'+f,'utf8')).join('\n')
for(let fallback of [false,true]){
 if(process.env.MUSE_GL==='no'&&!fallback||process.env.MUSE_GL==='yes'&&fallback)continue
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio',fallback?'--disable-webgl':'--enable-unsafe-swiftshader']})
 try{
  // Real-time test, with real Chrome keyboard and pointer events. No fake timers.
  const p=await b.newPage({viewport:{width:fallback?960:1280,height:fallback?620:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><main id="play"></main>')
  await p.addScriptTag({content:fx})
  const device=await p.evaluate(()=>{
   const gl=document.querySelector('.mu-stage').getContext('webgl2')
   const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
   return gl?(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)):'canvas'
  })
  if(fallback)assert.equal(device,'canvas')
  console.log(device)
  const click=id=>p.locator('[data-muse="'+id+'"]:visible').last().click()
  await click('backing')
  await p.waitForTimeout(560)
  const sweep=async()=>{
   const {x,y,span}=await p.evaluate(()=>{
    const top=document.querySelector('.mu-header').offsetHeight
    const bottom=innerHeight-document.querySelector('.mu-footer').offsetHeight
    const span=Math.min((bottom-top)*.545,innerHeight*.352)
    return {x:innerWidth*.57,y:top+(bottom-top-span)*.694,span}
   })
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(x,y+span,{steps:8})
   await p.mouse.up()
  }
  await sweep()
  assert.equal(await p.evaluate(()=>ctx.progress.strings),127)
  if(process.env.MUSE_SHOTS){
   await p.waitForTimeout(980)
   await p.screenshot({path:'tmp/muse-live-'+(fallback?'canvas':'gl')+'.jpg',quality:95})
  }
  await click('select');await click('grade-1')
  await p.evaluate(()=>{
   const el=document.querySelector('[data-muse="try-0"]')
   el.addEventListener('click',()=>{
    // Record the score's actual launch time and frame intervals after routing.
    window.start=performance.now()
    window.gaps=[]
    const frame=last=>{
     if(window.done)return
     const now=performance.now()
     gaps.push(now-last)
     requestAnimationFrame(()=>frame(now))
    }
    requestAnimationFrame(()=>frame(window.start))
   })
  })
  await click('try-0')
  const notes=scoreFor(repertoire(82)[0],1).notes
  for(let note of notes){
   const at=await p.evaluate(t=>t-(performance.now()-window.start),note.at*1000+92)
   if(at>0)await p.waitForTimeout(at)
   await p.keyboard.press(keys[note.k].toLowerCase())
  }
  await p.waitForFunction(()=>window.done,{},{timeout:9000})
  const result=await p.evaluate(()=>{
   const times=gaps.slice(10).sort((a,b)=>a-b)
   return {score:done.score,won:done.won,frames:times.length,
    fps:Math.round(1000*times.length/times.reduce((a,b)=>a+b,0)),
    ms95:Math.round(times[Math.floor(times.length*.95)])}
  })
  console.log(result)
  assert.ok(result.won&&result.score>=8400,JSON.stringify(result))
  await click('close')
  await click('back')
  assert.equal(await p.locator('.mu-space').count(),0)
  // Remount in-place without reloading the browser or replacing the save.
  await p.evaluate(()=>window.run())
  await click('select')
  assert.match(await p.locator('[data-muse="try-0"]').innerText(),/最佳/)
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.mu-space').count(),0)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
