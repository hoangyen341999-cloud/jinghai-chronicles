import {unlocked,beyond} from './cloud-map.js'
import {beastMenu} from './beastLore.js'
import {icon,btn} from './mark.js'
import {paper} from './chart.js'
import {art} from './images.js'
import grovePic from './forest-tree.webp'
import cavePic from './forest-cave.webp'

import titanPic from '../art/hub-titan.webp'
import mechPic from '../art/hub-mech.webp'
import wingsPic from '../art/hub-wings.webp'

// These covers are unlabelled frames from the game's own scenes. Keep the
// titles and actions in HTML so each stop is legible even on a small screen.
const covers=[
 ['titan','镇岳天隙','御剑战巨魔',titanPic],
 ['mech','偃师擂台','拳脚斗机偶',mechPic],
 ['wings','凌霄翼坊','换翼试飞',wingsPic]
]
const services=[
 ['vault','空间百宝箱','M4 15v-4q0-5 5-5h14q5 0 5 5v4ZM4 15v11h24V15M9 6v9m14-9v9M9 18v8m14-8v8M14 14h4v5h-4ZM3 15h11m4 0h11'],
 ['market','交易市场','M5 13v14h22V13M3 12l4-6h18l4 6M3 12q3 7 7 0 3 7 6 0 3 7 6 0 4 7 7 0M10 12l2-6m4 6V6m6 6-2-6M9 27v-8h6v8m4-8h5v4h-5zM3 27h26'],
 ['party','好友同游','M15 23q-2-5-7-5t-6 8h12m16 0q-1-8-7-8t-7 8h14M12 11a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm15 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z']
]
const schoolWays=[
 ['verse','小学诗词','吟风台','moon'],
 ['direct/li','松下六弈','选棋对弈','forest','pine'],
 ['direct/shu','识字游园','归字帖','cliff','literacy'],
 ['direct/archery','逐风台','引弓射箭','celestialridge']
]
function shortcuts(trek){
 const posters=covers.map(([key,name,action,image])=>btn(key,
  `<img alt="" src="${image}"><span><strong>${name}</strong><small>${action}</small></span>`,'','lxPoster','',`aria-label="${name}，${action}"`)).join('')
 const visits=services.map(([key,name,path])=>btn(key,
  `<svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>${name}`,'','lxVisit')).join('')
 const desks=schoolWays.map(([key,name,detail,picture,desk])=>btn(key,
  `<strong>${name}</strong><small>${detail}</small>`,'','lxStudy',
  key==='direct/shu'?detail+' · '+name:name+' · '+detail,
  `data-ink="${picture}"`+(desk?' data-desk="'+desk+'"':''))).join('')
 return `<section data-stop="first" aria-label="玩法直达">
  ${trek?`<div class="lxPosters">${posters}</div>`:'<p class="flatNote">平面游览可学剑、游学，三维对战和飞行需要 WebGL 2。</p>'}
  <div class="lxVisits">${visits}</div>
  <div class="lxStudies">${desks}</div>
 </section>`
}

// These are jumps within a single scroll area. Existing shortcuts, including
// the deck's posture selector, stay reachable by scrolling or by keyboard.
export function showRoam(host,state,trek,p){
 host.innerHTML=roamMenu(state,trek,p)
 const pane=host.querySelector('.sheet-scroll')
 for(const button of pane.querySelectorAll('[data-ink]'))button.style.backgroundImage='url("'+art[button.dataset.ink]+'")'
 const sections=[...pane.querySelectorAll('[data-stop]')]
 const nav=document.createElement('nav')
 nav.setAttribute('aria-label','行游分区')
 const labels={first:'直达',land:'山海',ride:'骑乘'}
 for(const section of sections){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=labels[section.dataset.stop]
  button.addEventListener('click',e=>{
   pane.scrollTop=section===sections[0]?0:section.offsetTop
   if(!e.detail)section.querySelector('button:enabled')?.focus({preventScroll:true})
  })
  nav.append(button)
 }
 host.querySelector('header h2').after(nav)
 const mark=()=>{
  let active=0
  if(pane.scrollTop>0&&pane.scrollTop+pane.clientHeight>=pane.scrollHeight-2)active=sections.length-1
  else for(let i=1;i<sections.length;i++)if(sections[i].offsetTop<=pane.scrollTop+3)active=i
  for(let i=0;i<sections.length;i++){
   if(i===active)nav.children[i].setAttribute('aria-current','location')
   else nav.children[i].removeAttribute('aria-current')
  }
 }
 pane.addEventListener('scroll',mark,{passive:true})
 mark()
}

