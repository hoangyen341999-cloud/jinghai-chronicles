import {celebrate} from './reward.js'
import {beastMenu} from './beastLore.js'
import {art} from './images.js'
import {btn,icon} from './mark.js'
import {paper} from './chart.js'
import {caches,cache,recipes,owned,made,claim,closest,blows,suggest,forgeState,ready,recipe,forge} from './relics.js'
import {zoneAt} from './regions.js'
import {lanternRoute} from './pyrography.js'
import {coats} from './mounts.js'
import {drop} from './vault.js'
const counter=(s,list,check)=>list.filter(c=>check(s,c.id)).length
const places={sword:'剑屿',horse:'马岛',ski:'雪山',forge:'赤霄',palace:'龙宫'}
const emblem={sword:'blade',horse:'horse',ski:'ski',forge:'sun',palace:'wave'}
export function expedition(s,api){
 let focus=null,batch=null,path=[],help=false
 const current=()=>api.world?.diveEye||api.world?.p
 const byHand=()=>closest(s,current(),!!api.world?.submerged)
 const dial=document.createElement('div')
 dial.id='treasureNeedle';dial.hidden=true
 document.querySelector('#pilot').append(dial)
 function navigate(c){
  const w=api.world
  if(!c||!w)return
  api.back()
  const direct=owned(s,c.id)||made(s,'glass')
  if(c.sub){
   if(!w.submerged)api.dive()
   if(direct||w.diveEye.z>-11.5)w.palace(direct?c.id:null)
  }else{
   if(w.first)api.exitLens()
   if(direct)w.visit({...c,x:c.x-.86,z:c.z+2.34,view:.13,zoom:4.36,pitch:-.34})
   else if(zoneAt(w.p.x,w.p.z)?.id!==c.place||w.p.boat)w.go(c.place,true)
  }
  focus=owned(s,c.id)?null:c
  api.toast(direct?c.where+' · '+c.name:c.hint,3300)
 }
 function compass(){
  if(!focus||owned(s,focus.id)||!!api.world?.submerged!==!!focus.sub){dial.hidden=true;return}
  const p=current(),c=focus
  const dy=c.y-p.y,x=c.x-p.x,z=c.z-p.z,d=Math.hypot(x,dy,z)
  dial.hidden=d<3.45||d>80
  if(dial.hidden)return
  const a=api.world.p.view-Math.atan2(-x,-z)
  if(!dial.firstChild)dial.innerHTML=btn('untrack','<i>↑</i><span></span>　×','','pearl','停止追踪')
  dial.querySelector('i').style.transform='rotate('+a+'rad)'
  dial.querySelector('span').textContent=c.name+' · '+Math.ceil(d)+' m'+(dy>2?' ↑':dy< -2?' ↓':'')
 }
 function menu(){
  const gateway=(id,title,artwork,action)=>`<button type="button" class="wildGate" data-a="${action}" style="background-image:linear-gradient(0deg,#001422ed,transparent 68%),url('${art[artwork]}')"><b>${title}</b>${icon(emblem[id])}</button>`
  const top=`<div class="wildActions">
   ${btn('party',api.party.id?'同游 '+api.party.id:'好友同游','user','pearl')}
   ${btn('vault','空间百宝箱','bag')}${btn('market','交易市场','sail')}
   ${btn('stable','马厩','horse')}${btn('direct/dye','千色坞','bloom')}${btn('direct/show','鲸海灯会','star')}
   </div><div class="wildGates">
    ${gateway('sword','照雪剑屿','celestialridge','hop/sword')}
    ${gateway('palace','潜入龙宫','aquacourt','palace')}
    ${gateway('forge','赤霄火山','crucible','hop/forge')}
   </div>`
  const list=caches.map(c=>{
   const done=owned(s,c.id)
   return `<button class="wildEntry ${done?'claimed':''}" data-a="${done?'treasury':'track'}/${c.id}">
    <span>${icon(done?'check':emblem[c.place])}${places[c.place]} · ${c.where}</span>
    <strong>${done?c.loot:c.name}</strong>
    <small>${done?c.text:c.hint}</small><em>${done?'赏玩':made(s,'glass')?'引路直达':'追踪'} ›</em></button>`
  }).join('')
  return paper('discover',top+`<div class="wildTitle"><h3>山海藏珍　${counter(s,caches,owned)} / ${caches.length}</h3>${btn('forge','炼器谱　'+counter(s,recipes,made)+' / 4','spark')}</div>
  <p>${lanternRoute(s)?'九匣齐了。去鲸海灯会，点上方「九匣齐辉」，重看这一趟旅程。':'跟着指针，靠近后轻点开匣或按 F。集齐九匣，灯会将按你寻宝的顺序燃放花火。'}</p>
  <div class="wildGrid">${list}</div>${beastMenu(s,api.world?.trek)}
  ${owned(s,'dragon')?'<div class="dock">'+btn('direct/show','去灯会点亮游龙','star','solid')+'</div>':''}`,'山海奇遇')
 }
 function stable(){
  const i=Number.isInteger(s.steed)&&coats[s.steed]?s.steed:0
  return paper('stable',`<div class="studView" style="background-image:linear-gradient(0deg,#07222eda,transparent 60%),url('${art.paddock}')"><h3>丹枫马岛</h3></div>
  <p>每匹马都有自己的毛色。选中后立即骑乘，下一次击鞠也由它陪你出场。</p>
  <div class="coatGrid">${coats.map((c,k)=>`<button data-a="steed/${k}" class="${k===i?'chosen':''}"><i style="--coat:${c.ink}">${icon('horse')}</i>${c.name}${k===i?'　✓':''}</button>`).join('')}</div><div class="dock">${btn('hop/horse','看马厩','compass')}${btn('course/horse','长安击鞠','horse','solid')}</div>`,'马厩择骑')
 }
 function fireMenu(){
  const list=recipes.map(r=>{
   const can=ready(s,r),done=made(s,r.id)
   return `<div class="fireRecipe">
    <div class="wildTitle"><h3>${icon(r.glyph)}${r.name}</h3>${done?'<b>已炼成</b>':can?btn('smelt/'+r.id,'入炉','sun','solid'):btn('track/'+r.need.find(id=>!owned(s,id)),'寻材','compass')}</div>
    <p>${r.effect}</p><div class="metal">${r.need.map(id=>`<span class="${owned(s,id)?'held':''}">${owned(s,id)?'✓':'◇'} ${cache(id).loot}</span>`).join('')}</div>
   </div>`
  }).join('')
  return paper('forge',`<div class="kilnView" style="background-image:linear-gradient(90deg,#190f21e8,transparent 93%),url('${art.crucible}')"><h3>赤霄火山</h3><p>宝匣中藏着炼器之材。<br>第一次，去炉右找流焰匣。</p></div>
  <div class="fireGrid">${list}</div><div class="dock">${btn('discover','查看奇遇','bag')}${btn('back','回炉边','back')}</div>`,'地火炼器')
 }
 function smelt(){
  const st=forgeState(batch,path),solution=help&&suggest(batch,path)
  const hint=st.won?'火候已到，起炉收器！':help?(solution?'下一步试试「'+blows[solution[0]][0]+'」':'余步不够，撤回一步试试。'):st.left?'把火候调到 '+batch.end+' 格。淬水后若有半格，向下取整。':'火候还差一点，撤步或重新开炉。'
  const scale=Array.from({length:14},(_,i)=>`<i class="${i<st.heat?'hot':''} ${i+1===batch.end?'goal':''}"><b>${i+1}</b></i>`).join('')
  return paper('smelt',`<div class="fireGame"><small>${batch.need.map(id=>cache(id).loot).join('　·　')}　／　材料可重复使用</small>
   <div class="wildTitle"><h3>火候 ${st.heat}　目标 ${batch.end}</h3><strong>余 ${st.left} 步</strong></div>
   <div class="heatMeter">${scale}</div><p role="status">${hint}</p>
   <div class="blows">${st.won?btn('quench','收取'+batch.name,'spark','solid'):blows.map(([n,x],i)=>btn('strike/'+i,n+' '+x,['wind','blade','wave'][i],'pearl','',forgeState(batch,path.concat(i))?'':'disabled')).join('')}</div>
   <div class="fireLog">${path.length?path.map(i=>blows[i][0]).join('　›　'):'选一式起炉，不限时。'}</div>
   <div class="dock">${btn('undoBlow','撤步','undo','pearl','',path.length?'':'disabled')}${btn('smelt/'+batch.id,'重来','sun')}${btn('inspire','提示','help')}${btn('forge','炼器谱','book')}</div></div>`,'地火 · '+batch.name)
 }
 function act(k,id){
  const w=api.world
  if(!w)return
  if(k==='track')navigate(cache(id))
  if(k==='untrack'){focus=null;dial.hidden=true}
  if(k==='palace'){
   focus=null;api.back()
   if(!w.submerged)api.dive()
   w.palace(id)
   api.toast(id==='bell'?'回到鲸落湾 · 三音进度仍在':'龙宫 · 沿月门向深处游，留意海床上的金光')
  }
  if(k==='unseal'){
   const c=byHand()
   if(c&&claim(s,c.id,current(),!!w.submerged)){
    if(focus===c)focus=null
    drop(s,c.sub?'pearl':c.place==='forge'?'ember':c.place==='ski'?'star':'wind',2,c.name)
    drop(s,'coin',12,c.name)
    api.save();api.drawHud();api.open('treasury',c.id)
   }
  }
  if((k==='steed'||k==='forge')&&w.first)api.exitLens()
  if(k==='steed'&&coats[id]){
   s.steed=Number(id);api.back()
   if(w.submerged||w.p.boat||!w.p.on||w.trek.aboard)w.go('horse',true)
   w.trek.action('horse')
   api.save();api.toast(coats[id].name+' 已备鞍')
  }
  if(k==='forge'){
   if(w.submerged||w.near?.id!=='forge')w.go('forge',true)
   w.draw(.001);api.open('forge')
  }
  if(k==='smelt'&&ready(s,recipe(id))){batch=recipe(id);path=[];help=false;api.open('smelt')}
  if(!batch)return
  if(k==='inspire'){help=true;api.open('smelt')}
  if(k==='undoBlow'){path.pop();help=false;api.open('smelt')}
  if(k==='strike'&&forgeState(batch,[...path,Number(id)])){
   path.push(Number(id));help=false;api.sfx('note',Math.min(10,forgeState(batch,path).heat));api.open('smelt')
  }
  if(k==='quench'&&forge(s,batch,path)){const r=batch;batch=null;api.open('forge');api.reward('炼成 '+r.name+'　'+r.effect);celebrate('journey','地火炼器',r.name+' · 炼成')}
 }
 return {menu,stable,act,compass,byHand,smelt,fireMenu,clear(){focus=null;dial.hidden=true}}
}
