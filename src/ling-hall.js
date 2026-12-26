import {celebrate} from './reward.js'
import {btn,round,icon} from './mark.js'
import {paper} from './chart.js'
import {animals,breed,gate,altar,nests,pact,grade,available,here,nextNest,waitForNest,
 chance,capacity,gather,collect,hatch,attempt,follow,skillBoost,spellPower} from './ling-rules.js'
import {arrival} from './ling-stage.js'

const gateBtn=(q,active=false)=>btn('ling-gate',q.stone?'御兽之门':'领取晶石','spark',active?'solid':'pearl')
const bookBtn=()=>btn('ling-book','灵契谱','book')
const crystal=(q)=>`<span class="lgCrystal">${icon('spark')}晶石 ${q.stone}/1</span><span>灵兽蛋 ${q.eggs.length}/${capacity}</span>`
const name=(a)=>a.name+' · '+grade(a.level)
const listButton=(a,label)=>btn('ling-wild/'+a.id,label||a.name,a.glyph)
const nestButton=()=>btn('ling-pick','寻灵兽蛋','sprout')
const hatchButton=()=>btn('ling-altar','去孵化','bloom','solid')
const choices=(q,a,includeBook=true)=>{
 const on=q.following===a.id,ride=a.ride?btn('ling-ride/'+a.id,'骑乘','wing','solid'):''
 return ride+btn('ling-follow/'+(on?'rest':a.id),on?'暂别':'随行','heart',a.ride?'pearl':'solid')+(includeBook?bookBtn():'')
}
const bonus=(a,rank)=>!rank?'':a.ride?'技能冷却缩短 '+spellPower(rank)+'%':'随行加成 '+skillBoost(rank)+'%'
const effect=(a,n)=>a.skill+' · '+a.text+(n?'，'+bonus(a,n):'')+'。'
const chip=(label,primary=false)=>btn('ling-wild',label,'heart',primary?'solid':'pearl')
const leading=q=>animals.find(a=>!q.allies[a.id])||animals[0]
export function lingHUD(s,p){
 const q=pact(s),nest=nextNest(s,p)
 const nearby=animals.filter(a=>here(p,a)<3.34).sort((a,b)=>here(p,a)-here(p,b))[0]
 const action=nearby?listButton(nearby,'遇见'+nearby.name):here(p,altar)<4.5&&q.eggs.length?hatchButton():nest&&here(p,nest)<2.66?btn('ling-pick/'+nest.i,'拾灵兽蛋','sprout','solid'):!q.stone?gateBtn(q,true):q.eggs.length?hatchButton():chip('寻野兽',true)
 const todo=nearby?'野兽 · '+name(nearby):q.stone?'御灵岛　·　'+(q.eggs.length?'在菱晶下孵化':'寻访野兽或拨开荧花丛'):'御灵岛　·　御兽之门可免费领一枚晶石'
 const tag=['lg',todo,action,q.stone,q.eggs.length,q.following].join('|')
 return [tag,`<div class="airstrip lgStrip"><small>${todo}</small><div>${action}${action.includes('ling-pick')?chip('寻野兽'):nestButton()}${bookBtn()}</div></div>`]
}

