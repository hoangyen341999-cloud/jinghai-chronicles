// Use the actual room endpoint and the shipped game. Two isolated browsers
// play via keyboard and multitouch. --six adds four other authenticated clients
// to the same room. Each uses the public POST interface and normal cooldowns.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {mkdirSync,readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
const six=process.argv.includes('--six')
const out=process.env.ARENA_REVIEW||'tmp/arena-tour'
mkdirSync(out,{recursive:true})
const html=process.env.ARENA_HTML||'dist/剑气长城-v'+JSON.parse(readFileSync('package.json','utf8')).version+'.html'
const probe=createServer()
probe.listen(0,'127.0.0.1');await once(probe,'listening')
const port=probe.address().port;await new Promise(ok=>probe.close(ok))
const base='http://127.0.0.1:'+port+'/'
const server=spawn(process.execPath,['tools/server.mjs'],{env:{...process.env,PORT:String(port),LINGXIAO_HTML:html,LINGXIAO_DB:':memory:',PUBLIC_URL:''},stdio:['ignore','pipe','pipe']})
await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error(server.stderr.read()?.toString())})])
const sessions=[],errors=[]
const buttons={attack:'j',guard:'l',dodge:'k',heal:'e',burst:'q'}
async function open(url,label,touch=false){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 sessions.push(browser)
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1220,height:768},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'no-preference'})
 p.setDefaultTimeout(26000)
 p.on('pageerror',e=>errors.push(label+' '+e.stack?.slice(0,740)))
 p.on('console',m=>{if(m.type()==='error')errors.push(label+' '+m.text().slice(0,680))})
 const client={p,label}
 p.on('response',async res=>{
  if(!res.url().endsWith('/room'))return
  const payload=res.request().postDataJSON()
  if(/data:image|"(face|photo|modes|balance|box|album|damage)":/.test(JSON.stringify(payload)))errors.push('Private fields in room request')
  const data=await res.json().catch(()=>null)
  if(data?.id&&data.secret){
   client.a=data.arena;client.uid=data.uid;client.id=data.id
   if(data.arenaReceipt)client.receipt=data.arenaReceipt
  }
 })
 await p.goto(url);await p.waitForSelector('#start:enabled',{state:'attached'})
 if(url.endsWith('#qa'))await p.evaluate(()=>{Object.assign(lens.s,{muted:true,quality:'lite'});lens.save()})
 const snap=async name=>{
  await p.screenshot({path:out+'/'+label+'-'+name+'.jpg',quality:92})
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#sheet .sheet-scroll,.arPanel,.arKeys,.arCard,.arWait,.arBattle')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(el=>[el.className,el.clientWidth,el.scrollWidth])),[])
 }
 const tap=async selector=>{const q=p.locator(selector).first();if(touch)await q.tap();else await q.click()}
 const click=k=>tap('[data-a="'+k+'"]:visible')
 const ar=k=>tap('[data-arena="'+k+'"]:visible')
 const register=async n=>{await p.fill('#enrollName',n);await tap('[data-form="sign"]');await p.waitForSelector('.ledgerName strong:text-is("'+n+'")')}
 const wait=s=>p.waitForSelector(s)
 const cdp=await p.context().newCDPSession(p)
 let pressed=[]
 async function finger(k,id){
  const box=await p.locator('[data-arena="'+k+'"]').boundingBox()
  return box?{id,x:box.x+box.width*.5,y:box.y+box.height*.5}:null
 }
 const input=async (type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 async function press(k){
  if(!touch)return p.keyboard.press(buttons[k])
  const other=await finger(k,2)
  if(!other)return
  await input('touchStart',[...pressed,other])
  await input('touchEnd',[other])
 }
 async function hold(on){
  if(!touch)return on?p.keyboard.down('j'):p.keyboard.up('j')
  pressed=on?[await finger('attack',1)]:[]
  await input(on?'touchStart':'touchEnd',pressed)
 }
 return Object.assign(client,{click,ar,tap,snap,wait,register,press,hold})
}

async function peer(id,i){
 const name=['飞鸟','归舟','月下风','霜叶'][i]
 const post=async p=>{
  const res=await fetch(base+'room',{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'application/json'}})
  const data=await res.json()
  assert.equal(data.error,undefined)
  return data
 }
 const {ticket}=await post({op:'account',name})
 const view={id,name,color:['#cc3d36','#299a86','#327fc7','#e28539'][i],avatar:[27,31,44,49][i]}
 const {uid,secret}=await post({...view,op:'join',ticket})
 let seq=0
 const client={uid}
 async function go(cmd,turn){
  const data=await post({...view,secret,op:cmd?'arena':'pulse',turn,cmd,seq:++seq,held:cmd==='attack'})
  client.a=data.arena
 }
 return Object.assign(client,{go})
}

function choose(c){
 const a=c.a,now=Date.now()
 if(!a||a.stage!=='fight'||now<a.started)return ''
 const p=a.players.find(p=>p.uid===c.uid)
 if(!p?.hp)return ''
 const h=a.mode==='raid'?a.hazard:a.players.find(q=>q.uid!==c.uid)?.cast
 if(h&&h.to>now&&h.to-now<1030&&(!h.target||h.target===c.uid)&&p.dodge<h.to&&p.guard<h.to){
  if(p.dodgeReady<=now)return 'dodge'
  if(p.guardReady<=now&&h.kind!=='beam')return 'guard'
 }
 if(a.mode==='raid'&&p.chi>=50&&p.healReady<=now&&a.players.some(p=>!p.hp&&!p.left))return 'heal'
 if(p.chi===100&&!p.charged)return 'burst'
 return ''
}

