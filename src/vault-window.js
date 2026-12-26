import {paper} from './chart.js'
import {btn,esc,icon} from './mark.js'
import {remote} from './crew-account.js'
import {vault,wares,ware,dyes,tradeLocal,consume,handCount,handLimit} from './vault.js'

// Each small brass setting encloses a different silhouette. The same emblem is
// used in the inventory, the inspection pane and a listing's confirmation.
const shapes={
 wind:['M16 5L46 11L38 57L8 50Z','M15 17L42 22M15 38L39 43M19 48L29 50M18 31Q26 23 32 31Q31 38 26 33M20 21L29 25M31 9L34 2M36 11L44 4'],
 star:['M30 6L39 22L58 28L42 38L39 56L26 43L7 46L16 29L7 13L25 18Z','M30 6L29 30L39 56M58 28L29 30L7 46M29 30L7 13M23 21L39 24L37 37L24 38Z'],
 pearl:['M6 30Q1 16 15 16Q16 6 27 13Q32 4 39 13Q50 8 51 18Q64 19 57 31L40 52L24 52Z','M15 17L27 45M50 17L38 45M27 13L30 42M39 13L35 44M7 31Q34 54 57 31M23 52Q31 57 41 52'],
 ink:['M21 6H44L45 13L40 20L51 28L47 52L32 59L15 52L12 28L25 20L20 13Z','M21 13H44M25 20H39M13 29L32 37L50 29M17 48L32 53L47 48M32 37V52M25 23L20 28L32 32L42 27L39 22'],
 ember:['M33 3C40 23 55 21 44 38Q55 34 55 23C63 43 48 58 32 59C16 59 4 47 10 26Q15 35 22 34C15 21 34 16 33 3Z','M30 55Q13 45 31 33Q37 29 33 21Q46 36 36 41Q42 44 44 39Q46 51 35 55M32 47L31 53'],
 seal:['M32 4L44 16L52 11L59 22L50 32L55 40L46 47L39 40L32 48L24 40L16 47L8 39L14 31L5 21L13 12L20 16Z','M14 31L32 13L50 32M15 20L32 39L51 21M25 41L45 18M20 17L40 40M20 26L32 36L43 26L32 18ZM30 47L24 60M33 48L38 60M29 54L35 54']
}
function jewel(w,instance){
 const [shape,lines]=shapes[w.id],id='lxgem-'+instance+'-'+w.id
 return `<svg class="lxJewel" viewBox="-5 -5 74 74" aria-hidden="true">
 <defs><linearGradient id="${id}" x1=".43" x2=".68" y2="1"><stop stop-color="#fff6ce"/><stop offset=".44" stop-color="${w.hue}"/><stop offset="1" stop-color="${w.hue}" stop-opacity=".42"/></linearGradient></defs>
 <circle cx="32" cy="32" r="34" fill="none" stroke="#f2ce8b" stroke-dasharray="1.3 4.85" opacity=".54"/>
 <g ${w.id==='wind'?'transform="translate(5 1)"':''} stroke-linecap="round" stroke-linejoin="round"><path d="${shape}" fill="url(#${id})" stroke="#ffe5ab" stroke-width="1.45"/>
 <path d="${lines}" fill="none" stroke="${w.id==='seal'?'#8b2332':w.id==='ember'?'#fff0a1':'#284658'}" stroke-width="2.05" opacity=".8"/></g>
 ${w.id==='pearl'?'<circle cx="32" cy="34" r="13" fill="#d8eeff" stroke="#5387aa" stroke-width="2"/><circle cx="27" cy="29" r="4" fill="white"/>':''}
 <path d="M51 2L53 7L58 9L53 11L51 16L49 11L44 9L49 7Z" fill="#fff3cc"/></svg>`
}
const control=(id,title,solid=false,disabled=false)=>`<button type="button" data-stock="${id}" class="${solid?'solid':'pearl'}" ${disabled?'disabled':''}>${title}</button>`
const money=n=>'<span class="lxMoney"><i></i>贝钱 <b>'+n+'</b></span>'
const log=lines=>'<details class="lxBook"><summary>往来账 · 最近 '+lines.length+' 笔</summary><ol>'+lines.map(note=>'<li>'+esc(note)+'</li>').join('')+'</ol></details>'
const memberId=p=>/^[a-f0-9]{12}$/.test(p.uid)
export function vaultWindow(sheet,s,player,party,api){
 const account=party.account
 let page='vault',selected='wind',shade=0,host,feedback='',draft=null,choice='',timer,preview=null
 const active=()=>host?.isConnected
 const contacts=()=>{
  const all=[...party.members,...(account.state?.friends||[]).filter(q=>q.accepted)]
  return [...new Map(all.filter(memberId).map(f=>[f.uid,f])).values()]
 }
 function menu(key,param){
  page=key==='vault'?'vault':param==='crew'||param?.startsWith('gift-')?'crew':'market'
  draft=null;preview=null;feedback=''
  choice=param?.startsWith('gift-')?param.slice(5):''
  if(!ware(selected))selected='wind'
  shade=dyes.findIndex((_,i)=>!vault(s).ink.includes(i))
  const tab=(action,title,k)=>btn(action,title,'',page===k?'lxOn':'','','aria-pressed="'+(page===k)+'"')
  const navigation='<div class="lxTabs">'+tab('vault','百宝箱','vault')+tab('market','本机商铺','market')+tab('market/crew','好友集市','crew')+btn('party','好友同游','','')+'</div>'
  sheet.innerHTML=paper('lxChest',navigation+'<section id="lxInventory"></section>',page==='vault'?'空间百宝箱':'交易市场')
  host=sheet.querySelector('#lxInventory')
  host.onclick=e=>{
   const item=e.target.closest('button[data-stock]')
   if(!item||item.disabled)return
   const [action,value]=item.dataset.stock.split('/')
   act(action,value)
  }
  host.oninput=e=>{
   if(e.target.id==='lxRecipient')choice=e.target.value
   if(e.target.id==='lxQty'||e.target.id==='lxPrice')saveDraft()
  }
  render()
  if(page==='crew'&&account.state){
   account.read()
   timer=setInterval(()=>{if(!document.hidden&&!account.busy&&!party.disconnected&&navigator.onLine)account.read()},3600)
  }
  return ()=>{clearInterval(timer);host=null}
 }
 function saveDraft(){
  if(!active())return
  const qty=host.querySelector('#lxQty'),price=host.querySelector('#lxPrice')
  if(qty&&price)draft={qty:qty.value,price:price.value}
 }
 function grid(q){
  const description=page==='vault'?'箱内':page==='market'?'售价':'联机'
  return '<div class="lxItems">'+wares.map(w=>{
   const id=w.id,on=selected===id,amount=page==='market'?w.cost:q.box[id]
   return `<button type="button" data-stock="pick/${id}" style="--gem:${w.hue}" class="lxItem ${on?'lxChosen':''}" aria-pressed="${on}">
    ${jewel(w,'grid')}<b>${w.name}</b><small>${description} ${amount}${page==='vault'&&q.hand[id]?'<strong> · 持 '+q.hand[id]+'</strong>':''}</small></button>`
  }).join('')+'</div>'
 }
 function body(q,w,detail){
  return `<div class="lxBody">${grid(q)}<div class="lxDetail" style="--gem:${w.hue}">
   <div class="lxName">${jewel(w,'card')}<div><h3>${w.name}</h3><small>${page==='crew'?'联机库存 '+q.box[selected]:'箱内 '+q.box[selected]+'　随身 '+q.hand[selected]}</small></div></div>
   <p>${w.text}</p>${detail}</div></div>`
 }
 function local(){
  const q=vault(s),w=ware(selected),id=w.id
  const has=q.hand[id],stock=q.box[id],held=handCount(q)
  let action=''
  if(page==='vault'){
   if(id==='ink')action=shade<0?'<small>云纹四色已全部收入千色坞。</small>':
    '<div class="lxColors">'+dyes.map((d,i)=>`<button type="button" title="${d.name}" aria-label="${d.name}" data-stock="shade/${i}" style="--swatch:${d.color}" aria-pressed="${i===shade}" ${q.ink.includes(i)?'disabled':''}>${q.ink.includes(i)?'✓':''}</button>`).join('')+'</div>'
   action+='<div class="lxControls">'+control('carry','取出',!has,!stock||held>=handLimit)+control('store','存入',false,!has)+control('use','使用 · '+(id==='ink'&&shade>=0?dyes[shade].name:w.use),!!has,!has||id==='ink'&&shade<0)+'</div>'
  }else{
   action='<div class="lxControls">'+control('buy','买入 '+w.cost,true,q.coin<w.cost)+control('sell','卖出 '+w.cost/2,false,!stock)+'</div>'
  }
  const effects=wares.filter(x=>['wind','star','seal'].includes(x.id)&&q[x.id]>s.time).map(x=>x.use+' '+Math.ceil(q[x.id]-s.time)+' 秒')
  const label=page==='vault'?'随身 '+held+' / '+handLimit+'　取出后可使用':'沧澜商船 · 一次交易一件'
  return `<div class="lxSummary"><span>${label}</span>${money(q.coin)}</div>${body(q,w,action)}
    <p class="lxNote" role="status">${esc(feedback||effects.join('　·　')||q.history[0]||'')}</p>
    <div class="lxTip">${page==='vault'?'六艺胜出得贝钱，首破或三星还会得到物品。开匣和吟诗也有收获。':'买入物品直接入箱，只回收箱中闲置物品。贝钱仅用于游戏。'}<br>本机物品随行囊保存，不能转入好友集市。</div>${log(q.history)}`
 }
 function crew(){
  const q=account.state
  if(!remote()||!player.name||!q){
   const why=!remote()?'独立文件可在本机商铺买卖。多人交易请打开好友提供的同服网址。':
    !player.name?'先在好友同游登记玩家名，再来开张。':'连接后以当前昵称登记一张联机名帖。你能与同队玩家和双方认可的好友互赠、交易。'
   const gate=remote()&&player.name?control('connect','连接好友集市',true):btn('party',remote()?'登记玩家名':'前往好友同游','user','solid')
   return `<div class="lxWelcome">${jewel(ware('seal'),'welcome')}<h3>海上互市</h3><p>${why}</p>${gate}
     <p class="lxNote" role="status">${esc(feedback||account.last)}</p><small>交易仅使用虚拟贝钱。联机库存独立保存在同一服务器，可单向领回本机。</small></div>`
  }
  const w=ware(selected),options=contacts()
  const locked=account.busy||account.down||account.pending
  if(!options.find(p=>p.uid===choice))choice=options[0]?.uid||''
  const form=`<div class="lxCounts">
   <label>件数<input id="lxQty" inputmode="numeric" type="number" min="1" max="9" value="${esc(draft?.qty??1)}"></label>
   <label>单价<input id="lxPrice" inputmode="numeric" type="number" min="1" max="500" value="${esc(draft?.price??w.cost/2)}"></label>
   ${control('list','上架',true,locked||!q.box[selected])}
   </div><div class="lxGift"><select id="lxRecipient" aria-label="受赠好友" ${!options.length?'disabled':''}>
   ${options.length?options.map(p=>'<option value="'+p.uid+'" '+(p.uid===choice?'selected':'')+'>'+esc(p.name)+' · '+p.uid.slice(-4)+'</option>').join(''):'<option>还没有同队玩家或好友</option>'}
   </select>${control('gift','赠礼',false,locked||!q.box[selected]||!options.length)}${control('collect','领回本机',false,locked||!q.box[selected]||!!q.parcel)}</div>`
  const message=feedback||account.last||q.history[0]?.note||''
  const receipt=account.pending&&!account.busy?'<div class="lxParcel">上笔回执未确认 '+control('retry','原单重试',true)+'</div>':
   q.parcel&&ware(q.parcel.item)?'<div class="lxParcel">'+ware(q.parcel.item).name+' ×'+q.parcel.n+' 待提货 '+control('redeem','存入本机',true,locked)+'</div>':''
  const confirmation=preview?'<div class="lxReview"><strong>'+esc(preview.caption)+'</strong><div>'+control('confirm','确定',true,locked)+control('abort','返回')+'</div></div>':''
  const lots=q.offers.filter(v=>ware(v.item)&&/^[a-f0-9]{24}$/.test(v.id)).map(lot=>{
   const isOwn=lot.uid===q.uid,cost=lot.price*lot.n
   return '<div class="lxOffer"><span><b>'+ware(lot.item).name+' ×'+lot.n+'</b><small>'+(isOwn?'我的摊位':esc(lot.name)+' · '+esc(lot.uid.slice(-4)))+'　每件 '+lot.price+'</small></span>'+money(cost)+control((isOwn?'cancel/':'buyLot/')+lot.id,isOwn?'撤回':q.coin<cost?'不足':'购买',!isOwn,locked||!isOwn&&q.coin<cost)+'</div>'
  }).join('')
  return `<div class="lxSummary"><span>联机库存 · ${esc(q.name)}</span>${money(q.coin)}${control('refresh','刷新',false,account.busy)}</div>
   ${receipt}${body(q,w,confirmation||form)}
   <p class="lxNote" role="status">${esc(message)}</p>
   <div class="lxTip">仅同队及好友可见。上架会暂扣物品，整笔成交。提货和赠礼不可撤销。联机贝钱仅供游戏。</div>
   <div class="lxCounter"><b>在售 · ${q.offers.length}</b><small>最多同时上架 8 笔</small></div>
   ${lots||'<small>眼下没有挂单，选一件物品开张吧。</small>'}
   ${log(q.history.map(h=>h.note))}
   <small>参加赤霄双星合铸能获得更多物品和贝钱。联机名帖保存在此浏览器和网址，导出行囊不含名帖。</small>`
 }
 function render(keep=false){
  if(!active())return
  const focus=document.activeElement
  const previous=host.contains(focus)?[focus.id,focus.dataset.stock]:null
  const scroll=host.parentNode.scrollTop,expanded=host.querySelector('details')?.open
  if(keep)saveDraft()
  const next=page==='crew'?crew():local()
  if(keep&&host.dataset.source===next)return
  host.innerHTML=next;host.dataset.source=next
  const details=host.querySelector('details')
  if(details&&expanded)details.open=true
  if(previous){
   const target=previous[0]?document.getElementById(previous[0]):[...host.querySelectorAll('[data-stock]')].find(b=>b.dataset.stock===previous[1]&&!b.disabled)
   ;(target||host.querySelector('.lxChosen'))?.focus({preventScroll:true})
  }
  host.parentNode.scrollTop=scroll
 }
 function propose(op,value){
  const q=account.state,w=ware(selected)
  if(!q||account.busy||account.down||account.pending||preview)return
  if(op==='buyLot'||op==='cancel'){
   const lot=q.offers.find(l=>l.id===value)
   if(!lot){feedback='挂单已变化，请刷新';render();return}
   const caption=(op==='cancel'?'撤回':'向 '+lot.name+' 购买')+' '+ware(lot.item).name+' ×'+lot.n+'，合计 '+lot.price*lot.n+' 贝钱？'
   preview={op:op==='cancel'?'cancel':'buy',params:{offer:value},caption}
  }else{
   saveDraft()
   const n=Number(draft?.qty),price=Number(draft?.price)
   const friend=contacts().find(f=>f.uid===choice)
   const title=w.name+' ×'+n
   if(!Number.isInteger(n)||n<1||n>9||n>q.box[selected])feedback='请填写 1 至 9 件，且不超过联机库存'
   else if(op==='list'&&(!Number.isInteger(price)||price<1||price>500))feedback='请填写 1 至 500 贝钱的整数单价'
   else if(op==='gift'&&!friend)feedback='请选择一位队友或好友'
   else if(op==='list')preview={op,params:{item:selected,n,price},caption:'上架 '+title+'，每件 '+price+'，共 '+price*n+' 贝钱？'}
   else if(op==='gift')preview={op,params:{item:selected,n,to:choice},caption:'将 '+title+' 赠给 '+friend.name+' · '+choice.slice(-4)+'？赠出后无法撤回。'}
   else if(op==='collect')preview={op,params:{item:selected,n},caption:'将 '+title+' 领回本机百宝箱？领回后不能再与好友交易。'}
  }
  render()
  if(preview)host.querySelector('.lxReview')?.scrollIntoView({block:'nearest'})
 }
 async function act(action,param){
  if(!active())return
  feedback=''
  if(action==='pick'&&ware(param)){selected=param;draft=null;preview=null;render();return}
  if(action==='shade'){shade=Number(param);render();return}
  if(page!=='crew'){
   if(!['carry','store','use','buy','sell'].includes(action))return
   if(action==='use'&&['wind','star','seal'].includes(selected)&&!api.world&&api.started){
    feedback='此效果需要三维场景，物品已保留';render();return
   }
   const r=action==='use'?consume(s,selected,shade):tradeLocal(s,action,selected)
   feedback=r.message
   if(r.ok){
    if(action==='use'&&selected==='ink')shade=dyes.findIndex((_,i)=>!vault(s).ink.includes(i))
    if(!api.save())feedback+=' · 当前仅在本页有效'
    api.sfx(action==='use'?'win':'good')
    if(action==='use'&&['wind','star','seal'].includes(selected)&&api.world&&api.started){
     api.back();api.toast(feedback,3200);return
    }
    if(action==='use'&&selected==='ink')api.refresh()
   }
   render();return
  }
  if(action==='abort'){preview=null;render();return}
  if(action==='refresh'||action==='connect'){
   feedback='正在连接…';render()
   const ok=await account.read()
   if(!active()||page!=='crew')return
   feedback=ok?'已核对服务端账本':account.last
   if(ok&&action==='connect')timer=setInterval(()=>{if(!document.hidden&&!account.busy&&!party.disconnected&&navigator.onLine)account.read()},3600)
   render();return
  }
  if(['list','collect','gift','buyLot','cancel'].includes(action)){propose(action,param);return}
  if(!['confirm','retry','redeem'].includes(action)||action==='confirm'&&!preview)return
  const request=action==='confirm'?preview:{op:action}
  preview=null
  const ok=await account.write(request.op,request.params)
  if(!active()||page!=='crew')return
  feedback=account.last
  if(ok)api.sfx('good')
  draft=null;render()
 }
 return {menu,update(){if(active()&&page==='crew')render(true)}}
}
