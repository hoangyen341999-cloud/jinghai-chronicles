import {unlocked,beyond} from './cloud-map.js'
import {beastMenu} from './beastLore.js'
import {icon,btn} from './mark.js'
import {paper} from './chart.js'
import {art} from './images.js'
import grovePic from './forest-tree.webp'
import cavePic from './forest-cave.webp'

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
 <div class="compassText"><span>${trek?.aboard?'此刻正在鲸背上':trek?.air?'云上自在':'山海之间'}</span><p>${!trek?'平面游览可学剑和游学，骑乘飞行需开启 WebGL 2。':'点风景去探索，点活动名挑战。神兽技能可点按，也可按 R。'}</p></div>
 <div class="cloudWays">${trek?btn('ling-start','御灵岛','spark','solid')+btn('ling-book','灵契谱','heart')+btn('mirror','照影台 · 捏脸','user','solid')+btn('rampart','剑气长城','blade','solid'):''}${btn('verse','唐诗宋词','book','solid')}${btn('direct/show','鲸海灯会','spark')}${trek?btn('walk/cloud','飞往天宫','wing')+btn('hop/cloud','直达云廊','spark')+(unlocked(state)?btn('dimension',beyond(state)?'关闭穿行':'高维穿行','eye',beyond(state)?'solid':'pearl'):''):''}</div>
 ${trek?'<div class="nineWays">'+btn('nine','<span>时空之门<small>直上九天 · 诗境遨游</small></span>','spark','skyLift')+btn('abyss','<span>镇妖窟<small>四位守将 · 二十境</small></span>','blade','pitLift')+'</div>':''}
 ${trek?'<div class="glade-ways">'+btn('forest/tree','<span>巨木之森<small>云端枝台 · 飞泉白鹿</small></span>','sprout','glade-grove','','style="--scenery:url('+grovePic+')"')+btn('forest/mushroom','<span>蘑菇世界<small>地心探险 · 夜光菌林</small></span>','bloom','glade-cave','','style="--scenery:url('+cavePic+')"')+'</div>':''}
 <div class="ports">${panels}</div>
 ${trek?'<div class="trailMenu">'+btn('discover','山海寻宝','bag')+btn('palace','龙宫','wave')+btn('hop/forge','赤霄火山','sun')+btn('stable','马厩','horse')+btn('party','结伴同游','user')+'</div>':''}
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
 <small>${seat?'移动时会自动起身。':'可在陆地或鲸背上坐卧。'}　V 行游　B 落鲸背　X 下降　Z 取景</small>`,'行游','',!!trek)
}

export function roamingHud(p,trek,hand,near,performing){
 if(trek.air){
  const silk=trek.mode==='sword'?btn('silk','尾迹','spark','pearl','御剑尾迹'):''
  if(trek.goal==='region'&&trek.destination)return ['route'+trek.destination.id+trek.mode,'<div class="airstrip"><small>飞往'+trek.destination.name+'　<span id="flightHeight"></span></small><div>'+btn('motion/stop','中途悬停','pause')+silk+'</div></div>']
  const chasing=trek.goal==='whale',landing=trek.goal==='land'
  return ['air'+trek.mode+trek.goal+'-'+!!trek.gate,`<div class="airstrip">
   <small>${trek.beast?.name||(trek.mode==='sword'?'御剑':'展翼')}　<span id="flightHeight"></span>　${hand?'按住羽毛上升':'空格上升 · X 下降'}</small>
   <div>${chasing||landing?btn('motion/stop',chasing?'停止追鲸':'悬停','pause'):(trek.beast?btn('motion/pulse',(trek.mode==='dragon'&&trek.gate?'回龙门':trek.beast.skill)+'<span id="skillTime"></span>',trek.beast.glyph,'solid'):btn('motion/whale','落鲸背','wave','solid'))+btn('motion/land','降落','leaf')}${silk}</div></div>`]
 }
 if(trek.aboard)return ['aboard'+trek.pose+performing,'<div class="airstrip deckOptions"><div>'+btn('roam','坐卧','user','pearl','','data-poses')+btn('tideSong',performing?'停奏':'听曲',performing?'pause':'music','pearl',performing?'停止合奏':'听五器合奏《山海行游》')+btn('motion/wing','起飞','wing','solid')+'</div></div>']
 if(trek.pose)return ['pose'+trek.pose,'<div class="airstrip"><div>'+btn('motion/stand','起身','user')+btn('roam','换个姿势','leaf','pearl','','data-poses')+'</div></div>']
 if(trek.mode==='horse'&&!p.way.length&&!near)return ['horse',btn('motion/walk','下马','horse')]
 return null
}
