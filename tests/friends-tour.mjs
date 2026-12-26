// Real Chrome processes and isolated browser profiles, with a throwaway
// SQLite database. Only the first player sees the QA diagnostics. All room,
// movement, trade and crafting inputs go through the rendered controls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,copyFileSync,constants,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const version=JSON.parse(readFileSync('package.json')).version
const html=pathToFileURL('dist/剑气长城-v'+version+'.html')
const root='tmp/crew/'
mkdirSync(root,{recursive:true})
const tmp=mkdtempSync(root+'network-'),errors=[],runs=[]
const portable=process.argv.includes('--portable')
const serviceFile=portable?tmp+'/游戏/同游服务.mjs':'tools/server.mjs'
function copyPortable(){
 mkdirSync(tmp+'/游戏')
 copyFileSync('gallery/同游服务.mjs',serviceFile)
 copyFileSync(html,tmp+'/游戏/剑气长城-v'+version+'.html',constants.COPYFILE_FICLONE)
}
const probe=createServer()
probe.listen(0,'127.0.0.1');await once(probe,'listening')
const port=probe.address().port
await new Promise(ok=>probe.close(ok))
const base='http://127.0.0.1:'+port+'/'
let service
async function start(){
 service=spawn(process.execPath,[serviceFile],{env:{...process.env,PORT:String(port),LINGXIAO_HTML:'',LINGXIAO_DB:tmp+'/e2e.sqlite',PUBLIC_URL:''},stdio:['ignore','pipe','pipe']})
 await Promise.race([once(service.stdout,'data'),once(service,'exit').then(()=>{throw Error(service.stderr.read()?.toString())})])
 const head=await fetch(base,{method:'HEAD'})
 assert.equal(head.status,200)
 assert.equal(Number(head.headers.get('content-length')),statSync(html).size)
 assert.equal((await fetch(base+'market.sqlite')).status,404)
 const fromElsewhere=await fetch(base+'room',{method:'POST',headers:{'content-type':'application/json',origin:'https://elsewhere.invalid'},body:'{}'})
 assert.equal(fromElsewhere.status,403)
 if(portable)console.log('✓ 独立同游服务与同目录 HTML，数据库路径未公开，拒绝跨源请求')
}
async function stop(){
 if(!service||service.exitCode!=null)return
 service.kill('SIGTERM')
 await once(service,'exit')
}
async function chrome(label,url,{mobile=false,offline=false}={}){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1180,height:760},isMobile:mobile,hasTouch:mobile,
  deviceScaleFactor:1,offline,reducedMotion:'reduce'})
 const run={p,browser,label,closed:false}
 runs.push(run)
 p.setDefaultTimeout(24000)
 p.on('pageerror',e=>{const line=label+' '+e.stack?.slice(0,500);errors.push(line);console.error(line)})
 p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource: net::ERR_(INTERNET_DISCONNECTED|CONNECTION_REFUSED|EMPTY_RESPONSE|CONNECTION_RESET)/.test(m.text())){
  const line=label+' '+m.text().slice(0,280);errors.push(line);console.error(line)
 }})
 p.on('request',req=>{
  if(offline&&/^https?:/.test(req.url()))errors.push('离线页面发出网络请求')
  if(!req.url().endsWith('/room'))return
  const q=req.postDataJSON()
  if(['photo','journal','modes','wish','face','camera','balance','box'].some(k=>Object.hasOwn(q,k))||/data:image|此字段仅存本机/.test(JSON.stringify(q)))errors.push('请求包含私人字段')
 })
 const ready=()=>p.waitForSelector('#start:enabled',{state:'attached'})
 const selector=(key,attr='a')=>'button[data-'+attr+'="'+key+'"]:not([inert] *):visible'
 const tap=(key,attr)=>p.locator(selector(key,attr)).first().click()
 const stock=k=>tap(k,'stock')
 const exists=(key,attr)=>p.waitForSelector(selector(key,attr))
 const snap=async name=>{
  await p.waitForTimeout(280)
  const layout=await p.evaluate(()=>Array.from(document.querySelectorAll('#sheet .sheet-scroll,#lxInventory,.lxDetail,.crewMember,.lxItem')).filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+2).map(n=>n.className+' '+n.scrollWidth+'/'+n.clientWidth))
  assert.deepEqual(layout,[],name+' 水平溢出 '+layout.join(','))
  await p.screenshot({path:root+label+'-'+name+'.jpg',quality:91})
 }
 const register=async name=>{await p.fill('#enrollName',name);await tap('sign','form');await p.waitForSelector('.ledgerName strong:text-is("'+name+'")')}
 const close=async()=>{await browser.close();run.closed=true}
 await p.goto(url)
 await ready()
 if(url.endsWith('#qa'))await p.evaluate(()=>{Object.assign(lens.s,{muted:true,quality:'lite'});lens.save()})
 return Object.assign(run,{ready,tap,stock,exists,snap,register,close})
}
async function offlineTour(){
 const a=await chrome('离线手机',html+'#qa',{mobile:true,offline:true})
 await a.tap('party');await a.snap('邀请')
 await a.tap('vault');await a.snap('百宝箱')
 await a.stock('store');await a.stock('pick/ember');await a.stock('carry');await a.stock('use')
 assert.deepEqual(await a.p.evaluate(()=>{const q=lens.s.modes.vault;return [q.box.wind,q.box.ember,q.hand.ember,q.box.star]}),[4,0,0,3])
 await a.stock('pick/ink');await a.stock('carry');await a.stock('shade/2');await a.stock('use')
 assert.equal(await a.p.evaluate(()=>lens.s.color),'#259ba7')
 await a.tap('market');await a.stock('pick/star');await a.stock('buy');await a.stock('sell');await a.snap('本机商铺')
 await a.tap('market/crew');await a.snap('离线提示')
 await a.p.setViewportSize({width:844,height:390});await a.tap('vault');await a.snap('横屏百宝箱')
 await a.p.reload();await a.ready()
 assert.deepEqual(await a.p.evaluate(()=>[lens.s.modes.vault.coin,lens.s.modes.vault.box.wind,lens.s.color]),[52,4,'#259ba7'])
 await a.tap('start');await a.p.keyboard.press('o');await a.stock('pick/star')
 await a.stock('carry');await a.stock('use')
 await a.p.waitForFunction(()=>!lens.modal&&lens.s.modes.vault.star>lens.s.time)
 await a.snap('流星砂')
 await a.close()
 console.log('✓ 离线手机 · 存取、用物、染衣、商铺、重载与横屏')
}
async function session(){
 // Use the real landing screen in untimed, normal mode. The isolated QA
 // shortcut is reserved for siege tests and starts a 24-minute clock.
 const a=await chrome('云舟',base)
 for(const control of ['#yunSkip','[data-yun-id="28"]','#yunNext','[data-yun-mode=peace]','#yunEnter'])await a.p.click(control)
 await a.p.waitForSelector('[data-a=story]:visible')
 if(await a.p.locator('[data-a=stop]:visible').count())await a.tap('stop')
 await a.tap('roam');await a.tap('party');await a.register('云舟');await a.tap('host')
 await a.p.waitForSelector('.roomCode');await a.tap('party-copy')
 const link=await a.p.inputValue('#crewShare')
 const b=await chrome('青溪',link,{mobile:true})
 await b.register('青溪');await b.tap('join','form')
 await b.p.waitForSelector('.roomCode');await a.p.waitForSelector('.onlineCrew .shipmate')
 const both=[a,b]
 for(const q of both){
  assert.equal(await q.p.evaluate(()=>!!window.lens),false)
  await q.tap('market/crew')
  await q.p.waitForSelector('[data-stock="pick/star"] small:text-is("联机 2")')
 }
 console.log('✓ 普通模式从正式页面开房，模拟手机使用邀请入队，两端进入市场')
 const check=async()=>{
  for(const q of both){
   assert.equal(await q.p.locator('.lxSummary .lxMoney b').innerText(),'36')
   assert.equal(await q.p.locator('[data-stock="pick/star"] small').innerText(),'联机 2')
  }
  assert.deepEqual(errors,[])
 }
 const start=Date.now()
 const onTime=ms=>new Promise(r=>setTimeout(r,Math.max(0,start+ms-Date.now())))
 for(let i=0;i<45;i++){
  const host=both[i%2],other=both[(i+1)%2]
  await host.stock('pick/star');await host.p.fill('#lxPrice',String(i+1));await host.stock('list');await host.stock('confirm')
  await host.p.waitForSelector('[data-stock^="cancel/"]');await other.p.waitForSelector('[data-stock^="buyLot/"]')
  if([0,24,44].includes(i))await other.snap('同游第'+(i+1)+'分')
  for(let j=1;j<=5;j++){
   await onTime(i*60000+j*10000)
   assert.equal(await host.p.locator('[data-stock^="cancel/"]').count(),1)
   assert.equal(await other.p.locator('[data-stock^="buyLot/"]').count(),1)
   assert.equal(await host.p.locator('[data-stock="pick/star"] small').innerText(),'联机 1')
  }
  await host.p.click('[data-stock^="cancel/"]');await host.stock('confirm')
  await other.p.waitForSelector('[data-stock^="buyLot/"]',{state:'hidden'})
  await host.p.waitForSelector('[data-stock="pick/star"] small:text-is("联机 2")')
  await check();await onTime((i+1)*60000);await check()
  console.log('✓ 第'+(i+1)+'分钟 '+host.label+' 挂单、撤单，两端库存及余额一致',Math.round((Date.now()-start)/1000))
 }
 for(const q of both){
  await q.tap('party')
  await q.p.waitForSelector('.onlineCrew .shipmate')
  assert.ok((await q.p.locator('.roomCode small').innerText()).includes('2 / 6'))
 }
 await a.p.click('.onlineCrew .shipmate')
 await a.p.waitForSelector('#voyager:not([hidden]) #excursions')
 await a.snap('同游四十五分钟')
 console.log('✓ 45 轮后队伍仍在，两端均显示两人，点击同伴会合')
}
async function tour(){
 const a=await chrome('青萍',base+'#qa')
 await a.p.evaluate(()=>{lens.s.wish='此字段仅存本机';lens.s.privateTest='data:image/jpeg;base64,private'})
 await a.tap('party');await a.register('青萍');await a.tap('host')
 await a.p.waitForSelector('.roomCode')
 const code=await a.p.locator('.roomCode strong').innerText()
 assert.match(code,/^[A-Z2-9]{6}$/)
 await a.tap('party-copy')
 const link=await a.p.inputValue('#crewShare')
 assert.equal(link,base+'#crew='+code)
 await a.snap('开房')
 const b=await chrome('望舒',link,{mobile:true})
 await b.register('望舒')
 assert.equal(await b.p.inputValue('#joinCode'),code)
 await b.tap('join','form')
 await b.p.waitForSelector('.roomCode')
 await a.p.waitForSelector('.onlineCrew .shipmate')
 await a.snap('队伍');await b.snap('队伍')
 console.log('✓ 邀请链接与两个独立 Chrome 进程入队')
 await a.p.click('.onlineCrew [data-a^="party-invite/"]')
 await b.p.click('#crewFriends [data-a^="party-accept/"]')
 await a.p.waitForSelector('#crewFriends [data-a^="market/gift-"]')
 await b.tap('salute')
 await a.p.waitForFunction(()=>lens.party.members[0]?.wave)
 await a.p.click('.onlineCrew .shipmate')
 await a.p.waitForFunction(()=>lens.world.fieldKit.home.children.some(n=>n.name.startsWith('traveler-')&&n.visible))
 await a.snap('同屏')
 await b.p.keyboard.down('w')
 try{await a.p.waitForFunction(()=>lens.party.members[0]?.run>.1)}finally{await b.p.keyboard.up('w')}
 await a.snap('跑动')
 await Promise.all([a.tap('party'),b.tap('party')])
 await Promise.all([a.tap('hop/forge'),b.tap('hop/forge')])
 await a.p.waitForFunction(()=>!!lens.s.found['party/forge'])
 await a.tap('party');await a.tap('party-fire')
 await b.exists('party-pad/1')
 await Promise.all([a.tap('party-pad/0'),b.tap('party-pad/1')])
 const ready=async p=>p.waitForSelector('[data-a="party-beat"]:enabled')
 await Promise.all([ready(a.p),ready(b.p)])
 await a.snap('霜焰阵');await b.snap('霜焰阵')
 await Promise.all([a.tap('party-beat'),b.tap('party-beat')])
 await a.p.waitForFunction(()=>lens.party.flame?.stage===2)
 await Promise.all([a.tap('party-pad/1'),b.tap('party-pad/0')])
 await Promise.all([ready(a.p),ready(b.p)])
 await Promise.all([a.tap('party-beat'),b.tap('party-beat')])
 await a.p.waitForFunction(()=>!!lens.s.found['party/twin']&&lens.party.account.state.box.seal===1)
 await a.snap('双星同铸')
 console.log('✓ 好友名帖、招手、跟随、跑动、同屏双轮合铸、发放奖励')
 await Promise.all([a.tap('party'),b.tap('party')])
 await Promise.all([a.tap('market/crew'),b.tap('market/crew')])
 await a.stock('pick/seal');await a.stock('gift');await a.snap('赠礼');await a.stock('confirm')
 await b.p.waitForSelector('[data-stock="pick/seal"] small:text-is("联机 2")')
 await b.stock('pick/seal');await b.snap('收到礼物')
 await b.stock('collect');await b.stock('confirm')
 await b.p.waitForSelector('[data-stock="pick/seal"] small:text-is("联机 1")')
 await b.tap('vault');await b.stock('pick/seal');await b.stock('carry');await b.stock('use')
 await a.p.waitForFunction(()=>lens.party.members[0]?.lantern)
 await a.tap('back');await a.snap('红莲同屏')
 await a.tap('party');await a.tap('market/crew')
 await a.stock('pick/wind');await a.p.fill('#lxQty','2');await a.p.fill('#lxPrice','9')
 await a.stock('list');await a.stock('confirm')
 await a.p.waitForSelector('[data-stock^="cancel/"]');await a.snap('挂单')
 await b.tap('party');await b.tap('market/crew')
 await b.p.click('[data-stock^="buyLot/"]')
 await b.stock('confirm')
 await a.p.waitForFunction(()=>lens.party.account.state.coin===72)
 await a.stock('pick/star');await a.stock('list');await a.stock('confirm')
 await a.p.click('[data-stock^="cancel/"]');await a.stock('confirm')
 await a.p.waitForFunction(()=>lens.party.account.state.box.star===3&&lens.party.account.state.offers.length===0)
 console.log('✓ 互赠、单向提货、双莲共赏、上架、成交、回款与取消')
 const c=await chrome('明月',link)
 await c.register('青萍');await c.tap('join','form')
 await c.p.waitForSelector('#playerNote:has-text("同名玩家")')
 await c.p.click('#sheet details summary')
 await c.register('明月');await c.tap('join','form')
 await c.p.waitForSelector('.roomCode')
 await a.p.waitForFunction(()=>lens.party.members.length===2)
 await c.p.locator('.shipmate[data-a^="follow/"]').first().click()
 await c.snap('三人同屏')
 await c.tap('party');await c.tap('market/crew')
 await a.stock('pick/pearl');await a.p.fill('#lxPrice','5')
 await a.stock('list');await a.stock('confirm')
 await a.p.waitForSelector('[data-stock^="cancel/"]')
 await Promise.all([b,c].map(q=>q.p.click('[data-stock^="buyLot/"]')))
 await Promise.all([b,c].map(q=>q.stock('confirm')))
 await a.p.waitForFunction(()=>lens.party.account.state.coin===77)
 const messages=await Promise.all([b,c].map(async q=>{
  await q.p.waitForSelector('.lxNote:has-text("成交或撤回"),.lxNote:has-text("买入")')
  return q.p.locator('.lxNote').innerText()
 }))
 assert.equal(messages.filter(m=>m.includes('买入')).length,1)
 assert.equal(messages.filter(m=>m.includes('成交或撤回')).length,1)
 const balances=await Promise.all([b,c].map(q=>q.p.locator('.lxSummary .lxMoney b').innerText()))
 assert.deepEqual(balances.map(Number).sort(),[31,36])
 await c.snap('同时购买')
 await c.tap('party');await c.tap('depart');await c.close()
 await b.tap('party')
 await a.p.waitForFunction(()=>lens.party.members.length===1)
 console.log('✓ 第三独立浏览器重名拒绝、换名加入与两位买家同时购买同一挂单')
 await a.tap('back')
 await a.p.context().setOffline(true)
 await a.p.waitForFunction(()=>lens.party.disconnected&&!lens.party.members.length)
 await a.tap('party');await a.snap('断线')
 await a.tap('vault');await a.stock('pick/wind');await a.stock('store')
 await a.tap('market');await a.stock('buy')
 assert.equal(await a.p.evaluate(()=>lens.s.modes.vault.coin),48)
 // Wait for the *other* client to see the server retire the expired peer.
 await b.p.waitForFunction(()=>document.querySelector('.roomCode small')?.textContent.includes('1 / 6'),null,{timeout:50000})
 console.log('✓ 服务端回收已掉线玩家，另一端仍保持队伍')
 await a.p.context().setOffline(false)
 await a.p.waitForFunction(()=>!lens.party.disconnected&&lens.party.members.length===1)
 await a.tap('back');await a.snap('重连')
 await b.tap('depart')
 await a.p.waitForFunction(()=>lens.party.members.length===0)
 await a.tap('party');await a.tap('depart')
 let lost=false
 await a.p.route('**/room',async route=>{
  if(!lost&&route.request().postDataJSON().op==='gift'){
   await route.fetch();lost=true;await route.abort('connectionreset')
  }else await route.continue()
 })
 await a.tap('market/crew');await a.stock('pick/star');await a.stock('gift');await a.stock('confirm')
 await a.p.waitForFunction(()=>lens.party.account.pending&&!lens.party.account.busy)
 await a.stock('refresh')
 await a.p.waitForFunction(()=>!lens.party.account.pending&&lens.party.account.state.box.star===2)
 assert.ok(lost)
 await a.p.unroute('**/room')
 console.log('✓ 服务端已成交但回执丢失，重新核账没有重复赠送')
 await stop();await start()
 await b.p.reload();await b.ready()
 await b.tap('market/crew');await b.stock('connect')
 await b.p.waitForSelector('[data-stock="pick/star"] small:text-is("联机 3")')
 await b.snap('持久账本')
 await a.p.reload();await a.ready();await a.tap('party')
 await a.tap('market/crew');await a.stock('connect')
 await a.p.waitForFunction(()=>lens.party.account.state?.coin===77)
 assert.equal(await a.p.evaluate(()=>lens.s.modes.vault.coin),48)
 await a.snap('持久账本')
 console.log('✓ 网络断开后离线买卖和自动恢复，离队赠送，浏览器刷新与服务器重启')
}
// A complete six-seat party with one extra player waiting to join.
// Use an empty local service and real, isolated Chrome sessions with no
// persistent identities. No writes to the player's personal profile.
async function capacity(){
 const a=await chrome('云舟',base+'#qa')
 await a.tap('party');await a.register('云舟');await a.tap('host')
 await a.p.waitForSelector('.roomCode')
 await a.tap('party-copy')
 const link=await a.p.inputValue('#crewShare')
 const party=[a]
 const newMember=async(name,mobile)=>{
  const b=await chrome(name,link,{mobile})
  await b.register(name);await b.tap('join','form')
  return b
 }
 for(const name of ['玉兔','春潮','明月','流星','听荷']){
  const b=await newMember(name,party.length%2===1)
  await b.p.waitForSelector('.roomCode')
  await a.p.waitForFunction(n=>lens.party.members.length===n,party.length)
  party.push(b)
  console.log('✓ '+name+' 加入，队伍 '+party.length+' / 6')
 }
 const full=q=>q.p.waitForFunction(()=>document.querySelector('.roomCode small')?.textContent.includes('6 / 6'))
 await Promise.all(party.map(full))
 await a.snap('六人');await party[1].snap('六人')
 const c=await newMember('秋水',false)
 await c.p.waitForSelector('#playerNote:has-text("小队已满")')
 await c.snap('候补')
 await party.pop().tap('depart')
 await a.p.waitForFunction(()=>lens.party.members.length===4)
 await c.tap('join','form');await c.p.waitForSelector('.roomCode')
 party.push(c)
 await Promise.all(party.map(full))
 await a.snap('换人')
 assert.deepEqual(await a.p.evaluate(()=>lens.party.members.map(m=>m.name).sort()),party.slice(1).map(q=>q.label).sort())
 console.log('✓ 第七位满员提示、退出和补位，六端一致')
}
try{
 if(portable)copyPortable()
 if(process.argv.includes('--session')){await start();await session()}
 else if(process.argv.includes('--capacity')){await start();await capacity()}
 else{
  if(!process.argv.includes('--online-only'))await offlineTour()
  if(!process.argv.includes('--offline-only')){await start();await tour()}
 }
 assert.deepEqual(errors,[])
 console.log('✓ 全程未发现脚本错误、界面横向溢出、隐私字段出站')
}catch(e){
 for(const {p,label,closed} of runs)if(!closed)try{
  console.error(label,await p.evaluate(()=>[document.querySelector('#sheet')?.innerText.slice(0,650),document.querySelector('#wayfinding')?.innerText,document.querySelector('#callout')?.innerText]))
  await p.screenshot({path:root+label+'-排查.jpg',quality:87,timeout:5000})
 }catch{}
 throw e
}finally{
 await Promise.allSettled(runs.filter(r=>!r.closed).map(r=>r.browser.close()))
 await stop()
 rmSync(tmp,{recursive:true,force:true})
}