export function roamMenu(state,trek,p){
 const pass=state.modes.sword?.qualified===true
 const ground=p?.on&&!p.boat&&!trek?.aboard
 const slot=(a,ic,t,d,off=false)=>btn(a,'<span>'+t+'<small>'+d+'</small></span>',ic,'ramble','',off?'disabled':'')
 const seat=!!trek&&(ground||trek.aboard)
 const high=state.modes.courses||{}
 const best=k=>high[k]?.score?' · '+high[k].score+' 分':''
 const gates=[
  ['sword','照雪剑屿','剑修','celestialridge','blade','试剑台',pass?'已出师 · 海上试剑':'拜师学剑 · 过招','direct/sword'],
  ['horse','丹枫马岛','骑乘','horsepost','horse','长安击鞠','海岸驰骋'+best('horse'),'course/horse'],
  ['ski','霁云雪山','雪道','snowpost','ski','云岫滑雪','巡山 3.2 km · 竞速 1.8 km','course/ski'],
  ['bay','鲸落湾','潜水','bluepost','wave','潜入水下','古渡寻钟 · 四景','seek/bay']
 ]
 const panels=gates.map(([id,name,tag,picture,ic,action,hint,key])=>{
  const bay=id==='bay'
  const goto=bay?'album':'walk/'+id
  const on=!trek?'disabled':''
  return `<article class="regionCard"><button class="regionTo" type="button" data-a="${goto}" aria-label="${bay?'打开拾影册':'飞往'+name}" ${on} style="background-image:linear-gradient(0deg,#031f2fee,transparent 43%,#061a321c),url('${art[picture]}')"><span>${name}</span><small>${bay?'拾影册':'飞往'} ${icon(bay?'book':'wing')}</small></button>
   <div>${btn(key,action,ic,'pearl embark','',id==='sword'?'':on)}<small>${hint}</small></div></article>`
 }).join('')
 return paper('roam',`
 ${shortcuts(trek)}
 <section data-stop="land" aria-label="山海漫游">
 <h3 class="lxHeading">山海漫游</h3>
 <div class="cloudWays">${trek?btn('ling-start','御灵岛','spark','solid')+btn('ling-book','灵契谱','heart')+btn('mirror','照影台 · 捏脸','user','solid')+(state.road==='siege'&&state.modes.siege?btn('rampart','剑气长城','blade','solid'):''):''}${btn('direct/show','鲸海灯会','spark')}${trek?btn('walk/cloud','飞往天宫','wing')+btn('hop/cloud','直达云廊','spark')+(unlocked(state)?btn('dimension',beyond(state)?'关闭穿行':'高维穿行','eye',beyond(state)?'solid':'pearl'):''):''}</div>
 ${trek?'<div class="nineWays">'+btn('nine','<span>时空之门<small>直上九天 · 诗境遨游</small></span>','spark','skyLift')+btn('abyss','<span>镇妖窟<small>四位守将 · 二十境</small></span>','blade','pitLift')+'</div>':''}
 ${trek?'<div class="glade-ways">'+btn('forest/tree','<span>巨木之森<small>云端枝台 · 飞泉白鹿</small></span>','sprout','glade-grove','','style="--scenery:url('+grovePic+')"')+btn('forest/mushroom','<span>蘑菇世界<small>地心探险 · 夜光菌林</small></span>','bloom','glade-cave','','style="--scenery:url('+cavePic+')"')+'</div>':''}
 <p class="lxGuide">点风景前往，点下方按钮直接挑战。</p>
 <div class="ports">${panels}</div>
 ${trek?'<div class="trailMenu">'+btn('discover','山海寻宝','bag')+btn('palace','龙宫','wave')+btn('hop/forge','赤霄火山','sun')+btn('stable','马厩','horse')+'</div>':''}
 </section>
 <section data-stop="ride" aria-label="骑乘与歇息">
 ${trek?'<h3 class="lxHeading">骑乘与歇息</h3><p class="lxGuide">骑乘神兽时，点技能名或按 R 发动技能。</p>':''}
 ${beastMenu(state,trek)}
 <div class="rambleGrid">
  <div class="silkRow">${slot(pass?'motion/sword':'direct/sword','blade','御剑飞行',pass?'剑随身行 · 云上疾飞':'在试剑台取得剑印',pass&&!trek)}
  ${btn('silk','尾迹','spark','silkQuick','御剑尾迹')}</div>
  ${slot(trek?.air?'motion/land':'motion/wing','wing',trek?.air?'降落地面':'展翼飞行',trek?.air?'停止飞行，回到地面':'双击起飞 · 长按上升',!trek)}
  ${slot(trek?.aboard?'motion/wing':'motion/whale','wave',trek?.aboard?'离鲸起飞':'落鲸背',trek?.aboard?'从鲸背展翼 · 自在飞行':'追随星鲸 · 自动靠近',!trek)}
  ${slot(trek?.mode==='horse'?'motion/walk':'motion/horse','horse',trek?.mode==='horse'?'下马':'唤马',ground?'在陆地上自由驰骋':'请先回到陆地',!ground)}
  ${slot('album','camera','山海拾影','解锁极光 · '+['sword','horse','ski','bay'].filter(k=>state.found['photo/'+k]).length+' / 4',!trek)}
  ${slot('academy','book','唐宋游学','六艺十二课 · '+Object.keys(state.modes.seminar||{}).length+' / 12')}
 </div>
 <div class="poseRack"><strong>歇一歇</strong>${[['stand','站立'],['sit','盘坐'],['side','侧卧'],['lie','仰躺']].map(([key,v])=>btn('motion/'+key,v,'',(trek?.pose||'stand')===key?'solid':'pearl','',seat?'':'disabled')).join('')}</div>
 <small>${seat?'移动时会自动起身。':'可在陆地或鲸背上坐卧。'}　V 行游　B 落鲸背　X 下降　Z 取景</small></section>`,'行游','',!!trek)
}

