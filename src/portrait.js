import {styleOf,styles} from './robe.js'
import {icon,btn,round} from './mark.js'
import {available,savedDyes} from './memory.js'

const names={hero:'旅人',whale:'星鲸',cat:'白猫',together:'同框'}
const motifs={hero:'user',whale:'wave',cat:'heart',together:'sail'}
const poses={calm:'自在',joy:'笑颜',wonder:'惊喜',eyes:'闭目'}
const items={compass:'罗盘',flute:'竹笛',letter:'信笺',none:'卸下'}

export function portraits(root,state,glass,{save,toast,dusk,sound,resume,useGear},first){
 const dyes=available(state),outfit=state.attire,ctrl=new AbortController()
 for(const [i,color] of savedDyes(state).entries())dyes.push({name:'自染 '+(i+1),color})
 const tasks={compass:['展开舆图','compass'],flute:['去听潮阁','music'],letter:['翻开游记','book']}
 const gear=()=>tasks[outfit.item]?btn('puse',tasks[outfit.item][0],tasks[outfit.item][1],'useGear',items[outfit.item]+' · '+tasks[outfit.item][0]+' G'):icon('spark')+'<strong>海风行装</strong>'
 glass.select(first||'hero')
 const choice=(key,value,text,title='',style='')=>btn(key+'/'+value,text,'','silkPick',title,style)
 const options=(key,all)=>Object.entries(all).map(([v,name])=>choice(key,v,name)).join('')
 const scope=()=>glass.subject==='whale'?(glass.close?'看全貌':'看眼睛'):glass.detail==='cape'?'转正面':glass.close?'看全身':'看近些'
 const shot=()=>btn('pnear',scope(),'full','pearl')
 // Only read layout after a tab or viewport change, never in the render loop.
 function measure(){
  const W=innerWidth,H=innerHeight
  const tabs=root.querySelector('.mirrorTabs').getBoundingClientRect()
  const silk=root.querySelector('.silk')?.getBoundingClientRect()
  const footer=root.querySelector('footer').getBoundingClientRect()
  const stacked=silk&&silk.width>W*.55
  const top=tabs.bottom+3,bottom=stacked?silk.top-3:footer.top-4
  const x=silk&&!stacked?(W-silk.left)*.5:0
  glass.size({x,y:(H-top-bottom)*.5,area:Math.max(.32,(bottom-top)/H)})
 }
 function render(){
  const k=glass.subject
  const tabs=Object.keys(names).map(q=>btn('pmodel/'+q,names[q],motifs[q],'silkTab','',`aria-pressed="${k===q}"`)).join('')
  root.innerHTML=`<div class="mirror">
   <header>${btn('resume','返回','back','pearl')}<div class="mirrorTabs">${tabs}</div>
    <div>${round('plight',state.night?'sun':'night',state.night?'切到白昼':'切到月夜')}${btn('psnap','<span>留影</span>','camera','solid','保存无界面照片')}</div>
   </header>
   ${k!=='hero'?'':`<section class="silk">
    <div class="silkHeading"><div class="gearPlace">${gear()}</div><i></i>${btn('wings','翼坊','','silkHat')}${btn('phat',outfit.hat?'摘下斗笠':'戴上斗笠','','silkHat')}</div>
    <div class="silkRow cuts"><label>衣冠</label><div>${options('pdress',styles)}</div></div>
    <div class="silkRow mantle"><label>披风</label>${btn('pmantle',state.bareCape?'披上':'收起','','silkHat','切换披风显示','aria-pressed="'+!state.bareCape+'"')}<div class="colorRack">${dyes.map(({color,name},i)=>choice('pcolor',i,'',name,'style="--thread:'+color+'"')).join('')}</div></div>
    <div class="silkRow"><label>随身</label><div>${options('pitem',items)}</div></div>
    <div class="silkRow"><label>神情</label><div>${options('ppose',poses)}</div></div>
   </section>`}
   <footer>
     <div>${k==='together'?'':shot()}
     ${k==='whale'?btn('pisle','看鲸岛','home'):''}
     ${k==='hero'?btn('pact/wave','招手','wind')+btn('pact/bow','行礼','leaf'):btn('pact/wave',k==='cat'?'摸摸头':k==='whale'?'轻唤星鲸':'向鲸挥手','heart')}
     ${round('ptune','reset','还原镜头')}</div>
     <small>拖动转动视角　·　双指或滚轮缩放</small>
   </footer>
  </div>`
  flags();measure()
  const rack=root.querySelector('.colorRack'),pick=rack?.querySelector('[aria-pressed=true]')
  if(pick){rack.scrollLeft=pick.offsetLeft-rack.clientWidth/2;rack.scrollTop=pick.offsetTop-rack.clientHeight/2}
 }
 function flags(){
  for(const el of root.querySelectorAll('.silkPick')){
   const [key,v]=el.dataset.a.split('/')
   el.setAttribute('aria-pressed',String(key==='pcolor'?state.color===dyes[v].color:key==='pdress'?v===styleOf(state.costume):key==='pitem'?v===outfit.item:v===outfit.expression))
  }
 }
 function sync(){
  const near=root.querySelector('[data-a=pnear]'),isle=root.querySelector('[data-a=pisle]')
  const cape=root.querySelector('[data-a=pmantle]')
  if(cape){cape.textContent=state.bareCape?'披上':'收起';cape.setAttribute('aria-pressed',String(!state.bareCape))}
  if(near)near.innerHTML=icon('full')+scope()
  if(isle)isle.innerHTML=icon('home')+(glass.detail==='island'?'看全貌':'看鲸岛')
 }
 function run(e){
  const el=e.target.closest('button')
  if(!el?.dataset.a)return
  const [key,v]=el.dataset.a.split('/')
  if(key==='resume')return
  let changed=false
  switch(key){
   case 'pmodel':if(glass.subject!==v){glass.select(v);render();root.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}break
   case 'puse':useGear();return
   case 'pdress':
    state.costume=styleOf(v)
    state.bareCape=v!=='sail'
    glass.show('front')
    changed=true
    break
   case 'pmantle':
    state.bareCape=!state.bareCape
    glass.show(state.bareCape?'front':'cape')
    changed=true
    break
   case 'pcolor':state.bareCape=false;state.dyes=savedDyes(state);state.color=dyes[+v].color;glass.show('cape');changed=true;break
   case 'pitem':outfit.item=v;root.querySelector('.gearPlace').innerHTML=gear();glass.show('item');changed=true;break
   case 'ppose':outfit.expression=v;glass.show('face');changed=true;break
   case 'phat':outfit.hat=!outfit.hat;glass.show('hat');el.textContent=outfit.hat?'摘下斗笠':'戴上斗笠';changed=true;break
   case 'pnear':glass.near();break
   case 'pisle':glass.show(glass.detail==='island'?'all':'island');break
   case 'pact':if(glass.subject==='hero'){glass.show('front');sync()}glass.react(v);return
   case 'ptune':glass.tune();break
   case 'plight':{
    dusk()
    el.innerHTML=icon(state.night?'sun':'night')
    el.setAttribute('aria-label',el.title=state.night?'切到白昼':'切到月夜')
    return
   }
   case 'psnap':try{glass.photo();sound.sfx('good')}catch{toast('无法下载，请检查浏览器的下载权限。')}return
   default:return
  }
  sync()
  sound.sfx('tap')
  if(changed){flags();save()}
 }
 render()
 window.addEventListener('resize',measure,{signal:ctrl.signal})
 root.addEventListener('click',run,{signal:ctrl.signal})
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(e.code==='KeyC'){resume();return}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();glass.turn(e.code==='ArrowLeft'?58:-58,0)}
  if(e.code==='Equal'||e.code==='Minus')glass.zoom(e.code==='Minus'?1:-1)
  if(e.code==='KeyR'){glass.tune();sync()}
 },{signal:ctrl.signal,capture:true})
 const tick=()=>{}
 tick.stop=()=>ctrl.abort()
 return tick
}
