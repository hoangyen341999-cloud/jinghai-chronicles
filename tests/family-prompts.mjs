// Keyboard chord assistance, cancellation and local-only letter deletion.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
const file=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href
const dir='tmp/summit/family'
fs.mkdirSync(dir,{recursive:true})
try{
 for(let [width,height] of [[1366,850],[375,812],[720,360]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(6800)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('external')})
  const action=(k,type='a')=>page.locator('[data-'+type+'="'+k+'"]:visible:not([inert] *)').first().tap()
  const song=k=>action(k,'muse'),press=k=>page.keyboard.press(k)
  const counts=()=>page.locator('.mu-parts b').allTextContents()
  const snap=async tag=>{await page.waitForTimeout(355);await page.screenshot({path:dir+'/'+width+'-'+tag+'.jpg',quality:93})}
  const note='一封本地练习信'
  await page.goto(file)
  await page.tap('#start')
  await action('stop')
  await press('m');await action('direct/music')
  await song('edit');await song('duet')
  for(let key of 'jhgfd')await press(key)
  await song('swap')
  for(let key of 'asdfdsa')await press(key)
  await press('ArrowRight');await press('d')
  assert.deepEqual(await counts(),['1','2'])
  await song('store');await snap('split')
  await song('spread-0')
  assert.deepEqual(await counts(),['5','2'])
  await song('undo')
  assert.deepEqual(await counts(),['1','2'])
  await song('store');await song('spread-0')
  await song('store')
  const box=page.getByRole('textbox',{name:'乐曲名'})
  await box.fill('山海对答');await box.press('Enter')
  await song('shelf')
  await page.getByText('山海对答',{exact:true}).waitFor()
  await page.reload();await page.tap('#start')
  const tree=async()=>{await press('m');await action('direct/tree')}
  await tree()
  const input=page.getByRole('textbox',{name:'给海风的信'})
  await input.fill(note);await action('keep')
  await tree();assert.equal(await input.inputValue(),note)
  await action('erase');await snap('confirm')
  await action('cancelTree')
  assert.equal(await input.inputValue(),note)
  await action('drift');await input.fill('花开时见')
  assert.equal(await page.locator('.treeConfirm').count(),0)
  await action('drift')
  await page.reload();await page.tap('#start')
  await tree();assert.equal(await input.inputValue(),note)
  await action('drift');await action('drift')
  await tree();assert.equal(await input.inputValue(),'')
  await input.fill(note);await action('keep')
  await tree();await action('erase');await action('erase')
  await tree();assert.equal(await input.inputValue(),'')
  await press('Escape');await action('learn')
  await page.close();console.log(width,'PASS')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
