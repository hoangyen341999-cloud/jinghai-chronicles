import {btn,esc,icon} from './mark.js'
import {paper} from './chart.js'
import {players,enroll,selectPlayer,nickname} from './identity.js'
import {found,mastery} from './memory.js'
import {zoneAt} from './regions.js'
import {floor} from './atlas.js'
import {steer} from './journey.js'
import {crewAccount,post,remote} from './crew-account.js'
import {inForge,pads,padAt,canStrike,furnace} from './twin-flame.js'
import {vaultField} from './vault-field.js'
import {cleanWings} from './wing-rules.js'
import {arenaSession} from './arena-session.js'
import {arenaBattle} from './arena.js'

const relative=p=>p.mode==='dive'?'龙宫水域':p.mode==='away'?'歇息中':zoneAt(p.x,p.z)?.name||'鲸海'
const surface=p=>!['dive','away'].includes(p.mode)
const codePattern=/^[A-Z2-9]{6}$/
export const invitation=()=>/^#crew=([A-Z2-9]{6})$/i.exec(location.hash)?.[1].toUpperCase()||''
const peerId=uid=>typeof uid==='string'&&/^[a-f0-9]{12}$/.test(uid)
export function serviceAddress(value){
 try{
  const u=new URL(value)
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||!/^\/(?:jinghai-chronicles\/)?(?:(?:cn|en)\/?)?$/.test(u.pathname))return ''
  if(u.search&&!/^\?lang=[a-z]{2,3}(?:-[a-z]{2,4})?$/i.test(u.search))return ''
  return u.origin+u.pathname+u.search+(/^#crew=[A-Z2-9]{6}$/i.test(u.hash)?u.hash:'')
 }catch{return ''}
}
export function fellowship(sheet,player,state,api){
 let id='',secret='',uid='',share='',members=[],timer,busy=false,rev=0,wave=false,fail=0,flame=null,field=null
 const queue=[]
 let codeDraft=invitation(),lastMatch='',lastRoster='',nextFetch=0,framePad=null
 const session=()=>id?{id,secret}:{}
 const account=crewAccount(player,state,api,session,()=>{
  roster();api.updateMarket?.()
 })
 const note=t=>{const n=sheet.querySelector('#playerNote');if(n)n.textContent=t;else api.toast(t)}
 const arena=arenaSession(state,{
  save:api.save,toast:api.toast,sfx:api.sfx,note,refresh:roster,enter:api.arena,menu:api.menu,
  inMenu:()=>api.inMenu,offline:()=>!!fail||!id,send:order=>link('arena',order)
 })
 // Whitelist scalars before sending. Even a damaged/imported save cannot send
 // face pixels, custom meshes, names of saved images, letters or diary entries.
 function data(){
  const {p,trek,submerged}=api.world||{},face=state.modes.visage?.face
  const value=x=>Number.isFinite(x)?x:0
  return {name:player.name,avatar:face?.animal?0:value(face?.likeness),
   color:typeof state.color==='string'&&/^#[a-f0-9]{6}$/i.test(state.color)?state.color:'#cc4334',
   coat:value(state.steed),x:value(p?.x),y:value(p?.y),z:value(p?.z),yaw:value(p?.yaw),run:value(p?.run),
   lantern:state.modes.vault?.seal>state.time,
   wing:api.outside&&trek?.mode==='wing'?cleanWings(state.wings):undefined,
   mode:!api.outside?'away':submerged?'dive':trek?.pose||trek?.mode||(p?.boat?'boat':'walk')}
 }
 const inviteLink=()=>share+'#crew='+id
 function fill(selector,html){
  const list=sheet.querySelector(selector)
  if(!list||list.dataset.markup===html)return
  const key=list.contains(document.activeElement)&&document.activeElement.dataset.a
  list.innerHTML=html;list.dataset.markup=html
  if(key)[...list.querySelectorAll('button')].find(el=>el.dataset.a===key)?.focus({preventScroll:true})
 }
 function roster(){
  if(!api.inMenu)return
  const friends=account.state?.friends||[]
  const stop=account.busy?'disabled':''
  if(id){
   const roomSize=sheet.querySelector('.roomCode small')
   if(roomSize)roomSize.textContent=fail?'正在重连…':'同游码　'+(members.length+1)+' / 6'
   const lines=members.map(m=>{
    const f=friends.find(v=>v.uid===m.uid)
    const add=f?.accepted?btn('market/gift-'+m.uid,'赠礼','heart','pearl'):f?'<small>已递名帖</small>':
     btn('party-invite/'+m.uid,'加好友','plus','pearl','',stop)
    return '<div class="crewMember">'+btn('follow/'+m.uid,`<b>${esc(m.name)}${m.wave?' · 招手':''}</b><small>${m.uid.slice(-4)} · ${esc(relative(m))}${surface(m)?' · 会合':''}</small>`,'user','shipmate','',surface(m)&&!fail?'':'disabled')+add+'</div>'
   }).join('')
   fill('.onlineCrew',fail?'<p>已切回单人游览，正尝试恢复队伍。也可以直接离队。</p>':lines||'<p>把同游码告诉好友。最后一人离开后，房间会关闭。</p>')
   fill('.crewArena',arena.markup(members,fail))
   const started=flame&&flame.stage<3
   const at=inForge(api.world?.p)&&!api.world?.submerged
   const action=!at?btn('hop/forge','去炉边会合','sun','solid'):started?btn('back','回到阵前','blade','solid'):btn('party-fire','点亮双阵','sun','solid','',members.length&&!fail?'':'disabled')
   fill('.crewForge',`<div><strong>双星合铸${started?' · 第 '+flame.stage+' 轮':''}</strong><small>各站一阵，十秒内先后落锤，再换位。得同心结、炉心火和 18 贝钱，每 90 秒一次。末轮霜阵另得墨、珠，焰阵另得符、砂。</small></div>${action}`)
  }
  const rows=friends.map(f=>{
   if(!peerId(f.uid))return ''
   const action=f.accepted?btn('market/gift-'+f.uid,'赠礼','heart'):!f.outgoing?btn('party-accept/'+f.uid,'接受','','solid','',stop):''
   return '<div class="crewMember"><span><b>'+esc(f.name)+'</b><small> · '+f.uid.slice(-4)+' · '+(f.accepted?'已结交':f.outgoing?'等待答复':'递来名帖')+'</small></span>'+action+
    btn('party-remove/'+f.uid,f.accepted?'解除':f.outgoing?'撤回':'婉拒','','pearl','',stop)+'</div>'
  }).join('')
  const list=account.state?rows||'<small>点队友旁的「加好友」递交名帖。双方同意后，离队也能互赠和交易。</small>':''
  fill('#crewFriends',list)
  const current=sheet.querySelector('#crewLedger')
  if(current)current.textContent=account.down?account.last:account.state?'好友 '+friends.filter(f=>f.accepted).length+' 人':'连接名帖后可查看好友'
 }
 function sync(){
  const el=document.querySelector('#crewCount')
  if(el){
   el.textContent=id?(fail?'重连中':'同游 '+(members.length+1)):'奇遇'
   el.parentNode.dataset.a=id?'party':'discover';el.parentNode.classList.toggle('aboardCrew',!!id)
  }
  roster()
 }
 function leave(){
  rev++;clearTimeout(timer)
  if(id)post({op:'leave',id,secret}).catch(()=>{})
  arena.reset()
  members=[];id=secret=uid=share=lastRoster='';flame=framePad=null;queue.length=0;fail=0;wave=busy=false;sync()
  api.updateMarket?.()
 }
 function later(delay){
  clearTimeout(timer)
  if(id)timer=setTimeout(()=>link('pulse'),delay)
 }
 function disconnected(){
  if(!id)return
  if(!fail){api.toast('连接中断 · 先单人游览，正在重连');members=[];flame=null;queue.length=0}
  fail++;sync()
 }
 async function link(op,code){
  if(!remote()||!player.name||op==='pulse'&&!id)return
  if(busy){
   if(op==='ignite'||op==='hammer')queue.splice(0,queue.length,[op])
   if(op==='arena'){
    // A quick tap during an in-flight heartbeat is still one stroke. Keep
    // discrete skills in order, but never replay an old backlog after leaving.
    const last=queue[queue.length-1]?.[1]
    if(last?.cmd==='attack'&&code.cmd==='release'){last.held=false;return}
    if(code.cmd==='withdraw')queue.length=0
    else if(last?.cmd===code.cmd)queue.pop()
    if(queue.length>=3)queue.shift()
    queue.push([op,code])
   }
   return
  }
  if(op==='pulse'&&(code=arena.renew()))op='arena'
  clearTimeout(timer)
  const token=rev,greeting=wave,initial=op==='host'||op==='join'
  busy=true;wave=false
  if(initial)note('正在连接…')
  try{
   if(initial&&!await account.read()){note(account.last);return}
   if(rev!==token)return
   const payload={op,id:initial?code:id,secret,...data(),wave:greeting}
   if(initial)payload.ticket=account.ticket
   if(op==='arena')Object.assign(payload,code)
   if(arena.receipt)payload.receipt=arena.receipt
   if(op==='hammer'){payload.turn=flame?.turn;payload.stage=flame?.stage}
   const sent=performance.now()
   let result=await post(payload)
   if(rev===token&&result.code==='expired'&&id){
    result=await post({op:'join',id,ticket:account.ticket,...data()})
   }
   if(rev!==token){
    if(result?.id&&result?.secret)post({op:'leave',id:result.id,secret:result.secret}).catch(()=>{})
    return
   }
   if(result.error){
    if(!initial&&result.error.includes('频繁')){disconnected();return}
    if(id){const last=id;leave();codeDraft=last;if(api.inMenu)api.menu()}
    note(result.error);return
   }
   if(!codePattern.test(result.id)||!peerId(result.uid)||!Array.isArray(result.peers)||!/^[a-f0-9]{48}$/.test(result.secret))throw Error()
   const old=members,wasDown=fail
   id=result.id;secret=result.secret;uid=result.uid;codeDraft=id
   const base=serviceAddress(result.share)||serviceAddress(location.href)||location.origin+'/'
   const url=new URL(base)
   url.hash=''
   if(url.searchParams.has('lang')||/\/(?:cn|en)\/?$/.test(url.pathname))url.searchParams.set('lang',document.documentElement.lang.split('-')[0]||'zh')
   share=url.href
   members=result.peers.filter(m=>nickname(m?.name)&&peerId(m.uid)&&[m.x,m.y,m.z,m.run,m.yaw].every(Number.isFinite))
   const prev=flame
   flame=result.flame;fail=0
   arena.sync(result,op==='arena'?code:null,performance.now()-sent)
   if(initial){
    if(api.inMenu)api.menu()
    else api.toast('同游码 '+id+' · 点同游查看伙伴')
   }else if(wasDown)api.toast('已恢复同游 · '+id)
   else{
    for(const m of members){
     const peer=old.find(p=>p.uid===m.uid)
     if(!peer)api.toast(m.name+' 来到了鲸海')
     else if(m.wave&&!peer.wave)api.toast(m.name+' 向你招手')
    }
    if(old.length>members.length)api.toast('有伙伴离开了队伍')
   }
   const me=data()
   if(surface(me)&&members.some(m=>surface(m)&&Math.hypot(m.x-me.x,m.y-me.y,m.z-me.z)<5&&Math.hypot(m.x-furnace.x,m.z-furnace.z)<6)&&
      found(state,'party/forge','双星共铸','与同游的伙伴在赤霄火山相聚，点亮双星焰。')){api.save();api.toast('双星共铸 · 一同在炉边点亮了双星焰')}
   if(result.notice)note(result.notice)
   if(flame?.stage===1&&prev?.turn!==flame.turn)api.toast(inForge(me)?'霜焰双阵已亮，和伙伴各选一阵':'伙伴已点亮双阵，从「同游」赶赴赤霄火山')
   if(flame?.stage===2&&prev?.stage!==2)api.toast('第一锤已落 · 两人交换阵位，再来一锤')
   if(flame?.stage===3&&lastMatch!==flame.turn){
    lastMatch=flame.turn
    if(flame.hits[uid]!=null){
     found(state,'party/twin','霜焰一心','与好友交换阵位，合铸双星。');api.save();api.sfx('win')
     const bonus=flame.hits[uid]===0?'云纹墨、鲛人珠':'乘风符、流星砂'
     api.toast(flame.rewards.includes(uid)?'合铸成了 · 同心结、炉心火、'+bonus+'和 18 贝钱已入好友集市':'合铸成了 · 奖励间隔 90 秒，库存满时不重复发放',5400)
    }
   }
   const stamp=members.map(m=>m.uid).join(',')
   const update=account.state?.revision!==result.revision
   if((stamp!==lastRoster||update||wasDown)&&!account.busy&&Date.now()>=nextFetch){
    nextFetch=Date.now()+1000;lastRoster=stamp
    account.read().then(ok=>{
     if(ok&&update&&account.state?.history[0]&&token===rev&&flame?.stage!==3)note(account.state.history[0].note)
    })
   }
   sync()
  }catch{
   if(token!==rev)return
   if(greeting)wave=true
   if(!id)note('无法连接同游服务。请检查地址或从配套服务进入。')
   else disconnected()
  }finally{
   if(token===rev){
    busy=false
    const action=queue.shift()
    if(id&&action&&!fail)link(...action)
    else later(document.hidden?3400:fail?Math.min(6000,700*fail):arena.active?365:flame?.stage<3?210:550)
   }
  }
 }
 function menu(){
  const list=players(),name=esc(player.name),other=list.filter(p=>p.key!==player.key)
  const row=(label,key,act,n)=>`<form class="signIn"><input id="${key}" aria-label="${label}" placeholder="${label}" maxlength="${n}" spellcheck="false" autocomplete="off" value="${act==='join'?esc(codeDraft):''}"><button type="submit" class="solid" data-form="${act}">${act==='sign'?'注册玩家名':act==='connect'?'打开游戏':'加入队伍'}</button></form>`
  const invite=id?`<div class="roomCode"><div><small>同游码　${members.length+1} / 6</small><strong>${id}</strong></div>${btn('party-copy','复制邀请','','pearl')}${btn('salute','招手','heart','solid')}${btn('depart','离队','back')}</div>
   <input id="crewShare" hidden readonly aria-label="邀请链接" value="${esc(inviteLink())}">
   <div class="crewArena"></div><div class="crew onlineCrew"></div><div class="crewForge"></div>`:
   !remote()?'<p>单人离线可用百宝箱和商铺。朋友已开服时，输入对方的游戏网址或完整邀请链接，在新标签页登记昵称。</p>'+row('http://主机地址:4266/ 或 HTTPS 邀请链接','crewAddress','connect',512):
   !player.name?codeDraft?'<p>收到同游邀请 · <strong>'+esc(codeDraft)+'</strong></p><p>登记昵称后，点击「加入队伍」。</p>':'<p>先给这段旅程取个昵称，再创建队伍或使用同游码。</p>':
   `<div class="hostRow">${btn('host','创建队伍','user','solid')}${row('六位同游码','joinCode','join',6)}</div>`
  sheet.innerHTML=paper('party',`<div class="ledger">
    <div class="ledgerName"><i>${icon('user')}</i><div><strong>${name||'未署名的行者'}</strong><small>第 ${mastery(state).rank} 阶　·　${Object.keys(state.found).length} 次发现　·　本机存档</small></div></div>
    ${!name?row('输入昵称，最多 12 字','enrollName','sign',24):''}
    <p role="status" id="playerNote"></p>
    ${invite}
    <div class="crewWays">${btn('vault','空间百宝箱','bag')}${btn('market/crew','好友集市','sail')}${btn('discover','山海奇遇','compass')}</div>
    ${name&&remote()?'<div class="crewAddressBook"><span id="crewLedger"></span>'+btn('party-read','刷新名帖','undo')+'</div><div id="crewFriends"></div>':''}
    <p>${remote()?'请与好友从同一服务进入。':'文件版与其他网址的本机存档各自独立。'}入队共享昵称、位置、动作、预设角色编号、衣色、翼具与坐骑。个人照片、捏脸细节和游记留在本机。大世界、双星合铸、组队伏魔和好友切磋同步，其他挑战、潜水和守城各自进行。</p>
    ${name?`<details ${other.length?'open':''}><summary>本机名册 · 切换或新建</summary><div class="crew">${other.map(p=>btn('switch/'+p.key,esc(p.name),'user','shipmate')).join('')}</div>${row('给新玩家取昵称','enrollName','sign',24)}</details>`:''}
    <small>${name?'新增玩家从头开始，切换时重新载入。':'首次注册保留当前进度。'}本机名册可切换玩家和联机身份，请只在可信设备及网络中使用。导出行囊不含联机名帖。</small>
   </div>`,'好友同游')
  roster()
  sheet.querySelectorAll('form').forEach(f=>f.onsubmit=e=>{e.preventDefault();act(f.querySelector('button').dataset.form)})
 }
 async function act(key,param){
  try{
   if(key==='sign'||key==='switch'){
    if(!api.save()){note('本页暂不能写入，先在设置中导出行囊，再刷新重试。');return}
    if(key==='switch'){selectPlayer(param);leave();location.reload();return}
    const name=sheet.querySelector('#enrollName').value
    const p=navigator.locks?await navigator.locks.request('lingxiao-enroll',()=>enroll(name)):enroll(name)
    if(player.key!==p.key){leave();location.reload();return}
    player.name=p.name;api.refresh();api.menu();note('已为 '+p.name+' 记下这段旅程')
   }else if(key==='connect'){
    const url=serviceAddress(sheet.querySelector('#crewAddress').value.trim())
    if(!url){note('请填写完整的 HTTP 或 HTTPS 游戏根地址');return}
    window.open(url,'_blank','noopener,noreferrer')
   }else if(key==='host'||key==='join'){
    const code=sheet.querySelector('#joinCode')?.value.trim().toUpperCase()
    if(key==='join'&&!codePattern.test(code)){note('请填写朋友的六位同游码');return}
    if(!api.outside)api.begin()
    if(api.world)link(key,code)
    else note('三维同游需要 WebGL 2')
   }else if(key==='depart'){leave();api.menu()}
   else if(key==='party-arena'||key==='party-challenge')arena.act(key,param)
   else if(key==='salute'){wave=true;api.back();api.toast('已向伙伴招手')}
   else if(key==='party-copy'){
    const link=inviteLink(),local=/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(link)
    const input=sheet.querySelector('#crewShare')
    input.hidden=false;input.select()
    try{await navigator.clipboard.writeText(link);note('邀请已复制，好友打开后即可填名入队')}
    catch{note('长按或复制下方邀请链接分享给好友')}
    if(local)note('此链接仅本机可用。跨设备请用 npm run lan 打开 4266 端口，或使用部署好的同一 HTTPS 服务。')
   }else if(key==='party-read'){
    const ok=await account.read();note(ok?'好友名帖已更新':account.last)
   }else if(['party-invite','party-accept','party-remove'].includes(key)){
    const f=account.state?.friends.find(p=>p.uid===param)
    if(key==='party-remove'&&f?.accepted&&!window.confirm('解除与 '+f.name+' 的好友关系？之后只能在同队时交易。'))return
    await account.write(key.slice(6),{to:param})
    note(account.pending?'请到好友集市核对上一笔流水':account.last)
   }else if(key==='party-fire'){
    api.back()
    if(api.world?.first)api.world.observe(false)
    link('ignite')
   }else if(key==='party-pad'){
    const w=api.world,p=pads[Number(param)]
    if(!p||!w||!inForge(w.p)||!flame)return
    w.stop()
    if(w.trek.pose||w.trek.mode)w.trek.reset()
    // Frame both anvil pads, especially on a portrait phone. Manual rotation
    // cancels the assist, and ordinary movement always keeps its own camera.
    const narrow=innerWidth/innerHeight<.82
    framePad={view:w.p.view,target:(Number(param)?1:-1)*(narrow?1.01:.39),zoom:narrow?10.4:7.65,t:0}
    steer(w.p,{x:p.x,z:p.z});api.sfx('tap')
   }else if(key==='party-beat')link('hammer')
   else if(key==='follow'){
    const m=members.find(p=>p.uid===param)
    if(!m||!surface(m))return
    const x=m.x+2*Math.sin(m.yaw+1.58),z=m.z+2*Math.cos(m.yaw+1.58)
    const y=floor(x,z,m.y)
    api.meet(y<.2&&floor(m.x,m.z,m.y)>2?{x:m.x,z:m.z,y:m.y,view:m.yaw}:{x,z,y,view:Math.atan2(x-m.x,z-m.z)+.7,zoom:5.82})
   }
  }catch(e){note(e.name==='Error'?e.message:'无法写入名册，请检查本机存储空间')}
 }
 function draw(p,t,hidden){
  if(!field&&!flame&&!state.modes.vault)return
  if(framePad){
   const f=framePad
   if(!flame||hidden||!inForge(p)||Math.abs(f.view-p.view)>.003)framePad=null
   else{
    const k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(f.t?t-f.t:.016)*8)
    f.t=t
    f.view=p.view+=Math.atan2(Math.sin(f.target-p.view),Math.cos(f.target-p.view))*k
    p.zoom+=(f.zoom-p.zoom)*k
    if(Math.abs(f.target-f.view)<.01||k===1)framePad=null
   }
  }
  field??=vaultField(api.world.fieldKit.home,state)
  field(p,t,flame,uid,members,hidden)
 }
 function hud(p){
  if(!flame||!inForge(p)||flame.stage===3)return null
  const side=padAt(p),allowed=canStrike(flame,uid,side),pressed=flame.hits[uid]!=null
  const ready=allowed&&flame.ready.includes(uid)
  if(flame.stage===2&&flame.first[uid]==null)return null
  const text=pressed?'等伙伴落锤':ready?'现在落锤':allowed?'站稳一秒':flame.stage===2?'交换阵位':'两人各选一阵'
  const mark=Object.values(flame.hits)
  const pad=i=>btn('party-pad/'+i,(mark.includes(i)?'✓ ':'')+pads[i].name+'阵','','pearl','',side===i||!canStrike(flame,uid,i)?'disabled':'')
  const action=btn('party-beat',pressed?'已落锤':'落锤','blade','solid','',ready&&!pressed?'':'disabled')
  const hint=flame.stage+' / 2　'+text+'　<span id="beatClock"></span>'
  const clock=document.querySelector('#beatClock')
  if(clock)clock.textContent=(pressed?flame.beat:flame.remaining)+' 秒'
  return ['flame'+[flame.stage,side,ready,pressed,...mark].join('-'),'<div class="airstrip crewAnvil"><small>'+hint+'</small><div>'+pad(0)+action+pad(1)+'</div></div>']
 }
 window.addEventListener('pagehide',leave)
 window.addEventListener('online',()=>{if(id&&!busy)later(20)})
 window.addEventListener('offline',disconnected)
 document.addEventListener('visibilitychange',()=>{if(id&&!busy&&!document.hidden)later(20)})
 return {menu,act,leave,account,draw,hud,battle:(host,battleApi,kit)=>arenaBattle(host,state,battleApi,kit,arena),
  get id(){return id},get members(){return members},get flame(){return flame},get arena(){return arena.arena},get disconnected(){return !!fail}}
}