export function lingBook(s){
 const q=pact(s)
 const cards=animals.map(a=>{
  const n=q.allies[a.id],on=q.following===a.id
  return `<article class="lgAnimal${on?' lgOn':''}" style="--tone:${a.color}">
   <header>${icon(a.glyph)}<h3>${a.name}</h3><small>${n?grade(n)+(on?' · 随行':''):a.home}</small></header>
   <p>${effect(a,n)}</p>
   <footer>${n?choices(q,a,false)+listButton(a,'再访'):listButton(a,'寻访 · '+chance(q,a)+'%')}</footer>
  </article>`
 }).join('')
 const details=`<div class="lgBar">${crystal(q)}<span>相识 ${Object.keys(q.allies).length}/6</span></div>
 <div class="lgActions">${btn('ling-start','御灵岛','wing','solid')+gateBtn(q)+nestButton()+(q.eggs.length?hatchButton():'')+btn('audience/ling','拜会岛主','user')}</div>
 <div class="lgGrid">${cards}</div>
 <p>一次只带一枚召唤晶石，用完随时再领。契约野兽连续两次未成，第三次必成。灵兽蛋在法阵孵化后必定结契，第一枚必出可骑灵兽。</p>
 <small>同种灵兽再次结契，取较高阶或升一阶，最高五阶。随行与骑乘一次各一只，同种灵兽骑乘时暂停跟随。</small>`
 return paper('ling-book',details,'灵契谱')
}
function prompt(s,f){
 const q=pact(s),a=breed(f.id),n=q.allies[f.id]||0
 if(f.kind==='gate'){
  return [q.stone?'晶石在手':'御兽之门',q.stone?'召唤晶石已备好':'领一枚召唤晶石',
   q.stone?'它能与一只野兽缔约，也能唤醒一枚灵兽蛋。用完后，门前会再次凝出晶石。':'握住门心的微光。每次可带一枚，用完再来领取，不限次数。',
   q.stone?(q.eggs.length?hatchButton():'')+(q.last&&q.miss?listButton(breed(q.last),'再试'+breed(q.last).name):chip('寻野兽',true))+nestButton():btn('ling-take','免费领取','spark','solid')+btn('audience/ling','请教守门人','user')]
 }
 if(f.kind==='nest'){
  return [f.place.name,f.picked?'得到未知灵兽蛋':'草叶在轻轻摇动',
   f.picked?'捧在手里，可以感觉到里面有轻微的心跳。前往法阵，以一枚晶石孵化。':'荧花下面藏着一枚温热的蛋。品种和等阶要到孵化时才会揭晓。',
   f.picked?(q.stone?hatchButton():gateBtn(q,true))+nestButton():btn('ling-lift/'+f.place.i,'拾起灵兽蛋','sprout','solid')]
 }
 if(f.kind==='altar')return ['御灵岛 · 岛心','菱晶法阵',q.eggs.length?'一枚晶石能唤醒一枚灵兽蛋，必定缔约。'+(!q.hatches?'第一只破壳的灵兽可以骑乘。':'未知品种与等阶，最高五阶。'):'草丛中的微光是灵兽留下的记号。先收集一枚未知灵兽蛋吧。',!q.eggs.length?nestButton():!q.stone?gateBtn(q,true):btn('ling-hatch','孵化并结契','spark','solid')+bookBtn()]
 if(f.result?.ok){
  const r=f.result,upgrade=r.before?grade(r.before)+' → '+grade(n)+'，同种灵兽共同成长。':'它已跟在你身边。'
  return [(r.hatched?'破壳 · ':'结契 · ')+grade(r.level),a.name+'　'+grade(n),upgrade+effect(a,n)+(a.ride?'骑乘后点技能或按 R。':''),choices(q,a)]
 }
 if(f.result)return [a.home,'它还有些犹豫','这次没有结契。连续未成 '+q.miss+' 次，下次与它结契的成功率为 '+chance(q,a)+'%。'+(q.miss===2?'再试一次必成。':''),gateBtn(q,true)+bookBtn()]
 return [a.home+' · 野外',name(a),effect(a,n)+'此次成功率 '+chance(q,a)+'%。'+(q.miss===2?'已触发必成。':'连续两次未成，第三次必成。'),
  (q.stone?btn('ling-bind/'+a.id,'结契 · '+chance(q,a)+'%','heart','solid'):gateBtn(q,true))+bookBtn()]
}
export function lingPanel(sheet,s,f,stage){
 const [eyebrow,title,desc,options]=prompt(s,f)
 const delayed=f.egg&&!matchMedia('(prefers-reduced-motion:reduce)').matches
 stage.show(f)
 const content=`<header>${bookBtn()}${round('back','close','返回海岛')}</header>
 <div class="sheet-scroll"><div class="lgBar">${crystal(pact(s))}</div>
 <div aria-live="polite" class="lgReveal">
  <small>${eyebrow}</small><h2>${title}</h2><p>${desc}</p>
  <div class="lgActions">${options}</div>
 </div></div>`
 sheet.innerHTML=`<section class="sheet-in lgPanel" role="dialog" aria-modal="true" aria-label="御灵岛">${content}</section>`
 let timer=0
 if(delayed){
  const live=sheet.querySelector('.lgReveal'),html=live.innerHTML
  live.innerHTML='<small>菱晶法阵</small><h2>破壳在即…</h2><p>蛋壳下亮起了一点光。</p>'
  timer=setTimeout(()=>{live.innerHTML=html},1050)
 }
 return ()=>{clearTimeout(timer);stage.leave()}
}

export function islandAction(key,id,s,api){
 const {world,open,go,back,save,toast,sfx,motion,refresh}=api
 if(!world){toast('请启用三维加速后再前往御灵岛。');return}
 const q=pact(s),stage=world.ling,now=stage.focus
 const show=spec=>open('ling',spec)
 const focus=(place,spec,d=3.55)=>{
  back();world.visit(arrival(place,d));show({...spec,place})
 }
 const commit=(tone='good')=>{save();refresh();sfx(tone)}
 switch(key){
  case 'ling-start':go('ling',true);break
  case 'ling-book':open('ling-book');break
  case 'ling-gate':focus(gate,{kind:'gate'},5.4);break
  case 'ling-take':
   if(now?.kind==='gate'&&collect(s)){commit();show({...now,spell:true})}
   break
  case 'ling-wild':{
   const a=breed(id)||leading(q)
   focus(a,{kind:'wild',id:a.id})
   break
  }
  case 'ling-bind':{
   if(now?.kind!=='wild'||id!==now.id||now.result)break
   const result=attempt(s,id)
   if(result?.ok)celebrate('journey','灵契 · '+breed(id).name,grade(result.rank),{small:true})
   if(result){commit(result.ok?'win':'tap');show({...now,result,spell:true})}
   break
  }
  case 'ling-pick':{
   if(q.eggs.length>=capacity){toast('已带满三枚，先去法阵孵化。');focus(altar,{kind:'altar'},6.2);break}
   const n=id===undefined?nextNest(s,world.p):nests[Number(id)]
   if(!n||n.i==null||!available(s,n)){toast('荧花还在蓄光，再过 '+waitForNest(s)+' 秒来看看。');break}
   focus(n,{kind:'nest'});break
  }
  case 'ling-lift':
   if(now?.kind==='nest'&&!now.picked&&+id===now.place.i&&gather(s,+id)){
    commit();show({...now,picked:true,spell:true})
   }
   break
  case 'ling-altar':focus(altar,{kind:'altar'},6.2);break
  case 'ling-hatch':{
   if(now?.kind!=='altar')break
   const result=hatch(s)
   if(result)celebrate('journey','破壳 · '+breed(result.id).name,grade(result.rank),{small:true})
   if(result){commit('win');show({place:{x:0,z:2.12},id:result.id,result,kind:'birth',egg:true,spell:true})}
   break
  }
  case 'ling-follow':
   if(follow(s,id==='rest'?'':id)){commit();back();toast(id==='rest'?'已让灵兽歇息。':breed(id).name+' 随你同行。')}
   break
  case 'ling-ride':
   if(breed(id)?.ride&&q.allies[id]){follow(s,id);save();motion(id)}
   break
 }
}

