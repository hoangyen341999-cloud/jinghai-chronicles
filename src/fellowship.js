import {region} from './regions.js'
const fire=region('forge')
import {btn,esc,icon} from './mark.js'
import {paper} from './chart.js'
import {players,enroll,selectPlayer,nickname} from './identity.js'
import {found,mastery} from './memory.js'
import {zoneAt} from './regions.js'
import {floor} from './atlas.js'

const relative=player=>player.mode==='dive'?'龙宫水域':player.mode==='away'?'歇息中':zoneAt(player.x,player.z)?.name||'鲸海'
const surface=p=>!['dive','away'].includes(p.mode)
export function fellowship(sheet,player,state,api){
 let id='',secret='',members=[],timer,busy=false,rev=0,wave=false,fail=0
 const remote=/^https?:$/.test(location.protocol)
 const note=t=>{const n=sheet.querySelector('#playerNote');if(n)n.textContent=t;else api.toast(t)}
 function data(){
  const {p,trek,submerged}=api.world||{}
  const f=state.modes.visage?.face
  return {name:player.name,avatar:f?.animal?0:f?.likeness,color:state.color,coat:state.steed,x:p?.x,y:p?.y,z:p?.z,yaw:p?.yaw,run:p?.run,
   mode:!api.outside?'away':submerged?'dive':trek.pose||trek.mode||(p.boat?'boat':'walk')}
 }
 function roster(){
  const list=sheet.querySelector('.onlineCrew')
  if(!list||!id)return
  const lines=members.map(m=>btn('follow/'+m.uid,`<b>${esc(m.name)}${m.wave?' · 招手':''}</b><small>${relative(m)}${surface(m)?' · 会合':''}</small>`,'user','shipmate','',surface(m)?'':'disabled')).join('')
  const html=lines||'<p>等待朋友加入，同游码仅在队里有人时有效。</p>'
  const roomSize=sheet.querySelector('.roomCode small')
  if(roomSize)roomSize.textContent='同游码　'+(members.length+1)+' / 6'
  if(list.dataset.markup!==html){
   const key=list.contains(document.activeElement)&&document.activeElement.dataset.a
   list.innerHTML=html;list.dataset.markup=html
   if(key)[...list.querySelectorAll('button')].find(el=>el.dataset.a===key)?.focus({preventScroll:true})
  }
 }
 function sync(){
  const el=document.querySelector('#crewCount')
  if(el){el.textContent=id?'同游 '+(members.length+1):'奇遇';el.parentNode.dataset.a=id?'party':'discover';el.parentNode.classList.toggle('aboardCrew',!!id)}
  roster()
 }
 async function send(payload){
  return (await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(4700),keepalive:payload.op==='leave'})).json()
 }
 function leave(){
  rev++;clearTimeout(timer)
  if(id)send({op:'leave',id,secret}).catch(()=>{})
  members=[];id=secret='';fail=0;wave=busy=false;sync()
 }
 async function link(op,code){
  if(busy||!remote||!player.name)return
  const token=rev,greeting=wave
  busy=true;wave=false
  if(op!=='pulse')note('正在连接…')
  try{
   const result=await send({op,id:code||id,secret,...data(),wave:greeting})
   if(rev!==token){
    if(op!=='pulse'&&result?.id&&result?.secret)send({op:'leave',id:result.id,secret:result.secret}).catch(()=>{})
    return
   }
   if(result.error){
    leave();if(api.inMenu)api.menu()
    note(result.error);return
   }
   if(!/^[A-Z2-9]{6}$/.test(result.id)||!Array.isArray(result.peers))throw Error()
   const old=members
   id=result.id;secret=result.secret;members=result.peers.filter(m=>nickname(m?.name)&&/^[a-f0-9]{12}$/.test(m.uid))
   fail=0
   if(op!=='pulse'){
    if(api.inMenu)api.menu()
    else api.toast('同游码 '+id+' · 点同游查看伙伴')
   }
   else{
    for(const m of members){
     const prev=old.find(p=>p.uid===m.uid)
     if(!prev)api.toast(m.name+' 来到了鲸海')
     else if(m.wave&&!prev.wave)api.toast(m.name+' 向你招手')
    }
    if(old.length>members.length)api.toast('有伙伴离开了队伍')
   }
   const me=data()
   if(me.mode!=='away'&&members.some(m=>surface(m)&&surface(me)&&Math.hypot(m.x-me.x,m.y-me.y,m.z-me.z)<5&&Math.hypot(m.x-fire.x,m.z-fire.z)<6)&&
      found(state,'party/forge','双星共铸','与同游的伙伴在赤霄火山相聚，点亮双星焰。')){api.save();api.toast('双星共铸 · 一同在炉边点亮了双星焰')}
   sync()
  }catch{
   if(token!==rev)return
   if(greeting)wave=true
   if(!id)note('无法连接同游服务。请从配套启动器进入。')
   else if(++fail>=3){leave();if(api.inMenu)api.menu();note('连接中断，已回到单人游览。')}
  }finally{
   if(token===rev){
    busy=false
    if(id)timer=setTimeout(()=>link('pulse'),document.hidden?4200:fail?1300:220)
   }
  }
 }
 function menu(){
  const list=players(),name=esc(player.name)
  const other=list.filter(p=>p.key!==player.key)
  const row=(label,key,act,n)=>`<form class="signIn"><input id="${key}" aria-label="${label}" placeholder="${label}" maxlength="${n}" spellcheck="false" autocomplete="off"><button type="submit" class="solid" data-form="${act}">${act==='sign'?'注册玩家名':'加入队伍'}</button></form>`
  const invite=id?`<div class="roomCode"><div><small>同游码　${members.length+1} / 6</small><strong>${id}</strong></div>${btn('salute','招手','heart','solid')}${btn('depart','离队','back')}</div>
   <div class="crew onlineCrew"></div><small>点队友可在地面会合。两人一起到赤霄火山，试试点亮双星焰。</small>
   <div class="hostRow">${btn('discover','山海奇遇','bag')}${btn('hop/forge','去炉边会合','sun')}</div>`:
   !player.name?'<p>取一个昵称，就能邀请朋友结伴旅行。</p>':
   !remote?'<p>离线版可单人游玩。与朋友同游，请从配套服务的地址进入。</p>':
   `<div class="hostRow">${btn('host','创建队伍','user','solid')}${row('六位同游码','joinCode','join',6)}</div>`
  sheet.innerHTML=paper('party',`<div class="ledger">
    <div class="ledgerName"><i>${icon('user')}</i><div><strong>${name||'未署名的行者'}</strong><small>第 ${mastery(state).rank} 阶　·　${Object.keys(state.found).length} 次发现　·　本机存档</small></div></div>
    ${!name?row('输入昵称，最多 12 字','enrollName','sign',24):''}
    <p role="status" id="playerNote"></p>
    <h3>结伴同游</h3>${invite}
    <p>适合在可信的同一网络中使用。入队后共享昵称、位置、动作、预设角色编号、披风底色和马匹。捏脸数据和个人照片只留在本机。各自保存寻宝进度，挑战与潜水独自进行。</p>
    ${name?`<details ${other.length?'open':''}><summary>本机名册 · 切换或新建</summary><div class="crew">${other.map(p=>btn('switch/'+p.key,esc(p.name),'user','shipmate')).join('')}</div>${row('给新玩家取昵称','enrollName','sign',24)}</details>`:''}
    <small>${name?'新增玩家会从头开始，切换时会重新载入。':'首次注册会保留当前进度。'}同一设备上的人可切换名册。换浏览器或网址前请在设置中导出行囊。</small>
   </div>`,'行者名册')
  if(id)roster()
  sheet.querySelectorAll('form').forEach(f=>f.onsubmit=e=>{e.preventDefault();act(f.querySelector('button').dataset.form)})
 }
 async function act(key,param){
  try{
   if(key==='sign'||key==='switch'){
    if(!api.save()){note('本页暂不能写入，先在设置中导出行囊，再刷新重试。');return}
    if(key==='switch'){selectPlayer(param);leave();location.reload();return}
    const name=sheet.querySelector('#enrollName').value
    const p=navigator.locks?await navigator.locks.request('lingqi-enroll',()=>enroll(name)):enroll(name)
    if(player.key!==p.key){leave();location.reload();return}
    player.name=p.name;api.refresh();api.menu();note('已为 '+p.name+' 记下这段旅程')
   }else if(key==='host'||key==='join'){
    const code=sheet.querySelector('#joinCode')?.value.trim().toUpperCase()
    if(key==='join'&&!/^[A-Z2-9]{6}$/.test(code)){note('请填写朋友的六位同游码');return}
    if(!api.outside)api.begin()
    if(api.world)link(key,code)
    else note('三维同游需要 WebGL 2')
   }else if(key==='depart'){leave();api.menu()}
   else if(key==='salute'){wave=true;api.back();api.toast('已向伙伴招手')}
   else if(key==='follow'){
    const m=members.find(p=>p.uid===param)
    if(!m||!surface(m))return
    const x=m.x+2*Math.sin(m.yaw+1.58),z=m.z+2*Math.cos(m.yaw+1.58)
    const y=floor(x,z,m.y)
    api.meet(y<.2&&floor(m.x,m.z,m.y)>2?{x:m.x,z:m.z,y:m.y,view:m.yaw}:{x,z,y,view:Math.atan2(x-m.x,z-m.z)+.7,zoom:5.82})
   }
  }catch(e){note(e.name==='Error'?e.message:'无法写入名册，请检查本机存储空间')}
 }
 window.addEventListener('pagehide',leave)
 return {menu,act,leave,get id(){return id},get members(){return members}}
}