async function fight(a,b,peers){
 await Promise.all([a.wait('[data-arena="attack"]'),b.wait('[data-arena="attack"]')])
 const raid=a.a.mode==='raid',turn=a.a.turn
 const label=raid?six?'raid6':'raid':'duel'
 await Promise.all([a.hold(true),b.hold(true)])
 const deadline=Date.now()+121000
 let started=false,blocked=false,burst=false
 const next=async c=>{
  const now=Date.now(),k=choose(c)
  if(c.go)return c.go(k||'attack',turn)
  if(!k||c.last>now-490||!raid&&c===b)return
  c.last=now
  await c.press(k)
 }
 while(Date.now()<deadline&&a.a?.stage==='fight'){
  await Promise.all([a,b,...peers].map(next))
  const elapsed=Date.now()-a.a.started
  if(elapsed>1200&&!started){
   started=true
   await Promise.all([a.snap(label+'-start'),b.snap(label+'-start')])
  }
  if(!blocked&&a.a.players.some(p=>p.dodge>Date.now())){
   blocked=true
   await Promise.all([a.snap(label+'-dodge'),b.snap(label+'-dodge')])
  }
  if(!burst&&a.a.players.some(p=>p.cast?.kind==='burst')){
   burst=true
   await Promise.all([a.snap(label+'-burst'),b.snap(label+'-burst')])
  }
  await delay(peers.length?230:120)
 }
 await Promise.all([a.hold(false),b.hold(false)])
 await Promise.all([a.wait('.arEnd'),b.wait('.arEnd')])
 await delay(450)
 await Promise.all([a.snap(label+'-end'),b.snap(label+'-end')])
 const final=a.a
 assert.equal(final.turn,turn)
 assert.equal(final.winner,b.a.winner)
 assert.equal(final.stage,'done')
 assert.ok(final.players.every(q=>q.hits>=1))
 console.log(label,final.winner,final.combo,'pairs,',final.players.map(q=>[q.name,q.damage,q.escapes,q.blocked,q.healing]))
 assert.equal(a.receipt?.turn,turn)
 assert.equal(b.receipt?.turn,turn)
 if(raid){
  assert.equal(final.winner,'team')
  assert.ok(final.combo>0)
  assert.ok(final.players.some(q=>q.escapes||q.blocked))
  assert.equal(final.players.length,six?6:2)
  const result=await a.p.evaluate(()=>[lens.s.modes.arena.raids,lens.s.modes.vault.box.seal])
  assert.deepEqual(result,[1,1])
 }else assert.ok([a.uid,b.uid].includes(final.winner))
}
try{
 const a=await open(base+'#qa','desktop')
 await a.click('party');await a.register('沧海');await a.click('host');await a.wait('.roomCode')
 const link=await a.p.inputValue('#crewShare')
 assert.equal(link,base+'#crew='+a.id)
 const b=await open(link,'phone',true)
 await b.wait('#enrollName')
 await b.snap('invite');await b.register('流星');assert.equal(await b.p.inputValue('#joinCode'),a.id)
 await b.tap('[data-form="join"]');await b.wait('.roomCode');await a.wait('.onlineCrew .shipmate')
 const peers=six?await Promise.all([0,1,2,3].map(i=>peer(a.id,i))):[]
 await Promise.all([a.snap('room'),b.snap('room')])
 await a.click('party-arena/raid');await b.wait('[data-a="party-arena/join"]')
 await b.click('party-arena/join');await b.wait('.arWait')
 await a.wait('[data-arena="start"]:enabled')
 await Promise.all(peers.map(c=>c.go('join',a.a.turn)))
 await a.p.waitForFunction(n=>lens.party.arena?.players.length===n,2+peers.length)
 await Promise.all([a.snap('ready'),b.snap('ready')])
 await a.ar('start');await fight(a,b,peers)
 await a.ar('retry')
 await b.wait('[data-arena="join"]')
 assert.equal(a.a.players.length,1)
 await b.ar('join');await a.wait('[data-arena="start"]:enabled')
 await a.ar('exit');await a.wait('.roomCode');await b.wait('.arBattle[data-page=lost]')
 await b.ar('exit');await b.wait('.roomCode')
 await a.click('party-arena/choose')
 await a.click('party-challenge/'+b.uid)
 await b.wait('[data-a="party-arena/accept"]')
 await a.wait(".arWait")
 assert.equal(a.a.stage,'ready');assert.equal(a.a.target,b.uid)
 await Promise.all([a.snap('pending'),b.snap('challenge')])
 await b.click('party-arena/accept')
 await fight(a,b,[])
 await a.ar('retry');await b.wait('[data-arena="decline"]')
 await b.ar('decline');await b.wait('.roomCode');await a.wait('.arBattle[data-page=lost]')
 await a.ar('exit');await a.wait('.roomCode')
 await b.p.setViewportSize({width:844,height:390});await b.snap('landscape')
 await a.snap('returned')
 await a.click('depart');await b.click('depart')
 const saved=await a.p.evaluate(()=>[lens.s.modes.arena.raids,lens.s.modes.arena.duels,lens.s.modes.arena.receipts.length])
 assert.deepEqual(saved,[1,1,2])
 await a.p.reload();await a.p.waitForSelector('#start:enabled',{state:'attached'})
 assert.deepEqual(await a.p.evaluate(()=>[lens.s.modes.arena.raids,lens.s.modes.arena.duels,lens.s.modes.arena.receipts.length]),saved)
 assert.deepEqual(errors,[])
 console.log('OK · fresh invite, live PvE, PvP, withdrawal, rematch consent, chest, reload')
}finally{
 for(const browser of sessions)await browser.close().catch(()=>{})
 server.kill('SIGTERM')
 if(errors.length)console.error(errors)
}
