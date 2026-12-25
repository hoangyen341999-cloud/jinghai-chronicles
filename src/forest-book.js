import {found} from './memory.js'
import {icon} from './mark.js'
import {exhibit} from './treasury-stage.js'
import {collection} from './treasury.js'
export const habitats={
 tree:{title:'巨木之森',guide:'从白鹿饮水的溪边，穿过枝上花台，去听树顶的风。',swap:'mushroom',air:'扶摇',tint:'#acdca1',
  treasures:[
   ['鹿鸣匣','初芽玉','maple','比指尖还小的芽被温润的玉托住。迎着天光，叶脉连成一条通往树梢的路。','两座森林中的观察距离增加一米半。'],
   ['飞泉匣','引风扇','hollow','扇骨刻着长短不一的雨线。双叠瀑的水雾在扇面上聚起，恰好画出一道小虹。','林间上升速度增加三成。'],
   ['凌云匣','白羽图','summit','展开云顶的画卷，山峦只剩淡淡一线。飞鸟在一百多米的空中留下回家的方向。','解锁双林的白羽伴飞，飞起时身后会有金羽随风。']
  ]},
 mushroom:{title:'蘑菇世界',guide:'穿过会发光的菌褶，沿着水边的孢子，跳上最高的伞盖。',swap:'tree',air:'弹跳',tint:'#92ddff',
  treasures:[
   ['溪月匣','月伞灯','tide','一大一小两朵夜光菇，伞沿垂着一滴水。到了夜里，柔和的光从伞褶中一层层透出来。','在两座森林的暗处，月伞灯照亮脚下。'],
   ['流萤匣','回声玉','cave','两圈碧玉之间留着一点空隙。落上菌伞，玉环便会和脚下的菌褶一起共鸣。','蘑菇弹跳高度增加三成，两地可在空中再跳一次。'],
   ['星雨匣','星砂晶','ice','洞顶的雨穿过菌林，凝成这枚六棱小星。转一转，看它如何把光分成好几道。','解锁双林的星砂伴飞，飞起时银蓝星粒随身飘散。']
  ]}
}
export const forestButton=(id,text,ic='',extra='')=>`<button type="button" data-wood="${id}" ${extra}>${ic?icon(ic):''}${text}</button>`
export function pointsOf(kind,g){
 const data=habitats[kind]
 const entries=g.wonders.map((q,i)=>({...q,index:i,key:'woods/'+kind+'/w'+i}))
 const boxes=g.boxes.map((q,i)=>{
  const [name,loot,id,desc,text]=data.treasures[i]
  return {...q,index:entries.length+i,key:'woods/'+kind+'/b'+i,name,loot,id,artifact:i===0?kind:id,kind,desc,text,box:true}
 })
 return entries.concat(boxes)
}
export const unlockedItem=(s,kind,i)=>!!s.found['woods/'+kind+'/b'+i]
export function remember(s,kind,entry){
 return found(s,entry.key,(entry.box?'开匣 · ':'发现 · ')+(entry.loot||entry.name),habitats[kind].title+'　'+entry.desc,'world')
}
export function journal(kind,s,all,selected){
 const data=habitats[kind]
 const cards=all.map(q=>{
  const known=!!s.found[q.key],preview=q.box&&known?q.loot:q.name
  const clue=q.y>=3?'高 '+Math.round(q.y)+' 米':'林地'
  return `<article><div>${icon(q.box?'bag':known?'sprout':'eye')}<b>${preview}</b><small>${known?'已收录':clue}</small></div><p>${known?q.desc:q.box?'循着金色微光，找到'+q.name+'。':q.y>3?'飞向高处，寻找树影间的生灵。':'靠近观察，留下一则林间手记。'}</p>
   <footer>${forestButton('track/'+q.index,selected===q?'已指向':'指路','compass')}${known&&q.box?forestButton('show/'+q.index,'赏玩','bag'):forestButton('lead/'+q.index,'飞往','wing')}</footer></article>`
 })
 return `<section class="glade-journal">
 <header><div><small>山海行记　/　${data.title}</small><h2>林间图鉴</h2></div>${forestButton('close','继续探索','close')}</header>
 <div class="glade-pages"><p>${data.guide} 点「指路」自己找，也可点「飞往」随风引路，途中移动即可接手。</p>
 <div class="glade-index"><b>六处风物</b><span>${all.slice(0,6).filter(q=>s.found[q.key]).length} / 6</span></div>
 <div class="glade-cards">${cards.slice(0,6).join('')}</div>
 <div class="glade-index"><b>三只珍匣</b><span>${all.slice(6).filter(q=>s.found[q.key]).length} / 3</span></div>
 <div class="glade-cards">${cards.slice(6).join('')}</div>
 <p>WASD 行走 · Shift 加速 · 按方向键或拖动转向 · 空格轻跳，双按起飞，长按升高 · X 下降 · F 互动 · H 隐藏界面 · Z 第一人称 · P 拍照 · N 昼夜 · M 图鉴</p></div>
 <footer>${forestButton('home','回到林口','reset')}${forestButton('next','去'+habitats[data.swap].title,'arrow')}</footer></section>`
}
export function openRelic(root,q,sfx){
 const hue=q.kind==='tree'?'#ffcf78':'#8ee6ff'
 const mark=q.artifact==='tree'?'M0 48V-28Q1-39 3-51C18-43 20-25 0-11C-21-36-39-27-49-26Q-36 3 0 1Q34 7 49-18Q19-26 0 1M-36 22Q0 54 36 22Q0 79-36 22Z':q.artifact==='mushroom'?'M-25 0Q-22-49 11-48Q46-47 49 0Q12-12-25 0ZM9-5L2 38H26L16-5M-49 16Q-22-30-8 16Q-28 6-49 16ZM-31 14L-38 38H-19L-26 14M-46 39Q0 56 41 39':collection[q.id].at(-1)
 root.innerHTML=`<section class="vaultScene" style="--hue:${hue}" aria-label="${q.name}">
 <header><div>${icon('bag')}<span>${habitats[q.kind].title}</span><i></i>${q.name}</div>${forestButton('close','收起','close')}</header>
 <div class="vaultStage"><div class="vaultPane"><svg class="vaultGlyph" viewBox="-75 -75 150 150"><path d="${mark}" fill="none" stroke="${hue}" stroke-width="2"/></svg></div>
 <div class="vaultTools"><button type="button" data-vault="replay">${icon('undo')}重看开匣</button><button type="button" data-vault="outside">${icon('bag')}看外匣</button><span></span><button type="button" data-vault="inside">${icon('eye')}看箱内</button></div></div>
 <div class="vaultNotes sheet-scroll"><div class="vaultMeta">山海藏珍　·　已收入图鉴</div>
 <h2>${q.loot}</h2><p>${q.desc}</p>
 <div class="vaultEffect"><h3>${icon('spark')}林间奇效</h3><p>${q.text}</p></div>
 <footer>${forestButton('close','继续探索','arrow')}</footer></div></section>`
 return exhibit(root.querySelector('.vaultScene'),q,hue,sfx)
}

