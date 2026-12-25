// Fully offline gameplay. Only public controls are used for entry, writing and reload.
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {hands,studyPaths} from '../src/ink-studies.js'
import {letters,turns} from '../src/curriculum-brush.js'
const b=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1520,height:920},offline:true,hasTouch:true,locale:'zh-CN'})
const errors=[],dir=process.env.WEBKIT?'tmp/ink/webkit/':'tmp/ink/'
mkdirSync(dir,{recursive:true})
p.setDefaultTimeout(8000)
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
const pick=s=>p.locator(s+':visible:not([inert] *)').first()
const tap=s=>pick(s).click()
const action=k=>tap('[data-a="'+k+'"]')
const ink=k=>tap('[data-ink="'+k+'"]')
const chapter=n=>tap('[data-lesson="'+n+'"]')
const cmd=k=>tap('[data-cu="'+k+'"]')
const shot=async name=>p.screenshot({path:dir+name+'.jpg',quality:96})
const fit=async()=>{
 const errors=await p.evaluate(()=>[...document.querySelectorAll('.cu-live .cu-brief,.cu-paper,.cu-penbar,.cu-live footer,.ink-tools button')].filter(el=>{
  const r=el.getBoundingClientRect()
  return r.width&&(r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1)
 }).map(el=>el.className+' '+el.innerText.slice(0,35)))
 assert.deepEqual(errors,[])
}
async function start(){
 await tap('#start')
 if(await pick('[data-a=stop]').isVisible())await action('stop')
 await action('learn');await action('chapters/shu')
}
async function write(glyph,id,from=0){
 const paths=studyPaths(id,glyph,letters[glyph]).slice(from)
 const canvas=await pick('.cu-paper canvas').boundingBox()
 for(const line of paths){
  const [x,y]=line[0]
  await p.mouse.move(canvas.x+x/100*canvas.width,canvas.y+y/100*canvas.height)
  await p.mouse.down()
  for(const [x,y] of line.slice(1))await p.mouse.move(canvas.x+x/100*canvas.width,canvas.y+y/100*canvas.height)
  await p.mouse.up()
 }
}
try{
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href)
 await start();await chapter(5)
 await fit();await p.waitForTimeout(450);await shot('desk')
 await ink('write-seal');await ink('demo')
 await p.waitForTimeout(280)
 await p.keyboard.press('Escape')
 await ink('gallery');await ink('see-bone');await ink('char-下')
 await shot('book')
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('.ink-folio[open]').count(),0)
 await ink('write-yan')
 for(const key of turns(studyPaths('yan','山',letters.山)[0]))await p.keyboard.press(key)
 await ink('write-bone');await ink('write-yan')
 assert.equal(await pick('[data-ink=undo]').isEnabled(),true)
 await ink('undo')
 await ink('gallery')
 for(const hand of hands){
  await ink('see-'+hand.id)
  await ink('answer-'+(1-hand.answer))
  assert.equal(await pick('.ink-quiz [role=status]').getAttribute('data-good'),'false')
  await ink('answer-'+hand.answer)
  assert.equal(await pick('.ink-quiz [role=status]').getAttribute('data-good'),'true')
 }
 assert.match(await pick('.ink-head').innerText(),/十印齐全/)
 await ink('see-seal');await ink('char-山');await shot('source')
 await ink('use')
 await write('山','seal')
 await p.waitForSelector('.ink-print canvas')
 const dims=await p.locator('.ink-print').evaluate(async a=>{
  const im=new Image();im.src=a.href;await im.decode()
  return [im.naturalWidth,im.naturalHeight,a.download]
 })
 assert.deepEqual(dims,[1600,1600,'沧澜书院-小篆-山.png'])
 await shot('proof')
 await cmd('collect');await cmd('next')
 assert.match(await pick('.cu-task h2').innerText(),/小篆.*川/)
 await p.reload();await start();await chapter(5)
 assert.match(await pick('.cu-task h2').innerText(),/小篆.*川/)
 assert.match(await pick('.ink-brow').innerText(),/十印齐全/)
 await ink('write-mao')
 for(const line of studyPaths('mao','川',letters.川))for(const key of turns(line))await p.keyboard.press(key)
 await cmd('next')
 await ink('write-running')
 for(const [width,height] of [[1280,720],[940,740],[820,1030],[390,844],[320,568],[568,320],[844,390],[1440,900]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(100)
  await shot('sheet-'+width)
  await fit()
  await ink('gallery')
  await shot('book-'+width)
  await ink('see-cursive')
  await ink('use')
 }
 await cmd('back');await chapter(6)
 await ink('write-bone');await ink('gallery');await shot('sun')
 await ink('use')
 await write('日','bone')
 await cmd('next')
 await cmd('back');await chapter(7)
 await ink('write-yan')
 for(let stroke=0;stroke<2;stroke++){
  // The selected hand governs key direction hints. Read them for each stroke.
  const seq=await pick('.cu-penbar span').innerText()
  for(const k of seq.split(' '))await p.keyboard.press({'→':'ArrowRight','←':'ArrowLeft','↑':'ArrowUp','↓':'ArrowDown'}[k])
 }
 await shot('wood')
 await ink('gallery');await shot('yan-source')
 assert.deepEqual(errors,[])
 console.log('Ten scripts, quizzes, menu, demo, switch / undo, arrows, mouse, collection and reload passed across eight sizes')
}catch(e){console.error(errors.slice(0,5));await shot('error');throw e}
finally{await b.close()}