export function roamingHud(p,trek,hand,near,performing){
 if(trek.air){
  const silk=trek.mode==='wing'?btn('wings','翼坊','wing','pearl','打开凌霄翼坊'):trek.mode==='sword'?btn('silk','尾迹','spark','pearl','御剑尾迹'):''
  if(trek.goal==='region'&&trek.destination)return ['route'+trek.destination.id+trek.mode,'<div class="airstrip"><small>飞往'+trek.destination.name+'　<span id="flightHeight"></span></small><div>'+btn('motion/stop','中途悬停','pause')+silk+'</div></div>']
  const chasing=trek.goal==='whale',landing=trek.goal==='land'
  return ['air'+trek.mode+trek.goal+(trek.wing?.id||'')+'-'+!!trek.gate,`<div class="airstrip">
   <small>${trek.beast?.name||(trek.mode==='sword'?'御剑':trek.wing?.name||'展翼')}　<span id="flightHeight"></span>　${hand?'按住羽毛上升':'空格上升 · X 下降'}</small>
   <div>${chasing||landing?btn('motion/stop',chasing?'停止追鲸':'悬停','pause'):(trek.beast?btn('motion/pulse',(trek.mode==='dragon'&&trek.gate?'回龙门':trek.beast.skill)+'<span id="skillTime"></span>',trek.beast.glyph,'solid'):btn('motion/whale','落鲸背','wave','solid'))+btn('motion/land','降落','leaf')}${silk}</div></div>`]
 }
 if(trek.aboard)return ['aboard'+trek.pose+performing,'<div class="airstrip deckOptions"><div>'+btn('roam','坐卧','user','pearl','','data-poses')+btn('tideSong',performing?'停奏':'听曲',performing?'pause':'music','pearl',performing?'停止合奏':'听五器合奏《山海行游》')+btn('motion/wing','起飞','wing','solid')+'</div></div>']
 if(trek.pose)return ['pose'+trek.pose,'<div class="airstrip"><div>'+btn('motion/stand','起身','user')+btn('roam','换个姿势','leaf','pearl','','data-poses')+'</div></div>']
 if(trek.mode==='horse'&&!p.way.length&&!near)return ['horse',btn('motion/walk','下马','horse')]
 return null
}
