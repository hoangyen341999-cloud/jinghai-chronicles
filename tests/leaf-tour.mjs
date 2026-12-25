import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync} from 'node:fs'
import {fresh} from '../src/memory.js'
const apple=process.argv.includes('--webkit'),touch=process.argv.includes('--touch')
const base='tmp/leaf/'+(apple?'webkit':'chrome')+(touch?'-touch':'-desktop')
mkdirSync(base,{recursive:true})
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:900},hasTouch:touch,locale:'zh-CN',offline:true,acceptDownloads:true})
const errors=[],fail=e=>errors.push(String(e).slice(0,160))
p.on('pageerror',fail)
p.on('console',e=>{if(e.type()==='error')fail(e.text())})
p.on('request',r=>{if(/^https?:/.test(r.url()))fail('external URL')})
p.setDefaultTimeout(17000)
const act=sel=>p.locator(sel+':visible:not([inert] *)').first()[touch?'tap':'click']()
const tap=k=>act('button[data-a="'+k+'"]')
const shot=async name=>{await p.waitForTimeout(395);await p.screenshot({path:base+'/'+name+'.jpg',quality:96})}
const box=p.getByRole('textbox',{name:'给海风的信'})
const ground=async count=>p.waitForFunction(n=>!lens.modal&&lens.world?.grove.marks().length===n,count)
async function pick(at){
 const mark=await p.evaluate(at=>lens.world.grove.marks().find(q=>q.at===at),at)
 assert.ok(mark,'leaf is in the viewport')
 if(touch)await p.touchscreen.tap(mark.x,mark.y)
 else await p.mouse.click(mark.x,mark.y)
 await box.waitFor()
}
const first='要记住那天下午，我们一起听过风。'
const second='下一次，我们一起去看雪。'
const third='山海都值得慢慢走一遍。'
try{
 const old={...fresh(),started:true,muted:true,quality:'high',wish:first}
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.evaluate(s=>localStorage.setItem('canglan-v2',JSON.stringify(s)),old)
 await p.reload()
 await act('#start:enabled');await tap('chart');await tap('direct/tree')
 assert.equal(await box.inputValue(),first)
 await tap('keep');await ground(1)
 for(const sentence of [second,third]){
  await tap('newLeaf');assert.equal(await box.inputValue(),'')
  await box.fill(sentence);await tap('keep')
 }
 await ground(3)
 const last=await p.evaluate(()=>lens.s.leafAt),middle=await p.evaluate(()=>lens.s.fallen[0].at)
 await p.waitForTimeout(3050);await shot('ground')
 await pick(0);assert.equal(await box.inputValue(),first)
 await shot('picked')
 await tap('drift');await tap('cancelTree');await tap('back')
 await ground(3)
 await pick(middle);assert.equal(await box.inputValue(),second)
 await box.fill(second+'　♡');await tap('keep')
 await tap('prefs')
 const pending=p.waitForEvent('download')
 await tap('export');const download=await pending
 const json=readFileSync(await download.path(),'utf8')
 for(const str of [first,second,third,'leafAt','fallen'])assert.equal(json.includes(str),false)
 await tap('back')
 await pick(middle);assert.equal(await box.inputValue(),second+'　♡')
 await tap('drift');await tap('drift');await ground(2)
 await p.waitForTimeout(730);await shot('wind')
 await p.reload();await act('#start:enabled');await ground(2)
 await pick(last);assert.equal(await box.inputValue(),third)
 await act('button[data-leaf="1"]')
 assert.equal(await box.inputValue(),first)
 await p.evaluate(()=>{window.origSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}})
 await tap('drift');await tap('drift')
 assert.equal(await box.inputValue(),first)
 await p.evaluate(()=>{Storage.prototype.setItem=window.origSet})
 await tap('keep');await ground(2)
 await pick(0);assert.equal(await box.inputValue(),first)
 await tap('drift');await tap('drift');await ground(1)
 await pick(last);assert.equal(await box.inputValue(),third)
 assert.deepEqual(errors,[])
 console.log(base,'PASS · direct ground pick, edit, cancel, release, backup privacy, reload, storage failure')
}catch(e){
 console.log(errors,await p.evaluate(()=>[window.lens?.mode,window.lens?.modal,window.lens?.world?.grove.marks()]))
 await shot('failure')
 throw e
}finally{await b.close()}
