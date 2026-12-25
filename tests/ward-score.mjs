import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {snapshot} from '../src/ward-model.js'
import {auto} from './ward-playbook.mjs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:790}})
 await page.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 page.setDefaultTimeout(8100)
 await page.click('#start')
 await page.waitForFunction(()=>lens.world)
 for(let [j,seed] of [33,34,35,33].entries()){
  const {s}=auto(0,1,seed,'mix')
  assert.ok(s.won)
  const [width,height]=[[1280,790],[390,844],[568,320],[824,420]][j]
  await page.setViewportSize({width,height})
  await page.evaluate(game=>{
   const obj=lens.s.modes.ward??={}
   obj.game=game
   lens.enter('ward')
  },snapshot(s))
  await page.waitForSelector('.wd-result')
  assert.equal(await page.locator('.wd-result [role=img]').getAttribute('aria-label'),'3 星，满星 3 星')
  assert.ok((await page.locator('.wd-result').innerText()).includes(j===3?'追平此前最佳':'首次记分'))
  await page.waitForTimeout(425)
  await page.screenshot({path:'tmp/wscore-'+width+'.jpg'})
  await page.locator('[data-wd=maps]').last().click()
  await page.waitForTimeout(450)
  assert.ok((await page.locator('[data-wd=map-0]').getAttribute('aria-label')).includes('3 星'))
  await page.screenshot({path:'tmp/wscore-menu-'+width+'.jpg'})
  await page.evaluate(()=>lens.exit())
 }
 await page.reload();await page.waitForSelector('#start:enabled')
 assert.deepEqual(await page.evaluate(()=>Object.values(lens.s.modes.ward.currents).map(a=>a.score)),[10953,10953,10953])
 assert.deepEqual(errors,[])
 console.log('Three weather records, four result views and one restored book verified.')
}finally{await browser.close()}
