// Exercise the two detours in the archived mobile recording with visible UI.
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const file=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href
const b=process.argv.includes('--webkit')?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const dir='tmp/summit/reenter'
fs.mkdirSync(dir,{recursive:true})
try{
 for(const [width,height] of [[412,880],[568,320],[1280,790]]){
  const page=await b.newPage({viewport:{width,height},hasTouch:true,offline:true})
  const errors=[]
  page.setDefaultTimeout(13000)
  page.on('pageerror',e=>errors.push(e.message))
  const el=k=>page.locator('[data-a="'+k+'"]:visible:not([inert] *)').first()
  const tap=k=>el(k).tap()
  const role=name=>page.getByRole('button',{name,exact:true})
  const snap=tag=>page.screenshot({path:dir+'/'+width+'-'+tag+'.jpg',quality:91})
  try{
   await page.goto(file)
   await page.waitForSelector('#start:enabled')
   await tap('trips');await tap('hop/gate')
   await tap('chart');await tap('direct/show')
   await role('回到书院').tap()
   await tap('prefs');await tap('home')
   await page.waitForTimeout(470)
   console.log(width,(await page.locator('#start').ariaSnapshot()).slice(0,65))
   assert.equal(await role('续游山海').count(),1,'decorative characters must not be in the accessible name')
   await role('续游山海').tap()
   await tap('chart');await tap('direct/math')
   await page.locator('[data-d="exit"]:visible').first().tap()
   await tap('notes')
   await tap('back')
   await page.reload();await role('续游山海').tap()
   await tap('chart');await tap('pin/shu');await tap('hop/shu')
   await page.waitForTimeout(750)
   const mark=page.getByRole('button',{name:'前往绛紫',exact:true})
   for(let j=0;j<40&&!(await mark.isVisible());j++){
    const x=width*.67,y=height*.37
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-46,y,{steps:6});await page.mouse.up()
    await page.waitForTimeout(205)
   }
   await mark.tap()
   await page.getByText(/采得 绛紫/).first().waitFor()
   await tap('chart');await tap('direct/dye')
   await role('底色 绛紫').tap()
   await snap('purple')
   await role('去灯会').tap();await role('回到书院').tap()
   assert.deepEqual(errors,[])
   console.log(width,'returned to title, resumed, played math, opened notes, collected and wore violet, revisited the festival')
  }catch(e){await snap('problem');throw e}finally{await page.close()}
 }
}finally{await b.close()}
