// Come back to the original festival after making a song and collecting dyes.
// All observations use the normal offline page, including the downloaded postcard.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const dir='tmp/summit/lantern'
fs.mkdirSync(dir,{recursive:true})
try{
 for(const [width,height] of [[412,880],[568,320],[320,568],[1440,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message)).on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network')})
  p.setDefaultTimeout(20000)
  const tap=(id,key='a')=>p.locator('[data-'+key+'="'+id+'"]:visible:not([inert] *)').first().tap()
  const music=id=>tap(id,'muse')
  const name=key=>p.getByRole('button',{name:key,exact:true}).tap()
  const image=stage=>p.screenshot({path:dir+'/'+width+'-'+stage+'.jpg',quality:92})
  try{
   await p.goto(url)
   await tap('start');await tap('stop')
   await tap('chart');await tap('direct/music')
   await music('part-2');await music('edit')
   for(let key of 'asfd') {await p.keyboard.press(key);await p.keyboard.press('ArrowRight')}
   await music('store')
   const box=p.getByRole('textbox',{name:'乐曲名'})
   await box.fill('飞雪渡鲸海');await box.press('Enter')
   await p.getByText(/回听潮阁选「筝」/).first().waitFor()
   await music('main');await name('筝');await music('models');await music('coat-1')
   await p.getByRole('button',{name:'换琴 · 游鳞'}).waitFor()
   await music('back')
   for(const id of ['east','north','south','west','star']){
    await tap('chart');await tap('pin/'+id);await tap('hop/'+id)
    await p.waitForSelector('[data-a="meet/'+id+'"]')
   }
   await tap('chart');await tap('direct/dye')
   await name('底色 鲸蓝');await name('叠色 霜白');await image('mix')
   await name('去灯会');await tap('music')
   assert.equal((await p.locator('.wh-choose').innerText()).trim(),'飞雪渡鲸海')
   await tap('brush1');await p.touchscreen.tap(width*.54,height*.36)
   await p.waitForTimeout(950);await image('song')
   const file=p.waitForEvent('download')
   await tap('photo')
   const path=await (await file).path(),bytes=fs.readFileSync(path)
   assert.equal(bytes.readUInt16BE(0),0xffd8)
   await name('回到书院')
   await p.reload();await tap('start');await tap('chart');await tap('direct/show')
   assert.equal((await p.locator('.wh-choose').innerText()).trim(),'飞雪渡鲸海')
   await tap('return')
   assert.deepEqual(errors,[])
   console.log(width,'passed, first song, new instrument finish, five island dyes, postcard bytes',bytes.length,'and reload')
  }catch(e){await image('problem');throw e}finally{await p.close()}
 }
}finally{await b.close()}
