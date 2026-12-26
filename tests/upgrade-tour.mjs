// Check a real exported file from a synthetic local profile. No personal
// data or external URL is required. An optional 5.5.0 file enables migration.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync,existsSync} from 'node:fs'
const game='dist/剑气长城-v'+JSON.parse(readFileSync('package.json')).version+'.html'
const prev=process.argv[2]||'../yunqi/dist/剑气长城-v5.5.0.html'
const legacy=existsSync(prev)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
const open=async(file,key)=>{
 const p=await browser.newPage({viewport:{width:1300,height:780},offline:true,reducedMotion:'reduce',acceptDownloads:true})
 p.setDefaultTimeout(24000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const tap=sel=>p.locator(sel+':visible').first().click()
 const act=a=>tap('[data-a="'+a+'"]')
 const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 const world=async id=>{
  await tap('#yunSkip')
  if(id)await tap('[data-yun-id="'+id+'"]')
  await tap('#yunNext');await tap('[data-yun-mode=peace]');await tap('#yunEnter')
  await p.waitForSelector('[data-a=story]:visible')
  if(await p.locator('[data-a=stop]:visible').count())await act('stop')
 }
 const take=async()=>{
  await act('prefs')
  const download=p.waitForEvent('download')
  await act('export')
  const item=await download,data=readFileSync(await item.path())
  const {bag}=JSON.parse(data)
  assert.equal(bag.wish,'')
  assert.equal('fallen' in bag,false)
  return {bag,data}
 }
 const restore=async({bag,data})=>{
  await world(16);await act('prefs')
  const original=await read()
  await p.locator('#upload').setInputFiles({name:'测试行囊.json',mimeType:'application/json',buffer:data})
  await p.waitForSelector('[data-a=confirm]:visible')
  assert.deepEqual((await read()).modes.visage.face,original.modes.visage.face)
  await Promise.all([p.waitForEvent('load'),act('confirm')])
  await p.waitForSelector('#yunSkip:visible')
  const now=await read()
  assert.deepEqual(now.modes.visage.face,bag.modes.visage.face)
  for(const k of ['color','road','wingRack','wings'])if(bag[k]!=null)assert.deepEqual(now[k],bag[k],k)
  if(bag.modes.vault)assert.equal(now.modes.vault.coin,bag.modes.vault.coin)
  console.log('✓ 确认前保留旧存档，确认后重新载入，人物、模式、色彩与行囊一致')
 }
 await p.goto(pathToFileURL(file).href)
 return {p,act,tap,world,read,take,restore}
}
try{
 const a=await open(legacy?prev:game,legacy?'yunqi-v5':'lingxiao-v5')
 await a.world(28)
 const from=await a.take()
 console.log('✓ 离线导出',legacy?'v5.5.0':'v5.6.0',from.data.length)
 await a.p.close()
 const b=await open(game,'lingxiao-v5')
 await b.restore(from)
 await b.world()
 await b.act('roam');await b.act('wings')
 await b.tap('[data-wing-type=elf]');await b.tap('[data-wing-tone="4"]');await b.tap('[data-wing-pattern="4"]')
 await b.tap('[data-wing-save=equip]')
 await b.act('roam');await b.act('market')
 await b.tap('[data-stock="buy"]');await b.act('back')
 const again=await b.take()
 assert.equal(again.bag.wings.main,'#5366ae')
 assert.equal(again.bag.modes.vault.coin,48)
 await b.p.close()
 const c=await open(game,'lingxiao-v5')
 await c.restore(again)
 await c.world()
 await c.act('roam');await c.act('wings')
 assert.equal(await c.p.getAttribute('[data-wing-type=elf]','aria-pressed'),'true')
 assert.equal(await c.p.getAttribute('[data-wing-pattern="4"]','aria-pressed'),'true')
 await c.p.close()
 assert.deepEqual(errors,[])
 console.log('✓ 新版另一个独立浏览器配置内恢复自选精灵翼、纹样和本机商铺余额')
}finally{await browser.close()}
